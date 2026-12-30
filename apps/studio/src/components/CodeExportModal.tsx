import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type {
  DeviceId,
  DuoPose,
  DynamicIslandMode,
  LayoutDirection,
  LightingPreset,
  LiveActivityType,
  MediaSource,
  ScreenPreviewMode,
  StatusBarStyle,
} from '@mobistage/3d';
import type { StudioStrings } from '../i18n';

interface CodeExportModalProps {
  model: DeviceId;
  finish: string;
  source: MediaSource;
  lighting: LightingPreset;
  pose: DuoPose;
  foldAngle: number;
  isFoldable: boolean;
  previewMode: ScreenPreviewMode;
  statusBarStyle: StatusBarStyle;
  layoutDirection: LayoutDirection;
  dynamicIsland: DynamicIslandMode;
  liveActivity: LiveActivityType;
  strings: StudioStrings;
  onClose: () => void;
}

export const CodeExportModal: React.FC<CodeExportModalProps> = ({
  model,
  finish,
  source,
  lighting,
  pose,
  foldAngle,
  isFoldable,
  previewMode,
  statusBarStyle,
  layoutDirection,
  dynamicIsland,
  liveActivity,
  strings,
  onClose,
}) => {
  const [tab, setTab] = useState<'react' | 'vanilla'>('react');
  const [copied, setCopied] = useState(false);

  const sourceLiteral =
    source.type === 'sample'
      ? `{ type: 'sample', id: '${source.id}' }`
      : source.type === 'url'
      ? `{ type: 'url', url: '${source.url}' }`
      : source.type === 'image'
      ? `{ type: 'image', url: 'https://example.com/screen.png' }`
      : source.type === 'video'
      ? `{ type: 'video', url: 'https://example.com/demo.mp4' }`
      : `{ type: 'color', value: '${source.value}' }`;

  const reactCode = `import { useRef } from 'react';
import { Phone3D, type PhoneEngineHandle } from '@mobistage/3d';

export function Preview() {
  const ref = useRef<PhoneEngineHandle>(null);

  return (
    <div style={{ width: '100%', height: 640 }}>
      <Phone3D
        ref={ref}
        model="${model}"
        finish="${finish}"
        lighting="${lighting}"${isFoldable ? `\n        pose="${pose}"\n        foldAngle={${Math.round(foldAngle)}}` : ''}
        previewMode="${previewMode}"
        statusBarStyle="${statusBarStyle}"
        layoutDirection="${layoutDirection}"
        dynamicIsland="${dynamicIsland}"
        liveActivity="${liveActivity}"
        source={${sourceLiteral}}
      />
    </div>
  );
}`;

  const vanillaCode = `import { createPhoneEngine } from '@mobistage/3d/core';

const container = document.getElementById('phone-viewport')!;
const engine = createPhoneEngine(container, {
  model: '${model}',
  finish: '${finish}',
  lighting: '${lighting}',${isFoldable ? `\n  pose: '${pose}',\n  foldAngle: ${Math.round(foldAngle)},` : ''}
  previewMode: '${previewMode}',
  statusBarStyle: '${statusBarStyle}',
  layoutDirection: '${layoutDirection}',
  dynamicIsland: '${dynamicIsland}',
  liveActivity: '${liveActivity}',
  source: ${sourceLiteral},
});`;

  const code = tab === 'react' ? reactCode : vanillaCode;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h2 className="modal-title">{strings.codeTitle}</h2>
          <button type="button" className="tool-btn" onClick={onClose} aria-label="Close">
            <X size={17} strokeWidth={1.6} />
          </button>
        </div>
        <div className="modal-body">
          <div className="modal-actions-row">
            <div className="segmented" style={{ width: 200 }}>
              <button
                type="button"
                className={`seg-option ${tab === 'react' ? 'active' : ''}`}
                onClick={() => setTab('react')}
              >
                React
              </button>
              <button
                type="button"
                className={`seg-option ${tab === 'vanilla' ? 'active' : ''}`}
                onClick={() => setTab('vanilla')}
              >
                Vanilla TS
              </button>
            </div>
            <button type="button" className="btn-solid" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? strings.copied : strings.copy}</span>
            </button>
          </div>
          <pre className="code-block" dir="ltr">
            <code>{code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
