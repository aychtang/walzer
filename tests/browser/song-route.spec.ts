import { test, expect, type Page } from "@playwright/test";
import { open } from "./helpers.ts";

async function waitCompiled(page: Page) {
  await expect(page.locator("#compile-state")).toHaveAttribute(
    "data-state",
    "ok",
  );
}

test("deeplinks compositions via ?song=, modal links, and browser Back/Forward", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // Direct composition URL.
  await page.goto("./?song=melange-neon");
  await waitCompiled(page);
  await expect(page.locator("#filename")).toHaveText("melange-neon.music.js");
  await expect(page.locator("#library-title")).toHaveText("Melange (Neon)");
  await expect(page).toHaveTitle("Melange (Neon) — Walzer");
  await expect(page.locator("#dirty")).toBeHidden();

  // Song family slug resolves to its first version.
  await page.goto("./?song=dahoam");
  await waitCompiled(page);
  await expect(page.locator("#filename")).toHaveText("dahoam-fable.music.js");
  await expect(page.locator("#library-title")).toHaveText("Dahoam (Fable)");

  // Unknown song falls back cleanly to the default composition.
  await page.goto("./?song=does-not-exist");
  await waitCompiled(page);
  await expect(page.locator("#filename")).toHaveText("kanal-fable.music.js");

  // Clean homepage keeps URL empty; modal links update URL and browser history.
  await open(page);
  expect(new URL(page.url()).search).toBe("");

  await page.locator("#open-library").click();
  const neon = page.locator('[data-example="melange-neon"]');
  await expect(neon).toHaveAttribute("href", "?song=melange-neon");
  await neon.click();
  await waitCompiled(page);
  expect(new URL(page.url()).search).toBe("?song=melange-neon");

  await page.locator("#open-library").click();
  await page.locator('[data-example="dahoam-astra"]').click();
  await waitCompiled(page);
  expect(new URL(page.url()).search).toBe("?song=dahoam-astra");

  // Browser Back and Forward navigate between selected compositions.
  await page.goBack();
  await waitCompiled(page);
  await expect(page.locator("#filename")).toHaveText("melange-neon.music.js");

  await page.goBack();
  await waitCompiled(page);
  await expect(page.locator("#filename")).toHaveText("kanal-fable.music.js");

  await page.goForward();
  await waitCompiled(page);
  await expect(page.locator("#filename")).toHaveText("melange-neon.music.js");

  expect(errors).toEqual([]);
});
