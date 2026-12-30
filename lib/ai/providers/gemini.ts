import { GoogleGenAI } from "@google/genai";
import type {
  EmailAiProvider,
  EmailGenerationInput,
  EmailGenerationResult,
  GeneratedEmailVariation,
} from "../types";

const LENGTH_GUIDANCE: Record<EmailGenerationInput["length"], string> = {
  Short: "50-75 words per email body",
  Medium: "100-150 words per email body",
  Long: "175-225 words per email body",
};

export class GeminiEmailProvider implements EmailAiProvider {
  readonly name = "gemini" as const;
  readonly model: string;
  private readonly apiKey: string;

  constructor(apiKey: string, model?: string) {
    this.apiKey = apiKey;
    this.model = model || process.env.GEMINI_MODEL || "gemini-2.5-flash";
  }

  async generate(input: EmailGenerationInput): Promise<EmailGenerationResult> {
    const client = new GoogleGenAI({ apiKey: this.apiKey });

    const prompt = `You are ColdMail's B2B outreach writing assistant.
Write exactly 3 distinct email variations as a strict JSON object with this schema:
{
  "emails": [
    { "title": "Direct approach", "subject": "...", "email": "Subject: ...\\n\\n..." },
    { "title": "Value-focused approach", "subject": "...", "email": "Subject: ...\\n\\n..." },
    { "title": "Conversational approach", "subject": "...", "email": "Subject: ...\\n\\n..." }
  ]
}

CRITICAL RULES:
- Do NOT fabricate facts, funding rounds, awards, metrics, recent posts, or personal details about the recipient or company.
- Only use the context explicitly provided below.
- Do NOT include spammy hype, fake urgency, or deceptive subject lines.
- Match the requested tone (${input.tone}) and length (${LENGTH_GUIDANCE[input.length]}).
- End every email body with an appropriate closing and placeholder "Your Name".
- Return ONLY valid JSON with no markdown code fences.

INPUT:
- Recipient name: ${input.recipient}
- Recipient company: ${input.company}
- Product or service: ${input.product}
- Email type: ${input.emailPurpose}
- Outreach purpose / context: ${input.purpose}
- Personalization details (optional): ${input.personalization || "None provided"}`;

    const response = await client.models.generateContent({
      model: this.model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    const text = response.text?.trim() || "";
    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const parsed = JSON.parse(cleaned) as {
      emails?: Array<{ title?: string; subject?: string; email?: string }>;
    };

    if (!Array.isArray(parsed.emails) || parsed.emails.length === 0) {
      throw new Error("Gemini returned an empty or invalid response structure.");
    }

    const emails: GeneratedEmailVariation[] = parsed.emails
      .slice(0, 3)
      .map((item, idx) => ({
        title: (item.title || `Variation ${idx + 1}`).trim(),
        subject: (item.subject || `Regarding ${input.company}`).trim(),
        email: (item.email || "").trim(),
      }))
      .filter((item) => item.email.length > 0);

    if (emails.length === 0) {
      throw new Error("Gemini returned empty email drafts.");
    }

    return {
      provider: this.name,
      model: this.model,
      emails,
    };
  }
}
