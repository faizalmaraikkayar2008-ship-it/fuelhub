import React from 'react';
import { Mic } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import { calculatePaytm, formatCurrency2 } from '../../utils/calculations';
import { getStrings } from '../../utils/i18n';

export const PaytmTab: React.FC<{ onOpenVoiceEntry?: () => void }> = ({
  onOpenVoiceEntry,
}) => {
  const { state, updatePaytm } = useFuelHub();
  const t = getStrings(state.language);
  const paytmCalc = calculatePaytm(state.paytm);

  return (
    <div className="space-y-4">
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
          {t.navPaytm}
        </h1>
        <p className="text-xs font-medium text-[#7A6B6B] mt-0.5">
          {t.paytmSubtitle}
        </p>
      </div>

      {/* Top Card: PAYTM CALCULATOR */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.paytmCalculator}
          </h2>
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

        <div className="space-y-3">
          <div>
            <label
              htmlFor="paytm-night"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              1. {t.nightPaytm} (₹)
            </label>
            <input
              id="paytm-night"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.paytm.nightPaytm}
              onChange={(e) => updatePaytm('nightPaytm', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-lg font-black tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            />
          </div>

          <div>
            <label
              htmlFor="paytm-yesterday"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              2. {t.yesterdayPaytm} (₹)
            </label>
            <input
              id="paytm-yesterday"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.paytm.yesterdayPaytm}
              onChange={(e) => updatePaytm('yesterdayPaytm', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-lg font-black tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            />
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[12px] bg-[#EAD2AC]/30 border border-[#560B0B]/20">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#560B0B]">
              3. {t.normalPaytmFormula}
            </span>
            <span className="text-base font-black text-[#560B0B] tabular-nums">
              {formatCurrency2(paytmCalc.normalPaytm)}
            </span>
          </div>

          <div>
            <label
              htmlFor="paytm-extra"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              4. (+) {t.extraPaytm} (₹)
            </label>
            <input
              id="paytm-extra"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.paytm.extraPaytm}
              onChange={(e) => updatePaytm('extraPaytm', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-lg font-black tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            />
          </div>
        </div>
      </section>

      {/* Middle Summary Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-[#EAD2AC] rounded-[16px] p-4 border border-[#560B0B]/20 shadow-sm text-[#560B0B]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#560B0B]/80 block">
            {t.normalPaytm}
          </span>
          <div className="text-2xl font-black tabular-nums mt-1">
            {formatCurrency2(paytmCalc.normalPaytm)}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#560B0B] to-[#3B0606] rounded-[16px] p-4 border border-[#EAD2AC]/30 shadow-md shadow-[#560B0B]/25 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/85 block">
            {t.todayPaytm}
          </span>
          <div className="text-2xl font-black text-[#EAD2AC] tabular-nums mt-1">
            {formatCurrency2(paytmCalc.todayPaytm)}
          </div>
        </div>
      </section>

      {/* Line-by-Line Breakdown Card */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E6E0D6]">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.calculationBreakdown}
          </h2>
        </div>
        <div className="divide-y divide-[#E6E0D6]/70 text-sm">
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-[#2A0E0E]">{t.nightPaytm}</span>
            <span className="font-extrabold text-[#2A0E0E] tabular-nums">
              {formatCurrency2(paytmCalc.nightPaytm)}
            </span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-[#2A0E0E]">(−) {t.yesterdayPaytm}</span>
            <span className="font-extrabold text-[#DC2626] tabular-nums">
              {formatCurrency2(paytmCalc.yesterdayPaytm)}
            </span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between bg-[#F4F1EC]/70">
            <span className="font-extrabold text-[#2A0E0E]">= {t.normalPaytm}</span>
            <span className="font-black text-[#2A0E0E] tabular-nums">
              {formatCurrency2(paytmCalc.normalPaytm)}
            </span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-[#2A0E0E]">(+) {t.extraPaytm}</span>
            <span className="font-extrabold text-[#560B0B] tabular-nums">
              {formatCurrency2(paytmCalc.extraPaytm)}
            </span>
          </div>
          <div className="px-4 py-3 flex items-center justify-between bg-[#560B0B] text-[#EAD2AC]">
            <span className="font-black">= {t.todayPaytm}</span>
            <span className="text-base font-black tabular-nums">
              {formatCurrency2(paytmCalc.todayPaytm)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
