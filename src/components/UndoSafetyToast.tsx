import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import { getStrings } from '../utils/i18n';

const UNDO_TOTAL_MS = 30000;

export const UndoSafetyToast: React.FC = () => {
  const { state, activeUndo, undoLastDelete, dismissUndo } = useFuelHub();
  const t = getStrings(state.language);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!activeUndo) return;
    setNow(Date.now());
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 250);
    return () => window.clearInterval(interval);
  }, [activeUndo]);

  if (!activeUndo) return null;

  const remainingMs = Math.max(0, activeUndo.expiresAt - now);
  if (remainingMs <= 0) return null;

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const progressPct = Math.max(0, Math.min(100, (remainingMs / UNDO_TOTAL_MS) * 100));

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-[76px] inset-x-0 z-[60] px-4 pointer-events-none"
    >
      <div className="max-w-md mx-auto pointer-events-auto relative overflow-hidden rounded-[16px] bg-[#3B0606] text-white border border-[#EAD2AC]/45 shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
        <div className="px-3.5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded-lg bg-[#560B0B] border border-[#EAD2AC]/35 text-[11px] font-black text-[#EAD2AC] tabular-nums shrink-0">
              {secondsLeft}s
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-white truncate">
                {t.deletedToastPrefix}
                {activeUndo.label ? ` • ${activeUndo.label}` : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={undoLastDelete}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EAD2AC] hover:brightness-95 active:scale-95 text-[#560B0B] text-xs font-black tracking-wide uppercase shadow-sm cursor-pointer transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5 stroke-[2.6]" />
              {t.undo}
            </button>

            <button
              type="button"
              onClick={() => dismissUndo(activeUndo.id)}
              aria-label="Dismiss undo notification"
              className="p-1.5 rounded-lg text-[#A3A8A2] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 30-second countdown progress bar */}
        <div className="h-1 w-full bg-[#560B0B]">
          <div
            className="h-full bg-[#EAD2AC] transition-[width] duration-200 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
