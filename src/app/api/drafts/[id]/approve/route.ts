import { prisma } from "@/lib/db";
import { withApiUser } from "@/lib/http";
import { syncCampaignSlot } from "@/lib/campaigns/scheduling";
import { assertPublishablePostText } from "@/lib/x/post-policy";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteParams) {
  return withApiUser(async (user) => {
    const { id } = await context.params;
    const ownedDraft = await prisma.draftPost.findFirstOrThrow({
      where: { id, userId: user.id },
      include: { threadParts: { orderBy: { position: "asc" } } },
    });
    if (ownedDraft.postType === "thread") {
      if (ownedDraft.threadParts.length < 2) throw new Error("A thread requires at least two posts.");
      ownedDraft.threadParts.forEach((part) => assertPublishablePostText(part.body));
    } else {
      assertPublishablePostText(ownedDraft.body);
    }
    const draft = await prisma.draftPost.update({
      where: { id: ownedDraft.id },
      data: { status: "APPROVED" },
    });
    const slot = await prisma.campaignSlot.findUnique({ where: { draftPostId: draft.id } });
    if (slot) await syncCampaignSlot(slot.id);
    return { draft };
  });
}
