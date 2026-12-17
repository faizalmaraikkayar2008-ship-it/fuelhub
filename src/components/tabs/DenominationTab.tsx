import React, { useEffect, useState } from 'react';
import { Banknote, CheckCircle2, Pencil, RotateCcw } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { Denominations } from '../../types/fuelHub';
import {
  calculateDenominationsTotal,
  formatCurrency2,
  toNonNegInt,
  toNum,
} from '../../utils/calculations';

const DENOM_ROWS: {
  key: keyof Denominations;
  label: string;
  multiplier: number | null;
  badgeStyle: string;
}[] = [
  { key: 'n500', label: '₹500', multiplier: 500, badgeStyle: 'bg-[#111827] text-white' },
  { key: 'n200', label: '₹200', multiplier: 200, badgeStyle: 'bg-amber-600 text-white' },
  { key: 'n100', label: '₹100', multiplier: 100, badgeStyle: 'bg-indigo-600 text-white' },
  { key: 'n50', label: '₹50', multiplier: 50, badgeStyle: 'bg-cyan-700 text-white' },
  { key: 'n20', label: '₹20', multiplier: 20, badgeStyle: 'bg-[#0F5132] text-white' },
  { key: 'n10', label: '₹10', multiplier: 10, badgeStyle: 'bg-orange-700 text-white' },
  { key: 'coins', label: 'Coins', multiplier: null, badgeStyle: 'bg-[#F59E0B] text-[#111827]' },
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

export const DenominationTab: React.FC = () => {
  const { state, summary, saveDenominations, deleteDenominations } = useFuelHub();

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
      {/* Page Title */}
      <div className="flex items-center justify-between px-0.5">
        <div>
          <h1 className="text-xl font-black text-[#111827] tracking-tight">
            Denomination
          </h1>
          <p className="text-xs font-medium text-[#6B7280] mt-0.5">
            {hasSavedDenomination && !isEditing
              ? 'Saved for current shift'
              : 'Enter note counts and coins'}
          </p>
        </div>

        {hasSavedDenomination && !isEditing && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ECFDF5] border border-[#0F5132]/20 text-[#0F5132] text-xs font-extrabold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Saved
          </span>
        )}
      </div>

      {/* Bank-grade Cash Counter Card */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-[16px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)] overflow-hidden"
      >
        <div className="grid grid-cols-[84px_1fr_112px] sm:grid-cols-[100px_1fr_132px] items-center gap-2 px-4 py-2.5 bg-[#F4F6F0] border-b border-[#E5E7EB] text-[10px] font-extrabold uppercase tracking-wider text-[#6B7280]">
          <span>NOTE</span>
          <span className="text-center">COUNT</span>
          <span className="text-right">TOTAL</span>
        </div>

        <div className="divide-y divide-[#E5E7EB]/70">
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
                  {row.label}
                </span>

                <div className="flex items-center justify-center gap-2">
                  <span className="text-sm font-extrabold text-[#6B7280] select-none">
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
                      className="w-full max-w-[130px] px-3 py-2 rounded-[12px] bg-[#F3F4F6] border border-transparent text-center text-base font-black text-[#111827] tabular-nums focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
                    />
                  ) : (
                    <span className="px-4 py-2 rounded-[12px] bg-[#F3F4F6] border border-[#E5E7EB] text-base font-black text-[#111827] tabular-nums min-w-[72px] text-center">
                      {row.multiplier !== null ? count : formatCurrency2(count)}
                    </span>
                  )}
                </div>

                <div className="text-right text-sm sm:text-base font-black text-[#111827] tabular-nums">
                  {formatCurrency2(rowTotal)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Total Cash in Hand Bar */}
        <div className="bg-[#0F5132] text-white px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5 text-[#F59E0B]" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100">
                TOTAL CASH IN HAND
              </div>
              <div className="text-[11px] text-emerald-100/80 font-medium">
                {isEditing ? 'Live counted total' : 'Saved for settlement'}
              </div>
            </div>
          </div>
          <div className="text-2xl font-black text-[#F59E0B] tabular-nums">
            {formatCurrency2(activeTotal)}
          </div>
        </div>

        {/* Action Bar */}
        <div className="p-4 bg-[#F4F6F0]/70 border-t border-[#E5E7EB] flex flex-wrap gap-2.5">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleClearReset}
                className="px-4 py-3 rounded-[12px] bg-white border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Clear
              </button>
              <button
                type="submit"
                className="flex-1 py-3 px-5 rounded-[12px] bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-sm shadow-sm cursor-pointer"
              >
                Save
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleClearReset}
                className="px-4 py-3 rounded-[12px] bg-white border border-[#E5E7EB] hover:bg-red-50 hover:border-red-200 hover:text-[#DC2626] text-[#111827] font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(state.denominations);
                  setIsEditing(true);
                }}
                className="flex-1 py-3 px-5 rounded-[12px] bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-sm shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Pencil className="w-4 h-4 text-[#F59E0B]" />
                Edit
              </button>
            </>
          )}
        </div>
      </form>

      {/* Summary Cards: EXPECTED CASH & CASH IN HAND */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280] block">
            EXPECTED CASH
          </span>
          <div className="text-xl font-black text-[#111827] tabular-nums mt-1">
            {formatCurrency2(summary.finalNetSales)}
          </div>
        </div>

        <div className="bg-[#F59E0B] rounded-[16px] p-4 shadow-sm text-[#111827]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#111827]/75 block">
            DIFFERENCE
          </span>
          <div className="text-xl font-black tabular-nums mt-1">
            {formatCurrency2(activeTotal - summary.finalNetSales)}
          </div>
        </div>
      </section>
    </div>
  );
};
