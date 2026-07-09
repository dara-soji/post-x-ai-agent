import Link from "next/link";
import { requireUser } from "@/lib/auth/current-user";
import { getPosted } from "@/lib/data/lists";
import { formatDateTime } from "@/lib/format/date";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";

export default async function PostedPage() {
  const user = await requireUser();
  const postedPosts = await getPosted(user.id);

  return (
    <>
      <PageHeader
        title="Posted Posts"
        description="Published X posts with stored IDs and URLs for auditability."
      />

      {postedPosts.length ? (
        <div className="grid gap-4">
          {postedPosts.map((post) => (
            <Card key={post.id}>
              <CardBody>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-zinc-950">{formatDateTime(post.postedAt)}</p>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-700">{post.draftPost.body}</p>
                    <p className="mt-2 text-xs text-zinc-500">X post ID: {post.postId}</p>
                  </div>
                  <Link className="text-sm font-medium text-sky-700 hover:underline" href={post.postUrl} target="_blank">
                    View on X
                  </Link>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="Nothing posted yet" description="Published posts will appear here after the scheduler or Post now succeeds." />
      )}
    </>
  );
}
