import React, { useState } from 'react';
import { Building2 } from 'lucide-react';

export interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackClassName = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full bg-gradient-to-br from-[#202648] via-[#2B335E] to-[#3B4472] flex flex-col items-center justify-center text-white/80 p-4 text-center ${fallbackClassName}`}
      >
        <Building2 className="w-8 h-8 text-[#F49A38] mb-2" />
        <span className="text-xs font-medium line-clamp-2 max-w-[180px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
