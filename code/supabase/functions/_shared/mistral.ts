import { type AiCallOptions, WRITER_TIMEOUT_MS } from './ai-provider.ts';

const MISTRAL_API_URL = 'https://api.mistral.ai/v1/chat/completions';
const DEFAULT_MISTRAL_MODEL = 'mistral-small-latest';
const MAX_RETRIES = 2;
const BASE_DELAY_MS = 1000;

export interface MistralMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface MistralResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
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

export async function callMistral(
  messages: MistralMessage[],
  options: AiCallOptions = {},
): Promise<string> {
  const apiKey = Deno.env.get('MISTRAL_API_KEY');
  if (!apiKey) {
    throw new Error('MISTRAL_API_KEY is not set');
  }
  const model = Deno.env.get('MISTRAL_MODEL')?.trim() || DEFAULT_MISTRAL_MODEL;

  const body = JSON.stringify({
    model,
    messages,
    // Custom structured outputs when a schema is given, plain JSON mode otherwise.
    response_format: options.jsonSchema
      ? { type: 'json_schema', json_schema: { name: options.jsonSchema.name, schema: options.jsonSchema.schema, strict: true } }
      : { type: 'json_object' },
    temperature: options.temperature ?? 0,
    max_tokens: options.maxTokens ?? 4096,
  });

  // One deadline for the whole call: an attempt cut off by it counts as failed, and
  // no retry or backoff starts that cannot finish before it.
  const timeoutMs = options.timeoutMs ?? WRITER_TIMEOUT_MS;
  const deadline = Date.now() + timeoutMs;
  const timedOut = () => new Error(`Mistral API timed out after ${timeoutMs}ms`);
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw timedOut();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remaining);
    try {
      const response = await fetch(MISTRAL_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body,
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        const status = response.status;

        if (shouldRetry(status) && attempt < MAX_RETRIES) {
          const delay = backoffDelay(attempt, response.headers.get('Retry-After'));
          lastError = new Error(`Mistral API error (${status}): ${errorBody}`);
          if (Date.now() + delay >= deadline) throw lastError;
          console.warn(`Mistral API ${status}; retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRIES})`);
          await sleep(delay);
          continue;
        }

        throw new Error(`Mistral API error (${status}): ${errorBody}`);
      }

      const data: MistralResponse = await response.json();

      if (!data.choices?.[0]?.message?.content) {
        throw new Error('Mistral returned an empty response');
      }

      return data.choices[0].message.content;
    } catch (error) {
      // The abort also lands here when it cuts off reading the body.
      if (controller.signal.aborted) throw timedOut();

      const isNetworkError =
        error instanceof TypeError ||
        (error instanceof Error && !error.message.startsWith('Mistral API error'));

      if (isNetworkError && attempt < MAX_RETRIES) {
        const delay = backoffDelay(attempt, null);
        if (Date.now() + delay >= deadline) throw error;
        const msg = error instanceof Error ? error.message : String(error);
        console.warn(`Mistral network error: ${msg}; retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRIES})`);
        await sleep(delay);
        lastError = error instanceof Error ? error : new Error(String(error));
        continue;
      }

      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new Error('Mistral API failed after retries');
}
