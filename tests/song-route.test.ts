// Song URL routing (src/ui/song-route.ts): resolving, canonical formatting, and idempotence.

import { test } from "node:test";
import assert from "node:assert/strict";
import { SongRoute } from "../src/ui/song-route.ts";

const route = new SongRoute([
  { id: "kanal-fable", song: "kanal" },
  { id: "kanal-neon", song: "kanal" },
  { id: "melange-fable", song: "melange" },
  { id: "melange-neon", song: "melange" },
  { id: "dahoam-astra", song: "dahoam" },
]);

test("SongRoute.read resolves exact ids and song families case-insensitively", () => {
  assert.equal(route.read(""), undefined);
  assert.equal(route.read("?song=melange-neon"), "melange-neon");
  assert.equal(route.read("?song=%20Melange-Neon%20"), "melange-neon");
  assert.equal(route.read("?song=melange"), "melange-fable");
  assert.equal(route.read("?song=DAHOAM"), "dahoam-astra");
  assert.equal(route.read("?song=unknown"), undefined);
  assert.equal(route.read("?song=%20%20"), undefined);
});

test("SongRoute.format builds canonical links, collapses duplicates, and is idempotent", () => {
  const base = "https://example.test/walzer/";

  assert.equal(route.format("melange-neon"), "?song=melange-neon");
  assert.equal(
    route.format("melange-neon", base),
    "/walzer/?song=melange-neon",
  );

  // Unrelated query params and hash survive; duplicate song params collapse.
  const messy =
    "https://example.test/walzer/?utm_source=docs&song=melange&song=kanal-fable#panel=1";
  const resolved = route.read(new URL(messy).search)!;
  assert.equal(
    route.format(resolved, messy),
    "/walzer/?utm_source=docs&song=melange-fable#panel=1",
  );

  // Idempotence: format(read(format(id))) === format(id).
  for (const id of ["kanal-fable", "melange-neon", "dahoam-astra"]) {
    const once = route.format(id, base);
    const parsed = route.read(new URL(once, base).search)!;
    assert.equal(route.format(parsed, base), once);
  }
});
