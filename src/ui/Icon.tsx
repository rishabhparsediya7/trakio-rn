import React from 'react';
import Svg, {Path} from 'react-native-svg';

/** Line icons on a 24 grid, drawn with the current colour. */
export const icons = {
  home: 'M12 4 4.5 10.5V20H10v-5.5h4V20h5.5v-9.5z',
  groups: 'm12 3.5 8.5 4.7-8.5 4.7-8.5-4.7zM3.5 13l8.5 4.7 8.5-4.7',
  friends:
    'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 2.9-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.9a3.3 3.3 0 0 1 0 6.2M18.5 15c1.8.8 3 2.5 3 5',
  activity: 'M2.5 13h4l3-8 5 15 3-7h4',
  bell: 'M18 9a6 6 0 0 0-12 0c0 5.5-2.5 6.5-3 8h18c-.5-1.5-3-2.5-3-8zM10 20a2.2 2.2 0 0 0 4 0',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  back: 'M20 12H4M10 6l-6 6 6 6',
  close: 'M6 6l12 12M18 6 6 18',
  search: 'M11 17.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM16 16l4.5 4.5',
  chevron: 'm9 5 7 7-7 7',
  down: 'm5 9 7 7 7-7',
  edit: 'M5 19h3.5L19 8.5 15.5 5 5 15.5zM13 7.5l3.5 3.5',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4.5v5M6 14.5v5',
  open: 'M7 17 17 7M9 7h8v8',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  checkAll: 'm2.5 12 4 4L16 6.5M10 14l3 3 8-8',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  pay: 'M4 12h15M13 6l6 6-6 6',
  chat: 'M5 5h14v10H9l-4 4z',
  reply: 'M9 8 4 12l5 4M4 12h10a5 5 0 0 1 5 5',
  pin: 'm8 3 8 8M7 10l7-7 4 4-7 7-4-4zM11 14l-5 7',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  camera:
    'M4 8h4l2-2.5h4L16 8h4v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  image: 'M3 4h18v16H3zM7 9a1 1 0 1 0 2 0 1 1 0 0 0-2 0zM4 18l6-6 4 4 3-3 4 4',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  attachment:
    'M8 12.5l6.5-6.5a3 3 0 0 1 4.2 4.2l-8.5 8.5a5 5 0 0 1-7.1-7.1l8.6-8.6',
  mic: 'M9 4a3 3 0 0 1 6 0v8a3 3 0 0 1-6 0zM6 11v1a6 6 0 0 0 12 0v-1M12 18v3M9 21h6',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  sparkle: 'M12 3l2 5.5L19.5 10.5 14 12.5 12 18l-2-5.5L4.5 10.5 10 8.5z',
  // Categories
  food: 'M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 3c-2 1-3 4-3 7h3zM17 10v11',
  groceries:
    'M4 10h16l-1.8 9.5H5.8zM8 10l3-6M16 10l-3-6M10 13.5v2.5M14 13.5v2.5',
  transport: 'M5 16v-4l2-5h10l2 5v4zM5 12h14M7 16v2.5M17 16v2.5',
  travel: 'M21 4 3 11l7 3 3 7z',
  rent: 'M12 4 4.5 10.5V20H10v-5.5h4V20h5.5v-9.5z',
  health: 'M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z',
  bills: 'M13 3 5 14h6l-1 7 8-11h-6z',
  fun: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z',
  shopping: 'M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0',
  other: 'M6 12h.01M12 12h.01M18 12h.01',
  // Group types
  trip: 'M21 4 3 11l7 3 3 7z',
  couple:
    'M12 20s-7.5-4.6-7.5-10A4 4 0 0 1 12 7.5 4 4 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z',
  work: 'M4 8h16v11H4zM9 8V5h6v3',
  star: 'm12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z',
  addUser:
    'M10 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3.5 20c0-3.5 2.9-5.5 6.5-5.5 1.3 0 2.5.3 3.5.8M18.5 14v6M15.5 17h6',
  mail: 'M3.5 6h17v12h-17zM3.5 6.5 12 13l8.5-6.5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
} as const;

export type IconName = keyof typeof icons;

export const Icon = ({
  name,
  size = 22,
  color,
  weight = 2.1,
}: {
  name: IconName;
  size?: number;
  color: string;
  weight?: number;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d={icons[name]}
      stroke={color}
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** The icon for a category, by its name on the server. */
export const categoryIcon = (name?: string | null): IconName => {
  const n = (name ?? '').toLowerCase();
  if (n.includes('food')) {
    return 'food';
  }
  if (n.includes('grocer')) {
    return 'groceries';
  }
  if (n.includes('transport')) {
    return 'transport';
  }
  if (n.includes('travel')) {
    return 'travel';
  }
  if (n.includes('rent')) {
    return 'rent';
  }
  if (n.includes('health')) {
    return 'health';
  }
  if (n.includes('bill')) {
    return 'bills';
  }
  if (n.includes('entertain') || n.includes('fun')) {
    return 'fun';
  }
  if (n.includes('shop')) {
    return 'shopping';
  }
  return 'other';
};

export const GROUP_TYPES: {key: string; label: string; icon: IconName}[] = [
  {key: 'trip', label: 'Trip', icon: 'trip'},
  {key: 'home', label: 'Home', icon: 'home'},
  {key: 'couple', label: 'Couple', icon: 'couple'},
  {key: 'work', label: 'Work', icon: 'work'},
  {key: 'other', label: 'Other', icon: 'star'},
];

export const groupIcon = (type?: string | null): IconName =>
  GROUP_TYPES.find(g => g.key === (type ?? '').toLowerCase())?.icon ?? 'star';

export const groupTypeLabel = (type?: string | null) =>
  GROUP_TYPES.find(g => g.key === (type ?? '').toLowerCase())?.label ?? 'Group';
