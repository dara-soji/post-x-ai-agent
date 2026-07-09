import { startXOAuth } from "@/lib/x/oauth";
import { requireApiUser } from "@/lib/auth/current-user";

export async function GET() {
  const user = await requireApiUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return startXOAuth();
}
