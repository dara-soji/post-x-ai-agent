import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/utils";
import { encryptSecret } from "@/lib/security/secrets";

const stateCookie = "postpilot_x_oauth_state";
const verifierCookie = "postpilot_x_oauth_verifier";
const defaultScopes = "tweet.read tweet.write users.read offline.access";

export function createPkcePair() {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export async function startXOAuth() {
  const clientId = process.env.X_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json({ error: "X_CLIENT_ID is not configured" }, { status: 400 });
  }

  const { verifier, challenge } = createPkcePair();
  const state = crypto.randomBytes(24).toString("base64url");
  const cookieStore = await cookies();
  cookieStore.set(stateCookie, state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });
  cookieStore.set(verifierCookie, verifier, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });

  const callback = process.env.X_CALLBACK_URL || absoluteUrl("/api/integrations/x/callback");
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: callback,
    scope: process.env.X_OAUTH_SCOPES || defaultScopes,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });

  return NextResponse.redirect(`https://x.com/i/oauth2/authorize?${params}`);
}

export async function completeXOAuth(userId: string, url: URL) {
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const storedState = cookieStore.get(stateCookie)?.value;
  const verifier = cookieStore.get(verifierCookie)?.value;
  cookieStore.delete(stateCookie);
  cookieStore.delete(verifierCookie);

  if (!code || !state || state !== storedState || !verifier) {
    throw new Error("Invalid X OAuth callback state");
  }

  const callback = process.env.X_CALLBACK_URL || absoluteUrl("/api/integrations/x/callback");
  const body = new URLSearchParams({
    code,
    grant_type: "authorization_code",
    client_id: process.env.X_CLIENT_ID || "",
    redirect_uri: callback,
    code_verifier: verifier,
  });

  const headers: HeadersInit = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  if (process.env.X_CLIENT_SECRET) {
    headers.Authorization = `Basic ${Buffer.from(`${process.env.X_CLIENT_ID}:${process.env.X_CLIENT_SECRET}`).toString("base64")}`;
  }

  const tokenResponse = await fetch("https://api.x.com/2/oauth2/token", {
    method: "POST",
    headers,
    body,
  });
  const tokenPayload = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok) {
    throw new Error(`X token exchange failed (${tokenResponse.status}): ${JSON.stringify(tokenPayload)}`);
  }

  const accessToken = tokenPayload.access_token as string;
  const refreshToken = tokenPayload.refresh_token as string | undefined;
  const meResponse = await fetch("https://api.x.com/2/users/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const mePayload = await meResponse.json().catch(() => ({}));
  if (!meResponse.ok) {
    throw new Error(`X profile lookup failed (${meResponse.status}): ${JSON.stringify(mePayload)}`);
  }

  const expiresIn = Number(tokenPayload.expires_in || 7200);
  return prisma.socialAccount.upsert({
    where: { userId_platform: { userId, platform: "X" } },
    update: {
      handle: mePayload?.data?.username,
      platformUserId: mePayload?.data?.id,
      encryptedAccessToken: encryptSecret(accessToken),
      encryptedRefreshToken: refreshToken ? encryptSecret(refreshToken) : null,
      tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
      scopes: String(tokenPayload.scope || "").split(" ").filter(Boolean),
      connectedAt: new Date(),
      disconnectedAt: null,
      status: "connected",
      metadata: mePayload as never,
    },
    create: {
      userId,
      platform: "X",
      handle: mePayload?.data?.username,
      platformUserId: mePayload?.data?.id,
      encryptedAccessToken: encryptSecret(accessToken),
      encryptedRefreshToken: refreshToken ? encryptSecret(refreshToken) : null,
      tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
      scopes: String(tokenPayload.scope || "").split(" ").filter(Boolean),
      connectedAt: new Date(),
      status: "connected",
      metadata: mePayload as never,
    },
  });
}
