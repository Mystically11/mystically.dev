export type Token = {
  text: string;
  start: number;
  end?: number;
};

export type Line = {
  start: number;
  end?: number;
  text: string;
  tokens: Token[];
};

export type Lyrics = {
  synced: boolean;
  words: boolean;
  lines: Line[];
};

const TIME = /\[(\d+):(\d+(?:[.:]\d+)?)\]/g;
const WORD = /<(\d+):(\d+(?:[.:]\d+)?)>/g;

function seconds(min: string, rest: string) {
  return Number(min) * 60 + Number(rest.replace(":", "."));
}

function tokenize(body: string, start: number): Token[] {
  WORD.lastIndex = 0;
  const marks: { at: number; index: number }[] = [];
  let match: RegExpExecArray | null;
  while ((match = WORD.exec(body))) {
    marks.push({ at: seconds(match[1], match[2]), index: match.index });
  }

  if (!marks.length) {
    const text = body.trim();
    return text ? [{ text, start }] : [];
  }

  const tokens: Token[] = [];
  const lead = body.slice(0, marks[0].index);
  if (lead.trim()) tokens.push({ text: lead, start, end: marks[0].at });

  marks.forEach((mark, i) => {
    const from = body.indexOf(">", mark.index) + 1;
    const to = marks[i + 1]?.index ?? body.length;
    const text = body.slice(from, to);
    if (!text) return;
    tokens.push({ text, start: mark.at, end: marks[i + 1]?.at });
  });

  return tokens;
}

export function parseLrc(source: string): Lyrics {
  const lines: Line[] = [];

  for (const raw of source.split(/\r?\n/)) {
    TIME.lastIndex = 0;
    const stamps: number[] = [];
    let match: RegExpExecArray | null;
    let cursor = 0;
    while ((match = TIME.exec(raw)) && match.index === cursor) {
      stamps.push(seconds(match[1], match[2]));
      cursor = TIME.lastIndex;
    }
    if (!stamps.length) continue;

    const body = raw.slice(cursor);
    for (const start of stamps) {
      const tokens = tokenize(body, start);
      const text = tokens
        .map((t) => t.text)
        .join("")
        .trim();
      if (!text) continue;
      lines.push({ start, text, tokens });
    }
  }

  return finish(lines);
}

export function parseJson(source: string): Lyrics {
  const data = JSON.parse(source);
  const raw = Array.isArray(data) ? data : data.lines;
  if (!Array.isArray(raw)) throw new Error("no lines");

  const num = (value: unknown) =>
    value === undefined || value === null ? undefined : Number(value);

  const lines: Line[] = raw.map((line: any) => {
    const tokens: Token[] = (line.tokens ?? []).map((token: any) => ({
      text: String(token.text ?? token.t ?? ""),
      start: num(token.start ?? token.s) ?? 0,
      end: num(token.end ?? token.e),
    }));
    const start = num(line.start ?? line.s) ?? tokens[0]?.start ?? 0;
    const text = String(
      line.text ?? line.t ?? tokens.map((t) => t.text).join(""),
    ).trim();
    return {
      start,
      end: num(line.end ?? line.e),
      text,
      tokens: tokens.length ? tokens : text ? [{ text, start }] : [],
    };
  });

  return finish(lines.filter((line) => line.text));
}

export function parsePlain(source: string): Lyrics {
  const lines = source
    .split(/\r?\n/)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((text) => ({ start: 0, text, tokens: [{ text, start: 0 }] }));

  return { synced: false, words: false, lines };
}

export function parse(source: string): Lyrics {
  const head = source.trimStart()[0];
  if (head === "{" || head === "[") {
    try {
      return parseJson(source);
    } catch {}
  }
  const lrc = parseLrc(source);
  return lrc.lines.length ? lrc : parsePlain(source);
}

function finish(lines: Line[]): Lyrics {
  lines.sort((a, b) => a.start - b.start);

  lines.forEach((line, i) => {
    if (line.end === undefined) line.end = lines[i + 1]?.start;
    line.tokens.forEach((token, j) => {
      if (token.end === undefined) {
        token.end = line.tokens[j + 1]?.start ?? line.end;
      }
    });
  });

  return {
    synced: lines.length > 0,
    words: lines.some((line) => line.tokens.length > 1),
    lines,
  };
}

export function activeLine(lyrics: Lyrics, time: number) {
  const { lines } = lyrics;
  let lo = 0;
  let hi = lines.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].start <= time) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (found >= 0) {
    const line = lines[found];
    if (line.end !== undefined && time >= line.end) return -1;
  }
  return found;
}
