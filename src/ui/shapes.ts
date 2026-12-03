/**
 * People and groups are drawn as "cookies": circles with soft scallops. The
 * number and depth of the scallops come from the id, so everyone keeps the
 * same shape everywhere.
 */
export const cookiePath = (lobes: number, depth: number) => {
  let path = '';
  for (let i = 0; i <= 144; i++) {
    const a = (i / 144) * Math.PI * 2;
    const r = 50 - depth + depth * Math.cos(lobes * a);
    const x = 50 + r * Math.cos(a - Math.PI / 2);
    const y = 50 + r * Math.sin(a - Math.PI / 2);
    path += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return `${path}Z`;
};

const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};

const cache = new Map<string, string>();

/** A stable cookie for an id: 4 to 12 scallops, 3 to 7 deep. */
export const shapeFor = (id: string) => {
  const cached = cache.get(id);
  if (cached) {return cached;}
  const h = hash(id || 'x');
  const path = cookiePath(4 + (h % 9), 3 + ((h >> 4) % 5));
  cache.set(id, path);
  return path;
};

export const groupShape = (type?: string | null) =>
  cookiePath((type ?? '').toLowerCase() === 'trip' ? 8 : 6, 5);
