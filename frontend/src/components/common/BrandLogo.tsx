import React from 'react';

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 'h-7', wordmark: 'h-4', gap: 'gap-2' },
  md: { icon: 'h-8 sm:h-9', wordmark: 'h-5', gap: 'gap-2.5' },
  lg: { icon: 'h-11', wordmark: 'h-6 sm:h-7', gap: 'gap-3' },
};

/**
 * Official WIN Hub brand mark combining the transparent colorful W icon
 * beside the custom WINHUB wordmark image (never plain text).
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  variant = 'dark',
  className = '',
}) => {
  const s = SIZE_MAP[size];
  const wordmarkSrc =
    variant === 'light'
      ? '/assets/brand/winhub-wordmark-light.png'
      : '/assets/brand/winhub-wordmark-dark.png';

  return (
    <span
      className={`inline-flex items-center shrink-0 select-none ${s.gap} ${className}`}
    >
      <img
        src="/assets/brand/winhub-icon.png"
        alt=""
        aria-hidden="true"
        className={`${s.icon} w-auto object-contain shrink-0`}
        draggable={false}
      />
      <img
        src={wordmarkSrc}
        alt="WIN Hub"
        className={`${s.wordmark} w-auto object-contain shrink-0`}
        draggable={false}
      />
    </span>
  );
};
