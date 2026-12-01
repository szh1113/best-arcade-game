// VEXLUME — seeded random numbers (mulberry32).
// The same ?seed= gives the same spawns, so a screenshot scene can be replayed.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const rand = createRandom(seed);
  return {
    next: rand,
    range: (min, max) => min + rand() * (max - min),
    int: (min, max) => Math.floor(min + rand() * (max - min + 1)),
    pick: (arr) => arr[Math.floor(rand() * arr.length)],
    chance: (p) => rand() < p,
  };
}

// Read ?seed= from the page URL; fall back to a time-based seed.
export function seedFromUrl() {
  try {
    const s = new URLSearchParams(window.location.search).get('seed');
    if (s !== null && s !== '') {
      const n = Number(s);
      if (Number.isFinite(n)) return n | 0;
      let h = 0;
      for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
      return h;
    }
  } catch {
    // fall through to the time seed
  }
  return (Date.now() % 2147483647) | 0;
}
