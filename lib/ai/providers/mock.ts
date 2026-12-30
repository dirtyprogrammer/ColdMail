import type {
  EmailAiProvider,
  EmailGenerationInput,
  EmailGenerationResult,
} from "../types";

const TONE_STYLES: Record<
  EmailGenerationInput["tone"],
  { greeting: (name: string) => string; closing: string }
> = {
  Professional: {
    greeting: (name) => `Dear ${name},`,
    closing: "Best regards,",
  },
  Friendly: {
    greeting: (name) => `Hi ${name},`,
    closing: "Best wishes,",
  },
  Persuasive: {
    greeting: (name) => `Hello ${name},`,
    closing: "Looking forward to hearing your thoughts,",
  },
  Casual: {
    greeting: (name) => `Hey ${name},`,
    closing: "Thanks,",
  },
};

const PURPOSE_TEMPLATES: Record<
  string,
  { subject: (company: string, product: string) => string; opening: (company: string, product: string) => string; cta: string }
> = {
  "Cold outreach": {
    subject: (company) => `Quick idea for ${company}`,
    opening: (company, product) =>
      `I'm reaching out to introduce ${product}, which may be relevant to your work at ${company}.`,
    cta: "Would you be open to a brief conversation to see if this is worth exploring?",
  },
  "Follow-up email": {
    subject: (_, product) => `Following up on ${product}`,
    opening: (_, product) =>
      `I wanted to briefly follow up on my earlier note about ${product} in case it got buried.`,
    cta: "Let me know if now is a good time to connect or if I should circle back later.",
  },
  "Partnership proposal": {
    subject: (company) => `Partnership idea with ${company}`,
    opening: (_, product) =>
      `I'm reaching out to explore whether a partnership around ${product} could create mutual value.`,
    cta: "Would you be open to a short call to discuss possible collaboration?",
  },
  "Product introduction": {
    subject: (_, product) => `Introducing ${product}`,
    opening: (company, product) =>
      `I'd like to introduce ${product}, built to support teams like ${company}.`,
    cta: "Happy to share a short overview if you'd like to take a look.",
  },
  "Meeting request": {
    subject: (company) => `Brief meeting request — ${company}`,
    opening: (company, product) =>
      `I'd appreciate the chance to schedule a short chat about ${product} and how it relates to ${company}.`,
    cta: "Would a 15-minute call sometime this week work for you?",
  },
  Networking: {
    subject: (company) => `Connecting with you at ${company}`,
    opening: (company) =>
      `I wanted to reach out, introduce myself, and connect with your team at ${company}.`,
    cta: "I'd be glad to stay in touch and exchange ideas whenever convenient.",
  },
};

export class MockEmailProvider implements EmailAiProvider {
  readonly name = "mock" as const;
  readonly model = "template-mock-v1";

  async generate(input: EmailGenerationInput): Promise<EmailGenerationResult> {
    const style = TONE_STYLES[input.tone] || TONE_STYLES.Professional;
    const tpl =
      PURPOSE_TEMPLATES[input.emailPurpose] ||
      PURPOSE_TEMPLATES["Cold outreach"];

    const extraPersonalization = input.personalization?.trim()
      ? `\n\n${input.personalization.trim()}`
      : "";

    const lengthParagraph =
      input.length === "Short"
        ? ""
        : input.length === "Medium"
        ? `\n\n${input.purpose.trim()}`
        : `\n\n${input.purpose.trim()}\n\nIf this aligns with your current priorities, I'd be glad to understand your workflow and share only the details that are relevant.`;

    const variations = [
      {
        title: "Direct approach",
        subject: tpl.subject(input.company, input.product),
        intro: tpl.opening(input.company, input.product),
        cta: tpl.cta,
      },
      {
        title: "Value-focused approach",
        subject: `How ${input.product} could support ${input.company}`,
        intro: `${tpl.opening(input.company, input.product)} My goal is to keep this concise and focused on practical value.`,
        cta: tpl.cta,
      },
      {
        title: "Conversational approach",
        subject: `Hello ${input.recipient} — quick question`,
        intro: `I'm reaching out because ${input.purpose.trim()}.`,
        cta: `No pressure at all — ${tpl.cta.charAt(0).toLowerCase()}${tpl.cta.slice(1)}`,
      },
    ];

    const emails = variations.map((v) => ({
      title: v.title,
      subject: v.subject,
      email: `Subject: ${v.subject}\n\n${style.greeting(input.recipient)}\n\n${v.intro}${extraPersonalization}${lengthParagraph}\n\n${v.cta}\n\n${style.closing}\nYour Name`,
    }));

    return {
      provider: this.name,
      model: this.model,
      emails,
    };
  }
}
