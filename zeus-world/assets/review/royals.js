// The names on the statues of the Kings and Queens' island (ZW-089). The owner types them; rank 1 is the greatest.
// Up to ten. Kept by the browser, so they are still there after a reload; the control room sends them to the picture in OBS, which
// keeps its own copy. A name is shown exactly as typed, trimmed, at most 28 characters (what a plaque can hold and still be read).
//   royals.list() -> ['Name of rank 1', '', 'Name of rank 3', ...] (ten places, '' for an empty one)     royals.set(list)     royals.on(fn)
const KEY = 'zeus-royals', MAX = 10, LEN = 28, heard = [];
export const clean = (list) => { const out = Array.from({ length: MAX }, () => ''); if (Array.isArray(list)) list.slice(0, MAX).forEach((n, i) => { out[i] = String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, LEN); }); return out; };
let now = (() => { try { return clean(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return clean([]); } })();
export const royals = { MAX, LEN, list: () => [...now], named: () => now.map((name, i) => ({ rank: i + 1, name })).filter((r) => r.name),
  set(list) { const next = clean(list); if (next.join('\n') === now.join('\n')) return false; now = next; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* private window */ } for (const f of heard) f(royals.list()); return true; },
  on(fn) { heard.push(fn); } };
