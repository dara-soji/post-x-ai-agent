import { ZodError } from "zod";
import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { trendSchema } from "@/lib/validation/api";
import { getBrandContext, resolveAIProvider } from "@/lib/ai/provider";
import { characterCount } from "@/lib/utils";
import { redactSecrets } from "@/lib/security/secrets";

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = trendSchema.parse(await request.json());
    const brand = await getBrandContext(user.id);
    const provider = await resolveAIProvider(user.id);
    const result = await provider.generateTrendBasedPost(body, brand).catch((error) => {
      if (error instanceof ZodError) {
        const details = error.flatten();
        console.error("AI trend output failed validation", redactSecrets(details));
        return Response.json(
          {
            error: "AI trend output did not match the expected format",
            details,
          },
          { status: 502 },
        );
      }

      throw error;
    });

    if (result instanceof Response) {
      return result;
    }

    const trend = await prisma.trendItem.create({
      data: {
        userId: user.id,
        name: result.trendName,
        source: body.source,
        description: body.description,
        relevanceScore: result.relevanceScore,
        suggestedAngle: result.suggestedAngle,
        riskWarning: result.riskWarning,
        recommendation: result.recommendation,
      },
    });

    const draft = await prisma.draftPost.create({
      data: {
        userId: user.id,
        body: result.draftPost,
        postType: "trend",
        tone: brand.tone.toLowerCase(),
        characterCount: characterCount(result.draftPost),
        confidenceScore: result.relevanceScore,
        reasoningSummary: result.reasoningSummary,
        status: result.recommendation === "POST" ? "NEEDS_REVIEW" : "AI_GENERATED",
      },
    });

    return { trend, draft, result };
  });
}
