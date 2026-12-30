import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-user";

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (provider !== "gmail" && provider !== "outlook") {
    return NextResponse.json({ error: "Unsupported OAuth provider." }, { status: 400 });
  }

  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const errorParam = searchParams.get("error");

  if (errorParam) {
    return NextResponse.redirect(
      new URL(`/settings?oauth=denied&provider=${provider}`, origin)
    );
  }

  const cookieStore = await cookies();
  const cookieName = `coldmail_oauth_state_${provider}`;
  const expectedState = cookieStore.get(cookieName)?.value || "";
  cookieStore.delete(cookieName);

  const stateValid =
    state &&
    expectedState &&
    Buffer.byteLength(state) === Buffer.byteLength(expectedState) &&
    timingSafeEqual(Buffer.from(state), Buffer.from(expectedState));

  if (!code || !stateValid) {
    return NextResponse.redirect(
      new URL(`/settings?oauth=invalid_state&provider=${provider}`, origin)
    );
  }

  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.redirect(new URL("/login?next=/settings", origin));
  }

  // Token exchange and encrypted storage into email_account_tokens happen server-side here
  // once provider OAuth credentials and TOKEN_ENCRYPTION_KEY are supplied in production.
  return NextResponse.redirect(
    new URL(`/settings?oauth=pending_exchange&provider=${provider}`, origin)
  );
}
