import React, { useMemo } from 'react';
import {
  Calculator,
  Droplets,
  Fuel,
  Package,
  Receipt,
  Truck,
  Zap,
} from 'lucide-react';
import type {
  AccountEntry,
  DistilledWaterEntry,
  DutyOilReading,
  DutyPaymentEntry,
  ExpenseEntry,
  FuelType,
  OilSaleEntry,
  OutstandingEntry,
  PaytmCalculation,
  PumpReading,
  ShiftSummarySnapshot,
} from '../types/fuelHub';
import {
  calculateDutyOil,
  calculateMeterSale,
  calculatePaytm,
  formatCurrency2,
  formatLitres2,
  round2,
  toNum,
} from '../utils/calculations';

export interface ShiftReportData {
  pumps: PumpReading[];
  accountEntries: AccountEntry[];
  oilSales: OilSaleEntry[];
  dutyOil: DutyOilReading;
  waterSales: DistilledWaterEntry[];
  dutyPayments: DutyPaymentEntry[];
  paytm: PaytmCalculation;
  outstandingEntries: OutstandingEntry[];
  expenses: ExpenseEntry[];
  summary: ShiftSummarySnapshot;
}

const FUEL_SECTIONS: {
  type: FuelType;
  title: string;
  totalLabel: string;
  badgeClass: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    type: 'petrol',
    title: 'Petrol',
    totalLabel: 'Petrol Total',
    badgeClass: 'bg-[#093E78] text-[#B8F200]',
    icon: Fuel,
  },
  {
    type: 'diesel',
    title: 'Diesel',
    totalLabel: 'Diesel Total',
    badgeClass: 'bg-[#0B0B0C] text-[#B8F200]',
    icon: Droplets,
  },
  {
    type: 'powerPetrol',
    title: 'Power Petrol',
    totalLabel: 'Power Petrol Total',
    badgeClass: 'bg-[#093E78]/10 text-[#093E78]',
    icon: Zap,
  },
];

