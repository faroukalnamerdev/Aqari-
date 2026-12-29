import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

function SvgIcon({
  size = 18,
  className,
  children,
}: IconProps & { children: React.ReactNode }): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const BuildingIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="M9 8h1M14 8h1M9 12h1M14 12h1M9 16h1M14 16h1M10 21v-3h4v3" />
  </SvgIcon>
);

export const GridIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </SvgIcon>
);

export const MessageIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </SvgIcon>
);

export const SparklesIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M12 3l1.6 4.8L18.4 9.4l-4.8 1.6L12 15.8l-1.6-4.8L5.6 9.4l4.8-1.6L12 3z" />
    <path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" />
  </SvgIcon>
);

export const UserBadgeIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <circle cx="12" cy="10" r="3" />
    <path d="M7.5 18a4.5 4.5 0 0 1 9 0" />
  </SvgIcon>
);

export const PlusIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M12 5v14M5 12h14" />
  </SvgIcon>
);

export const BellIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </SvgIcon>
);

export const SearchIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </SvgIcon>
);

export const CheckCircleIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.5l2.5 2.5 4.5-5" />
  </SvgIcon>
);

export const ClockIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </SvgIcon>
);

export const HourglassIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M5 2h14M5 22h14M7 2v4a5 5 0 0 0 10 0V2M7 22v-4a5 5 0 0 1 10 0v4" />
  </SvgIcon>
);

export const EditIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
  </SvgIcon>
);

export const InfoIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 16v-4M12 8h.01" />
  </SvgIcon>
);

export const CloseIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M18 6L6 18M6 6l12 12" />
  </SvgIcon>
);

export const MenuIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </SvgIcon>
);

export const EyeIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </SvgIcon>
);

export const TrashIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
  </SvgIcon>
);

export const LayersIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z" />
    <path d="M3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5" />
  </SvgIcon>
);

export const TrendingUpIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M3 17l6-6 4 4 8-8" />
    <path d="M14 7h7v7" />
  </SvgIcon>
);

export const MapPinIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M21 10c0 6-9 12-9 12s-9-6-9-12a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </SvgIcon>
);

export const RefreshIcon = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
    <path d="M21 3v5h-5" />
  </SvgIcon>
);
