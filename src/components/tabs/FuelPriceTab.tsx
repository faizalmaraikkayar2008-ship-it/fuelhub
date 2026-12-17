import React, { useEffect, useState } from 'react';
import { CheckCircle2, Droplets, Fuel, Tag, Zap } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { FuelPrices } from '../../types/fuelHub';
import { formatCurrency2, toNum } from '../../utils/calculations';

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
      label: 'PETROL PRICE / L (₹)',
      subtitle: `Auto-fills all ${state.pumpCounts.petrol} Petrol pumps & Accounts`,
      badgeClass: 'bg-[#0F5132]/10 text-[#0F5132]',
      icon: Fuel,
    },
    {
      key: 'diesel',
      label: 'DIESEL PRICE / L (₹)',
      subtitle: `Auto-fills all ${state.pumpCounts.diesel} Diesel pumps & Accounts`,
      badgeClass: 'bg-[#F59E0B]/20 text-[#92400E]',
      icon: Droplets,
    },
    {
      key: 'powerPetrol',
      label: 'POWER PETROL PRICE / L (₹)',
      subtitle: `Auto-fills all ${state.pumpCounts.powerPetrol} Power Petrol pumps & Accounts`,
      badgeClass: 'bg-[#F3F4F6] text-[#111827]',
      icon: Zap,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#111827] tracking-tight">
          Fuel Price
        </h1>
        <p className="text-xs font-medium text-[#6B7280] mt-0.5">
          Saved rates auto-fill all pump cards and credit accounts
        </p>
      </div>

      {/* Today's Rates Banner */}
      <div className="bg-[#0F5132] rounded-[16px] p-4 text-white shadow-md shadow-[#0F5132]/20 flex items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold text-emerald-100 uppercase tracking-wider">
            TODAY&apos;S FUEL RATES
          </span>
          <div className="flex flex-wrap gap-2.5 mt-1.5 text-sm font-black tabular-nums">
            <span>
              P: {toNum(state.fuelPrices.petrol) > 0 ? formatCurrency2(toNum(state.fuelPrices.petrol)) : '—'}
            </span>
            <span className="text-emerald-200/50">•</span>
            <span>
              D: {toNum(state.fuelPrices.diesel) > 0 ? formatCurrency2(toNum(state.fuelPrices.diesel)) : '—'}
            </span>
            <span className="text-emerald-200/50">•</span>
            <span>
              PP:{' '}
              {toNum(state.fuelPrices.powerPetrol) > 0
                ? formatCurrency2(toNum(state.fuelPrices.powerPetrol))
                : '—'}
            </span>
          </div>
        </div>
        <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
          <Tag className="w-5 h-5 text-[#F59E0B]" />
        </div>
      </div>

      {/* Fuel Price Form Card */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 sm:p-5 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-4">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
          SET FUEL PRICES
        </h2>

        <form onSubmit={handleSave} className="space-y-3.5">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.key}
                className="p-3.5 rounded-[12px] bg-[#F4F6F0]/60 border border-[#E5E7EB] space-y-2"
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
                      className="block text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]"
                    >
                      {row.label}
                    </label>
                    <span className="block text-[11px] font-medium text-[#6B7280]">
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
                  className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-lg font-black tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
                />
              </div>
            );
          })}

          {savedNotice && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-[12px] bg-[#ECFDF5] border border-[#0F5132]/20 text-[#0F5132] text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Fuel prices saved and applied to all pump cards!</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 px-5 rounded-[12px] bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-sm shadow-sm transition-colors cursor-pointer"
          >
            Save Fuel Prices
          </button>
        </form>
      </section>
    </div>
  );
};
