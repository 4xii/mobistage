import React from 'react';
import type { DuoPose } from '@mobistage/3d';

interface IconProps {
  size?: number;
  className?: string;
}

/**
 * Bespoke Apple SF-Symbol-inspired monochrome 1.5px stroke icons tailored
 * specifically to the MobiStage device preview domain.
 */

/** Stacked iOS App Switcher cards (directional: mirrors in RTL!) */
export const IconAppSwitcher: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`rtl-mirror ${className}`.trim()}
  >
    <path d="M5.5 5.2H4.2C3.54 5.2 3 5.74 3 6.4V13.6C3 14.26 3.54 14.8 4.2 14.8H5.5" />
    <path d="M8.5 3.9H7.2C6.54 3.9 6 4.44 6 5.1V14.9C6 15.56 6.54 16.1 7.2 16.1H8.5" />
    <rect x="8.8" y="2.8" width="8.4" height="14.4" rx="2.1" />
    <line x1="11.4" y1="15.1" x2="14.6" y2="15.1" />
  </svg>
);

/** 3D Orbit Sphere-Angle icon matching Apple Simulator's iconic 3D control (non-directional) */
export const IconOrbit3D: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <ellipse cx="10" cy="10" rx="7.2" ry="3.2" transform="rotate(-24 10 10)" />
    <ellipse cx="10" cy="10" rx="3.2" ry="7.2" transform="rotate(-24 10 10)" />
    <circle cx="10" cy="10" r="1.4" fill="currentColor" stroke="none" />
  </svg>
);

/** Soft Keyboard icon (non-directional) */
export const IconKeyboard: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="2.2" y="4.5" width="15.6" height="11" rx="2.2" />
    <line x1="5.2" y1="8" x2="6.2" y2="8" />
    <line x1="8.4" y1="8" x2="9.4" y2="8" />
    <line x1="11.6" y1="8" x2="12.6" y2="8" />
    <line x1="14.6" y1="8" x2="15.2" y2="8" />
    <line x1="5.6" y1="10.8" x2="6.6" y2="10.8" />
    <line x1="9.2" y1="10.8" x2="10.8" y2="10.8" />
    <line x1="13.4" y1="10.8" x2="14.4" y2="10.8" />
    <line x1="7" y1="13.3" x2="13" y2="13.3" />
  </svg>
);

/** Apple HIG Safe Area & System Bar Guide frame (non-directional) */
export const IconSafeArea: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="4" y="2.4" width="12" height="15.2" rx="2.4" />
    <line x1="4.4" y1="6.2" x2="15.6" y2="6.2" strokeDasharray="2 2" />
    <line x1="4.4" y1="14.4" x2="15.6" y2="14.4" strokeDasharray="2 2" />
    <line x1="8.2" y1="4.3" x2="11.8" y2="4.3" />
  </svg>
);

/** System UI / Dynamic Island & Status control (non-directional) */
export const IconSystemUI: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="4.5" y="2.2" width="11" height="15.6" rx="2.5" />
    <rect x="7.4" y="4.3" width="5.2" height="1.9" rx="0.95" fill="currentColor" stroke="none" />
    <line x1="8" y1="15.6" x2="12" y2="15.6" />
  </svg>
);

/** Clean silhouette glyphs for iPhone Duo poses */
export const PoseGlyph: React.FC<{ pose: DuoPose; size?: number }> = ({ pose, size = 18 }) => {
  const h = Math.round(size * 0.86);
  switch (pose) {
    case 'closed':
      return (
        <svg viewBox="0 0 24 20" width={size} height={h} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 2.5H14.5C16.16 2.5 17.5 3.84 17.5 5.5V14.5C17.5 16.16 16.16 17.5 14.5 17.5H7V2.5Z" />
          <line x1="10.2" y1="15.3" x2="14.2" y2="15.3" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 24 20" width={size} height={h} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.2 5.2C3.2 4.1 4.2 3.3 5.3 3.6L12 5.3L18.7 3.6C19.8 3.3 20.8 4.1 20.8 5.2V14.4C20.8 15.4 20 16.2 19 16.5L12 18.2L5 16.5C4 16.2 3.2 15.4 3.2 14.4V5.2Z" />
          <line x1="12" y1="5.3" x2="12" y2="18.2" strokeOpacity="0.45" />
        </svg>
      );
    case 'flat-landscape':
      return (
        <svg viewBox="0 0 24 20" width={size} height={h} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3.8" width="18" height="12.4" rx="2.4" />
          <line x1="9.5" y1="14.2" x2="14.5" y2="14.2" />
        </svg>
      );
    case 'flat-portrait':
      return (
        <svg viewBox="0 0 24 20" width={size} height={h} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5.8" y="1.8" width="12.4" height="16.4" rx="2.4" />
          <line x1="9.8" y1="16" x2="14.2" y2="16" />
        </svg>
      );
    case 'tabletop':
      return (
        <svg viewBox="0 0 24 20" width={size} height={h} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.2 3.5H17.8C18.5 3.5 19.1 4.1 19.1 4.8V10L21 15.8C21.2 16.4 20.8 17 20.1 17H3.9C3.2 17 2.8 16.4 3 15.8L4.9 10V4.8C4.9 4.1 5.5 3.5 6.2 3.5Z" />
          <line x1="5.2" y1="10" x2="18.8" y2="10" strokeOpacity="0.45" />
        </svg>
      );
    case 'tent':
      return (
        <svg viewBox="0 0 24 20" width={size} height={h} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 16.5L7 4.8H17L14.2 16.5H4Z" />
          <path d="M17 4.8L20 15.2H14.5" />
        </svg>
      );
  }
};
