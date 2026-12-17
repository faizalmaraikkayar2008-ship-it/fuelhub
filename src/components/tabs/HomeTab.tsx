import React, { useState } from 'react';
import { AlertTriangle, Droplets, Flame, Fuel, Zap } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { FuelType, PumpReading } from '../../types/fuelHub';
import {
  calculateMeterSale,
  formatCurrency2,
  formatLitres2,
  toNum,
} from '../../utils/calculations';

type FuelFilter = 'all' | FuelType;

const FUEL_META: Record<
  FuelType,
  {
    sectionTitle: string;
    cardTitle: string;
    dotColor: string;
    badgeBg: string;
    badgeText: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  petrol: {
    sectionTitle: 'PETROL',
    cardTitle: 'Petrol',
    dotColor: 'bg-[#0F5132]',
    badgeBg: 'bg-[#0F5132]/10',
    badgeText: 'text-[#0F5132]',
    icon: Fuel,
  },
  diesel: {
    sectionTitle: 'DIESEL',
    cardTitle: 'Diesel',
    dotColor: 'bg-[#F59E0B]',
    badgeBg: 'bg-[#F59E0B]/15',
    badgeText: 'text-[#92400E]',
    icon: Droplets,
  },
  powerPetrol: {
    sectionTitle: 'POWER PETROL',
    cardTitle: 'Power Petrol',
    dotColor: 'bg-[#111827]',
    badgeBg: 'bg-[#F3F4F6]',
    badgeText: 'text-[#111827]',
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
    const unitPrice = Math.max(0, toNum(pump.pricePerLitre));

    return (
      <div
        key={pump.id}
        className="bg-white rounded-[16px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)] p-4 space-y-3.5"
      >
        {/* Header row: Bold Pump Name on left, Bold ₹0.00 on right */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotColor}`} />
            <h3 className="text-[15px] font-extrabold text-[#111827] truncate">
              {meta.cardTitle} Pump {pump.pumpNumber}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {calc.hasInvalidMeter && (
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-50 text-[#DC2626] border border-red-200">
                <AlertTriangle className="w-3 h-3" />
                Closing &lt; Open
              </span>
            )}
            <span className="text-base font-black text-[#0F5132] tabular-nums">
              {formatCurrency2(calc.totalAmount)}
            </span>
          </div>
        </div>

        {/* 2x2 Grid inside card */}
        <div className="grid grid-cols-2 gap-3">
          {/* Top-Left: OPENING METER */}
          <div>
            <label
              htmlFor={`${pump.id}-open`}
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              OPENING METER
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
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-[#111827] font-extrabold text-base tabular-nums focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15 transition-all"
            />
          </div>

          {/* Top-Right: CLOSING METER */}
          <div>
            <label
              htmlFor={`${pump.id}-close`}
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              CLOSING METER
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
              className={`w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border text-[#111827] font-extrabold text-base tabular-nums focus:outline-none focus:bg-white transition-all ${
                calc.hasInvalidMeter
                  ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-red-200'
                  : 'border-transparent focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15'
              }`}
            />
          </div>

          {/* Bottom-Left: PRICE / L */}
          <div>
            <label
              htmlFor={`${pump.id}-price`}
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              PRICE / L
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
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-[#111827] font-extrabold text-base tabular-nums focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15 transition-all"
            />
          </div>

          {/* Bottom-Right: Soft green tinted box showing LITRES SOLD & @ ₹/L */}
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
              LITRES SOLD
            </span>
            <div className="w-full min-h-[46px] px-3 py-1.5 rounded-[12px] bg-[#ECFDF5] border border-[#0F5132]/15 flex flex-col justify-center">
              <span className="text-sm font-black text-[#0F5132] tabular-nums leading-tight">
                {formatLitres2(calc.litresSold)}
              </span>
              <span className="text-[11px] font-bold text-[#0F5132]/80 tabular-nums leading-tight mt-0.5">
                @ {formatCurrency2(unitPrice)} / L
              </span>
            </div>
          </div>
        </div>

        {/* 5 Litre Testing Checkbox Row */}
        <label
          htmlFor={`${pump.id}-testing`}
          className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[12px] border text-xs font-extrabold select-none transition-colors cursor-pointer ${
            isTesting
              ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#111827]'
              : 'bg-[#F3F4F6] border-[#E5E7EB] text-[#374151] hover:border-[#D1D5DB]'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <input
              id={`${pump.id}-testing`}
              type="checkbox"
              checked={isTesting}
              onChange={() => togglePumpTesting(pump.id)}
              className="w-4 h-4 rounded accent-[#0F5132] cursor-pointer"
            />
            <span>Testing (-5 L)</span>
          </span>
          {isTesting && (
            <span className="text-[11px] font-bold text-[#92400E] tabular-nums">
              {calc.isComplete ? `Raw ${formatLitres2(calc.rawLitres)} − 5 L` : '5 L deducted'}
            </span>
          )}
        </label>
      </div>
    );
  };

  const totalFuelLitres =
    summary.petrolLitres + summary.dieselLitres + summary.powerPetrolLitres;

  return (
    <div className="space-y-5">
      {/* Top 4 Summary Cards (2x2 Grid) */}
      <section aria-label="Fuel Sales Summary" className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] p-4 border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)]">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
              PETROL TOTAL
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F5132] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-black text-[#111827] tabular-nums truncate">
            {formatCurrency2(summary.petrolAmount)}
          </div>
          <div className="text-xs font-bold text-[#6B7280] mt-0.5 tabular-nums">
            {formatLitres2(summary.petrolLitres)}
          </div>
        </div>

        <div className="bg-white rounded-[16px] p-4 border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)]">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
              DIESEL TOTAL
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-black text-[#111827] tabular-nums truncate">
            {formatCurrency2(summary.dieselAmount)}
          </div>
          <div className="text-xs font-bold text-[#6B7280] mt-0.5 tabular-nums">
            {formatLitres2(summary.dieselLitres)}
          </div>
        </div>

        <div className="bg-white rounded-[16px] p-4 border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)]">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
              POWER PETROL TOTAL
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#111827] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-black text-[#111827] tabular-nums truncate">
            {formatCurrency2(summary.powerPetrolAmount)}
          </div>
          <div className="text-xs font-bold text-[#6B7280] mt-0.5 tabular-nums">
            {formatLitres2(summary.powerPetrolLitres)}
          </div>
        </div>

        <div className="bg-[#0F5132] rounded-[16px] p-4 shadow-md shadow-[#0F5132]/20 text-white">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
              TOTAL FUEL SALES
            </span>
            <Flame className="w-4 h-4 text-[#F59E0B] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-black text-white tabular-nums truncate">
            {formatCurrency2(summary.totalFuelSales)}
          </div>
          <div className="text-xs font-bold text-[#F59E0B] mt-0.5 tabular-nums">
            {formatLitres2(totalFuelLitres)}
          </div>
        </div>
      </section>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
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
              className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-[#0F5132] text-white shadow-xs'
                  : 'bg-white text-[#374151] border border-[#E5E7EB] hover:border-[#0F5132]/40'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Pump Sections: PETROL, DIESEL, POWER PETROL */}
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
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-xl ${meta.badgeBg} ${meta.badgeText} flex items-center justify-center`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black tracking-wider uppercase text-[#111827]">
                      {meta.sectionTitle}
                    </h2>
                    <p className="text-[11px] font-bold text-[#6B7280] tabular-nums">
                      {pumps.length} pump{pumps.length === 1 ? '' : 's'} •{' '}
                      {formatLitres2(totals.litres)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {hasMismatchedPrice && firstPrice && (
                    <button
                      type="button"
                      onClick={() => applyPriceToFuelType(fuelType, firstPrice)}
                      className="text-[11px] font-extrabold px-2.5 py-1.5 rounded-xl bg-[#F59E0B] text-[#111827] hover:brightness-95 transition-all cursor-pointer"
                    >
                      Apply ₹{firstPrice} to all
                    </button>
                  )}
                  <span className="text-sm font-black text-[#0F5132] tabular-nums bg-white px-3 py-1.5 rounded-xl border border-[#E5E7EB]">
                    {formatCurrency2(totals.amount)}
                  </span>
                </div>
              </div>

              {pumps.length === 0 ? (
                <div className="bg-white rounded-[16px] border border-dashed border-[#E5E7EB] p-6 text-center text-sm text-[#6B7280]">
                  No {meta.cardTitle} pumps configured. Adjust pump count from the menu.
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
