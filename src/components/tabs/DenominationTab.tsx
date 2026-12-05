import React, { useEffect, useState } from 'react';
import { Banknote, CheckCircle2, Pencil, RotateCcw } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { Denominations } from '../../types/fuelHub';
import {
  calculateDenominationsTotal,
  formatCurrency,
  toNonNegInt,
  toNum,
} from '../../utils/calculations';

const DENOM_ROWS: {
  key: keyof Denominations;
  label: string;
  multiplier: number | null;
  badgeStyle: string;
}[] = [
  { key: 'n500', label: '₹500', multiplier: 500, badgeStyle: 'bg-slate-900 text-white' },
  { key: 'n200', label: '₹200', multiplier: 200, badgeStyle: 'bg-amber-600 text-white' },
  { key: 'n100', label: '₹100', multiplier: 100, badgeStyle: 'bg-indigo-600 text-white' },
  { key: 'n50', label: '₹50', multiplier: 50, badgeStyle: 'bg-cyan-700 text-white' },
  { key: 'n20', label: '₹20', multiplier: 20, badgeStyle: 'bg-emerald-700 text-white' },
  { key: 'n10', label: '₹10', multiplier: 10, badgeStyle: 'bg-orange-700 text-white' },
  { key: 'coins', label: 'Coins', multiplier: null, badgeStyle: 'bg-[#F59E0B] text-slate-950' },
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
  const { state, saveDenominations, deleteDenominations } = useFuelHub();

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
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Cash Denomination
          </h1>
          <p className="text-xs font-medium text-slate-500 mt-0.5">
            {hasSavedDenomination && !isEditing
              ? 'Saved for current shift'
              : 'Enter note counts and coins'}
          </p>
        </div>

        {hasSavedDenomination && !isEditing && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0F5132] text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Saved
          </span>
        )}
      </div>

      {/* Bank-grade 3-Column Cash Counter Card */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden"
      >
        {/* Column Headers */}
        <div className="grid grid-cols-[84px_1fr_112px] sm:grid-cols-[100px_1fr_132px] items-center gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
          <span>Note</span>
          <span className="text-center">Count</span>
          <span className="text-right">Total</span>
        </div>

        {/* Aligned Horizontal Rows */}
        <div className="divide-y divide-slate-100">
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
                {/* Left: Crisp currency badge */}
                <span
                  className={`inline-flex items-center justify-center py-2 px-2.5 rounded-xl text-xs font-extrabold tracking-tight shadow-2xs ${row.badgeStyle}`}
                >
                  {row.label}
                </span>

                {/* Center: × symbol and large numeric input (or saved count) */}
                <div className="flex items-center justify-center gap-2">
                  <span className="text-sm font-extrabold text-slate-400 select-none">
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
                      className="w-full max-w-[130px] px-3 py-2 rounded-xl bg-[#F8F9FA] border border-slate-200 text-center text-base font-extrabold text-slate-900 tabular-nums focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
                    />
                  ) : (
                    <span className="px-4 py-2 rounded-xl bg-[#F8F9FA] border border-slate-200/70 text-base font-extrabold text-slate-900 tabular-nums min-w-[72px] text-center">
                      {row.multiplier !== null ? count : formatCurrency(count)}
                    </span>
                  )}
                </div>

                {/* Right: Bold auto-calculated row total */}
                <div className="text-right text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                  <span className="text-slate-400 font-bold mr-1">=</span>
                  {formatCurrency(rowTotal)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Prominent Total Cash Amount Summary Bar */}
        <div className="bg-[#0F5132] text-white px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5 text-[#F59E0B]" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-100">
                Total Cash Amount
              </div>
              <div className="text-[11px] text-emerald-100/75 font-medium">
                {isEditing ? 'Live counted total' : 'Saved cash in hand'}
              </div>
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#F59E0B] tabular-nums">
            {formatCurrency(activeTotal)}
          </div>
        </div>

        {/* Action Bar: Save Denomination / Edit / Clear / Reset */}
        <div className="p-4 bg-slate-50 border-t border-slate-200/80 flex flex-wrap gap-2.5">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleClearReset}
                className="px-4 py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Clear / Reset
              </button>
              <button
                type="submit"
                className="flex-1 py-3 px-5 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-sm shadow-sm cursor-pointer"
              >
                Save Denomination
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleClearReset}
                className="px-4 py-3 rounded-xl bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-700 font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Clear / Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(state.denominations);
                  setIsEditing(true);
                }}
                className="flex-1 py-3 px-5 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-sm shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Pencil className="w-4 h-4 text-[#F59E0B]" />
                Edit Denomination
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
};
