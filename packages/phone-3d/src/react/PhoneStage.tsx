import React, { forwardRef } from 'react';
import { Phone3D, type Phone3DProps } from './Phone3D';
import type { LightingPreset, PhoneEngineHandle } from '../core/types';

export interface PhoneStageProps extends Phone3DProps {
  /** Backdrop style matching gallery lighting mood */
  backdrop?: 'auto' | 'light' | 'neutral' | 'dark' | 'transparent' | 'grid';
  /** Optional subtle caption displayed inside the stage */
  caption?: React.ReactNode;
  /** Optional minimal floating footer (e.g., fold track) */
  footer?: React.ReactNode;
}

const BACKDROP_STYLES: Record<
  Exclude<NonNullable<PhoneStageProps['backdrop']>, 'auto'>,
  React.CSSProperties
> = {
  light: {
    // Pure high-key Apple Simulator gallery surface
    background: 'radial-gradient(ellipse 80% 70% at 50% 42%, #ffffff 0%, #fbfbfc 62%, #f4f5f7 100%)',
  },
  neutral: {
    background: 'radial-gradient(ellipse 80% 70% at 50% 42%, #f7f7f9 0%, #eceef2 100%)',
  },
  dark: {
    background: 'radial-gradient(ellipse 75% 68% at 50% 42%, #181a20 0%, #0d0e12 78%, #090a0d 100%)',
  },
  transparent: {
    background: 'transparent',
  },
  grid: {
    backgroundColor: '#fafafa',
    backgroundImage: 'radial-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px)',
    backgroundSize: '20px 20px',
  },
};

function resolveBackdrop(
  backdrop: PhoneStageProps['backdrop'],
  lighting: LightingPreset | undefined
): React.CSSProperties {
  if (backdrop && backdrop !== 'auto') return BACKDROP_STYLES[backdrop];
  if (lighting === 'dramatic' || lighting === 'dark') return BACKDROP_STYLES.dark;
  return BACKDROP_STYLES.light;
}

/**
 * Curated Apple-gallery presentation stage wrapping `<Phone3D />`.
 */
export const PhoneStage = forwardRef<PhoneEngineHandle, PhoneStageProps>(function PhoneStage(
  { backdrop = 'auto', caption, footer, className, style, lighting = 'studio', showStage, ...phoneProps },
  ref
) {
  const effectiveShowStage = showStage ?? backdrop !== 'transparent';
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        ...resolveBackdrop(backdrop, lighting),
        ...style,
      }}
    >
      <Phone3D ref={ref} lighting={lighting} showStage={effectiveShowStage} {...phoneProps} />

      {caption && (
        <div
          style={{
            position: 'absolute',
            top: 18,
            insetInlineStart: 20,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          {caption}
        </div>
      )}

      {footer && (
        <div
          style={{
            position: 'absolute',
            bottom: 22,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
});
