import { expect, test } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { Client } from "pg";

loadEnvConfig(process.cwd());

async function cleanupInput(inputId: string) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('DELETE FROM "DraftPost" WHERE "contentInputId" = $1', [inputId]);
    await client.query('DELETE FROM "ContentInput" WHERE "id" = $1', [inputId]);
  } finally {
    await client.end();
  }
}

test("creates a campaign schedule and exposes it in the inbox selector", async ({ page }) => {
  const name = `Campaign e2e ${Date.now()}`;
  let campaignId: string | null = null;
  const start = new Date();
  start.setDate(start.getDate() + 1);
  const end = new Date(start);
  end.setDate(end.getDate() + 13);
  const dateValue = (date: Date) => date.toISOString().slice(0, 10);

  try {
    await page.goto("/sign-in");
    await page.getByPlaceholder("you@example.com").fill("demo@postpilot.local");
    await page.locator('input[name="password"]').fill("postpilot");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto("/campaigns/new");
    await page.getByLabel("Campaign name").fill(name);
    await page.getByLabel("Purpose").fill("Exercise campaign cadence and inbox association.");
    await page.getByLabel("Start date").fill(dateValue(start));
    await page.getByLabel("End date").fill(dateValue(end));
    await page.getByRole("button", { name: "Create campaign" }).click();

    await expect(page).not.toHaveURL(/\/campaigns\/new$/);
    campaignId = new URL(page.url()).pathname.split("/").at(-1) || null;
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByText("Drop draft here").first()).toBeVisible();

    await page.goto("/inbox/new");
    await expect(page.getByLabel("Campaign")).toContainText("No campaign");
    await expect(page.getByLabel("Campaign")).toContainText(`${name} (draft)`);
  } finally {
    if (campaignId) await page.request.delete(`/api/campaigns/${campaignId}`);
  }
});

test("composes long input into editable posts and saves a real thread draft", async ({ page }) => {
  let inputId: string | null = null;
  await page.goto("/sign-in");
  await page.getByPlaceholder("you@example.com").fill("demo@postpilot.local");
  await page.locator('input[name="password"]').fill("postpilot");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  try {
    const inputResponse = await page.request.post("/api/content-inputs", {
      data: {
        title: `Composition e2e ${Date.now()}`,
        description: "A long source with several distinct ideas.",
        rawText: "Clear positioning matters more than clever copy. ".repeat(18),
        sourceType: "LONG_NOTE",
        tags: ["e2e"],
        campaignId: null,
        contentPillar: "Education",
      },
    });
    expect(inputResponse.ok()).toBe(true);
    const inputResult = await inputResponse.json();
    inputId = inputResult.input.id;

    const generation = await page.request.post("/api/ai/generate", {
      data: { contentInputId: inputId, requestedPostCount: 4 },
    });
    expect(generation.ok()).toBe(true);
    const generated = await generation.json();
    const composition = generated.composition;
    expect(composition.blocks).toHaveLength(4);

    const split = await page.request.post(`/api/compositions/${composition.id}/transform`, {
      data: { action: "split", blockId: composition.blocks[0].id, mode: "cursor", offset: 20 },
    });
    expect(split.ok()).toBe(true);
    const afterSplit = await page.request.get(`/api/compositions/${composition.id}`);
    const splitResult = await afterSplit.json();
    expect(splitResult.composition.blocks).toHaveLength(5);

    const merge = await page.request.post(`/api/compositions/${composition.id}/transform`, {
      data: {
        action: "merge",
        blockIds: splitResult.composition.blocks.slice(0, 2).map((block: { id: string }) => block.id),
      },
    });
    expect(merge.ok()).toBe(true);

    await page.goto(`/compose/${composition.id}`);
    await expect(page.getByRole("heading", { name: `Compose: ${inputResult.input.title}` })).toBeVisible();
    await page.getByLabel("Post 1", { exact: true }).check();
    await page.getByLabel("Post 2", { exact: true }).check();
    await page.getByRole("button", { name: "Save selected as thread" }).click();
    await expect(page).toHaveURL(/\/drafts\/[^/]+$/);
    await expect(page.getByText("Thread parts")).toBeVisible();
    await expect(page.getByText("Each part publishes as a reply to the previous post.")).toBeVisible();
  } finally {
    if (inputId) await cleanupInput(inputId);
  }
});
