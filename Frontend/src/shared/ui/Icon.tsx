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
