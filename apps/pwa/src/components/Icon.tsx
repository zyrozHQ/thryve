import type { HabitIcon } from '@/core/api/types';

// Line icons, 2px stroke with round caps (design-system.md › Iconography),
// standing in for the SF Symbols the iPhone app uses.

const PATHS = {
  dumbbell: 'M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l2.7 2.7L16 9.5',
  forkKnife: 'M6 3v7a2 2 0 0 0 4 0V3M8 10v11M17 21V3c-2 0-3.5 2.5-3.5 6v4H17',
  books: 'M4 4h4v16H4zM10 4h4v16h-4zM15.5 5.2l3.8-1 3 15.4-3.8 1z',
  insights: 'M3 3v18h18M7 15l4-4 3 3 6-7',
  plus: 'M12 5v14M5 12h14',
  chevronLeft: 'M15 18l-6-6 6-6',
  chevronRight: 'M9 18l6-6-6-6',
  chevronDown: 'M6 9l6 6 6-6',
  camera: 'M4 8h3.2l1.8-3h6l1.8 3H20v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  calendarPlus: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M12 13v5M9.5 15.5h5',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z',
  moonZzz: 'M17 15.5A7.5 7.5 0 1 1 8.5 5 6 6 0 0 0 17 15.5zM15 3h4l-4 4h4',
  drop: 'M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z',
  flame: 'M12 3c.8 3.6 5 5.4 5 10a5 5 0 0 1-10 0c0-2.6 1.4-3.8 2-5.4.9 1.4 2 2 2 2 0-2.6.4-4.6 1-6.6z',
  meditation: 'M12 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 9.5v4.5M6 12l6 2 6-2M4.5 19.5c2.5-1.6 4.8-2.2 7.5-2.2s5 .6 7.5 2.2',
  book: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3',
  pill: 'M10.6 4.4a4.9 4.9 0 0 1 6.9 6.9l-6.2 6.2a4.9 4.9 0 0 1-6.9-6.9zM7.5 7.5l9 9',
  scale: 'M4 4h16v16H4zM8 9.5a4 4 0 0 1 8 0zM12 9.5l1.6-2.4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  bellOff: 'M6 16v-5a6 6 0 0 1 9.5-4.9M18 11v5l2 2H8M10 21h4M3 3l18 18',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  x: 'M18 6L6 18M6 6l12 12',
  xCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6',
  pencil: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  editSquare: 'M11 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6M9 15h3l8.5-8.5-3-3L9 12z',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  bag: 'M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8',
  tray: 'M3 13h5l1.5 3h5l1.5-3h5M5.5 5h13L21 13v6H3v-6z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  seal: 'M12 3l2.2 1.6 2.7-.1.8 2.6 2.2 1.6-.9 2.6.9 2.6-2.2 1.6-.8 2.6-2.7-.1L12 21l-2.2-1.6-2.7.1-.8-2.6-2.2-1.6.9-2.6-.9-2.6 2.2-1.6.8-2.6 2.7.1zM9 12l2 2 4-4',
  image: 'M4 5h16v14H4zM8.5 10.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM20 15l-5-5L5 19',
  arrowDownRight: 'M7 7l10 10M17 8v9H8',
  arrowUpRight: 'M7 17L17 7M8 7h9v9',
  arrowRight: 'M4 12h16M14 6l6 6-6 6',
  sync: 'M20 12a8 8 0 1 1-2.3-5.7L20 8.6M20 3.5v5.1h-5.1',
  undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  key: 'M14.5 10a4.5 4.5 0 1 0-4 4.47L10.5 15H13v2.5h2.5V20H20v-3.5l-5.6-5.6c.07-.29.1-.59.1-.9z',
  share: 'M12 3v12M7 8l5-5 5 5M5 13v7h14v-7',
  skip: 'M5 5l10 7-10 7zM19 5v14',
} as const;

export type IconName = keyof typeof PATHS;

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  title?: string;
}

export function Icon({ name, size = 24, strokeWidth = 2, className, title }: IconProps) {
  const dotted = name === 'more';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={dotted ? 3.2 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export const HABIT_ICON_NAME: Record<HabitIcon, IconName> = {
  waterDrop: 'drop',
  flame: 'flame',
  dumbbell: 'dumbbell',
  meditation: 'meditation',
  book: 'book',
  pill: 'pill',
};
