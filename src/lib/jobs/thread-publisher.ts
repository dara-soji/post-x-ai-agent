export type ThreadPartInput = { position: number; body: string };
export type PublishedThreadPart = {
  position: number;
  body: string;
  xPostId: string;
  postedUrl: string;
};

export async function publishThreadParts({
  parts,
  publishedParts,
  createPost,
  recordPublished,
}: {
  parts: ThreadPartInput[];
  publishedParts: PublishedThreadPart[];
  createPost: (body: string, replyToPostId?: string) => Promise<{ id: string; url: string; text: string }>;
  recordPublished: (part: PublishedThreadPart) => Promise<void>;
}) {
  const ordered = [...parts].sort((a, b) => a.position - b.position);
  const published = new Map(publishedParts.map((part) => [part.position, part]));
  let replyToPostId: string | undefined;
  let root: PublishedThreadPart | undefined;

  for (const part of ordered) {
    const existing = published.get(part.position);
    if (existing) {
      if (!root) root = existing;
      replyToPostId = existing.xPostId;
      continue;
    }
    const created = await createPost(part.body, replyToPostId);
    const saved = {
      position: part.position,
      body: part.body,
      xPostId: created.id,
      postedUrl: created.url,
    };
    await recordPublished(saved);
    if (!root) root = saved;
    replyToPostId = created.id;
  }

  if (!root) throw new Error("A thread requires at least one publishable part.");
  return root;
}
