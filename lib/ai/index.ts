import { GeminiEmailProvider } from "./providers/gemini";
import { MockEmailProvider } from "./providers/mock";
import type { EmailAiProvider, EmailGenerationInput, EmailGenerationResult } from "./types";

export type { EmailAiProvider, EmailGenerationInput, EmailGenerationResult };

export function getConfiguredAiProvider(): EmailAiProvider {
  const requested = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (requested === "mock") {
    return new MockEmailProvider();
  }

  if (requested === "gemini" && geminiKey) {
    return new GeminiEmailProvider(geminiKey, process.env.GEMINI_MODEL);
  }

  // Auto-use Gemini when a server-side key is configured unless AI_PROVIDER explicitly forces mock
  if (!requested && geminiKey) {
    return new GeminiEmailProvider(geminiKey, process.env.GEMINI_MODEL);
  }

  return new MockEmailProvider();
}

export async function generateEmailDrafts(
  input: EmailGenerationInput
): Promise<EmailGenerationResult> {
  const provider = getConfiguredAiProvider();

  try {
    return await provider.generate(input);
  } catch (error) {
    // Graceful fallback to mock provider if external AI fails (e.g., quota/network/invalid key)
    if (provider.name !== "mock") {
      console.error(`AI provider "${provider.name}" failed, falling back to mock:`, error);
      const fallback = await new MockEmailProvider().generate(input);
      return {
        ...fallback,
        warning:
          "Live AI provider was temporarily unavailable, so ColdMail generated template-based drafts instead.",
      };
    }
    throw error;
  }
}
