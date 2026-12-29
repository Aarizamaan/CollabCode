interface PlaitLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  subtitle?: string;
}

const ICON_SIZES = {
  sm: 'w-7 h-7',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
};

const TEXT_SIZES = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
};

export function PlaitLogo({
  size = 'md',
  showWordmark = true,
  subtitle,
}: PlaitLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${ICON_SIZES[size]} rounded-lg bg-[var(--pc-surface-2)] border border-[var(--pc-border-strong)] flex items-center justify-center shrink-0`}
      >
        <svg viewBox="0 0 32 32" fill="none" className="w-[72%] h-[72%]" aria-hidden="true">
          <path
            d="M7 24C7 15.5 16 15.5 16 8C16 15.5 25 15.5 25 24"
            stroke="var(--pc-amber)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M7 8C7 16.5 16 16.5 16 24"
            stroke="var(--pc-text)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M25 8C25 13 20.8 15.5 18.2 17.5"
            stroke="var(--pc-sage)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={`${TEXT_SIZES[size]} font-bold tracking-[-0.03em] text-[var(--pc-text)]`}
            style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
          >
            Plait<span className="text-[var(--pc-amber)]">Code</span>
          </span>
          {subtitle && (
            <span className="text-[10px] font-mono-code uppercase tracking-[0.16em] text-[var(--pc-text-muted)] mt-1">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
