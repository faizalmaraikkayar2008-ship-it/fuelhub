import React, { useState } from 'react';
import { AlertTriangle, Droplets, Flame, Fuel, Mic, Zap } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { FuelType, PumpReading } from '../../types/fuelHub';
import {
  calculateMeterSale,
  formatCurrency2,
  formatLitres2,
  toNum,
} from '../../utils/calculations';
import { getStrings } from '../../utils/i18n';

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
    dotColor: 'bg-[#560B0B]',
    badgeBg: 'bg-[#560B0B]',
    badgeText: 'text-[#EAD2AC]',
    icon: Fuel,
  },
  diesel: {
    sectionTitle: 'DIESEL',
    cardTitle: 'Diesel',
    dotColor: 'bg-[#EAD2AC] ring-1 ring-[#560B0B]/30',
    badgeBg: 'bg-[#EAD2AC]',
    badgeText: 'text-[#560B0B]',
    icon: Droplets,
  },
  powerPetrol: {
    sectionTitle: 'POWER PETROL',
    cardTitle: 'Power Petrol',
    dotColor: 'bg-[#A3A8A2]',
    badgeBg: 'bg-[#A3A8A2]/25',
    badgeText: 'text-[#2A0E0E]',
    icon: Zap,
  },
};

export const HomeTab: React.FC<{ onOpenVoiceEntry?: () => void }> = ({
  onOpenVoiceEntry,
}) => {
  const {
    state,
    summary,
    updatePumpReading,
    togglePumpTesting,
    applyPriceToFuelType,
  } = useFuelHub();
  const t = getStrings(state.language);
  const [filter, setFilter] = useState<FuelFilter>('all');

  const fuelMeta: Record<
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
      ...FUEL_META.petrol,
      sectionTitle: t.petrol,
      cardTitle: t.petrol,
    },
    diesel: {
      ...FUEL_META.diesel,
      sectionTitle: t.diesel,
      cardTitle: t.diesel,
    },
    powerPetrol: {
      ...FUEL_META.powerPetrol,
      sectionTitle: t.powerPetrol,
      cardTitle: t.powerPetrol,
    },
  };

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
    const meta = fuelMeta[pump.fuelType];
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
        className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] p-4 space-y-3.5"
      >
        {/* Header row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotColor}`} />
            <h3 className="text-[15px] font-extrabold text-[#2A0E0E] truncate">
              {meta.cardTitle} {t.pumpWord} {pump.pumpNumber}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {calc.hasInvalidMeter && (
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-50 text-[#DC2626] border border-red-200">
                <AlertTriangle className="w-3 h-3" />
                {t.closingLessOpen}
              </span>
            )}
            <span className="text-base font-black text-[#560B0B] tabular-nums">
              {formatCurrency2(calc.totalAmount)}
            </span>
          </div>
        </div>

        {/* 2x2 Grid inside card */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={`${pump.id}-open`}
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.openingMeter}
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
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-[#2A0E0E] font-extrabold text-base tabular-nums focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor={`${pump.id}-close`}
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.closingMeter}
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
              className={`w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border text-[#2A0E0E] font-extrabold text-base tabular-nums focus:outline-none focus:bg-white transition-all ${
                calc.hasInvalidMeter
                  ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-red-200'
                  : 'border-transparent focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70'
              }`}
            />
          </div>

          <div>
            <label
              htmlFor={`${pump.id}-price`}
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.pricePerL}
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
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-[#2A0E0E] font-extrabold text-base tabular-nums focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70 transition-all"
            />
          </div>

          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1">
              {t.litresSold}
            </span>
            <div className="w-full min-h-[46px] px-3 py-1.5 rounded-[12px] bg-[#EAD2AC]/25 border border-[#560B0B]/20 flex flex-col justify-center">
              <span className="text-sm font-black text-[#560B0B] tabular-nums leading-tight">
                {formatLitres2(calc.litresSold)}
              </span>
              <span className="text-[11px] font-bold text-[#560B0B]/80 tabular-nums leading-tight mt-0.5">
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
              ? 'bg-[#560B0B] border-[#3B0606] text-[#EAD2AC]'
              : 'bg-[#F4F1EC] border-[#E6E0D6] text-[#2A0E0E] hover:border-[#560B0B]/40'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <input
              id={`${pump.id}-testing`}
              type="checkbox"
              checked={isTesting}
              onChange={() => togglePumpTesting(pump.id)}
              className={`w-4 h-4 rounded cursor-pointer ${
                isTesting ? 'accent-[#EAD2AC]' : 'accent-[#560B0B]'
              }`}
            />
            <span>{t.testingMinus5}</span>
          </span>
          {isTesting && (
            <span className="text-[11px] font-extrabold text-[#EAD2AC] tabular-nums">
              {calc.isComplete
                ? `${formatLitres2(calc.rawLitres)} − 5 L`
                : '− 5 L'}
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
        <div className="bg-white rounded-[16px] p-4 border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)]">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B]">
              {t.petrolTotal}
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#560B0B] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-black text-[#2A0E0E] tabular-nums truncate">
            {formatCurrency2(summary.petrolAmount)}
          </div>
          <div className="text-xs font-bold text-[#7A6B6B] mt-0.5 tabular-nums">
            {formatLitres2(summary.petrolLitres)}
          </div>
        </div>

        <div className="bg-white rounded-[16px] p-4 border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)]">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B]">
              {t.dieselTotal}
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#EAD2AC] ring-1 ring-[#560B0B]/30 shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-black text-[#2A0E0E] tabular-nums truncate">
            {formatCurrency2(summary.dieselAmount)}
          </div>
          <div className="text-xs font-bold text-[#7A6B6B] mt-0.5 tabular-nums">
            {formatLitres2(summary.dieselLitres)}
          </div>
        </div>

        <div className="bg-white rounded-[16px] p-4 border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)]">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B]">
              {t.powerPetrolTotal}
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#A3A8A2] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-black text-[#2A0E0E] tabular-nums truncate">
            {formatCurrency2(summary.powerPetrolAmount)}
          </div>
          <div className="text-xs font-bold text-[#7A6B6B] mt-0.5 tabular-nums">
            {formatLitres2(summary.powerPetrolLitres)}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#560B0B] to-[#3B0606] rounded-[16px] p-4 border border-[#EAD2AC]/30 shadow-md shadow-[#560B0B]/25 text-white">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
              {t.totalFuelSales}
            </span>
            <Flame className="w-4 h-4 text-[#EAD2AC] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-black text-[#EAD2AC] tabular-nums truncate">
            {formatCurrency2(summary.totalFuelSales)}
          </div>
          <div className="text-xs font-bold text-[#A3A8A2] mt-0.5 tabular-nums">
            {formatLitres2(totalFuelLitres)}
          </div>
        </div>
      </section>

      {/* Filter Pills + Optional Voice Speak Pill */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar min-w-0">
          {(
            [
              { id: 'all', label: t.allPumps },
              { id: 'petrol', label: `${t.petrol} (${state.pumpCounts.petrol})` },
              { id: 'diesel', label: `${t.diesel} (${state.pumpCounts.diesel})` },
              { id: 'powerPetrol', label: `${t.powerPetrol} (${state.pumpCounts.powerPetrol})` },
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
                    ? 'bg-[#560B0B] text-[#EAD2AC] shadow-xs'
                    : 'bg-white text-[#2A0E0E] border border-[#E6E0D6] hover:border-[#560B0B]/40'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {onOpenVoiceEntry && (
          <button
            type="button"
            onClick={onOpenVoiceEntry}
            aria-label={t.speakBtn}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] text-xs font-extrabold shadow-2xs cursor-pointer shrink-0"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{t.speakBtn}</span>
          </button>
        )}
      </div>

      {/* Pump Sections: PETROL, DIESEL, POWER PETROL */}
      <div className="space-y-6">
        {visibleFuels.map((fuelType) => {
          const pumps = state.pumps.filter((p) => p.fuelType === fuelType);
          const meta = fuelMeta[fuelType];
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
                    <h2 className="text-sm font-black tracking-wider uppercase text-[#2A0E0E]">
                      {meta.sectionTitle}
                    </h2>
                    <p className="text-[11px] font-bold text-[#7A6B6B] tabular-nums">
                      {pumps.length} {t.pumpWord} • {formatLitres2(totals.litres)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {hasMismatchedPrice && firstPrice && (
                    <button
                      type="button"
                      onClick={() => applyPriceToFuelType(fuelType, firstPrice)}
                      className="text-[11px] font-extrabold px-2.5 py-1.5 rounded-xl bg-[#560B0B] text-[#EAD2AC] hover:bg-[#3B0606] transition-all cursor-pointer"
                    >
                      {t.applyToAll(firstPrice)}
                    </button>
                  )}
                  <span className="text-sm font-black text-[#560B0B] tabular-nums bg-white px-3 py-1.5 rounded-xl border border-[#E6E0D6]">
                    {formatCurrency2(totals.amount)}
                  </span>
                </div>
              </div>

              {pumps.length === 0 ? (
                <div className="bg-white rounded-[16px] border border-dashed border-[#E6E0D6] p-6 text-center text-sm text-[#7A6B6B]">
                  {t.noPumpsConfigured(meta.cardTitle)}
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
