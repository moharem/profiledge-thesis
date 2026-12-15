// Single place that decides which LLM backs each edge function.
//
// Claude is the default for every AI call. Mistral is still wired up and can be
// brought back per-function with a secret — no code change, no redeploy — but
// nothing reaches for it unless asked. The switch moved here so the provider is
// one decision instead of a ternary copy-pasted into six functions.
//
// Resolution order, first match wins:
//   1. the function's own override env var (e.g. CL_AI_PROVIDER)
//   2. AI_PROVIDER, the global default for every function
//   3. 'claude'
//
// Recognised values are 'claude' and 'mistral'; anything else falls back to
// Claude rather than failing the request, so a typo in a secret degrades to the
// default instead of taking generation down.

import { callClaude } from './claude.ts';
import { callMistral } from './mistral.ts';

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// A JSON schema the provider enforces on its answer (Anthropic structured outputs,
// Mistral custom structured outputs). Both need every object to list all its
// properties as required and set additionalProperties: false. Callers still
// validate the parsed answer: a refusal or a max_tokens cut can break the shape.
export interface AiJsonSchema {
  name: string;
  schema: Record<string, unknown>;
}

export interface AiCallOptions {
  temperature?: number;
  maxTokens?: number;
  jsonSchema?: AiJsonSchema;
  // Time limit for the whole call, retries and backoff included. Defaults to the
  // provider's writer limit; fail-open steps pass a shorter one.
  timeoutMs?: number;
}

// The edge runtime answers 504 when no response starts within 150s, and a CV makes
// three AI calls in a row. The writer limit fits an 8192-token answer; the fail-open
// steps (select, check pass, claim check) get the short limit so a stall there still
// leaves the writer its full time.
export const WRITER_TIMEOUT_MS = 90_000;
export const FAIL_OPEN_TIMEOUT_MS = 25_000;

// The shared contract callClaude and callMistral both satisfy: messages in, raw
// JSON text out. Callers that take a provider as a parameter (the cover-letter
// verify pass) type it against this rather than against either implementation.
export type CallAi = (messages: AiMessage[], options?: AiCallOptions) => Promise<string>;

const DEFAULT_PROVIDER = 'claude';

export function resolveAi(overrideEnvVar?: string): CallAi {
  const override = overrideEnvVar ? Deno.env.get(overrideEnvVar)?.trim() : undefined;
  const provider = (override || Deno.env.get('AI_PROVIDER')?.trim() || DEFAULT_PROVIDER).toLowerCase();
  return provider === 'mistral' ? callMistral : callClaude;
}
