import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sendGmailSelfTest } from "@/lib/sending/gmail-test";

const requestSchema = z.object({
  accountId: z.string().uuid(),
  confirmation: z.literal("SEND_TEST_TO_MY_CONNECTED_ACCOUNT"),
});

const publicErrors: Record<string, string> = {
  ACCOUNT_NOT_FOUND: "The selected email account was not found.",
  ACCOUNT_NOT_CONNECTED: "Connect a Gmail account before running this test.",
  TOKEN_NOT_FOUND: "The Gmail connection token is unavailable. Reconnect Gmail.",
  SCOPE_MISSING: "Reconnect Gmail and approve the Gmail send permission.",
  REFRESH_NOT_AVAILABLE: "Reconnect Gmail to refresh the expired connection.",
  TOKEN_REFRESH_FAILED: "Gmail authorization could not be refreshed. Reconnect Gmail.",
  TOKEN_STORAGE_FAILED: "The refreshed Gmail authorization could not be saved.",
  SEND_FAILED: "Gmail could not send the test message. Please try again later.",
};

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  if (process.env.EMAIL_TEST_SEND_ENABLED !== "true") {
    return NextResponse.json(
      { error: "Test sending is disabled. Enable EMAIL_TEST_SEND_ENABLED locally first." },
      { status: 403 }
    );
  }

  const rateLimit = checkRateLimit(`gmail-self-test:${auth.user.id}`, 1, 60_000);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Please wait one minute before running another test." },
      { status: 429 }
    );
  }

  let input: z.infer<typeof requestSchema>;
  try {
    input = requestSchema.parse(await request.json());
  } catch {
    return NextResponse.json(
      { error: "A valid accountId and explicit test-send confirmation are required." },
      { status: 400 }
    );
  }

  const result = await sendGmailSelfTest(auth.user.id, input.accountId);
  if (!result.ok) {
    return NextResponse.json(
      { error: publicErrors[result.code] || "The test email could not be sent." },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { success: true, message: "Test email sent to your connected Gmail address." },
    { headers: { "Cache-Control": "no-store" } }
  );
}
