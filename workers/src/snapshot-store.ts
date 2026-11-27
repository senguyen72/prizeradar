import type { Snapshot } from "./types";

/**
 * Durable Object holding the PrizeRadar snapshot.
 * Single instance ("prizeradar-snapshot"), SQLite-backed via ctx.storage.
 */
export class SnapshotStore {
  private snapshot: Snapshot | null = null;
  private loaded = false;

  constructor(private ctx: DurableObjectState) {}

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.snapshot = (await this.ctx.storage.get<Snapshot>("snapshot")) ?? null;
    this.loaded = true;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/snapshot") {
      return new Response("not found", { status: 404 });
    }
    if (request.method === "PUT") {
      const snap = (await request.json()) as Snapshot;
      this.snapshot = snap;
      this.loaded = true;
      await this.ctx.storage.put("snapshot", snap);
      return Response.json({ ok: true });
    }
    if (request.method === "GET") {
      await this.ensureLoaded();
      if (!this.snapshot) return new Response("null", { status: 404 });
      return Response.json(this.snapshot);
    }
    return new Response("method not allowed", { status: 405 });
  }
}
