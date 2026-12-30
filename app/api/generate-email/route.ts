
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const {
      recipient,
      company,
      product,
      purpose,
      emailPurpose,
      tone,
      length,
    } = await request.json();

    if (!recipient || !company || !product || !purpose) {
      return NextResponse.json(
        { error: "Please fill in all required fields." },
        { status: 400 }
      );
    }

    // Email tone settings
    const styles: Record<
      string,
      {
        greeting: string;
        closing: string;
      }
    > = {
      Professional: {
        greeting: `Dear ${recipient},`,
        closing: "Best regards,",
      },
      Friendly: {
        greeting: `Hi ${recipient},`,
        closing: "Best wishes,",
      },
      Persuasive: {
        greeting: `Hello ${recipient},`,
        closing: "Looking forward to hearing from you,",
      },
      Casual: {
        greeting: `Hey ${recipient},`,
        closing: "Thanks,",
      },
    };

    const style = styles[tone] || styles.Professional;

    // Email purpose templates
    const emailPurposeTemplates: Record<
      string,
      {
        subject: string;
        opening: string;
        closing: string;
      }
    > = {
      "Cold outreach": {
        subject: `Exploring an opportunity with ${company}`,
        opening: `I'm reaching out to introduce ${product}. I believe it could be relevant to your work at ${company}.`,
        closing:
          "Would you be open to a brief conversation to explore whether this could be useful?",
      },

      "Follow-up email": {
        subject: "Following up on my previous message",
        opening: `I wanted to follow up on my previous message regarding ${product}. I understand you have a busy schedule, so I wanted to reconnect.`,
        closing:
          "I'd appreciate hearing your thoughts whenever you have a chance.",
      },

      "Partnership proposal": {
        subject: `Partnership opportunity with ${company}`,
        opening: `I'm reaching out to explore a potential partnership. I believe combining our efforts around ${product} could create mutual value.`,
        closing:
          "Would you be interested in discussing how we might work together?",
      },

      "Product introduction": {
        subject: `Introducing ${product}`,
        opening: `I'd like to introduce ${product}, a solution designed to provide value to businesses like ${company}.`,
        closing:
          "Would you be interested in learning more about what it offers?",
      },

      "Meeting request": {
        subject: "Request for a brief meeting",
        opening: `I'd appreciate the opportunity to schedule a brief meeting to discuss ${product} and how it may relate to ${company}.`,
        closing:
          "Would you be available for a short meeting sometime this week?",
      },

      Networking: {
        subject: "Connecting with you",
        opening: `I came across your work at ${company} and wanted to reach out to introduce myself and connect.`,
        closing:
          "I'd be glad to connect and exchange ideas whenever convenient for you.",
      },
    };

    const emailTemplate =
      emailPurposeTemplates[emailPurpose] ||
      emailPurposeTemplates["Cold outreach"];

    // Email length settings
    const emailLength =
      length === "Short" || length === "Long" ? length : "Medium";

    // Three email variations
    const variations = [
      {
        title: "Direct approach",
        subject: emailTemplate.subject,
        introduction: emailTemplate.opening,
        invitation: emailTemplate.closing,
      },
      {
        title: "Value-focused approach",
        subject: `Exploring how ${product} could help ${company}`,
        introduction: `${emailTemplate.opening} I also wanted to highlight how ${product} may bring value to your work at ${company}.`,
        invitation: emailTemplate.closing,
      },
      {
        title: "Relationship-building approach",
        subject: `Let's connect, ${recipient}`,
        introduction: `I'm reaching out because ${purpose}. ${emailTemplate.opening}`,
        invitation: `I'd love to connect and exchange ideas. ${emailTemplate.closing}`,
      },
    ];

    // Generate final emails
    const emails = variations.map((variation) => {
      let extraContent = "";

      if (emailLength === "Medium") {
        extraContent = `

I believe this could be a useful opportunity to explore potential benefits and see whether our goals align.`;
      }

      if (emailLength === "Long") {
        extraContent = `

I believe this could be a useful opportunity to explore potential benefits and see whether our goals align.

I'd also be interested in understanding your current priorities and challenges so that we can discuss whether there is a meaningful way to work together.

My goal is to start a conversation and explore possibilities that could bring value to both sides.`;
      }

      return {
        title: variation.title,
        email: `Subject: ${variation.subject}

${style.greeting}

I hope you're doing well.

${variation.introduction}

${emailLength !== "Short" ? `I'm reaching out because ${purpose}.` : ""}${extraContent}

${variation.invitation}

${style.closing}
Your Name`,
      };
    });

    return NextResponse.json({ emails });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Something went wrong while generating emails." },
      { status: 500 }
    );
  }
}
