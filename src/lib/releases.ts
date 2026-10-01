import { existsSync } from "node:fs";

if (!process.env.FORGEJO_TOKEN && existsSync(".env")) process.loadEnvFile();

const {
  FORGEJO_TOKEN,
  FORGEJO_API_BASE = "https://forge.mystically.dev/api/v1",
  FORGEJO_REPO = "mystically/mystically.dev",
} = process.env;

export type Release = {
  version: string;
  date: string;
  changes: string[];
};

type ForgejoRelease = {
  tag_name: string;
  body: string;
  draft: boolean;
  published_at: string;
};

const PAGE_SIZE = 50;

const parseNotes = (body: string) => {
  const lines = body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const bullets = lines
    .filter((line) => /^[-*+]\s+/.test(line))
    .map((line) => line.replace(/^[-*+]\s+/, ""));
  return bullets.length ? bullets : lines.filter((line) => !line.startsWith("#"));
};

export async function getReleases(): Promise<Release[]> {
  if (!FORGEJO_TOKEN) return [];

  const releases: ForgejoRelease[] = [];
  try {
    for (let page = 1; ; page++) {
      const res = await fetch(
        `${FORGEJO_API_BASE}/repos/${FORGEJO_REPO}/releases?page=${page}&limit=${PAGE_SIZE}`,
        { headers: { Authorization: `token ${FORGEJO_TOKEN}` } },
      );
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const batch: ForgejoRelease[] = await res.json();
      releases.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }
  } catch (err) {
    console.warn(`Could not fetch releases: ${err}`);
    return [];
  }

  return releases
    .filter((r) => !r.draft && r.body.trim())
    .map((r) => ({
      version: r.tag_name.replace(/^v/, ""),
      date: r.published_at.slice(0, 10),
      changes: parseNotes(r.body),
    }));
}
