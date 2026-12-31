import type { ReactNode } from 'react';

// Drawn on a 24 x 24 grid with round, 1.8 wide lines.
const shapes = {
  home: <path d="M4 20v-9l8-7 8 7v9ZM10 20v-6h4v6" />,
  activity: <path d="M4 6h16M4 12h16M4 18h10" />,
  month: <path d="M5 14v6M12 5v15M19 11v9" />,
  savings: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M4 14h16" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" strokeWidth="2.4" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5Z" />,
  'chevron-down': <path d="m6 9 6 6 6-6" />,
  'chevron-left': <path d="m15 5-7 7 7 7" />,
  'chevron-right': <path d="m9 5 7 7-7 7" />,
  calendar: <path d="M4 6h16v14H4ZM4 10h16M8 3v3m8-3v3" />,
  backspace: <path d="M9 5h12v14H9l-6-7Zm3 4 6 6m0-6-6 6" />,
  transfer: <path d="M4 8h15l-4-4M20 16H5l4 4" />,
  // Categories
  basket: <path d="M4 9h16l-1.5 11h-13ZM8 9l4-5 4 5" />,
  cup: (
    <path d="M5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5ZM17 10.5h1.2a2.4 2.4 0 0 1 0 4.8H17M9 3v3m4-3v3" />
  ),
  bus: <path d="M5 5h14v12H5Zm0 7h14M8 17v3m8-3v3" />,
  house: <path d="M4 11l8-7 8 7v9H4Zm6 9v-6h4v6" />,
  bag: <path d="M5 8h14l1 12H4ZM9 8V6.5a3 3 0 0 1 6 0V8" />,
  heart: (
    <path d="M12 20S4 15 4 9.2a4.1 4.1 0 0 1 8-1.7 4.1 4.1 0 0 1 8 1.7C20 15 12 20 12 20Z" />
  ),
  briefcase: <path d="M4 8h16v11H4Zm5 0V5h6v3M4 13h16" />,
  gift: (
    <path d="M4 10h16v10H4Zm8 0v10m0-10C7 10 7 5 9.5 5S12 10 12 10s0-5 2.5-5 2.5 5-2.5 5Z" />
  ),
  coins: (
    <>
      <circle cx="9" cy="9" r="5" />
      <path d="M15.5 10.1a5 5 0 1 1-5.4 5.4" />
    </>
  ),
  bolt: <path d="M13 3 5 14h6l-1 7 9-11h-6Z" />,
  ticket: <path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4ZM14 7v10" />,
  plane: <path d="M21 3 3 10.5l6.5 3L13 20ZM9.5 13.5 21 3" />,
  tag: (
    <>
      <path d="M4 4h8l8 8-8 8-8-8Z" />
      <path d="M8.5 8.5h.01" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof shapes;

interface IconProps {
  name: IconName;
  size?: number;
}

/** Decoration only: the control around it carries the name. */
export function Icon({ name, size = 22 }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[name]}
    </svg>
  );
}
