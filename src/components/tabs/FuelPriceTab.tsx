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
      badgeClass: 'bg-[#560B0B] text-[#EAD2AC]',
      icon: Fuel,
    },
    {
      key: 'diesel',
      label: 'DIESEL PRICE / L (₹)',
      subtitle: `Auto-fills all ${state.pumpCounts.diesel} Diesel pumps & Accounts`,
      badgeClass: 'bg-[#EAD2AC] text-[#560B0B]',
      icon: Droplets,
    },
    {
      key: 'powerPetrol',
      label: 'POWER PETROL PRICE / L (₹)',
      subtitle: `Auto-fills all ${state.pumpCounts.powerPetrol} Power Petrol pumps & Accounts`,
      badgeClass: 'bg-[#A3A8A2]/25 text-[#2A0E0E]',
      icon: Zap,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
          Fuel Price
        </h1>
        <p className="text-xs font-medium text-[#7A6B6B] mt-0.5">
          Saved rates auto-fill all pump cards and credit accounts
        </p>
      </div>

      {/* Today's Rates Banner */}
      <div className="bg-gradient-to-br from-[#560B0B] to-[#3B0606] rounded-[16px] p-4 border border-[#EAD2AC]/30 text-white shadow-md shadow-[#560B0B]/25 flex items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold text-white/85 uppercase tracking-wider">
            TODAY&apos;S FUEL RATES
          </span>
          <div className="flex flex-wrap gap-2.5 mt-1.5 text-sm font-black text-[#EAD2AC] tabular-nums">
            <span>
              P: {toNum(state.fuelPrices.petrol) > 0 ? formatCurrency2(toNum(state.fuelPrices.petrol)) : '—'}
            </span>
            <span className="text-[#A3A8A2]/60">•</span>
            <span>
              D: {toNum(state.fuelPrices.diesel) > 0 ? formatCurrency2(toNum(state.fuelPrices.diesel)) : '—'}
            </span>
            <span className="text-[#A3A8A2]/60">•</span>
            <span>
              PP:{' '}
              {toNum(state.fuelPrices.powerPetrol) > 0
                ? formatCurrency2(toNum(state.fuelPrices.powerPetrol))
                : '—'}
            </span>
          </div>
        </div>
        <div className="w-10 h-10 rounded-xl bg-white/10 border border-[#EAD2AC]/30 flex items-center justify-center shrink-0">
          <Tag className="w-5 h-5 text-[#EAD2AC]" />
        </div>
      </div>

      {/* Fuel Price Form Card */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 sm:p-5 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-4">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
          SET FUEL PRICES
        </h2>

        <form onSubmit={handleSave} className="space-y-3.5">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.key}
                className="p-3.5 rounded-[12px] bg-[#F9F7F4] border border-[#E6E0D6] space-y-2"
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
                      className="block text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]"
                    >
                      {row.label}
                    </label>
                    <span className="block text-[11px] font-medium text-[#7A6B6B]">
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
                  className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-lg font-black tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
                />
              </div>
            );
          })}

          {savedNotice && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-[12px] bg-[#EAD2AC]/35 border border-[#560B0B]/25 text-[#560B0B] text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Fuel prices saved and applied to all pump cards!</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 px-5 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-sm shadow-sm transition-colors cursor-pointer"
          >
            Save Fuel Prices
          </button>
        </form>
      </section>
    </div>
  );
};
