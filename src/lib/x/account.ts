import { prisma } from "@/lib/db";
import { decryptSecret, encryptSecret } from "@/lib/security/secrets";
import { XClient } from "@/lib/x/client";

const refreshSkewMs = 60_000;

export async function getXClientForUser(userId: string, options: { forceRefresh?: boolean } = {}) {
  if (process.env.X_MOCK_POSTING === "true") {
    return new XClient({ accessToken: "mock" });
  }

  let account = await prisma.socialAccount.findUnique({
    where: { userId_platform: { userId, platform: "X" } },
  });
  const accessToken = decryptSecret(account?.encryptedAccessToken);
  if (!account || account.status !== "connected" || !accessToken) {
    throw new Error("X account is not connected");
  }

  const refreshToken = decryptSecret(account.encryptedRefreshToken);
  const expiresAt = account.tokenExpiresAt?.getTime() ?? 0;
  const shouldRefresh = options.forceRefresh || expiresAt <= Date.now() + refreshSkewMs;

  if (shouldRefresh) {
    if (!refreshToken) {
      throw new Error("X access token expired and no refresh token is available. Reconnect X with the offline.access scope enabled.");
    }

    account = await refreshXAccountToken(account.userId, refreshToken, account.scopes);
  }

  return new XClient({
    accessToken: decryptSecret(account.encryptedAccessToken) ?? accessToken,
    refreshToken: decryptSecret(account.encryptedRefreshToken),
  });
}

async function refreshXAccountToken(userId: string, refreshToken: string, existingScopes: string[]) {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: process.env.X_CLIENT_ID || "",
  });

  const headers: HeadersInit = {
    "Content-Type": "application/x-www-form-urlencoded",
  };

  if (process.env.X_CLIENT_SECRET) {
    headers.Authorization = `Basic ${Buffer.from(`${process.env.X_CLIENT_ID}:${process.env.X_CLIENT_SECRET}`).toString("base64")}`;
  }

  const response = await fetch("https://api.x.com/2/oauth2/token", {
    method: "POST",
    headers,
    body,
  });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    await prisma.socialAccount.update({
      where: { userId_platform: { userId, platform: "X" } },
      data: {
        status: "disconnected",
        disconnectedAt: new Date(),
        encryptedAccessToken: null,
        encryptedRefreshToken: null,
      },
    });
    throw new Error(`X token refresh failed (${response.status}). Reconnect X and try again.`);
  }

  const accessToken = payload.access_token as string | undefined;
  if (!accessToken) {
    throw new Error(`X token refresh response missing access token: ${JSON.stringify(payload)}`);
  }

  const nextRefreshToken = (payload.refresh_token as string | undefined) || refreshToken;
  const expiresIn = Number(payload.expires_in || 7200);
  const scopes = String(payload.scope || "").split(" ").filter(Boolean);

  return prisma.socialAccount.update({
    where: { userId_platform: { userId, platform: "X" } },
    data: {
      encryptedAccessToken: encryptSecret(accessToken),
      encryptedRefreshToken: encryptSecret(nextRefreshToken),
      tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
      scopes: scopes.length ? scopes : existingScopes,
      status: "connected",
      disconnectedAt: null,
    },
  });
}
