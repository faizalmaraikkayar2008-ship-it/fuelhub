import React, { useEffect, useState } from 'react';
import { Banknote, CheckCircle2, Mic, Pencil, RotateCcw } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { Denominations } from '../../types/fuelHub';
import {
  calculateDenominationsTotal,
  formatCurrency2,
  toNonNegInt,
  toNum,
} from '../../utils/calculations';
import { getStrings } from '../../utils/i18n';

const DENOM_ROWS: {
  key: keyof Denominations;
  label: string;
  multiplier: number | null;
  badgeStyle: string;
}[] = [
  { key: 'n500', label: '₹500', multiplier: 500, badgeStyle: 'bg-[#3B0606] text-[#EAD2AC]' },
  { key: 'n200', label: '₹200', multiplier: 200, badgeStyle: 'bg-[#560B0B] text-[#EAD2AC]' },
  { key: 'n100', label: '₹100', multiplier: 100, badgeStyle: 'bg-[#560B0B]/85 text-white' },
  { key: 'n50', label: '₹50', multiplier: 50, badgeStyle: 'bg-[#EAD2AC] text-[#560B0B]' },
  { key: 'n20', label: '₹20', multiplier: 20, badgeStyle: 'bg-[#A3A8A2]/35 text-[#2A0E0E]' },
  { key: 'n10', label: '₹10', multiplier: 10, badgeStyle: 'bg-[#F4F1EC] border border-[#E6E0D6] text-[#2A0E0E]' },
  { key: 'coins', label: 'Coins', multiplier: null, badgeStyle: 'bg-[#EAD2AC] text-[#560B0B]' },
];

const EMPTY_DRAFT: Denominations = {
  n500: '',
  n200: '',
  n100: '',
  n50: '',
  n20: '',
  n10: '',
  coins: '',
};

