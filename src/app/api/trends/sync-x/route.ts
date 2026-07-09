import { withApiUser } from "@/lib/http";
import { syncXAccountTrends } from "@/lib/x/trends";

export async function POST() {
  return withApiUser(async (user) => {
    const result = await syncXAccountTrends(user.id);
    return {
      ...result,
      message: result.trends.length
        ? `Imported ${result.trends.length} trend candidate(s) from X.`
        : `No new trend candidates found in ${result.sourceTweets} recent X post(s).`,
    };
  });
}
