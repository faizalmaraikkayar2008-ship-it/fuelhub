import React from 'react';
import { useFuelHub } from '../../context/FuelHubContext';
import { calculatePaytm, formatCurrency2 } from '../../utils/calculations';

export const PaytmTab: React.FC = () => {
  const { state, updatePaytm } = useFuelHub();
  const paytmCalc = calculatePaytm(state.paytm);

  return (
    <div className="space-y-4">
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#0B0B0C] tracking-tight">
          Paytm
        </h1>
        <p className="text-xs font-medium text-[#64748B] mt-0.5">
          Night Paytm − Yesterday Paytm = Normal + Extra = Today Paytm
        </p>
      </div>

      {/* Top Card: PAYTM CALCULATOR */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-[0_2px_10px_rgba(11,11,12,0.04)] space-y-3.5">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
          PAYTM CALCULATOR
        </h2>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="paytm-night"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1"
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
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F9] border border-transparent text-lg font-black tabular-nums text-[#0B0B0C] focus:outline-none focus:bg-white focus:border-[#093E78] focus:ring-2 focus:ring-[#B8F200]/50"
            />
          </div>

          <div>
            <label
              htmlFor="paytm-yesterday"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1"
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
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F9] border border-transparent text-lg font-black tabular-nums text-[#0B0B0C] focus:outline-none focus:bg-white focus:border-[#093E78] focus:ring-2 focus:ring-[#B8F200]/50"
            />
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[12px] bg-[#093E78]/[0.06] border border-[#093E78]/20">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#093E78]">
              3. NORMAL PAYTM (NIGHT − YESTERDAY)
            </span>
            <span className="text-base font-black text-[#093E78] tabular-nums">
              {formatCurrency2(paytmCalc.normalPaytm)}
            </span>
          </div>

          <div>
            <label
              htmlFor="paytm-extra"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1"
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
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F9] border border-transparent text-lg font-black tabular-nums text-[#0B0B0C] focus:outline-none focus:bg-white focus:border-[#093E78] focus:ring-2 focus:ring-[#B8F200]/50"
            />
          </div>
        </div>
      </section>

      {/* Middle Summary Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-[#0B0B0C] rounded-[16px] p-4 border border-[#093E78]/60 shadow-sm text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/75 block">
            NORMAL PAYTM
          </span>
          <div className="text-2xl font-black text-[#B8F200] tabular-nums mt-1">
            {formatCurrency2(paytmCalc.normalPaytm)}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#093E78] to-[#062952] rounded-[16px] p-4 border border-[#B8F200]/35 shadow-md shadow-[#093E78]/25 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/85 block">
            TODAY PAYTM
          </span>
          <div className="text-2xl font-black text-[#B8F200] tabular-nums mt-1">
            {formatCurrency2(paytmCalc.todayPaytm)}
          </div>
        </div>
      </section>

      {/* Line-by-Line Breakdown Card */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0]">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
            CALCULATION BREAKDOWN
          </h2>
        </div>
        <div className="divide-y divide-[#E2E8F0]/70 text-sm">
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-[#334155]">Night Paytm</span>
            <span className="font-extrabold text-[#0B0B0C] tabular-nums">
              {formatCurrency2(paytmCalc.nightPaytm)}
            </span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-[#334155]">(−) Yesterday Paytm</span>
            <span className="font-extrabold text-[#DC2626] tabular-nums">
              {formatCurrency2(paytmCalc.yesterdayPaytm)}
            </span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between bg-[#F1F5F9]/70">
            <span className="font-extrabold text-[#0B0B0C]">= Normal Paytm</span>
            <span className="font-black text-[#0B0B0C] tabular-nums">
              {formatCurrency2(paytmCalc.normalPaytm)}
            </span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-[#334155]">(+) Extra Paytm</span>
            <span className="font-extrabold text-[#093E78] tabular-nums">
              {formatCurrency2(paytmCalc.extraPaytm)}
            </span>
          </div>
          <div className="px-4 py-3 flex items-center justify-between bg-[#093E78] text-white">
            <span className="font-black">= Today Paytm</span>
            <span className="text-base font-black text-[#B8F200] tabular-nums">
              {formatCurrency2(paytmCalc.todayPaytm)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
