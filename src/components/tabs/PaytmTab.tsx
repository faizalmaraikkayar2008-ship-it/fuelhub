import React from 'react';
import { useFuelHub } from '../../context/FuelHubContext';
import { calculatePaytm, formatCurrency2 } from '../../utils/calculations';

export const PaytmTab: React.FC = () => {
  const { state, updatePaytm } = useFuelHub();
  const paytmCalc = calculatePaytm(state.paytm);

  return (
    <div className="space-y-4">
      {/* Page Title */}
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#111827] tracking-tight">
          Paytm
        </h1>
        <p className="text-xs font-medium text-[#6B7280] mt-0.5">
          Night Paytm − Yesterday Paytm = Normal + Extra = Today Paytm
        </p>
      </div>

      {/* Top Card: PAYTM CALCULATOR */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-3.5">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
          PAYTM CALCULATOR
        </h2>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="paytm-night"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              1. NIGHT PAYTM (₹)
            </label>
            <input
              id="paytm-night"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.paytm.nightPaytm}
              onChange={(e) => updatePaytm('nightPaytm', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-lg font-black tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>

          <div>
            <label
              htmlFor="paytm-yesterday"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              2. YESTERDAY PAYTM (₹)
            </label>
            <input
              id="paytm-yesterday"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.paytm.yesterdayPaytm}
              onChange={(e) => updatePaytm('yesterdayPaytm', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-lg font-black tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[12px] bg-[#FEF3C7] border border-[#F59E0B]/40">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#111827]">
              3. NORMAL PAYTM (NIGHT − YESTERDAY)
            </span>
            <span className="text-base font-black text-[#111827] tabular-nums">
              {formatCurrency2(paytmCalc.normalPaytm)}
            </span>
          </div>

          <div>
            <label
              htmlFor="paytm-extra"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              4. + ADD EXTRA PAYTM (₹)
            </label>
            <input
              id="paytm-extra"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.paytm.extraPaytm}
              onChange={(e) => updatePaytm('extraPaytm', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-lg font-black tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>
        </div>
      </section>

      {/* Middle Summary Cards: NORMAL PAYTM (Yellow) & TODAY PAYTM (Dark Green) */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-[#F59E0B] rounded-[16px] p-4 shadow-sm text-[#111827]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#111827]/75 block">
            NORMAL PAYTM
          </span>
          <div className="text-2xl font-black tabular-nums mt-1">
            {formatCurrency2(paytmCalc.normalPaytm)}
          </div>
        </div>

        <div className="bg-[#0F5132] rounded-[16px] p-4 shadow-md shadow-[#0F5132]/20 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100 block">
            TODAY PAYTM
          </span>
          <div className="text-2xl font-black text-white tabular-nums mt-1">
            {formatCurrency2(paytmCalc.todayPaytm)}
          </div>
        </div>
      </section>

      {/* Line-by-Line Breakdown Card */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB]">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            CALCULATION BREAKDOWN
          </h2>
        </div>
        <div className="divide-y divide-[#E5E7EB]/70 text-sm">
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-[#374151]">Night Paytm</span>
            <span className="font-extrabold text-[#111827] tabular-nums">
              {formatCurrency2(paytmCalc.nightPaytm)}
            </span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-[#374151]">(−) Yesterday Paytm</span>
            <span className="font-extrabold text-[#DC2626] tabular-nums">
              {formatCurrency2(paytmCalc.yesterdayPaytm)}
            </span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between bg-[#F4F6F0]/60">
            <span className="font-extrabold text-[#111827]">= Normal Paytm</span>
            <span className="font-black text-[#111827] tabular-nums">
              {formatCurrency2(paytmCalc.normalPaytm)}
            </span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-[#374151]">(+) Extra Paytm</span>
            <span className="font-extrabold text-[#0F5132] tabular-nums">
              {formatCurrency2(paytmCalc.extraPaytm)}
            </span>
          </div>
          <div className="px-4 py-3 flex items-center justify-between bg-[#ECFDF5]">
            <span className="font-black text-[#0F5132]">= Today Paytm</span>
            <span className="text-base font-black text-[#0F5132] tabular-nums">
              {formatCurrency2(paytmCalc.todayPaytm)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
