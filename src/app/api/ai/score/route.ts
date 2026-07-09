import { scoreSchema } from "@/lib/validation/api";
import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { getBrandContext, resolveAIProvider } from "@/lib/ai/provider";

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = scoreSchema.parse(await request.json());
    const draft = await prisma.draftPost.findFirstOrThrow({
      where: { id: body.draftPostId, userId: user.id },
    });
    const brand = await getBrandContext(user.id);
    const provider = await resolveAIProvider(user.id);
    const result = await provider.scorePostQuality(draft.body, brand);
    const score = await prisma.postQualityScore.create({
      data: {
        userId: user.id,
        draftPostId: draft.id,
        score: result.score,
        summary: result.summary,
        suggestions: result.suggestions,
        risks: result.risks,
      },
    });
    return { score };
  });
}
