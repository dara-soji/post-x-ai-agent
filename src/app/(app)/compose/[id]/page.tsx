import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/current-user";
import { getComposition } from "@/lib/compositions/service";
import { PageHeader } from "@/components/app/page-header";
import { ButtonLink } from "@/components/ui/button";
import { CompositionEditor } from "@/components/compositions/composition-editor";

type PageParams = { params: Promise<{ id: string }> };

export default async function ComposePage({ params }: PageParams) {
  const user = await requireUser();
  const { id } = await params;
  const data = await getComposition(user.id, id).catch(() => null);
  if (!data) notFound();

  return (
    <>
      <PageHeader
        title={`Compose: ${data.composition.contentInput.title}`}
        description="Shape the generated ideas into standalone posts or select an ordered group and save it as a thread. Changes auto-save."
        actions={<><ButtonLink href="/inbox">Back to inbox</ButtonLink><ButtonLink href="/drafts">Open drafts</ButtonLink></>}
      />
      <CompositionEditor
        key={`${data.composition.id}:${data.composition.blocks.map((block) => (
          `${block.id}:${block.updatedAt.toISOString()}:${block.currentDraftId || ""}:${block.currentDraft?.status || ""}`
        )).join(",")}`}
        compositionId={data.composition.id}
        contentInputId={data.composition.contentInputId}
        version={data.composition.version}
        initialBlocks={data.composition.blocks}
        versions={data.versions}
      />
    </>
  );
}
