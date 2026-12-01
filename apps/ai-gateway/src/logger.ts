export interface GatewayLogEvent {
  requestId: string;
  operation: 'solve' | 'review' | 'generate' | 'health' | 'test-connection';
  provider: string;
  modelId: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  status: 'SUCCESS' | 'ERROR' | 'BLOCKED';
  errorCode?: string;
}

/**
 * Zero-plaintext-content logger (P3).
 * Only opaque request IDs, provider, model ID, token counts, latency, status, and error codes.
 * Never logs question text, prompts, or model responses.
 */
export function logGatewayEvent(event: GatewayLogEvent): void {
  const safeEntry: GatewayLogEvent = {
    requestId: String(event.requestId),
    operation: event.operation,
    provider: String(event.provider),
    modelId: String(event.modelId),
    promptTokens: Number(event.promptTokens) || 0,
    completionTokens: Number(event.completionTokens) || 0,
    totalTokens: Number(event.totalTokens) || 0,
    latencyMs: Number(event.latencyMs) || 0,
    status: event.status,
    ...(event.errorCode ? { errorCode: String(event.errorCode).slice(0, 64) } : {}),
  };

  process.stdout.write(JSON.stringify({ ts: new Date().toISOString(), ...safeEntry }) + '\n');
}
