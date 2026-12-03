/**
 * The same sums the server does, so the screen can show each share before
 * saving. All amounts are in paise.
 */
export type Method = 'equal' | 'exact' | 'percent' | 'shares' | 'adjust';

/** How a split reads in a sentence: "split equally". */
export const HOW_NAME: Record<Method, string> = {
  equal: 'equally',
  exact: 'by exact amounts',
  percent: 'by percentage',
  shares: 'by shares',
  adjust: 'equally, with extras',
};

export const toPaise = (text: string | number | undefined) =>
  Math.round((parseFloat(String(text ?? '').replace(/,/g, '')) || 0) * 100);

/** Splits a total by weight; leftover paise go to the first people listed. */
export const distribute = (total: number, weights: number[]) => {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) {return weights.map(() => 0);}
  const out = weights.map(w => Math.floor((total * w) / sum));
  let left = total - out.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % weights.length) {
    if (weights[i] > 0) {
      out[i] += 1;
      left -= 1;
    }
  }
  return out;
};

export interface Calc {
  /** Each person's share in paise, by id. */
  shares: Record<string, number>;
  /** Whether the inputs add up (exact amounts, 100 percent, and so on). */
  adds: boolean;
  /** A short line about the split: "₹300 each", "₹20 left to assign". */
  msg: string;
}

export const calc = (
  method: Method,
  total: number,
  ids: string[],
  values: Record<string, string>,
  included: Record<string, boolean>,
  fmt: (paise: number) => string,
): Calc => {
  const shares: Record<string, number> = Object.fromEntries(
    ids.map(id => [id, 0]),
  );
  const put = (list: string[], parts: number[]) =>
    list.forEach((id, i) => (shares[id] = parts[i]));
  switch (method) {
    case 'equal': {
      const on = ids.filter(id => included[id] !== false);
      put(
        on,
        distribute(
          total,
          on.map(() => 1),
        ),
      );
      return {
        shares,
        adds: on.length > 0,
        msg: on.length
          ? `${fmt(total / on.length)} each`
          : 'Pick at least one person',
      };
    }
    case 'shares': {
      const w = ids.map(id => Number(values[id] ?? 1) || 0);
      const n = w.reduce((a, b) => a + b, 0);
      put(ids, distribute(total, w));
      return {
        shares,
        adds: n > 0,
        msg: n
          ? `${n} ${n === 1 ? 'share' : 'shares'}, ${fmt(total / n)} a share`
          : 'Add at least one share',
      };
    }
    case 'exact': {
      put(
        ids,
        ids.map(id => toPaise(values[id])),
      );
      const left = total - ids.reduce((a, id) => a + shares[id], 0);
      return {
        shares,
        adds: left === 0,
        msg:
          left === 0
            ? 'Adds up'
            : left > 0
            ? `${fmt(left)} left to assign`
            : `${fmt(-left)} too much`,
      };
    }
    case 'percent': {
      const pc = ids.map(id =>
        Math.round((parseFloat(values[id] ?? '') || 0) * 100),
      );
      const left = 10000 - pc.reduce((a, b) => a + b, 0);
      put(
        ids,
        left === 0
          ? distribute(total, pc)
          : pc.map(x => Math.round((total * x) / 10000)),
      );
      return {
        shares,
        adds: left === 0,
        msg:
          left === 0
            ? 'Adds up to 100%'
            : `${Math.abs(left) / 100}% ${
                left > 0 ? 'left to assign' : 'too much'
              }`,
      };
    }
    case 'adjust': {
      const extra = ids.map(id => toPaise(values[id]));
      const base = total - extra.reduce((a, b) => a + b, 0);
      const even = distribute(
        Math.max(0, base),
        ids.map(() => 1),
      );
      put(
        ids,
        ids.map((_, i) => even[i] + extra[i]),
      );
      return {
        shares,
        adds: base >= 0,
        msg:
          base >= 0
            ? `${fmt(base / ids.length)} each, plus extras`
            : 'Extras are more than the total',
      };
    }
  }
};

/** Starting values when switching method, so the numbers already add up. */
export const startValues = (
  method: Method,
  total: number,
  ids: string[],
): Record<string, string> => {
  if (method === 'exact')
    {return Object.fromEntries(
      distribute(
        total,
        ids.map(() => 1),
      ).map((p, i) => [ids[i], String(p / 100)]),
    );}
  if (method === 'percent')
    {return Object.fromEntries(
      distribute(
        10000,
        ids.map(() => 1),
      ).map((p, i) => [ids[i], String(p / 100)]),
    );}
  if (method === 'shares') {return Object.fromEntries(ids.map(id => [id, '1']));}
  return {};
};

/** Typing on the keypad: digits, one point, two decimals, no leading zeros. */
export const typeKey = (amount: string, key: string) => {
  if (key === 'del') {return amount.slice(0, -1);}
  if (key === '.') {return amount.includes('.') ? amount : (amount || '0') + '.';}
  const [whole, dec] = amount.split('.');
  if (dec !== undefined && dec.length >= 2) {return amount;}
  if (dec === undefined && whole.length >= 8) {return amount;}
  if (amount === '0') {return key;}
  return amount + key;
};
