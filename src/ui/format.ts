/** ₹ with Indian digit grouping (1,23,456). Paise only when there are any. */
export const rupees = (amount: number, {sign = false} = {}) => {
  const paise = Math.round(Math.abs(amount) * 100);
  const whole = Math.floor(paise / 100).toString();
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const grouped = rest ? `${rest},${last3}` : last3;
  const cents = paise % 100 ? `.${String(paise % 100).padStart(2, '0')}` : '';
  const prefix = sign ? (amount > 0 ? '+' : amount < 0 ? '−' : '') : '';
  return `${prefix}₹${grouped}${cents}`;
};

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map(part => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/**
 * Reads a date the way the server may send it: ISO ("2026-12-03T10:00:00Z")
 * or Postgres text ("2026-12-03 10:00:00.12+00"), which Android can't parse
 * on its own. Times without a zone are UTC.
 */
export const toDate = (value: string | number | Date | null | undefined) => {
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  const text = String(value ?? '').trim();
  if (!text) return new Date(NaN);
  let iso = text.replace(' ', 'T');
  // "+05" or "+0530" -> "+05:00" / "+05:30"
  iso = iso.replace(/([+-]\d{2})(\d{2})?$/, (_, h, m) => `${h}:${m ?? '00'}`);
  if (/T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(iso)) iso += 'Z';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? new Date(text) : date;
};

/** Milliseconds for sorting newest first, whatever format the date came in. */
export const timeOf = (value: string | null | undefined) =>
  toDate(value).getTime() || 0;

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const dayMonth = (iso: string) => {
  const d = toDate(iso);
  return {day: String(d.getDate()).padStart(2, '0'), mon: MONTHS[d.getMonth()]};
};

export const monthName = (iso: string | Date, long = true) => {
  const d = toDate(iso);
  return (long ? MONTHS_LONG : MONTHS)[d.getMonth()];
};

export const monthKey = (iso: string) => {
  const d = toDate(iso);
  return `${d.getFullYear()}-${d.getMonth()}`;
};

/** "2 Dec", or "2 Dec 2025" when it isn't this year. */
export const shortDate = (iso: string) => {
  const d = toDate(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return `${d.getDate()}\u00A0${MONTHS[d.getMonth()]}${
    sameYear ? '' : `\u00A0${d.getFullYear()}`
  }`;
};

// Non-breaking spaces keep "10 h ago" on one line when the text wraps.
export const timeAgo = (iso: string) => {
  const minutes = Math.round((Date.now() - toDate(iso).getTime()) / 60000);
  if (minutes < 1) {
    return 'Just now';
  }
  if (minutes < 60) {
    return `${minutes}\u00A0min\u00A0ago`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours}\u00A0h\u00A0ago`;
  }
  return shortDate(iso);
};
