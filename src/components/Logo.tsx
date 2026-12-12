import React, { useEffect, useState } from 'react';

export const SmartOthroLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="48" height="48" rx="12" fill="#0A0A0A" />
    <path
      d="M12 16C12 14.8954 12.8954 14 14 14H22C23.1046 14 24 14.8954 24 16V33C24 31.8954 23.1046 31 22 31H14C12.8954 31 12 31.8954 12 33V16Z"
      stroke="#FFFFFF"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M36 16C36 14.8954 35.1046 14 34 14H26C24.8954 14 24 14.8954 24 16V33C24 31.8954 24.8954 31 26 31H34C35.1046 31 36 31.8954 36 33V16Z"
      stroke="var(--brand-accent, #DC2626)"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <circle cx="35" cy="13" r="6" fill="var(--brand-accent, #DC2626)" />
    <path
      d="M35 10.2V15.8M32.2 13H37.8"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const AnimatedBrandName: React.FC<{
  className?: string;
  invertOnDarkBg?: boolean;
}> = ({ className = 'text-lg sm:text-xl', invertOnDarkBg = false }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPhase((p) => (p + 1) % 2);
    }, 2400);
    return () => clearInterval(interval);
  }, []);

  const blackCls = invertOnDarkBg
    ? 'text-white'
    : 'text-[#0A0A0A] dark:text-white';

  return (
    <span className={`inline-flex items-baseline gap-1 font-display font-extrabold tracking-tight whitespace-nowrap ${className}`}>
      <span
        className={`transition-colors duration-500 ${phase === 0 ? '' : blackCls}`}
        style={phase === 0 ? { color: 'var(--brand-accent, #DC2626)' } : undefined}
      >
        ELARA
      </span>
      <span
        className={`transition-colors duration-500 ${phase === 0 ? blackCls : ''}`}
        style={phase === 1 ? { color: 'var(--brand-accent, #DC2626)' } : undefined}
      >
        LEARN
      </span>
    </span>
  );
};
