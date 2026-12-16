import React, { useRef, useState } from 'react';
import { Flashlight, Hand, PersonStanding } from 'lucide-react';
import { tx, useAppLang } from '../game/i18n';

interface TouchControlsProps {
  hasPrompt: boolean;
  promptText: string;
  flashlightOn: boolean;
  onJoystick: (x: number, z: number) => void;
  onInteract: () => void;
  onFlashlight: () => void;
  onSprint: (down: boolean) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  hasPrompt,
  promptText,
  flashlightOn,
  onJoystick,
  onInteract,
  onFlashlight,
  onSprint,
}) => {
  const [lang] = useAppLang();
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.38;
    let dx = (clientX - cx) / maxRadius;
    let dy = (clientY - cy) / maxRadius;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    setKnobOffset({ x: dx * (rect.width * 0.28), y: dy * (rect.width * 0.28) });
    onJoystick(dx, dy);
  };

  const toggleSprint = () => {
    const next = !sprintLocked;
    setSprintLocked(next);
    onSprint(next);
  };

  const shortPrompt = hasPrompt
    ? promptText.replace(/^E:\s*|\[E\]\s*/gi, '').slice(0, 18) + (promptText.length > 20 ? '…' : '')
    : tx('Aç / Saklan', 'Open / Hide', lang);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Left Virtual Movement Joystick */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          pointerIdRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            pointerIdRef.current = null;
            setKnobOffset({ x: 0, y: 0 });
            onJoystick(0, 0);
          }
        }}
        onPointerCancel={() => {
          pointerIdRef.current = null;
          setKnobOffset({ x: 0, y: 0 });
          onJoystick(0, 0);
        }}
        className="pointer-events-auto absolute bottom-6 left-5 flex h-28 w-28 touch-none items-center justify-center rounded-full border border-[#4fd1c5]/35 bg-[#081213]/75 shadow-lg sm:bottom-8 sm:left-7 sm:h-32 sm:w-32"
      >
        <div
          style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
          className="h-11 w-11 rounded-full border border-[#7fe0d0]/60 bg-[#123331]/90 shadow-md sm:h-12 sm:w-12"
        />
      </div>

      {/* Right Hospital Action Controls */}
      <div className="pointer-events-none absolute bottom-6 right-5 flex flex-col items-end gap-2.5 sm:bottom-8 sm:right-7">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleSprint();
            }}
            className={`flex h-12 w-16 touch-none flex-col items-center justify-center gap-0.5 rounded-xl border text-[11px] font-semibold shadow-lg transition-colors active:scale-95 ${
              sprintLocked
                ? 'border-[#fbbf24] bg-[#3b290a]/90 text-[#fde68a]'
                : 'border-[#2d4a47] bg-[#0a1314]/85 text-[#cfe0dd]'
            }`}
          >
            <PersonStanding className="h-4 w-4" />
            <span>{sprintLocked ? tx('Koşuyor', 'Sprinting', lang) : tx('Koş', 'Run', lang)}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onFlashlight();
            }}
            className={`flex h-12 w-16 touch-none flex-col items-center justify-center gap-0.5 rounded-xl border text-[11px] font-semibold shadow-lg transition-colors active:scale-95 ${
              flashlightOn
                ? 'border-[#fbbf24] bg-[#2a230b]/90 text-[#fde68a]'
                : 'border-[#2d4a47] bg-[#0a1314]/85 text-[#cfe0dd]'
            }`}
          >
            <Flashlight className="h-4 w-4" />
            <span>{tx('Fener', 'Light', lang)}</span>
          </button>
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onInteract();
          }}
          className={`pointer-events-auto flex h-14 min-w-[136px] max-w-[170px] touch-none items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-semibold shadow-lg transition-colors active:scale-95 ${
            hasPrompt
              ? 'border-[#4fd1c5] bg-[#124540]/95 text-[#e8f5f3]'
              : 'border-[#2d4a47] bg-[#0a1314]/85 text-[#8fa8a5]'
          }`}
        >
          <Hand className="h-4 w-4 shrink-0" />
          <span className="truncate">{shortPrompt}</span>
        </button>
      </div>
    </div>
  );
};
