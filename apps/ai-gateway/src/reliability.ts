export class GatewayError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 500,
    public readonly retryable: boolean = false,
  ) {
    super(message);
    this.name = 'GatewayError';
  }
}

export class CircuitBreaker {
  private failures = 0;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private openedAt = 0;

  constructor(
    private readonly failureThreshold = 5,
    private readonly resetTimeoutMs = 30000,
  ) {}

  assertCanCall(): void {
    if (this.state === 'OPEN') {
      if (Date.now() - this.openedAt >= this.resetTimeoutMs) {
        this.state = 'HALF_OPEN';
      } else {
        throw new GatewayError(
          'CIRCUIT_BREAKER_OPEN',
          'AI provider circuit breaker is OPEN due to repeated failures',
          503,
          false,
        );
      }
    }
  }

  recordSuccess(): void {
    this.failures = 0;
    this.state = 'CLOSED';
  }

  recordFailure(): void {
    this.failures += 1;
    if (this.failures >= this.failureThreshold) {
      this.state = 'OPEN';
      this.openedAt = Date.now();
    }
  }

  getState() {
    return { state: this.state, failures: this.failures };
  }
}

export class SlidingWindowRateLimiter {
  private globalTimestamps: number[] = [];
  private examTimestamps = new Map<string, number[]>();

  constructor(
    private readonly globalPerMin = Number(process.env.AI_RATE_LIMIT_GLOBAL_PER_MIN || 120),
    private readonly perExamPerMin = Number(process.env.AI_RATE_LIMIT_EXAM_PER_MIN || 60),
  ) {}

  consume(examScope: string): void {
    const now = Date.now();
    const cutoff = now - 60000;

    this.globalTimestamps = this.globalTimestamps.filter((t) => t > cutoff);
    if (this.globalTimestamps.length >= this.globalPerMin) {
      throw new GatewayError('RATE_LIMIT_GLOBAL', 'Global AI gateway rate limit exceeded', 429, false);
    }

    const examList = (this.examTimestamps.get(examScope) || []).filter((t) => t > cutoff);
    if (examList.length >= this.perExamPerMin) {
      throw new GatewayError(
        'RATE_LIMIT_EXAM',
        `Per-exam AI rate limit exceeded for scope "${examScope}"`,
        429,
        false,
      );
    }

    this.globalTimestamps.push(now);
    examList.push(now);
    this.examTimestamps.set(examScope, examList);
  }
}

export class BudgetTracker {
  private currentMonth = new Date().toISOString().slice(0, 7);
  private usedTokens = 0;

  constructor(
    private readonly monthlyTokenBudget = Number(
      process.env.AI_MONTHLY_TOKEN_BUDGET || 10_000_000,
    ),
    private readonly perRequestTokenCap = Number(process.env.AI_PER_REQUEST_TOKEN_CAP || 4096),
  ) {}

  private rolloverIfNewMonth(): void {
    const month = new Date().toISOString().slice(0, 7);
    if (month !== this.currentMonth) {
      this.currentMonth = month;
      this.usedTokens = 0;
    }
  }

  assertWithinBudget(requestedMaxTokens: number): void {
    this.rolloverIfNewMonth();
    if (requestedMaxTokens > this.perRequestTokenCap) {
      throw new GatewayError(
        'TOKEN_CAP_EXCEEDED',
        `Requested maxTokens (${requestedMaxTokens}) exceeds per-request cap (${this.perRequestTokenCap})`,
        400,
        false,
      );
    }
    if (this.usedTokens >= this.monthlyTokenBudget) {
      throw new GatewayError(
        'MONTHLY_BUDGET_EXCEEDED',
        'Hard monthly AI token budget reached; all AI calls stopped',
        429,
        false,
      );
    }
  }

  recordUsage(tokens: number): void {
    this.rolloverIfNewMonth();
    this.usedTokens += Math.max(0, tokens);
  }

  getStatus() {
    this.rolloverIfNewMonth();
    return {
      month: this.currentMonth,
      usedTokens: this.usedTokens,
      monthlyTokenBudget: this.monthlyTokenBudget,
      perRequestTokenCap: this.perRequestTokenCap,
    };
  }
}

export class ConcurrencyLimiter {
  private active = 0;

  constructor(private readonly maxConcurrent = Number(process.env.AI_MAX_CONCURRENCY || 8)) {}

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrent) {
      throw new GatewayError(
        'CONCURRENCY_LIMIT',
        `Max AI gateway concurrency (${this.maxConcurrent}) reached`,
        429,
        true,
      );
    }
    this.active += 1;
    try {
      return await fn();
    } finally {
      this.active -= 1;
    }
  }

  getActive(): number {
    return this.active;
  }
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 2,
  baseDelayMs = 200,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const isRetryable = err instanceof GatewayError ? err.retryable : false;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      const delay = baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 50);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}
