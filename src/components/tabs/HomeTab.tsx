import React, { useState } from 'react';
import { AlertTriangle, Check, Droplets, Flame, Fuel, Zap } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { FuelType, PumpReading } from '../../types/fuelHub';
import {
  calculateMeterSale,
  formatCurrency,
  formatLitres,
} from '../../utils/calculations';

type FuelFilter = 'all' | FuelType;

const FUEL_META: Record<
  FuelType,
  {
    title: string;
    shortTitle: string;
    badgeBg: string;
    badgeText: string;
    accentBorder: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  petrol: {
    title: 'Petrol',
    shortTitle: 'Petrol',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-[#0F5132]',
    accentBorder: 'border-l-[#0F5132]',
    icon: Fuel,
  },
  diesel: {
    title: 'Diesel',
    shortTitle: 'Diesel',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    accentBorder: 'border-l-[#F59E0B]',
    icon: Droplets,
  },
  powerPetrol: {
    title: 'Power Petrol',
    shortTitle: 'Power',
    badgeBg: 'bg-slate-200',
    badgeText: 'text-slate-800',
    accentBorder: 'border-l-slate-700',
    icon: Zap,
  },
};

export const HomeTab: React.FC = () => {
  const {
    state,
    summary,
    updatePumpReading,
    togglePumpTesting,
    applyPriceToFuelType,
  } = useFuelHub();
  const [filter, setFilter] = useState<FuelFilter>('all');

  const fuelOrder: FuelType[] = ['petrol', 'diesel', 'powerPetrol'];
  const visibleFuels = filter === 'all' ? fuelOrder : [filter];

  const getSectionTotals = (fuelType: FuelType) => {
    if (fuelType === 'petrol') {
      return { litres: summary.petrolLitres, amount: summary.petrolAmount };
    }
    if (fuelType === 'diesel') {
      return { litres: summary.dieselLitres, amount: summary.dieselAmount };
    }
    return { litres: summary.powerPetrolLitres, amount: summary.powerPetrolAmount };
  };

  const renderPumpCard = (pump: PumpReading) => {
    const meta = FUEL_META[pump.fuelType];
    const isTesting = Boolean(pump.testingDeduction);
    const calc = calculateMeterSale(
      pump.openingMeter,
      pump.closingMeter,
      pump.pricePerLitre,
      isTesting
    );
    const hasOpening = pump.openingMeter.trim() !== '';

    return (
      <div
        key={pump.id}
        className={`bg-white rounded-2xl border border-slate-200/85 border-l-4 ${meta.accentBorder} shadow-xs p-4 transition-shadow hover:shadow-sm`}
      >
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${meta.badgeBg} ${meta.badgeText}`}
            >
              {meta.shortTitle} #{pump.pumpNumber}
            </span>
            <h3 className="text-sm font-bold text-slate-800">
              {meta.title} Pump {pump.pumpNumber}
            </h3>
          </div>

          {calc.hasInvalidMeter ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
              <AlertTriangle className="w-3.5 h-3.5" />
              Closing &lt; Opening
            </span>
          ) : calc.isComplete ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
              <Check className="w-3.5 h-3.5" />
              Calculated
            </span>
          ) : hasOpening ? (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80">
              Opening Saved
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor={`${pump.id}-open`}
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
            >
              Opening Meter
            </label>
            <input
              id={`${pump.id}-open`}
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={pump.openingMeter}
              onChange={(e) =>
                updatePumpReading(pump.id, 'openingMeter', e.target.value)
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-slate-900 font-bold text-base tabular-nums focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor={`${pump.id}-close`}
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
            >
              Closing Meter
            </label>
            <input
              id={`${pump.id}-close`}
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={pump.closingMeter}
              onChange={(e) =>
                updatePumpReading(pump.id, 'closingMeter', e.target.value)
              }
              className={`w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border text-slate-900 font-bold text-base tabular-nums focus:outline-none focus:bg-white transition-all ${
                calc.hasInvalidMeter
                  ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                  : 'border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15'
              }`}
            />
          </div>

          <div>
            <label
              htmlFor={`${pump.id}-price`}
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
            >
              Price / L (₹)
            </label>
            <input
              id={`${pump.id}-price`}
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={pump.pricePerLitre}
              onChange={(e) =>
                updatePumpReading(pump.id, 'pricePerLitre', e.target.value)
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-slate-900 font-bold text-base tabular-nums focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15 transition-all"
            />
          </div>
        </div>

        {/* Auto-calculated footer with Testing (-5 L) checkbox in between */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">
              Litres Sold
            </span>
            <span className="text-sm font-extrabold text-slate-900 tabular-nums">
              {formatLitres(calc.litresSold)}
            </span>
          </div>

          <label
            htmlFor={`${pump.id}-testing`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold select-none transition-colors cursor-pointer ${
              isTesting
                ? 'bg-amber-50 border-[#F59E0B] text-amber-900'
                : 'bg-[#F8F9FA] border-slate-200 text-slate-700 hover:border-slate-300'
            }`}
          >
            <input
              id={`${pump.id}-testing`}
              type="checkbox"
              checked={isTesting}
              onChange={() => togglePumpTesting(pump.id)}
              className="w-4 h-4 rounded accent-[#0F5132] cursor-pointer"
            />
            <span className="whitespace-nowrap">Testing (-5 L)</span>
          </label>

          <div className="text-right">
            <span className="text-[11px] font-semibold text-slate-500 block">
              Total Amount
            </span>
            <span className="text-base font-extrabold text-[#0F5132] tabular-nums">
              {formatCurrency(calc.totalAmount)}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const totalFuelLitres =
    summary.petrolLitres + summary.dieselLitres + summary.powerPetrolLitres;

  return (
    <div className="space-y-5">
      {/* 4 Summary Cards */}
      <section aria-label="Fuel Sales Summary" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-slate-500">Petrol Total</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F5132]" />
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums truncate">
            {formatCurrency(summary.petrolAmount)}
          </div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5 tabular-nums">
            {formatLitres(summary.petrolLitres)}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-slate-500">Diesel Total</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums truncate">
            {formatCurrency(summary.dieselAmount)}
          </div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5 tabular-nums">
            {formatLitres(summary.dieselLitres)}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-slate-500">Power Petrol</span>
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums truncate">
            {formatCurrency(summary.powerPetrolAmount)}
          </div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5 tabular-nums">
            {formatLitres(summary.powerPetrolLitres)}
          </div>
        </div>

        <div className="bg-[#0F5132] rounded-2xl p-3.5 shadow-md shadow-[#0F5132]/20 text-white">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-emerald-100">Total Fuel Sales</span>
            <Flame className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-white tabular-nums truncate">
            {formatCurrency(summary.totalFuelSales)}
          </div>
          <div className="text-xs font-bold text-[#F59E0B] mt-0.5 tabular-nums">
            {formatLitres(totalFuelLitres)}
          </div>
        </div>
      </section>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {(
          [
            { id: 'all', label: 'All Pumps' },
            { id: 'petrol', label: `Petrol (${state.pumpCounts.petrol})` },
            { id: 'diesel', label: `Diesel (${state.pumpCounts.diesel})` },
            { id: 'powerPetrol', label: `Power (${state.pumpCounts.powerPetrol})` },
          ] as { id: FuelFilter; label: string }[]
        ).map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-[#0F5132] text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Pump Sections */}
      <div className="space-y-6">
        {visibleFuels.map((fuelType) => {
          const pumps = state.pumps.filter((p) => p.fuelType === fuelType);
          const meta = FUEL_META[fuelType];
          const Icon = meta.icon;
          const totals = getSectionTotals(fuelType);
          const firstPrice = pumps.find((p) => p.pricePerLitre.trim() !== '')?.pricePerLitre;
          const hasMismatchedPrice =
            Boolean(firstPrice) &&
            pumps.length > 1 &&
            pumps.some((p) => p.pricePerLitre !== firstPrice);

          return (
            <section key={fuelType} className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-xl ${meta.badgeBg} ${meta.badgeText} flex items-center justify-center`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 leading-tight">
                      {meta.title} Pumps
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 tabular-nums">
                      {pumps.length} pump{pumps.length === 1 ? '' : 's'} •{' '}
                      {formatLitres(totals.litres)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {hasMismatchedPrice && firstPrice && (
                    <button
                      type="button"
                      onClick={() => applyPriceToFuelType(fuelType, firstPrice)}
                      className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[#F59E0B]/15 text-amber-800 hover:bg-[#F59E0B]/25 transition-colors cursor-pointer"
                    >
                      Apply ₹{firstPrice} to all
                    </button>
                  )}
                  <span className="text-sm font-extrabold text-[#0F5132] tabular-nums bg-white px-3 py-1.5 rounded-xl border border-slate-200/80">
                    {formatCurrency(totals.amount)}
                  </span>
                </div>
              </div>

              {pumps.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  No {meta.title} pumps configured. Adjust pump count from the menu.
                </div>
              ) : (
                <div className="space-y-3">{pumps.map(renderPumpCard)}</div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
