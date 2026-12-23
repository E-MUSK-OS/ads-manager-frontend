import React from 'react';
import Image from 'next/image';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ className = '', size = 'md' }: BrandLogoProps) {
  const heightClass =
    size === 'sm'
      ? 'h-12 w-auto'
      : size === 'lg'
      ? 'h-12 w-auto'
      : 'h-10 sm:h-11 w-auto';

  return (
    <Image
      src="/netuadvertise-banner.png"
      alt="NetuAdvertise"
      width={1426}
      height={321}
      priority={size !== 'sm'}
      className={`${heightClass} max-w-full object-contain ${className}`}
    />
  );
}
