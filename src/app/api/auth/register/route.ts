import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const body = registerSchema.parse(await request.json());
  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      email: body.email,
      name: body.name,
      passwordHash: await hashPassword(body.password),
      brandProfile: {
        create: {
          brandName: body.name,
          targetAudience: "Creators and builders",
          mainNiche: "creator business",
          contentPillars: ["Education", "Story", "Community"],
        },
      },
      aiProviderConfigs: {
        create: {
          providerMode: "MOCK",
          label: "Mock provider",
          isDefault: true,
          status: "connected",
        },
      },
    },
    select: { id: true, email: true, name: true },
  });

  return NextResponse.json({ user });
}
