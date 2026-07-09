import { generateSchema } from "@/lib/validation/api";
import { withApiUser } from "@/lib/http";
import { generateThreadDraft } from "@/lib/api/content";

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = generateSchema.parse(await request.json());
    return generateThreadDraft(user.id, body.contentInputId);
  });
}
