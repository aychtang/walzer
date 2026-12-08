import type { Example } from "./examples.ts";

/** Maps bundled compositions to and from the `?song=` URL query parameter. */
export class SongRoute {
  constructor(
    private readonly examples: readonly Pick<Example, "id" | "song">[],
  ) {}

  /** Resolves `?song=` from a query string (exact id first, then song family). */
  read(search = window.location.search): string | undefined {
    const key = new URLSearchParams(search).get("song")?.trim().toLowerCase();
    if (!key) return undefined;
    return (
      this.examples.find((e) => e.id.toLowerCase() === key)?.id ??
      this.examples.find((e) => e.song.toLowerCase() === key)?.id
    );
  }

  /** Formats the canonical URL for a composition id. */
  format(id: string, base?: string): string {
    if (!base) return `?song=${encodeURIComponent(id)}`;
    const url = new URL(base);
    url.searchParams.set("song", id);
    return `${url.pathname}${url.search}${url.hash}`;
  }

  /** Updates the browser URL and history to match the selected composition. */
  navigate(id: string): void {
    if (!this.examples.some((e) => e.id === id)) return;
    const next = this.format(id, window.location.href);
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next === current) return;
    const active = this.read() ?? this.examples[0]?.id;
    const method = id === active ? "replaceState" : "pushState";
    try {
      window.history[method](null, "", next);
    } catch {
      // Ignore History API throttling or opaque-origin restrictions.
    }
  }

  /** Subscribes to browser Back/Forward navigation. */
  watch(onChange: (id: string) => void): () => void {
    const onPop = () => {
      const id = this.read() ?? this.examples[0]?.id;
      if (id) onChange(id);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }
}
