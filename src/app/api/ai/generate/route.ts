import { generateSchema } from "@/lib/validation/api";
import { withApiUser } from "@/lib/http";
import { generateComposition } from "@/lib/compositions/service";

export async function POST(request: Request) {
  return withApiUser(async (user) => {
    const body = generateSchema.parse(await request.json());
    const composition = await generateComposition(user.id, body.contentInputId, body.requestedPostCount);
    return { composition };
  });
}
