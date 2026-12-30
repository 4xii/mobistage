import React, { useEffect, useRef, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { DUO_POSE_LIST, type DuoPose } from '@mobistage/3d';
import type { StudioStrings } from '../i18n';
import { PoseGlyph } from './Icons';

interface DuoFoldTrackProps {
  pose: DuoPose;
  foldAngle: number;
  strings: StudioStrings;
  onSelectPose: (pose: DuoPose) => void;
  onChangeFoldAngle: (angle: number) => void;
}

export const DuoFoldTrack: React.FC<DuoFoldTrackProps> = ({
  pose,
  foldAngle,
  strings,
  onSelectPose,
  onChangeFoldAngle,
}) => {
  const [poseMenuOpen, setPoseMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!poseMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setPoseMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPoseMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [poseMenuOpen]);

  const poseLabel = (id: DuoPose): string => {
    switch (id) {
      case 'closed':
        return strings.poseClosed;
      case 'book':
        return strings.poseBook;
      case 'flat-landscape':
        return strings.poseUnfolded;
      case 'flat-portrait':
        return strings.posePortrait;
      case 'tabletop':
        return strings.poseTabletop;
      case 'tent':
        return strings.poseTent;
    }
  };

  const fillPct = `${Math.round((foldAngle / 180) * 100)}%`;

  return (
    <div className="duo-track-shell" ref={menuRef}>
      <button
        type="button"
        className={`track-anchor ${foldAngle <= 10 ? 'active' : ''}`}
        onClick={() => onSelectPose('closed')}
      >
        {strings.poseClosed}
      </button>

      {/* Minimalist horizontal fold track with capsule thumb (Apple Simulator style) */}
      <div className="fold-slider-box">
        <div className="fold-slider-rail">
          <div className="fold-slider-fill" style={{ width: fillPct }} />
        </div>
        <input
          type="range"
          className="fold-slider-input"
          min={0}
          max={180}
          step={1}
          value={Math.round(foldAngle)}
          onChange={(e) => onChangeFoldAngle(Number(e.target.value))}
          aria-label="Fold angle"
        />
      </div>

      <button
        type="button"
        className={`track-anchor ${
          foldAngle >= 170 && pose !== 'flat-portrait' && pose !== 'tabletop' && pose !== 'tent'
            ? 'active'
            : ''
        }`}
        onClick={() => onSelectPose('flat-landscape')}
      >
        {strings.poseUnfolded}
      </button>

      <span className="track-degree">{Math.round(foldAngle)}°</span>

      <div className="pose-menu-anchor">
        <button
          type="button"
          className={`track-pose-trigger ${poseMenuOpen ? 'active' : ''}`}
          onClick={() => setPoseMenuOpen((v) => !v)}
          title={strings.morePoses}
          aria-expanded={poseMenuOpen}
        >
          <PoseGlyph pose={pose} size={16} />
          <ChevronUp size={13} className={poseMenuOpen ? 'chevron-flipped' : ''} />
        </button>

        {poseMenuOpen && (
          <div className="pose-popover" role="menu">
            {DUO_POSE_LIST.map((p) => {
              const active = pose === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  className={`pose-item ${active ? 'active' : ''}`}
                  onClick={() => {
                    onSelectPose(p.id);
                    setPoseMenuOpen(false);
                  }}
                >
                  <PoseGlyph pose={p.id} size={18} />
                  <span className="pose-item-name">{poseLabel(p.id)}</span>
                  <span className="pose-item-pt">{p.logicalPoints}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
