import type { APIRoute } from "astro";
import { parse, parsePlain, type Lyrics } from "../../lib/lyrics";

export const prerender = false;

const BASE = "https://lrclib.net/api";
const AGENT = "arrangement-emitter-3000 (https://mystically.dev)";

type Hit = {
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
};

async function call(path: string, params: URLSearchParams) {
  const response = await fetch(`${BASE}/${path}?${params}`, {
    headers: { "User-Agent": AGENT },
  });
  if (!response.ok) return null;
  return response.json();
}

function best(record: Hit | null): Lyrics | null {
  if (!record) return null;
  if (record.syncedLyrics) return parse(record.syncedLyrics);
  if (record.plainLyrics) return parsePlain(record.plainLyrics);
  return null;
}

export const GET: APIRoute = async ({ url }) => {
  const track = url.searchParams.get("track")?.trim();
  const artist = url.searchParams.get("artist")?.trim();
  const album = url.searchParams.get("album")?.trim();
  const duration = url.searchParams.get("duration");

  if (!track) {
    return Response.json({ error: "track required" }, { status: 400 });
  }

  const exact = new URLSearchParams({
    track_name: track,
    artist_name: artist ?? "",
  });
  if (album) exact.set("album_name", album);
  if (duration) exact.set("duration", String(Math.round(Number(duration))));

  let lyrics = artist ? best(await call("get", exact)) : null;

  if (!lyrics) {
    const query = new URLSearchParams({ track_name: track });
    if (artist) query.set("artist_name", artist);
    const results = await call("search", query);
    if (Array.isArray(results)) {
      for (const record of results) {
        const candidate = best(record);
        if (!candidate) continue;
        lyrics = candidate;
        if (candidate.synced) break;
      }
    }
  }

  if (!lyrics) return Response.json({ error: "not found" }, { status: 404 });

  return new Response(JSON.stringify(lyrics), {
    headers: {
      "content-type": "application/json",
      "cache-control": "public, max-age=86400",
    },
  });
};
