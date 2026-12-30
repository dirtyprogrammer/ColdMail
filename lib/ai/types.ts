export type AiProviderName = "gemini" | "mock";

export interface EmailGenerationInput {
  recipient: string;
  company: string;
  product: string;
  purpose: string;
  emailPurpose: string;
  tone: "Professional" | "Friendly" | "Persuasive" | "Casual";
  length: "Short" | "Medium" | "Long";
  personalization?: string;
}

export interface GeneratedEmailVariation {
  title: string;
  subject: string;
  email: string;
}

export interface EmailGenerationResult {
  provider: AiProviderName;
  model: string;
  emails: GeneratedEmailVariation[];
  warning?: string;
}

export interface EmailAiProvider {
  readonly name: AiProviderName;
  readonly model: string;
  generate(input: EmailGenerationInput): Promise<EmailGenerationResult>;
}
