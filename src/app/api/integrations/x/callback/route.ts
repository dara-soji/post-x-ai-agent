import { NextResponse } from "next/server";
import { completeXOAuth } from "@/lib/x/oauth";
import { requireApiUser } from "@/lib/auth/current-user";
import { absoluteUrl } from "@/lib/utils";

export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.redirect(absoluteUrl("/sign-in"));
  await completeXOAuth(user.id, new URL(request.url));
  return NextResponse.redirect(absoluteUrl("/settings/integrations?x=connected"));
}
