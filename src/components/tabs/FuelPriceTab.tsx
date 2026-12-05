import React, { useEffect, useState } from 'react';
import { CheckCircle2, Droplets, Fuel, Tag, Zap } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { FuelPrices } from '../../types/fuelHub';
import { formatCurrency, toNum } from '../../utils/calculations';

export const FuelPriceTab: React.FC = () => {
  const { state, updateFuelPrices } = useFuelHub();
  const [prices, setPrices] = useState<FuelPrices>(state.fuelPrices);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setPrices(state.fuelPrices);
  }, [state.fuelPrices]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateFuelPrices(prices);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const rows: {
    key: keyof FuelPrices;
    label: string;
    subtitle: string;
    badgeClass: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      key: 'petrol',
      label: 'Petrol Price / L (₹)',
      subtitle: `Auto-fills all ${state.pumpCounts.petrol} Petrol pumps & Accounts`,
      badgeClass: 'bg-emerald-100 text-[#0F5132]',
      icon: Fuel,
    },
    {
      key: 'diesel',
      label: 'Diesel Price / L (₹)',
      subtitle: `Auto-fills all ${state.pumpCounts.diesel} Diesel pumps & Accounts`,
      badgeClass: 'bg-amber-100 text-amber-800',
      icon: Droplets,
    },
    {
      key: 'powerPetrol',
      label: 'Power Petrol Price / L (₹)',
      subtitle: `Auto-fills all ${state.pumpCounts.powerPetrol} Power Petrol pumps & Accounts`,
      badgeClass: 'bg-slate-200 text-slate-800',
      icon: Zap,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Today's Rates Banner */}
      <div className="bg-[#0F5132] rounded-2xl p-4 text-white shadow-md shadow-[#0F5132]/20 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-emerald-100 uppercase tracking-wider">
            Today&apos;s Fuel Rates
          </span>
          <div className="flex flex-wrap gap-3 mt-1.5 text-sm font-extrabold tabular-nums">
            <span>
              P: {toNum(state.fuelPrices.petrol) > 0 ? formatCurrency(toNum(state.fuelPrices.petrol)) : '—'}
            </span>
            <span className="text-emerald-200/50">•</span>
            <span>
              D: {toNum(state.fuelPrices.diesel) > 0 ? formatCurrency(toNum(state.fuelPrices.diesel)) : '—'}
            </span>
            <span className="text-emerald-200/50">•</span>
            <span>
              PP:{' '}
              {toNum(state.fuelPrices.powerPetrol) > 0
                ? formatCurrency(toNum(state.fuelPrices.powerPetrol))
                : '—'}
            </span>
          </div>
        </div>
        <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
          <Tag className="w-5 h-5 text-[#F59E0B]" />
        </div>
      </div>

      {/* Fuel Price Form */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Set Today&apos;s Fuel Prices
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Saved prices persist across shifts and auto-fill every pump card &amp; Accounts form.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.key}
                className="p-3.5 rounded-2xl bg-[#F8F9FA] border border-slate-200/80 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-xl ${row.badgeClass} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <label
                      htmlFor={`fuel-price-${row.key}`}
                      className="block text-sm font-extrabold text-slate-900"
                    >
                      {row.label}
                    </label>
                    <span className="block text-[11px] font-medium text-slate-500">
                      {row.subtitle}
                    </span>
                  </div>
                </div>
                <input
                  id={`fuel-price-${row.key}`}
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  placeholder="0.00"
                  value={prices[row.key]}
                  onChange={(e) =>
                    setPrices((prev) => ({ ...prev, [row.key]: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-lg font-extrabold tabular-nums text-slate-900 focus:outline-none focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
                />
              </div>
            );
          })}

          {savedNotice && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0F5132] text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Fuel prices saved and applied to all pump cards!</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 px-5 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-sm shadow-sm transition-colors cursor-pointer"
          >
            Save Fuel Prices
          </button>
        </form>
      </section>
    </div>
  );
};
