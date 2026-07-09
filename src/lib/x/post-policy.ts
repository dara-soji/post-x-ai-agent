import { characterCount } from "@/lib/utils";

const defaultMaxPostCharacters = 280;

export function getMaxPostCharacters() {
  const configured = Number(process.env.X_MAX_POST_CHARS || defaultMaxPostCharacters);
  return Number.isFinite(configured) && configured > 0 ? configured : defaultMaxPostCharacters;
}

export function assertPublishablePostText(text: string) {
  const count = characterCount(text);
  const max = getMaxPostCharacters();

  if (count > max) {
    throw new Error(
      `Draft is ${count} characters. Shorten it to ${max} characters or turn it into a thread before publishing to X.`,
    );
  }
}
