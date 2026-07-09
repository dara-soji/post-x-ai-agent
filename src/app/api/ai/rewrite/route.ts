import { rewriteSchema } from "@/lib/validation/api";
import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { getBrandContext, resolveAIProvider } from "@/lib/ai/provider";
import { characterCount } from "@/lib/utils";

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = rewriteSchema.parse(await request.json());
    const draft = await prisma.draftPost.findFirstOrThrow({
      where: { id: body.draftPostId, userId: user.id },
    });
    const brand = await getBrandContext(user.id);
    const provider = await resolveAIProvider(user.id);
    const result = await provider.rewriteDraft(draft.body, body.instruction, brand);
    const updated = await prisma.draftPost.update({
      where: { id: draft.id },
      data: {
        body: result.body,
        characterCount: result.characterCount || characterCount(result.body),
        reasoningSummary: result.reasoningSummary,
        status: "EDITED",
      },
    });
    return { draft: updated, result };
  });
}
