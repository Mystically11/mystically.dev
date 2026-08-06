function toMatcher(match) {
  if (typeof match === "function") return match;
  if (match instanceof RegExp) return (mast) => match.test(mast.id);
  if (Array.isArray(match)) {
    const ids = new Set(match.map((id) => String(id).toUpperCase()));
    return (mast) => ids.has(mast.id);
  }
  const id = String(match).toUpperCase();
  return (mast) => mast.id === id;
}

export function createBroadcaster() {
  const rules = [];
  const visits = new Map();
  let fallback;

  function on(match, payload) {
    rules.push({ match: toMatcher(match), payload });
    return api;
  }

  function setFallback(payload) {
    fallback = payload;
    return api;
  }

  function run(payload, mast, ctx) {
    return typeof payload === "function" ? payload(mast, ctx) : payload;
  }

  function resolve(mast) {
    const count = (visits.get(mast.id) || 0) + 1;
    visits.set(mast.id, count);
    const ctx = { visit: count, first: count === 1 };

    for (const rule of rules) {
      if (!rule.match(mast, ctx)) continue;
      const out = run(rule.payload, mast, ctx);
      if (out === undefined) continue;
      return out;
    }

    return fallback === undefined ? null : run(fallback, mast, ctx);
  }

  const api = { on, fallback: setFallback, resolve, visits };
  return api;
}
