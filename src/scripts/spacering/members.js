import { CONFIG } from "./config.js";

// { id, name, website, niche, avatar, socials: [{ name, url }] }
export async function fetchMembers() {
  const res = await fetch(CONFIG.endpoint, { mode: "cors" });
  if (!res.ok) throw new Error(`get_members → HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("expected an array of members");
  return data.map((m) => ({ ...m, avatar: resolveAvatar(m.avatar) }));

  // const mapped = data.map((m) => ({ ...m, avatar: resolveAvatar(m.avatar) }));
  // return Array.from({ length: 10 }, () => mapped).flat();
}

function resolveAvatar(url) {
  if (!url) return url;
  const clean = url.trim();
  if (!CONFIG.avatar.proxy) return clean;
  const src = clean.replace(/^https?:\/\//, "");
  const size = CONFIG.avatar.size
    ? `&w=${CONFIG.avatar.size}&h=${CONFIG.avatar.size}&fit=cover`
    : "";
  return `https://wsrv.nl/?url=${encodeURIComponent(src)}${size}`;
}