export const ShiftReportBreakdown: React.FC<{ data: ShiftReportData }> = ({
  data,
}) => {
  const { summary } = data;
  const dutyOilCalc = calculateDutyOil(data.dutyOil);
  const paytmCalc = calculatePaytm(data.paytm);

  const combinedOilSales = round2(summary.totalOilSales + summary.dutyOilSales);
  const totalFuelLitres = round2(
    summary.petrolLitres + summary.dieselLitres + summary.powerPetrolLitres
  );
  const totalWaterBottles = round2(
    data.waterSales.reduce((acc, w) => acc + w.bottles, 0)
  );

  const groupedAccounts = useMemo(() => {
    const groups = new Map<
      string,
      { lorryId: string; lorryName: string; totalLitres: number; totalAmount: number }
    >();
    for (const entry of data.accountEntries) {
      const l = Math.max(0, toNum(entry.litres));
      const existing = groups.get(entry.lorryId);
      if (existing) {
        existing.totalLitres = round2(existing.totalLitres + l);
        existing.totalAmount = round2(existing.totalAmount + entry.amount);
      } else {
        groups.set(entry.lorryId, {
          lorryId: entry.lorryId,
          lorryName: entry.lorryName,
          totalLitres: round2(l),
          totalAmount: round2(entry.amount),
        });
      }
    }
    return Array.from(groups.values());
  }, [data.accountEntries]);

  const groupedExpenses = useMemo(() => {
    const groups = new Map<string, number>();
    for (const exp of data.expenses) {
      const cat = exp.category.trim() || 'Tea / Food';
      groups.set(cat, round2((groups.get(cat) || 0) + exp.amount));
    }
    return Array.from(groups.entries()).map(([category, total]) => ({
      category,
      total,
    }));
  }, [data.expenses]);

  const groupedDutyPayments = useMemo(() => {
    const groups = new Map<string, { name: string; total: number }>();
    for (const p of data.dutyPayments) {
      const existing = groups.get(p.recipientId);
      if (existing) {
        existing.total = round2(existing.total + p.amount);
      } else {
        groups.set(p.recipientId, {
          name: p.recipientName,
          total: round2(p.amount),
        });
      }
    }
    return Array.from(groups.values());
  }, [data.dutyPayments]);

  const summaryCards: {
    label: string;
    value: string;
    sub: string;
    tone: 'blue' | 'black' | 'red' | 'white';
  }[] = [
    {
      label: 'TOTAL FUEL SALES',
      value: formatCurrency2(summary.totalFuelSales),
      sub: formatLitres2(totalFuelLitres),
      tone: 'blue',
    },
    {
      label: 'ACCOUNT CREDIT',
      value: formatCurrency2(summary.totalAccountCredit),
      sub: `${groupedAccounts.length} vehicle${
        groupedAccounts.length === 1 ? '' : 's'
      }`,
      tone: 'blue',
    },
    {
      label: 'OIL & DUTY OIL',
      value: formatCurrency2(combinedOilSales),
      sub: `Bottle ${formatCurrency2(summary.totalOilSales)} • Loose ${formatCurrency2(
        summary.dutyOilSales
      )}`,
      tone: 'white',
    },
    {
      label: 'DISTILLED WATER',
      value: formatCurrency2(summary.totalWaterSales),
      sub: `${totalWaterBottles} bottle${totalWaterBottles === 1 ? '' : 's'}`,
      tone: 'white',
    },
    {
      label: 'TOTAL EXPENSES',
      value: formatCurrency2(summary.totalExpenses),
      sub: `${data.expenses.length} item${data.expenses.length === 1 ? '' : 's'}`,
      tone: 'red',
    },
    {
      label: 'DUTY PAYMENTS',
      value: formatCurrency2(summary.totalDutyPayments),
      sub: `${data.dutyPayments.length} transfer${
        data.dutyPayments.length === 1 ? '' : 's'
      }`,
      tone: 'white',
    },
    {
      label: 'TODAY PAYTM',
      value: formatCurrency2(summary.todayPaytm),
      sub: `Normal ${formatCurrency2(paytmCalc.normalPaytm)} + Extra ${formatCurrency2(
        paytmCalc.extraPaytm
      )}`,
      tone: 'white',
    },
    {
      label: 'OUTSTANDING',
      value: formatCurrency2(summary.totalOutstanding),
      sub: `${data.outstandingEntries.length} entr${
        data.outstandingEntries.length === 1 ? 'y' : 'ies'
      }`,
      tone: 'white',
    },
  ];

  const hasDutyOilInput =
    data.dutyOil.openingReading.trim() !== '' ||
    data.dutyOil.closingReading.trim() !== '';

  return (
    <div className="space-y-4">
      {/* Top 8 Summary Cards */}
      <section aria-label="Shift Summary Cards" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {summaryCards.map((card) => {
          const cardClasses =
            card.tone === 'blue'
              ? 'bg-gradient-to-br from-[#093E78] to-[#062952] border-[#B8F200]/35 text-white'
              : card.tone === 'black'
              ? 'bg-[#0B0B0C] border-[#093E78]/60 text-white'
              : card.tone === 'red'
              ? 'bg-[#DC2626] border-[#DC2626] text-white'
              : 'bg-white border-[#E2E8F0] text-[#0B0B0C]';

          const labelClass =
            card.tone === 'blue'
              ? 'text-white/85'
              : card.tone === 'black'
              ? 'text-white/75'
              : card.tone === 'red'
              ? 'text-red-100'
              : 'text-[#64748B]';

          const valueClass =
            card.tone === 'blue' || card.tone === 'black'
              ? 'text-[#B8F200]'
              : '';

          const subClass =
            card.tone === 'blue' || card.tone === 'black'
              ? 'text-white/85'
              : card.tone === 'red'
              ? 'text-red-100'
              : 'text-[#64748B]';

          return (
            <div
              key={card.label}
              className={`rounded-[16px] p-3.5 border shadow-[0_2px_10px_rgba(11,11,12,0.04)] ${cardClasses}`}
            >
              <div className={`text-[10px] font-extrabold uppercase tracking-wider truncate ${labelClass}`}>
                {card.label}
              </div>
              <div className={`text-base sm:text-lg font-black tabular-nums mt-1 truncate ${valueClass}`}>
                {card.value}
              </div>
              <div className={`text-[11px] font-bold mt-0.5 truncate tabular-nums ${subClass}`}>
                {card.sub}
              </div>
            </div>
          );
        })}
      </section>

      {/* CARD 1: Fuel Sales Breakdown */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#093E78] text-[#B8F200] flex items-center justify-center">
              <Fuel className="w-4 h-4" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-[#0B0B0C]">
              Fuel Sales Breakdown
            </h3>
          </div>
          <span className="text-xs font-extrabold text-[#64748B] tabular-nums">
            {formatLitres2(totalFuelLitres)}
          </span>
        </div>

        <div className="divide-y divide-[#E2E8F0]">
          {FUEL_SECTIONS.map((sec) => {
            const pumps = data.pumps.filter((p) => p.fuelType === sec.type);
            if (pumps.length === 0) return null;
            const Icon = sec.icon;
            const sectionAmount =
              sec.type === 'petrol'
                ? summary.petrolAmount
                : sec.type === 'diesel'
                ? summary.dieselAmount
                : summary.powerPetrolAmount;
            const sectionLitres =
              sec.type === 'petrol'
                ? summary.petrolLitres
                : sec.type === 'diesel'
                ? summary.dieselLitres
                : summary.powerPetrolLitres;

            const activePumps = pumps.filter(
              (p) =>
                p.openingMeter.trim() !== '' ||
                p.closingMeter.trim() !== '' ||
                Boolean(p.testingDeduction)
            );

            return (
              <div key={sec.type} className="p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-lg ${sec.badgeClass} flex items-center justify-center`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#0B0B0C]">
                    {sec.title}
                  </h4>
                </div>

                {activePumps.length === 0 ? (
                  <div className="text-xs text-[#64748B] py-1">
                    No readings entered for {sec.title}
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0]/70 border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                    {activePumps.map((p) => {
                      const isTesting = Boolean(p.testingDeduction);
                      const calc = calculateMeterSale(
                        p.openingMeter,
                        p.closingMeter,
                        p.pricePerLitre,
                        isTesting
                      );
                      return (
                        <div
                          key={p.id}
                          className="px-3.5 py-2.5 bg-[#F1F5F9]/60 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-extrabold text-[#0B0B0C]">
                              {sec.title} Pump {p.pumpNumber}
                            </span>
                            {isTesting && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#093E78] text-[#B8F200] border border-[#B8F200]/50">
                                -5L Test
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 shrink-0 tabular-nums">
                            <span className="font-bold text-[#64748B]">
                              {formatLitres2(calc.litresSold)}
                            </span>
                            <span className="font-black text-[#0B0B0C] min-w-[82px] text-right">
                              {formatCurrency2(calc.totalAmount)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between px-3.5 py-2 rounded-[12px] bg-[#F1F5F9] text-xs">
                  <span className="font-extrabold text-[#334155]">
                    {sec.totalLabel} ({formatLitres2(sectionLitres)})
                  </span>
                  <span className="font-black text-[#093E78] tabular-nums text-sm">
                    {formatCurrency2(sectionAmount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-4 py-3.5 bg-gradient-to-br from-[#093E78] to-[#062952] text-white flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-white/85">
              Total Fuel Sales
            </span>
            <span className="ml-2 text-xs font-bold text-[#B8F200] tabular-nums">
              ({formatLitres2(totalFuelLitres)})
            </span>
          </div>
          <span className="text-lg font-black text-[#B8F200] tabular-nums">
            {formatCurrency2(summary.totalFuelSales)}
          </span>
        </div>
      </section>

      {/* CARD 2: Account Vehicles Breakdown */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0B0B0C] text-[#B8F200] flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-[#0B0B0C]">
              Account Vehicles Breakdown
            </h3>
          </div>
          <span className="text-xs font-bold text-[#64748B]">
            {groupedAccounts.length} vehicle{groupedAccounts.length === 1 ? '' : 's'}
          </span>
        </div>

        {groupedAccounts.length === 0 ? (
          <div className="px-4 py-4 text-xs text-[#64748B]">
            No credit vehicle entries in this shift
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]/70">
            {groupedAccounts.map((group) => (
              <div
                key={group.lorryId}
                className="px-4 py-3 grid grid-cols-[1fr_auto_100px] items-center gap-3 text-sm"
              >
                <span className="font-extrabold text-[#0B0B0C] truncate uppercase">
                  {group.lorryName}
                </span>
                <span className="text-xs font-bold text-[#64748B] tabular-nums">
                  {group.totalLitres > 0 ? formatLitres2(group.totalLitres) : '—'}
                </span>
                <span className="font-black text-[#0B0B0C] text-right tabular-nums">
                  {formatCurrency2(group.totalAmount)}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 py-3 bg-gradient-to-br from-[#093E78] to-[#062952] text-white flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-white/85">
            Total Account Credit
          </span>
          <span className="text-base font-black text-[#B8F200] tabular-nums">
            {formatCurrency2(summary.totalAccountCredit)}
          </span>
        </div>
      </section>

      {/* CARD 3: Oil, Duty Oil & Distilled Water */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#093E78]/10 text-[#093E78] flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-[#0B0B0C]">
              Oil, Duty Oil &amp; Distilled Water
            </h3>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0]/70 text-sm">
          {data.oilSales.length === 0 && !hasDutyOilInput && data.waterSales.length === 0 ? (
            <div className="px-4 py-4 text-xs text-[#64748B]">
              No Oil, Duty Oil, or Distilled Water sales in this shift
            </div>
          ) : (
            <>
              {data.oilSales.map((o) => (
                <div
                  key={o.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <span className="font-extrabold text-[#0B0B0C]">
                      {o.oilName}
                    </span>
                    <span className="block text-[11px] font-semibold text-[#64748B] tabular-nums">
                      {o.bottles} Bottle{o.bottles === 1 ? '' : 's'} @{' '}
                      {formatCurrency2(o.pricePerBottle)}
                    </span>
                  </div>
                  <span className="font-black text-[#0B0B0C] tabular-nums">
                    {formatCurrency2(o.totalAmount)}
                  </span>
                </div>
              ))}

              {hasDutyOilInput && (
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-extrabold text-[#0B0B0C]">
                      Duty Oil (Loose)
                    </span>
                    <span className="block text-[11px] font-semibold text-[#64748B] tabular-nums">
                      {formatLitres2(dutyOilCalc.litresSold)}
                      {toNum(data.dutyOil.pricePerLitre) > 0
                        ? ` @ ${formatCurrency2(toNum(data.dutyOil.pricePerLitre))} / L`
                        : ''}
                    </span>
                  </div>
                  <span className="font-black text-[#0B0B0C] tabular-nums">
                    {formatCurrency2(dutyOilCalc.totalAmount)}
                  </span>
                </div>
              )}

              {data.waterSales.map((w) => (
                <div
                  key={w.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <span className="font-extrabold text-[#0B0B0C]">
                      Distilled Water
                    </span>
                    <span className="block text-[11px] font-semibold text-[#64748B] tabular-nums">
                      {w.bottles} Bottle{w.bottles === 1 ? '' : 's'} ×{' '}
                      {formatCurrency2(w.pricePerBottle)}
                    </span>
                  </div>
                  <span className="font-black text-[#0B0B0C] tabular-nums">
                    {formatCurrency2(w.totalAmount)}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="px-4 py-3 bg-[#093E78]/[0.07] border-t border-[#E2E8F0] flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#093E78]">
            Total Oil, Duty Oil &amp; Water
          </span>
          <span className="text-base font-black text-[#093E78] tabular-nums">
            {formatCurrency2(round2(combinedOilSales + summary.totalWaterSales))}
          </span>
        </div>
      </section>

      {/* CARD 4: Expenses & Duty Payments */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-[#0B0B0C]">
              Expenses &amp; Duty Payments
            </h3>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0]">
          {/* Expenses by Category */}
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
                Expenses
              </span>
              <span className="text-xs font-black text-[#DC2626] tabular-nums">
                {formatCurrency2(summary.totalExpenses)}
              </span>
            </div>

            {groupedExpenses.length === 0 ? (
              <div className="text-xs text-[#64748B] py-1">
                No expenses recorded
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]/70 border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                {groupedExpenses.map((exp) => (
                  <div
                    key={exp.category}
                    className="px-3.5 py-2.5 bg-[#F1F5F9]/60 flex items-center justify-between text-sm"
                  >
                    <span className="font-bold text-[#0B0B0C]">{exp.category}</span>
                    <span className="font-black text-[#DC2626] tabular-nums">
                      {formatCurrency2(exp.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Duty Payments by Recipient */}
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
                Duty Payments
              </span>
              <span className="text-xs font-black text-[#093E78] tabular-nums">
                {formatCurrency2(summary.totalDutyPayments)}
              </span>
            </div>

            {groupedDutyPayments.length === 0 ? (
              <div className="text-xs text-[#64748B] py-1">
                No duty payments recorded
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]/70 border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                {groupedDutyPayments.map((dp) => (
                  <div
                    key={dp.name}
                    className="px-3.5 py-2.5 bg-[#F1F5F9]/60 flex items-center justify-between text-sm"
                  >
                    <span className="font-bold text-[#0B0B0C]">{dp.name}</span>
                    <span className="font-black text-[#0B0B0C] tabular-nums">
                      {formatCurrency2(dp.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CARD 5: Step-by-Step Final Sales Calculation */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#093E78] text-[#B8F200] flex items-center justify-center">
            <Calculator className="w-4 h-4" />
          </div>
          <h3 className="text-sm sm:text-base font-black text-[#0B0B0C]">
            Final Sales Calculation
          </h3>
        </div>

        <div className="p-4 space-y-3">
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#334155]">Fuel Sales</span>
              <span className="font-extrabold text-[#0B0B0C] tabular-nums">
                {formatCurrency2(summary.totalFuelSales)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#334155]">
                <span className="text-[#093E78] font-black mr-1.5">(+)</span>
                Oil Sales
              </span>
              <span className="font-extrabold text-[#0B0B0C] tabular-nums">
                {formatCurrency2(summary.totalOilSales)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#334155]">
                <span className="text-[#093E78] font-black mr-1.5">(+)</span>
                Duty Oil Sales
              </span>
              <span className="font-extrabold text-[#0B0B0C] tabular-nums">
                {formatCurrency2(summary.dutyOilSales)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#334155]">
                <span className="text-[#093E78] font-black mr-1.5">(+)</span>
                Distilled Water Sales
              </span>
              <span className="font-extrabold text-[#0B0B0C] tabular-nums">
                {formatCurrency2(summary.totalWaterSales)}
              </span>
            </div>
          </div>

          <div className="px-3.5 py-3 rounded-[12px] bg-[#093E78]/[0.07] border border-[#093E78]/25 flex items-center justify-between">
            <span className="text-sm font-black text-[#093E78]">
              = Total Gross Sales
            </span>
            <span className="text-base font-black text-[#093E78] tabular-nums">
              {formatCurrency2(summary.totalGrossSales)}
            </span>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#334155]">
                <span className="text-[#DC2626] font-black mr-1.5">(-)</span>
                Account Credit
              </span>
              <span className="font-extrabold text-[#DC2626] tabular-nums">
                {formatCurrency2(summary.totalAccountCredit)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <span className="font-semibold text-[#334155]">
                  <span className="text-[#DC2626] font-black mr-1.5">(-)</span>
                  Today Paytm
                </span>
                <span className="block text-[11px] text-[#64748B] pl-5 tabular-nums">
                  Normal {formatCurrency2(paytmCalc.normalPaytm)} + Extra{' '}
                  {formatCurrency2(paytmCalc.extraPaytm)}
                </span>
              </div>
              <span className="font-extrabold text-[#DC2626] tabular-nums">
                {formatCurrency2(summary.todayPaytm)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#334155]">
                <span className="text-[#DC2626] font-black mr-1.5">(-)</span>
                Total Expenses
              </span>
              <span className="font-extrabold text-[#DC2626] tabular-nums">
                {formatCurrency2(summary.totalExpenses)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#334155]">
                <span className="text-[#DC2626] font-black mr-1.5">(-)</span>
                Duty Payments
              </span>
              <span className="font-extrabold text-[#DC2626] tabular-nums">
                {formatCurrency2(summary.totalDutyPayments)}
              </span>
            </div>
          </div>

          <div className="px-3.5 py-3 rounded-[12px] bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-between">
            <span className="text-sm font-black text-[#0B0B0C]">
              = Net Sales
            </span>
            <span className="text-base font-black text-[#0B0B0C] tabular-nums">
              {formatCurrency2(summary.netSales)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm px-1">
            <span className="font-semibold text-[#334155]">
              <span className="text-[#DC2626] font-black mr-1.5">(-)</span>
              Outstanding
            </span>
            <span className="font-extrabold text-[#DC2626] tabular-nums">
              {formatCurrency2(summary.totalOutstanding)}
            </span>
          </div>

          <div className="rounded-[16px] bg-gradient-to-br from-[#093E78] to-[#062952] border border-[#B8F200]/45 text-white p-4 shadow-md shadow-[#093E78]/25 flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-black tracking-wide text-[#B8F200]">
                = FINAL NET SALES
              </div>
              <div className="text-xs text-white/80 font-medium mt-0.5">
                Expected Cash in Hand
              </div>
            </div>
            <div className="text-2xl font-black text-[#B8F200] tabular-nums">
              {formatCurrency2(summary.finalNetSales)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
