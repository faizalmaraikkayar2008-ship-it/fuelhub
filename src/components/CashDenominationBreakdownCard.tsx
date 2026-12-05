import React from 'react';
import {
  Banknote,
  CheckCircle2,
  Pencil,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { Denominations, ShiftSummarySnapshot } from '../types/fuelHub';
import { formatCurrency, toNonNegInt, toNum } from '../utils/calculations';

const DENOM_ROWS: {
  key: keyof Denominations;
  label: string;
  multiplier: number | null;
  badgeColor: string;
}[] = [
  { key: 'n500', label: '₹500', multiplier: 500, badgeColor: 'bg-slate-900 text-white' },
  { key: 'n200', label: '₹200', multiplier: 200, badgeColor: 'bg-amber-600 text-white' },
  { key: 'n100', label: '₹100', multiplier: 100, badgeColor: 'bg-indigo-600 text-white' },
  { key: 'n50', label: '₹50', multiplier: 50, badgeColor: 'bg-cyan-700 text-white' },
  { key: 'n20', label: '₹20', multiplier: 20, badgeColor: 'bg-emerald-700 text-white' },
  { key: 'n10', label: '₹10', multiplier: 10, badgeColor: 'bg-orange-700 text-white' },
  { key: 'coins', label: 'Coins', multiplier: null, badgeColor: 'bg-[#F59E0B] text-slate-950' },
];

interface CashDenominationBreakdownCardProps {
  denominations: Denominations;
  summary: ShiftSummarySnapshot;
  hasSavedDenomination?: boolean;
  onEditDenomination?: () => void;
}

export const CashDenominationBreakdownCard: React.FC<
  CashDenominationBreakdownCardProps
> = ({
  denominations,
  summary,
  hasSavedDenomination = true,
  onEditDenomination,
}) => {
  const isExact = Math.abs(summary.difference) < 0.01;
  const isExcess = summary.difference > 0.01;

  return (
    <section className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
      <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#0F5132] flex items-center justify-center">
            <Banknote className="w-4 h-4" />
          </div>
          <h3 className="text-base font-extrabold text-[#0F5132]">
            Saved Cash Denomination Breakdown
          </h3>
        </div>

        {onEditDenomination && (
          <button
            type="button"
            onClick={onEditDenomination}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F8F9FA] border border-slate-200 hover:border-[#0F5132]/40 text-xs font-bold text-[#0F5132] cursor-pointer shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
            {hasSavedDenomination ? 'Edit Cash' : 'Enter Cash'}
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {!hasSavedDenomination ? (
          <div className="rounded-xl bg-[#F8F9FA] border border-dashed border-slate-300 p-4 text-center space-y-2">
            <p className="text-xs font-semibold text-slate-500">
              No cash denomination saved yet for this shift.
            </p>
            {onEditDenomination && (
              <button
                type="button"
                onClick={onEditDenomination}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F5132] text-white text-xs font-bold cursor-pointer"
              >
                Go to Denomination Tab
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-[#F8F9FA] overflow-hidden">
            {DENOM_ROWS.map((row) => {
              const rawVal = denominations[row.key];
              const count =
                row.multiplier === null
                  ? Math.max(0, toNum(rawVal))
                  : toNonNegInt(rawVal);
              const rowTotal =
                row.multiplier === null ? count : count * row.multiplier;

              return (
                <div
                  key={row.key}
                  className="px-3.5 py-2.5 flex items-center justify-between text-sm tabular-nums"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${row.badgeColor}`}
                    >
                      {row.label}
                    </span>
                    <span className="font-bold text-slate-700">
                      {row.multiplier !== null ? `× ${count}` : 'Total'}
                    </span>
                  </div>
                  <span className="font-extrabold text-slate-900">
                    <span className="text-slate-400 font-bold mr-1">=</span>
                    {formatCurrency(rowTotal)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Total Cash in Hand */}
        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#0F5132] text-white">
          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-100">
            Total Cash in Hand
          </span>
          <span className="text-xl font-extrabold text-[#F59E0B] tabular-nums">
            {formatCurrency(summary.totalCashInHand)}
          </span>
        </div>

        {/* Excess / Shortage Difference */}
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between ${
            isExact
              ? 'bg-emerald-50 border-emerald-200 text-[#0F5132]'
              : isExcess
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isExact ? (
              <CheckCircle2 className="w-5 h-5 text-[#0F5132]" />
            ) : isExcess ? (
              <TrendingUp className="w-5 h-5 text-amber-700" />
            ) : (
              <TrendingDown className="w-5 h-5 text-red-600" />
            )}
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider">
                {isExact ? 'Cash Tally Exact' : isExcess ? 'Excess' : 'Shortage'}
              </div>
              <div className="text-xs opacity-80 tabular-nums">
                Cash in Hand ({formatCurrency(summary.totalCashInHand)}) − Final Net (
                {formatCurrency(summary.finalNetSales)})
              </div>
            </div>
          </div>
          <div className="text-lg font-extrabold tabular-nums">
            {isExact
              ? '₹0'
              : isExcess
              ? `+${formatCurrency(summary.difference)}`
              : formatCurrency(summary.difference)}
          </div>
        </div>
      </div>
    </section>
  );
};
