import { requireApiUser } from "@/lib/auth/current-user";
import { absoluteUrl } from "@/lib/utils";

export async function GET() {
  const user = await requireApiUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const callback = process.env.X_CALLBACK_URL || absoluteUrl("/api/integrations/x/callback");
  const scopes = process.env.X_OAUTH_SCOPES || "tweet.read tweet.write users.read";
  const clientId = process.env.X_CLIENT_ID || "";

  return Response.json({
    oauth: {
      clientIdSet: Boolean(clientId),
      clientIdPrefix: clientId.slice(0, 8),
      redirectUri: callback,
      scopes: scopes.split(/\s+/).filter(Boolean),
      appTypeShouldBe: "Web App, Automated App or Bot",
      callbackMustExactlyMatch: callback,
    },
    webhook: {
      url: process.env.X_WEBHOOK_URL || null,
      consumerSecretSet: Boolean(process.env.X_CONSUMER_SECRET),
    },
  });
}
