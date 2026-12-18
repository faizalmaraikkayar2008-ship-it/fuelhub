import React from 'react';
import {
  Banknote,
  CheckCircle2,
  Pencil,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { Denominations, ShiftSummarySnapshot } from '../types/fuelHub';
import { formatCurrency2, toNonNegInt, toNum } from '../utils/calculations';

const DENOM_ROWS: {
  key: keyof Denominations;
  label: string;
  multiplier: number | null;
  badgeColor: string;
}[] = [
  { key: 'n500', label: '₹500', multiplier: 500, badgeColor: 'bg-[#0B0B0C] text-[#B8F200]' },
  { key: 'n200', label: '₹200', multiplier: 200, badgeColor: 'bg-[#093E78] text-white' },
  { key: 'n100', label: '₹100', multiplier: 100, badgeColor: 'bg-[#093E78]/85 text-[#B8F200]' },
  { key: 'n50', label: '₹50', multiplier: 50, badgeColor: 'bg-[#0B0B0C]/85 text-white' },
  { key: 'n20', label: '₹20', multiplier: 20, badgeColor: 'bg-[#093E78]/15 text-[#093E78]' },
  { key: 'n10', label: '₹10', multiplier: 10, badgeColor: 'bg-[#0B0B0C]/10 text-[#0B0B0C]' },
  { key: 'coins', label: 'Coins', multiplier: null, badgeColor: 'bg-[#B8F200] text-[#0B0B0C]' },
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
    <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
      <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#093E78] text-[#B8F200] flex items-center justify-center">
            <Banknote className="w-4 h-4" />
          </div>
          <h3 className="text-sm sm:text-base font-black text-[#0B0B0C]">
            Saved Cash Denomination
          </h3>
        </div>

        {onEditDenomination && (
          <button
            type="button"
            onClick={onEditDenomination}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] hover:border-[#093E78]/40 text-xs font-bold text-[#093E78] cursor-pointer shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
            {hasSavedDenomination ? 'Edit Cash' : 'Enter Cash'}
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {!hasSavedDenomination ? (
          <div className="rounded-[12px] bg-[#F1F5F9] border border-dashed border-[#CBD5E1] p-4 text-center space-y-2">
            <p className="text-xs font-semibold text-[#64748B]">
              No cash denomination saved yet for this shift.
            </p>
            {onEditDenomination && (
              <button
                type="button"
                onClick={onEditDenomination}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#093E78] text-white text-xs font-bold cursor-pointer"
              >
                Go to Denomination
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]/70 rounded-[12px] border border-[#E2E8F0] bg-[#F1F5F9]/60 overflow-hidden">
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
                    <span className="font-bold text-[#334155]">
                      {row.multiplier !== null ? `× ${count}` : 'Total'}
                    </span>
                  </div>
                  <span className="font-black text-[#0B0B0C]">
                    {formatCurrency2(rowTotal)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Total Cash in Hand */}
        <div className="flex items-center justify-between px-4 py-3 rounded-[12px] bg-gradient-to-br from-[#093E78] to-[#062952] border border-[#B8F200]/35 text-white">
          <span className="text-xs font-extrabold uppercase tracking-wider text-white/85">
            Total Cash in Hand
          </span>
          <span className="text-xl font-black text-[#B8F200] tabular-nums">
            {formatCurrency2(summary.totalCashInHand)}
          </span>
        </div>

        {/* Excess / Shortage Difference */}
        <div
          className={`p-3.5 rounded-[12px] border flex items-center justify-between ${
            isExact
              ? 'bg-[#093E78]/[0.07] border-[#093E78]/25 text-[#093E78]'
              : isExcess
              ? 'bg-[#0B0B0C] border-[#B8F200]/50 text-[#B8F200]'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isExact ? (
              <CheckCircle2 className="w-5 h-5 text-[#093E78] shrink-0" />
            ) : isExcess ? (
              <TrendingUp className="w-5 h-5 text-[#B8F200] shrink-0" />
            ) : (
              <TrendingDown className="w-5 h-5 text-[#DC2626] shrink-0" />
            )}
            <div>
              <div className="text-xs font-black uppercase tracking-wider">
                {isExact ? 'Cash Tally Exact' : isExcess ? 'Excess' : 'Shortage'}
              </div>
              <div className="text-xs opacity-85 tabular-nums">
                Cash ({formatCurrency2(summary.totalCashInHand)}) − Final Net (
                {formatCurrency2(summary.finalNetSales)})
              </div>
            </div>
          </div>
          <div className="text-lg font-black tabular-nums">
            {isExact
              ? '₹0.00'
              : isExcess
              ? `+${formatCurrency2(summary.difference)}`
              : formatCurrency2(summary.difference)}
          </div>
        </div>
      </div>
    </section>
  );
};
