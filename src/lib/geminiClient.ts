import { GoogleGenAI, GenerateContentParameters, GenerateContentResponse } from "@google/genai";

const DEFAULT_FALLBACK_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.5-flash",
  "gemini-3-flash-preview",
];

/** Returns true if an API key is configured and non-placeholder. */
export function hasConfiguredGeminiKey(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== "your_gemini_api_key_here");
}

/** Build ordered unique list of models to try (configured primary first, then Flash fallbacks). */
export function getGeminiModelCandidates(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite";
  const unique = new Set<string>([configured, ...DEFAULT_FALLBACK_MODELS]);
  return Array.from(unique);
}

/** Extract a clean, human-readable error message from GoogleGenAI / HTTP errors. */
export function extractGeminiErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: { code?: number; message?: string; status?: string } };
    if (parsed?.error) {
      const code = parsed.error.code ? `HTTP ${parsed.error.code}` : "";
      const status = parsed.error.status || "";
      const msg = parsed.error.message || raw;
      return [code, status, msg].filter(Boolean).join(" · ");
    }
  } catch {
    // Raw message is not pure JSON; check if JSON object is embedded inside the string
    const jsonMatch = raw.match(/\{[\s\S]*"error"[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]) as { error?: { code?: number; message?: string; status?: string } };
        if (parsed?.error?.message) {
          const code = parsed.error.code ? `HTTP ${parsed.error.code}` : "";
          return [code, parsed.error.status, parsed.error.message].filter(Boolean).join(" · ");
        }
      } catch {
        // Ignore malformed embedded JSON
      }
    }
  }
  return raw;
}

function isRetryableOrModelError(err: unknown): boolean {
  const msg = extractGeminiErrorMessage(err).toLowerCase();
  if (
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("permission_denied") ||
    msg.includes("http 401") ||
    msg.includes("http 403")
  ) {
    return false;
  }
  return (
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("timed out") ||
    msg.includes("timeout") ||
    msg.includes("404") ||
    msg.includes("not found") ||
    msg.includes("500") ||
    msg.includes("internal")
  );
}

/**
 * Call Gemini generateContent with per-attempt timeout and automatic model failover
 * when the primary model experiences transient 503 high-demand spikes or rate limits.
 */
export async function generateContentWithFallback(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, "model">,
  timeoutMs = 15000
): Promise<GenerateContentResponse> {
  const models = getGeminiModelCandidates();
  let lastError: unknown;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          ...params,
          model,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Gemini (${model}) timed out after ${Math.round(timeoutMs / 1000)}s`)), timeoutMs)
        ),
      ]);
      return response;
    } catch (err) {
      lastError = err;
      if (!isRetryableOrModelError(err) || i === models.length - 1) {
        throw err;
      }
      // Brief jittered pause before failing over to next backup model
      await new Promise((r) => setTimeout(r, 400 + i * 250));
    }
  }

  throw lastError instanceof Error ? lastError : new Error("All Gemini models failed");
}
