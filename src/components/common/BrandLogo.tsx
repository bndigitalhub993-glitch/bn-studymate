import React from 'react';
import { APP_CONFIG } from '../../config/appConfig';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 512 512"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect width="512" height="512" rx="116" fill="#6D28D9" />
    <path d="M256 76L340 112L256 148L172 112Z" fill="#A78BFA" />
    <rect x="332" y="112" width="10" height="42" rx="5" fill="#A78BFA" />
    <circle cx="337" cy="158" r="8" fill="#FFFFFF" />
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M112 184H194C217.5 184 233 198.5 233 221.5C233 237 224.5 249.5 210 254.5C228 260 239 274 239 293.5C239 318.5 221.5 334 195 334H112V184ZM142 209V245H186C197 245 203.5 238.5 203.5 227C203.5 215.5 197 209 186 209H142ZM142 271V309H190C202 309 209.5 301.5 209.5 290C209.5 278.5 202 271 190 271H142Z"
      fill="#FFFFFF"
    />
    <path
      d="M266 184H296L370 286V184H400V334H370L296 232V334H266V184Z"
      fill="#FFFFFF"
    />
    <path d="M249 418C210 391 162 385 114 396V366C164 357 214 365 249 394V418Z" fill="#A78BFA" />
    <path d="M263 418C302 391 350 385 398 396V366C348 357 298 365 263 394V418Z" fill="#A78BFA" />
    <rect x="251" y="388" width="10" height="34" rx="5" fill="#FFFFFF" />
  </svg>
);

interface BrandLogoProps {
  variant?: 'header' | 'sidebar' | 'compact' | 'icon' | 'hero';
  showTagline?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  showTagline = false,
  className = '',
}) => {
  if (variant === 'icon') {
    return <BrandMark className={className || 'w-8 h-8 shrink-0'} />;
  }

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2 min-w-0 ${className}`}>
        <BrandMark className="w-7 h-7 shrink-0" />
        <span className="font-display font-bold text-sm tracking-tight text-[#241B35] truncate">
          {APP_CONFIG.name}
        </span>
      </span>
    );
  }

  if (variant === 'hero') {
    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        <BrandMark className="w-14 h-14 shrink-0" />
        <span className="mt-3 font-display font-extrabold text-xl tracking-tight text-[#241B35]">
          {APP_CONFIG.name}
        </span>
        <span className="text-xs font-medium text-[#756B82]">
          {APP_CONFIG.brandAttribution}
        </span>
        {showTagline && (
          <p className="mt-2 text-xs font-medium text-[#6D28D9]">
            {APP_CONFIG.tagline}
          </p>
        )}
      </div>
    );
  }

  const sizeClass = variant === 'sidebar' ? 'w-8 h-8' : 'w-9 h-9';
  const titleClass = variant === 'sidebar' ? 'text-sm' : 'text-[15px]';

  return (
    <span className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      <BrandMark className={`${sizeClass} shrink-0`} />
      <span className="flex flex-col leading-tight min-w-0 text-left">
        <span className={`font-display font-extrabold ${titleClass} tracking-tight text-[#241B35] truncate`}>
          {APP_CONFIG.name}
        </span>
        <span className="text-[10px] font-medium text-[#756B82] tracking-wide truncate">
          {APP_CONFIG.brandAttribution}
        </span>
      </span>
    </span>
  );
};
