import React, { useEffect, useState } from 'react';
import { Minus, Plus, SlidersHorizontal, X } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { PumpCounts } from '../types/fuelHub';
import { getStrings } from '../utils/i18n';

interface PumpSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PumpSettingsModal: React.FC<PumpSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { state, updatePumpCounts } = useFuelHub();
  const t = getStrings(state.language);
  const [counts, setCounts] = useState<PumpCounts>(state.pumpCounts);

  const fuelRows: {
    key: keyof PumpCounts;
    shortLabel: string;
    label: string;
    min: number;
    max: number;
    badgeClass: string;
  }[] = [
    {
      key: 'petrol',
      shortLabel: t.petrol,
      label: `${t.petrol} ${t.pumpWord}`,
      min: 1,
      max: 8,
      badgeClass: 'bg-[#560B0B] text-[#EAD2AC]',
    },
    {
      key: 'diesel',
      shortLabel: t.diesel,
      label: `${t.diesel} ${t.pumpWord}`,
      min: 1,
      max: 8,
      badgeClass: 'bg-[#EAD2AC] text-[#560B0B]',
    },
    {
      key: 'powerPetrol',
      shortLabel: t.powerPetrol,
      label: `${t.powerPetrol} ${t.pumpWord}`,
      min: 0,
      max: 4,
      badgeClass: 'bg-[#A3A8A2]/25 text-[#2A0E0E]',
    },
  ];

  useEffect(() => {
    if (isOpen) {
      setCounts({
        petrol: Math.max(1, Math.min(8, state.pumpCounts.petrol)),
        diesel: Math.max(1, Math.min(8, state.pumpCounts.diesel)),
        powerPetrol: Math.max(0, Math.min(4, state.pumpCounts.powerPetrol)),
      });
    }
  }, [isOpen, state.pumpCounts]);

  if (!isOpen) return null;

  const adjust = (key: keyof PumpCounts, delta: number, min: number, max: number) => {
    setCounts((prev) => ({
      ...prev,
      [key]: Math.max(min, Math.min(max, prev[key] + delta)),
    }));
  };

  const handleSave = () => {
    updatePumpCounts(counts);
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-[16px] shadow-2xl overflow-hidden border border-[#E6E0D6]">
        <div className="px-5 py-4 border-b border-[#E6E0D6] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#2A0E0E]">
                {t.pumpCountSettings}
              </h3>
              <p className="text-xs text-[#7A6B6B]">{t.pumpSetupDesc}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pump setup"
            className="p-2 rounded-xl text-[#7A6B6B] hover:text-[#2A0E0E] hover:bg-[#F4F1EC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          {fuelRows.map(({ key, shortLabel, label, min, max, badgeClass }) => (
            <div
              key={key}
              className="flex items-center justify-between p-3.5 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6]"
            >
              <div>
                <span
                  className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1 ${badgeClass}`}
                >
                  {shortLabel} ({min}–{max})
                </span>
                <div className="font-bold text-[#2A0E0E] text-sm">{label}</div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => adjust(key, -1, min, max)}
                  disabled={counts[key] <= min}
                  aria-label={`Decrease ${label}`}
                  className="w-10 h-10 rounded-xl bg-white border border-[#E6E0D6] shadow-xs flex items-center justify-center text-[#2A0E0E] hover:bg-[#F9F7F4] active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-lg font-extrabold text-[#2A0E0E] tabular-nums">
                  {counts[key]}
                </span>
                <button
                  type="button"
                  onClick={() => adjust(key, 1, min, max)}
                  disabled={counts[key] >= max}
                  aria-label={`Increase ${label}`}
                  className="w-10 h-10 rounded-xl bg-[#560B0B] text-[#EAD2AC] shadow-xs flex items-center justify-center hover:bg-[#3B0606] active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-4 bg-[#F9F7F4] border-t border-[#E6E0D6] flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl border border-[#E6E0D6] bg-white font-bold text-sm text-[#2A0E0E] hover:bg-[#F4F1EC] cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 px-4 rounded-xl bg-[#560B0B] hover:bg-[#3B0606] font-bold text-sm text-[#EAD2AC] shadow-md shadow-[#560B0B]/20 cursor-pointer"
          >
            {t.save}
          </button>
        </div>
      </div>
    </div>
  );
};
