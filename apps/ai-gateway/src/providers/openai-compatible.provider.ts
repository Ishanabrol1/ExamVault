import * as crypto from 'crypto';
import {
  AiProvider,
  GenerateOutputSchema,
  GenerateRequest,
  GenerateResponse,
  HealthResponse,
  PROMPT_TEMPLATE_VERSION,
  ProviderMetadata,
  ProviderRuntimeConfig,
  ReviewOutputSchema,
  ReviewRequest,
  ReviewResponse,
  SolveOutputSchema,
  SolveRequest,
  SolveResponse,
  assertModelPinned,
} from '../types';
import { assertNetworkPolicy } from '../network-guard';
import { buildGenerateMessages, buildReviewMessages, buildSolveMessages } from '../prompt-defense';
import { GatewayError } from '../reliability';

function resolveEndpointUrl(baseUrl: string): string {
  const clean = baseUrl.replace(/\/+$/, '');
  if (clean.endsWith('/chat/completions') || clean.endsWith('/gateway/llm/chat') || clean.endsWith('/chat')) {
    return clean;
  }
  return `${clean}/v1/chat/completions`;
}

function resolveApiKey(providerType: 'LOCAL' | 'HOSTED', apiKeyRef?: string): string | undefined {
  if (apiKeyRef) {
    // apiKeyRef is an environment variable name (never a raw key in DB)
    const fromEnv = process.env[apiKeyRef];
    if (fromEnv) return fromEnv;
  }
  return providerType === 'HOSTED'
    ? process.env.AI_HOSTED_API_KEY
    : process.env.AI_LOCAL_API_KEY;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function computeParamsHash(config: ProviderRuntimeConfig): string {
  const canonical = JSON.stringify({
    modelId: config.modelId,
    modelVersion: config.modelVersion,
    temperature: config.temperature,
    maxTokens: config.maxTokens,
    promptTemplateVersion: PROMPT_TEMPLATE_VERSION,
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

/**
 * OpenAI-compatible HTTP adapter for both LOCAL (internal_net) and HOSTED (allowlisted) endpoints.
 * Disables provider-side storage/reuse options (store: false, no tools, no web search, no file uploads).
 */
export class OpenAiCompatibleProvider implements AiProvider {
  constructor(readonly providerType: 'LOCAL' | 'HOSTED') {}

  private async callChat(
    config: ProviderRuntimeConfig,
    messages: Array<{ role: 'system' | 'user'; content: string }>,
  ): Promise<{ content: string; meta: ProviderMetadata }> {
    assertModelPinned(config.modelId, config.modelVersion);
    assertNetworkPolicy(this.providerType, config.baseUrl);

    const endpoint = resolveEndpointUrl(config.baseUrl!);
    const apiKey = resolveApiKey(this.providerType, config.apiKeyRef);
    if (this.providerType === 'HOSTED' && !apiKey) {
      throw new GatewayError(
        'MISSING_API_KEY',
        'Hosted provider API key is not configured in environment/KeyProvider',
        401,
        false,
      );
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    // Disable provider-side persistence/reuse options where supported
    const body = {
      model: config.modelId,
      messages,
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      store: false,
      stream: false,
    };

    const start = Date.now();
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(config.timeoutMs),
      });
    } catch (err: any) {
      throw new GatewayError(
        'PROVIDER_NETWORK_ERROR',
        `Provider request failed: ${err?.name || 'FetchError'}`,
        502,
        true,
      );
    }

    const latencyMs = Date.now() - start;

    if (!response.ok) {
      const retryable = response.status === 429 || response.status >= 500;
      throw new GatewayError(
        `PROVIDER_HTTP_${response.status}`,
        `Provider returned HTTP ${response.status}`,
        response.status >= 500 ? 502 : response.status,
        retryable,
      );
    }

    let json: any;
    try {
      json = await response.json();
    } catch {
      throw new GatewayError('INVALID_PROVIDER_JSON', 'Provider returned non-JSON HTTP body', 502, false);
    }

    const rawContent =
      json?.choices?.[0]?.message?.content ??
      json?.message?.content ??
      json?.response ??
      '';

    if (typeof rawContent !== 'string' || !rawContent.trim()) {
      throw new GatewayError('EMPTY_MODEL_OUTPUT', 'Provider returned empty message content', 502, false);
    }

    const usage = {
      promptTokens: Number(json?.usage?.prompt_tokens ?? 0),
      completionTokens: Number(json?.usage?.completion_tokens ?? 0),
      totalTokens: Number(json?.usage?.total_tokens ?? 0),
    };

    return {
      content: rawContent,
      meta: {
        providerType: this.providerType,
        modelId: config.modelId,
        modelVersion: config.modelVersion,
        promptTemplateVersion: PROMPT_TEMPLATE_VERSION,
        paramsHash: computeParamsHash(config),
        latencyMs,
        usage,
      },
    };
  }

  async solve(input: SolveRequest): Promise<SolveResponse> {
    const { content, meta } = await this.callChat(input.provider, buildSolveMessages(input));
    let parsed: unknown;
    try {
      parsed = JSON.parse(extractJsonText(content));
    } catch {
      throw new GatewayError('INVALID_MODEL_OUTPUT', 'Model solve output is not valid JSON', 502, false);
    }
    const validated = SolveOutputSchema.safeParse(parsed);
    if (!validated.success) {
      throw new GatewayError('SCHEMA_VALIDATION_FAILED', 'Model solve output failed schema validation', 502, false);
    }
    return { result: validated.data, meta };
  }

  async review(input: ReviewRequest): Promise<ReviewResponse> {
    const { content, meta } = await this.callChat(input.provider, buildReviewMessages(input));
    let parsed: unknown;
    try {
      parsed = JSON.parse(extractJsonText(content));
    } catch {
      throw new GatewayError('INVALID_MODEL_OUTPUT', 'Model review output is not valid JSON', 502, false);
    }
    const validated = ReviewOutputSchema.safeParse(parsed);
    if (!validated.success) {
      throw new GatewayError('SCHEMA_VALIDATION_FAILED', 'Model review output failed schema validation', 502, false);
    }
    return { result: validated.data, meta };
  }

  async generate(input: GenerateRequest): Promise<GenerateResponse> {
    const { content, meta } = await this.callChat(input.provider, buildGenerateMessages(input));
    let parsed: unknown;
    try {
      parsed = JSON.parse(extractJsonText(content));
    } catch {
      throw new GatewayError('INVALID_MODEL_OUTPUT', 'Model generate output is not valid JSON', 502, false);
    }
    const validated = GenerateOutputSchema.safeParse(parsed);
    if (!validated.success) {
      throw new GatewayError('SCHEMA_VALIDATION_FAILED', 'Model generate output failed schema validation', 502, false);
    }
    return { result: validated.data, meta };
  }

  async health(config?: ProviderRuntimeConfig): Promise<HealthResponse> {
    if (!config?.baseUrl) {
      return {
        status: 'DEGRADED',
        providerType: this.providerType,
        latencyMs: 0,
        details: 'No baseUrl configured for health check',
      };
    }
    const start = Date.now();
    try {
      assertNetworkPolicy(this.providerType, config.baseUrl);
      const endpoint = resolveEndpointUrl(config.baseUrl);
      // Lightweight check via synthetic solve
      await this.callChat(config, [
        { role: 'user', content: 'Respond with JSON: {"ok": true}' },
      ]);
      return {
        status: 'OK',
        providerType: this.providerType,
        modelId: config.modelId,
        latencyMs: Date.now() - start,
        details: `Connected to ${new URL(endpoint).host}`,
      };
    } catch (err: any) {
      return {
        status: 'DOWN',
        providerType: this.providerType,
        modelId: config.modelId,
        latencyMs: Date.now() - start,
        details: err?.message || 'Health check failed',
      };
    }
  }
}
