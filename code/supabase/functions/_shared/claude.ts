// Claude (Anthropic) caller with the same contract as callMistral in mistral.ts:
// chat messages in, raw JSON text out, identical retry/backoff and error-message
// shape so the index.ts error mapping works for either provider. Server-only —
// no web mirror, like mistral.ts.

import { type AiCallOptions, WRITER_TIMEOUT_MS } from './ai-provider.ts';

const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
// Pinned to a dated snapshot: the alias moves to new snapshots without notice, which
// would change generation between exam runs with no code change.
const CLAUDE_MODEL = 'claude-haiku-4-5-20251001';
const ANTHROPIC_VERSION = '2023-06-01';
const MAX_RETRIES = 2;
const BASE_DELAY_MS = 1000;

export interface ClaudeMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ClaudeResponse {
  content: {
    type: string;
    text?: string;
  }[];
  stop_reason?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldRetry(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

function backoffDelay(attempt: number, retryAfterHeader: string | null): number {
  if (retryAfterHeader) {
    const seconds = Number(retryAfterHeader);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 30_000);
    }
  }
  const base = BASE_DELAY_MS * Math.pow(2, attempt);
  const jitter = base * (Math.random() * 0.5 - 0.25);
  return Math.round(base + jitter);
}

// Without a JSON schema, Claude may wrap JSON in a markdown code fence or prefix it
// with prose ("Here is the JSON:"). Strip down to the outermost {...} so callers can
// JSON.parse() the result either way. With a schema the answer is bare JSON already.
function extractJsonText(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/);
  const body = fenced ? fenced[1].trim() : trimmed;
  if (body.startsWith('{')) return body;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  return start !== -1 && end > start ? body.slice(start, end + 1) : body;
}

export async function callClaude(
  messages: ClaudeMessage[],
  options: AiCallOptions = {},
): Promise<string> {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not set');
  }

  // The Messages API takes the system prompt as a top-level param, not a message.
  const system = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n');
  const chat = messages
    .filter((m): m is ClaudeMessage & { role: 'user' | 'assistant' } => m.role !== 'system')
    .map((m) => ({ role: m.role, content: m.content }));

  const body = JSON.stringify({
    model: CLAUDE_MODEL,
    ...(system ? { system } : {}),
    messages: chat,
    temperature: options.temperature ?? 0,
    max_tokens: options.maxTokens ?? 4096,
    // Structured outputs: the answer is constrained to the schema.
    ...(options.jsonSchema
      ? { output_config: { format: { type: 'json_schema', schema: options.jsonSchema.schema } } }
      : {}),
  });

  // One deadline for the whole call: an attempt cut off by it counts as failed, and
  // no retry or backoff starts that cannot finish before it.
  const timeoutMs = options.timeoutMs ?? WRITER_TIMEOUT_MS;
  const deadline = Date.now() + timeoutMs;
  const timedOut = () => new Error(`Claude API timed out after ${timeoutMs}ms`);
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw timedOut();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remaining);
    try {
      const response = await fetch(CLAUDE_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': ANTHROPIC_VERSION,
        },
        body,
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        const status = response.status;

        if (shouldRetry(status) && attempt < MAX_RETRIES) {
          const delay = backoffDelay(attempt, response.headers.get('Retry-After'));
          lastError = new Error(`Claude API error (${status}): ${errorBody}`);
          if (Date.now() + delay >= deadline) throw lastError;
          console.warn(`Claude API ${status}; retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRIES})`);
          await sleep(delay);
          continue;
        }

        throw new Error(`Claude API error (${status}): ${errorBody}`);
      }

      const data: ClaudeResponse = await response.json();
      const text = data.content?.find((block) => block.type === 'text')?.text;

      if (!text) {
        throw new Error('Claude returned an empty response');
      }

      // A max_tokens stop means the JSON is cut off mid-string — fail loudly with the
      // cause instead of letting the caller's JSON.parse throw a cryptic SyntaxError.
      if (data.stop_reason === 'max_tokens') {
        throw new Error(`Claude response truncated at the max_tokens limit (${options.maxTokens ?? 4096})`);
      }

      return extractJsonText(text);
    } catch (error) {
      // The abort also lands here when it cuts off reading the body.
      if (controller.signal.aborted) throw timedOut();

      const isNetworkError =
        error instanceof TypeError ||
        (error instanceof Error &&
          !error.message.startsWith('Claude API error') &&
          !error.message.startsWith('Claude returned') &&
          // Truncation is deterministic for a given prompt + max_tokens — retrying
          // would just pay for the same cut-off response again.
          !error.message.startsWith('Claude response truncated'));

      if (isNetworkError && attempt < MAX_RETRIES) {
        const delay = backoffDelay(attempt, null);
        if (Date.now() + delay >= deadline) throw error;
        const msg = error instanceof Error ? error.message : String(error);
        console.warn(`Claude network error: ${msg}; retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRIES})`);
        await sleep(delay);
        lastError = error instanceof Error ? error : new Error(String(error));
        continue;
      }

      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new Error('Claude API failed after retries');
}
