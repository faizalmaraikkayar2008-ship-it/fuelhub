import React from 'react';
import { Smartphone } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import { calculatePaytm, formatCurrency } from '../../utils/calculations';

export const PaytmTab: React.FC = () => {
  const { state, updatePaytm } = useFuelHub();
  const paytmCalc = calculatePaytm(state.paytm);

  return (
    <div className="space-y-5">
      {/* Today Paytm Banner */}
      <div className="bg-[#0F5132] rounded-2xl p-4 text-white shadow-md shadow-[#0F5132]/20 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-emerald-100 uppercase tracking-wider">
            Today Paytm Total
          </span>
          <div className="text-2xl font-extrabold tabular-nums mt-0.5 text-[#F59E0B]">
            {formatCurrency(paytmCalc.todayPaytm)}
          </div>
        </div>
        <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
          <Smartphone className="w-5 h-5 text-[#F59E0B]" />
        </div>
      </div>

      {/* Night Paytm Calculator Card */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Night Paytm Calculator
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Normal Paytm = Night Paytm − Yesterday Paytm • Today Paytm = Normal + Extra
          </p>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              1. Night Paytm (₹)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.paytm.nightPaytm}
              onChange={(e) => updatePaytm('nightPaytm', e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-[#F8F9FA] border border-slate-200 text-lg font-extrabold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              2. Yesterday Paytm (₹)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.paytm.yesterdayPaytm}
              onChange={(e) => updatePaytm('yesterdayPaytm', e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-[#F8F9FA] border border-slate-200 text-lg font-extrabold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>

          <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-amber-50 border border-amber-200/80">
            <span className="text-xs font-extrabold text-amber-900">
              3. Normal Paytm (Night − Yesterday)
            </span>
            <span className="text-lg font-extrabold text-amber-900 tabular-nums">
              {formatCurrency(paytmCalc.normalPaytm)}
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              4. + Add Extra Paytm (₹)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.paytm.extraPaytm}
              onChange={(e) => updatePaytm('extraPaytm', e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-[#F8F9FA] border border-slate-200 text-lg font-extrabold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>

          <div className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#0F5132] text-white">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-100">
              Today Paytm (Normal + Extra)
            </span>
            <span className="text-xl font-extrabold text-[#F59E0B] tabular-nums">
              {formatCurrency(paytmCalc.todayPaytm)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
