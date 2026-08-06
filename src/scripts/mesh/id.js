const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const INDEX = new Map([...ALPHABET].map((c, i) => [c, i]));

const zig = (n) => (n < 0 ? -n * 2 - 1 : n * 2);
const zag = (n) => (n % 2 ? -(n + 1) / 2 : n / 2);

function encode(n) {
  let v = zig(n);
  let out = "";
  do {
    out = ALPHABET[v % 32] + out;
    v = Math.floor(v / 32);
  } while (v > 0);
  return out.length < 2 ? "0" + out : out;
}

function decode(s) {
  let v = 0;
  for (const c of s) {
    const d = INDEX.get(c);
    if (d === undefined) return null;
    v = v * 32 + d;
  }
  return zag(v);
}

export function cellId(cx, cy) {
  return `${encode(cx)}-${encode(cy)}`;
}

export function idToCell(id) {
  const match = /^([0-9A-Z]+)-([0-9A-Z]+)$/.exec(
    String(id).trim().toUpperCase(),
  );
  if (!match) return null;
  const cx = decode(match[1]);
  const cy = decode(match[2]);
  if (cx === null || cy === null) return null;
  return { cx, cy };
}

export function hash(cx, cy, salt = 0) {
  let h = (Math.imul(cx | 0, 0x27d4eb2d) ^ Math.imul(cy | 0, 0x165667b1)) >>> 0;
  h = (h ^ Math.imul(salt | 0, 0x9e3779b1)) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function rand(cx, cy, salt) {
  return hash(cx, cy, salt) / 4294967296;
}
