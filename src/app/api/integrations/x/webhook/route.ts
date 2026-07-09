import { createCrcResponseToken, verifyXWebhookSignature } from "@/lib/x/webhook";

export const dynamic = "force-dynamic";

function getWebhookSecret() {
  return process.env.X_CONSUMER_SECRET || process.env.X_API_SECRET;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const crcToken = url.searchParams.get("crc_token");
  const secret = getWebhookSecret();

  if (!crcToken) {
    return Response.json({ error: "Missing crc_token" }, { status: 400 });
  }

  if (!secret) {
    return Response.json({ error: "Missing X_CONSUMER_SECRET" }, { status: 500 });
  }

  return Response.json({ response_token: createCrcResponseToken(crcToken, secret) });
}

export async function POST(request: Request) {
  const secret = getWebhookSecret();
  if (!secret) {
    return Response.json({ error: "Missing X_CONSUMER_SECRET" }, { status: 500 });
  }

  const payload = await request.text();
  const signature = request.headers.get("x-twitter-webhooks-signature");
  if (!verifyXWebhookSignature(payload, signature, secret)) {
    return Response.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  const event = JSON.parse(payload);
  console.log("X webhook event", JSON.stringify(event));
  return Response.json({ ok: true });
}
