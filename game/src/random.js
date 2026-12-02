// A tiny seeded random source (mulberry32) so a ?seed= run always plays the same
// garden: the screenshot scenes and the live game share it, never Math.random.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from `list` with the seeded source. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}