export const DenominationTab: React.FC<{ onOpenVoiceEntry?: () => void }> = ({
  onOpenVoiceEntry,
}) => {
  const { state, summary, saveDenominations, deleteDenominations } = useFuelHub();
  const t = getStrings(state.language);

  const hasSavedDenomination =
    Boolean(state.denominationsSavedAt) ||
    Object.values(state.denominations).some((v) => String(v).trim() !== '');

  const [draft, setDraft] = useState<Denominations>(state.denominations);
  const [isEditing, setIsEditing] = useState<boolean>(!hasSavedDenomination);

  useEffect(() => {
    setDraft(state.denominations);
    const saved =
      Boolean(state.denominationsSavedAt) ||
      Object.values(state.denominations).some((v) => String(v).trim() !== '');
    if (!saved) {
      setIsEditing(true);
    }
  }, [state.denominations, state.denominationsSavedAt]);

  const activeTotal = calculateDenominationsTotal(
    isEditing ? draft : state.denominations
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveDenominations(draft);
    setIsEditing(false);
  };

  const handleClearReset = () => {
    deleteDenominations();
    setDraft({ ...EMPTY_DRAFT });
    setIsEditing(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <div>
          <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
            {t.navDenomination}
          </h1>
          <p className="text-xs font-medium text-[#7A6B6B] mt-0.5">
            {hasSavedDenomination && !isEditing
              ? t.denominationSubtitleSaved
              : t.denominationSubtitleEnter}
          </p>
        </div>

        {hasSavedDenomination && !isEditing && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#560B0B] text-[#EAD2AC] text-xs font-extrabold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {t.savedBadge}
          </span>
        )}
      </div>

      {/* Bank-grade Cash Counter Card */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden"
      >
        <div className="px-4 py-2.5 border-b border-[#E6E0D6] flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.navDenomination}
          </span>
          {onOpenVoiceEntry && (
            <button
              type="button"
              onClick={onOpenVoiceEntry}
              aria-label={t.speakBtn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] text-xs font-extrabold shadow-2xs cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{t.speakBtn}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-[84px_1fr_112px] sm:grid-cols-[100px_1fr_132px] items-center gap-2 px-4 py-2.5 bg-[#F4F1EC] border-b border-[#E6E0D6] text-[10px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
          <span>{t.note}</span>
          <span className="text-center">{t.count}</span>
          <span className="text-right">{t.total}</span>
        </div>

        <div className="divide-y divide-[#E6E0D6]/70">
          {DENOM_ROWS.map((row) => {
            const rawVal = (isEditing ? draft : state.denominations)[row.key];
            const count =
              row.multiplier === null
                ? Math.max(0, toNum(rawVal))
                : toNonNegInt(rawVal);
            const rowTotal =
              row.multiplier === null ? count : count * row.multiplier;

            return (
              <div
                key={row.key}
                className="grid grid-cols-[84px_1fr_112px] sm:grid-cols-[100px_1fr_132px] items-center gap-2.5 px-4 py-3"
              >
                <span
                  className={`inline-flex items-center justify-center py-2 px-2.5 rounded-xl text-xs font-extrabold tracking-tight ${row.badgeStyle}`}
                >
                  {row.key === 'coins' ? t.coins : row.label}
                </span>

                <div className="flex items-center justify-center gap-2">
                  <span className="text-sm font-extrabold text-[#7A6B6B] select-none">
                    {row.multiplier !== null ? '×' : '₹'}
                  </span>
                  {isEditing ? (
                    <input
                      type="number"
                      inputMode={row.multiplier !== null ? 'numeric' : 'decimal'}
                      min="0"
                      step={row.multiplier !== null ? '1' : 'any'}
                      placeholder={row.multiplier !== null ? '0' : '0.00'}
                      value={rawVal}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [row.key]: e.target.value,
                        }))
                      }
                      className="w-full max-w-[130px] px-3 py-2 rounded-[12px] bg-[#F4F1EC] border border-transparent text-center text-base font-black text-[#2A0E0E] tabular-nums focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
                    />
                  ) : (
                    <span className="px-4 py-2 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6] text-base font-black text-[#2A0E0E] tabular-nums min-w-[72px] text-center">
                      {row.multiplier !== null ? count : formatCurrency2(count)}
                    </span>
                  )}
                </div>

                <div className="text-right text-sm sm:text-base font-black text-[#2A0E0E] tabular-nums">
                  {formatCurrency2(rowTotal)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Total Cash in Hand Bar */}
        <div className="bg-gradient-to-br from-[#560B0B] to-[#3B0606] text-white px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-[#EAD2AC]/30 flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5 text-[#EAD2AC]" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/85">
                {t.totalCashInHand}
              </div>
              <div className="text-[11px] text-[#A3A8A2] font-medium">
                {isEditing ? 'Live counted total' : 'Saved for settlement'}
              </div>
            </div>
          </div>
          <div className="text-2xl font-black text-[#EAD2AC] tabular-nums">
            {formatCurrency2(activeTotal)}
          </div>
        </div>

        {/* Action Bar */}
        <div className="p-4 bg-[#F4F1EC] border-t border-[#E6E0D6] flex flex-wrap gap-2.5">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleClearReset}
                className="px-4 py-3 rounded-[12px] bg-white border border-[#E6E0D6] hover:bg-[#F9F7F4] text-[#2A0E0E] font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {t.clear}
              </button>
              <button
                type="submit"
                className="flex-1 py-3 px-5 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-sm shadow-sm cursor-pointer"
              >
                {t.save}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleClearReset}
                className="px-4 py-3 rounded-[12px] bg-white border border-[#E6E0D6] hover:bg-red-50 hover:border-red-200 hover:text-[#DC2626] text-[#2A0E0E] font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {t.clear}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(state.denominations);
                  setIsEditing(true);
                }}
                className="flex-1 py-3 px-5 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-sm shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Pencil className="w-4 h-4 text-[#EAD2AC]" />
                {t.edit}
              </button>
            </>
          )}
        </div>
      </form>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B] block">
            {t.expectedCash}
          </span>
          <div className="text-xl font-black text-[#2A0E0E] tabular-nums mt-1">
            {formatCurrency2(summary.finalNetSales)}
          </div>
        </div>

        <div className="bg-[#EAD2AC] rounded-[16px] p-4 border border-[#560B0B]/20 shadow-sm text-[#560B0B]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#560B0B]/80 block">
            {t.difference}
          </span>
          <div className="text-xl font-black tabular-nums mt-1">
            {formatCurrency2(activeTotal - summary.finalNetSales)}
          </div>
        </div>
      </section>
    </div>
  );
};
