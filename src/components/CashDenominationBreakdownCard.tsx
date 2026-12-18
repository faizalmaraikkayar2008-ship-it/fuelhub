import React from 'react';
import {
  Banknote,
  CheckCircle2,
  Pencil,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { Denominations, ShiftSummarySnapshot } from '../types/fuelHub';
import { formatCurrency2, toNonNegInt, toNum } from '../utils/calculations';
import { getStrings } from '../utils/i18n';

const DENOM_ROWS: {
  key: keyof Denominations;
  label: string;
  multiplier: number | null;
  badgeColor: string;
}[] = [
  { key: 'n500', label: '₹500', multiplier: 500, badgeColor: 'bg-[#3B0606] text-[#EAD2AC]' },
  { key: 'n200', label: '₹200', multiplier: 200, badgeColor: 'bg-[#560B0B] text-[#EAD2AC]' },
  { key: 'n100', label: '₹100', multiplier: 100, badgeColor: 'bg-[#560B0B]/85 text-white' },
  { key: 'n50', label: '₹50', multiplier: 50, badgeColor: 'bg-[#EAD2AC] text-[#560B0B]' },
  { key: 'n20', label: '₹20', multiplier: 20, badgeColor: 'bg-[#A3A8A2]/35 text-[#2A0E0E]' },
  { key: 'n10', label: '₹10', multiplier: 10, badgeColor: 'bg-[#F4F1EC] border border-[#E6E0D6] text-[#2A0E0E]' },
  { key: 'coins', label: 'Coins', multiplier: null, badgeColor: 'bg-[#EAD2AC] text-[#560B0B]' },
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
  const { state } = useFuelHub();
  const t = getStrings(state.language);
  const isExact = Math.abs(summary.difference) < 0.01;
  const isExcess = summary.difference > 0.01;

  return (
    <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
      <div className="px-4 py-3.5 border-b border-[#E6E0D6] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center">
            <Banknote className="w-4 h-4" />
          </div>
          <h3 className="text-sm sm:text-base font-black text-[#2A0E0E]">
            {t.savedCashDenomination}
          </h3>
        </div>

        {onEditDenomination && (
          <button
            type="button"
            onClick={onEditDenomination}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F4F1EC] border border-[#E6E0D6] hover:border-[#560B0B]/40 text-xs font-bold text-[#560B0B] cursor-pointer shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
            {t.edit}
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {!hasSavedDenomination ? (
          <div className="rounded-[12px] bg-[#F4F1EC] border border-dashed border-[#A3A8A2] p-4 text-center space-y-2">
            <p className="text-xs font-semibold text-[#7A6B6B]">
              No cash denomination saved yet for this shift.
            </p>
            {onEditDenomination && (
              <button
                type="button"
                onClick={onEditDenomination}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#560B0B] text-[#EAD2AC] text-xs font-bold cursor-pointer"
              >
                Go to Denomination
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E6E0D6]/70 rounded-[12px] border border-[#E6E0D6] bg-[#F4F1EC]/60 overflow-hidden">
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
                      {row.key === 'coins' ? t.coins : row.label}
                    </span>
                    <span className="font-bold text-[#2A0E0E]">
                      {row.multiplier !== null ? `× ${count}` : t.total}
                    </span>
                  </div>
                  <span className="font-black text-[#2A0E0E]">
                    {formatCurrency2(rowTotal)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Total Cash in Hand */}
        <div className="flex items-center justify-between px-4 py-3 rounded-[12px] bg-gradient-to-br from-[#560B0B] to-[#3B0606] border border-[#EAD2AC]/30 text-white">
          <span className="text-xs font-extrabold uppercase tracking-wider text-white/85">
            {t.totalCashInHand}
          </span>
          <span className="text-xl font-black text-[#EAD2AC] tabular-nums">
            {formatCurrency2(summary.totalCashInHand)}
          </span>
        </div>

        {/* Excess / Shortage Difference */}
        <div
          className={`p-3.5 rounded-[12px] border flex items-center justify-between ${
            isExact
              ? 'bg-[#EAD2AC]/30 border-[#560B0B]/25 text-[#560B0B]'
              : isExcess
              ? 'bg-[#3B0606] border-[#EAD2AC]/40 text-[#EAD2AC]'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isExact ? (
              <CheckCircle2 className="w-5 h-5 text-[#560B0B] shrink-0" />
            ) : isExcess ? (
              <TrendingUp className="w-5 h-5 text-[#EAD2AC] shrink-0" />
            ) : (
              <TrendingDown className="w-5 h-5 text-[#DC2626] shrink-0" />
            )}
            <div>
              <div className="text-xs font-black uppercase tracking-wider">
                {isExact ? t.cashTallyExact : isExcess ? t.excess : t.shortage}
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
