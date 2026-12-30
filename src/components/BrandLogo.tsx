interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={compact ? 28 : 34}
        height={compact ? 28 : 34}
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id="brand-logo-grad"
            x1="0"
            y1="0"
            x2="64"
            y2="64"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="55%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#brand-logo-grad)" />
        <path
          d="M16 47L28.5 16H35.5L48 47H40.8L37.8 39.2H26.2L23.2 47H16ZM28.4 33.4H35.6L32 23.6L28.4 33.4Z"
          fill="#FFFFFF"
        />
        <circle cx="32" cy="45.5" r="4.5" fill="#34D399" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-lg font-extrabold tracking-tight text-slate-900">
          에이전트 광장
        </span>
        {!compact && (
          <span className="mt-0.5 text-[11px] font-semibold tracking-wide text-slate-500">
            AGENT PLAZA
          </span>
        )}
      </span>
    </span>
  );
}
