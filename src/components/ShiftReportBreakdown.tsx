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
  formatCurrency,
  formatLitres,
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
    badgeClass: 'bg-emerald-100 text-[#0F5132]',
    icon: Fuel,
  },
  {
    type: 'diesel',
    title: 'Diesel',
    totalLabel: 'Diesel Total',
    badgeClass: 'bg-amber-100 text-amber-800',
    icon: Droplets,
  },
  {
    type: 'powerPetrol',
    title: 'Power Petrol',
    totalLabel: 'Power Petrol Total',
    badgeClass: 'bg-slate-200 text-slate-800',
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

  // Card 2: Group Account Vehicles by Vehicle/Lorry Name with total litres & total amount
  const groupedAccounts = useMemo(() => {
    const groups = new Map<
      string,
      { lorryId: string; lorryName: string; totalLitres: number; totalAmount: number }
    >();
    for (const entry of data.accountEntries) {
      const l = toNum(entry.litres);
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

  // Card 4: Group Duty Payments by recipient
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

  const summaryCards = [
    {
      label: 'Total Fuel Sales',
      value: formatCurrency(summary.totalFuelSales),
      sub: formatLitres(totalFuelLitres),
      highlight: true,
    },
    {
      label: 'Account Credit',
      value: formatCurrency(summary.totalAccountCredit),
      sub: `${groupedAccounts.length} vehicle${
        groupedAccounts.length === 1 ? '' : 's'
      }`,
      highlight: false,
    },
    {
      label: 'Oil & Duty Oil',
      value: formatCurrency(combinedOilSales),
      sub: `Bottle ${formatCurrency(summary.totalOilSales)} • Loose ${formatCurrency(
        summary.dutyOilSales
      )}`,
      highlight: false,
    },
    {
      label: 'Distilled Water',
      value: formatCurrency(summary.totalWaterSales),
      sub: `${totalWaterBottles} bottle${totalWaterBottles === 1 ? '' : 's'}`,
      highlight: false,
    },
    {
      label: 'Expenses',
      value: formatCurrency(summary.totalExpenses),
      sub: `${data.expenses.length} item${data.expenses.length === 1 ? '' : 's'}`,
      highlight: false,
    },
    {
      label: 'Duty Payments',
      value: formatCurrency(summary.totalDutyPayments),
      sub: `${data.dutyPayments.length} transfer${
        data.dutyPayments.length === 1 ? '' : 's'
      }`,
      highlight: false,
    },
    {
      label: 'Today Paytm',
      value: formatCurrency(summary.todayPaytm),
      sub: `Normal ${formatCurrency(paytmCalc.normalPaytm)} + Extra ${formatCurrency(
        paytmCalc.extraPaytm
      )}`,
      highlight: false,
    },
    {
      label: 'Outstanding',
      value: formatCurrency(summary.totalOutstanding),
      sub: `${data.outstandingEntries.length} entr${
        data.outstandingEntries.length === 1 ? 'y' : 'ies'
      }`,
      highlight: false,
    },
  ];

  const hasDutyOilInput =
    data.dutyOil.openingReading.trim() !== '' ||
    data.dutyOil.closingReading.trim() !== '';

  return (
    <div className="space-y-4">
      {/* Top 8 Summary Cards */}
      <section aria-label="Shift Summary Cards" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className={`rounded-2xl p-3.5 border shadow-xs ${
              card.highlight
                ? 'bg-[#0F5132] border-[#0F5132] text-white'
                : 'bg-white border-slate-200/85 text-slate-900'
            }`}
          >
            <div
              className={`text-[11px] font-bold uppercase tracking-wider truncate ${
                card.highlight ? 'text-emerald-100' : 'text-slate-500'
              }`}
            >
              {card.label}
            </div>
            <div
              className={`text-lg font-extrabold tabular-nums mt-1 truncate ${
                card.highlight ? 'text-white' : 'text-slate-900'
              }`}
            >
              {card.value}
            </div>
            <div
              className={`text-[11px] font-semibold mt-0.5 truncate tabular-nums ${
                card.highlight ? 'text-[#F59E0B]' : 'text-slate-500'
              }`}
            >
              {card.sub}
            </div>
          </div>
        ))}
      </section>

      {/* CARD 1: Fuel Sales Breakdown (Line-by-Line) */}
      <section className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#0F5132] flex items-center justify-center">
              <Fuel className="w-4 h-4" />
            </div>
            <h3 className="text-base font-extrabold text-[#0F5132]">
              Fuel Sales Breakdown
            </h3>
          </div>
          <span className="text-xs font-bold text-slate-500 tabular-nums">
            {formatLitres(totalFuelLitres)}
          </span>
        </div>

        <div className="divide-y divide-slate-200">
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
                p.pricePerLitre.trim() !== '' ||
                Boolean(p.testingDeduction)
            );

            return (
              <div key={sec.type} className="p-4 space-y-2.5">
                {/* Sub-heading */}
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-lg ${sec.badgeClass} flex items-center justify-center`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    {sec.title}
                  </h4>
                </div>

                {activePumps.length === 0 ? (
                  <div className="text-xs text-slate-400 py-1">
                    No readings entered for {sec.title}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200/70 rounded-xl overflow-hidden">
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
                          className="px-3.5 py-2.5 bg-[#F8F9FA]/60 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-extrabold text-slate-900">
                              {sec.title} #{p.pumpNumber}
                            </span>
                            {isTesting && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
                                -5L Test
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 shrink-0 tabular-nums">
                            <span className="font-bold text-slate-600">
                              {formatLitres(calc.litresSold)}
                            </span>
                            <span className="font-extrabold text-slate-900 min-w-[76px] text-right">
                              {formatCurrency(calc.totalAmount)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Subtotal Bar */}
                <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-100/90 text-xs">
                  <span className="font-extrabold text-slate-700">
                    {sec.totalLabel} ({formatLitres(sectionLitres)})
                  </span>
                  <span className="font-extrabold text-[#0F5132] tabular-nums text-sm">
                    {formatCurrency(sectionAmount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Highlighted Total Fuel Sales Bar */}
        <div className="px-4 py-3.5 bg-[#0F5132] text-white flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-100">
              Total Fuel Sales
            </span>
            <span className="ml-2 text-xs font-bold text-[#F59E0B] tabular-nums">
              ({formatLitres(totalFuelLitres)})
            </span>
          </div>
          <span className="text-lg font-extrabold tabular-nums">
            {formatCurrency(summary.totalFuelSales)}
          </span>
        </div>
      </section>

      {/* CARD 2: Account Vehicles Breakdown (Line-by-Line) */}
      <section className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#0F5132] flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <h3 className="text-base font-extrabold text-[#0F5132]">
              Account Vehicles Breakdown
            </h3>
          </div>
          <span className="text-xs font-bold text-slate-500">
            {groupedAccounts.length} vehicle{groupedAccounts.length === 1 ? '' : 's'}
          </span>
        </div>

        {groupedAccounts.length === 0 ? (
          <div className="px-4 py-4 text-xs text-slate-400">
            No credit vehicle entries in this shift
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {groupedAccounts.map((group) => (
              <div
                key={group.lorryId}
                className="px-4 py-3 grid grid-cols-[1fr_auto_96px] items-center gap-3 text-sm"
              >
                <span className="font-bold text-slate-900 truncate">
                  {group.lorryName}
                </span>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {group.totalLitres > 0 ? formatLitres(group.totalLitres) : '—'}
                </span>
                <span className="font-extrabold text-slate-900 text-right tabular-nums">
                  {formatCurrency(group.totalAmount)}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 py-3 bg-emerald-50/70 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F5132]">
            Total Account Credit
          </span>
          <span className="text-base font-extrabold text-[#0F5132] tabular-nums">
            {formatCurrency(summary.totalAccountCredit)}
          </span>
        </div>
      </section>

      {/* CARD 3: Oil, Duty Oil & Distilled Water Sales (Line-by-Line) */}
      <section className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <h3 className="text-base font-extrabold text-[#0F5132]">
              Oil, Duty Oil &amp; Distilled Water Sales
            </h3>
          </div>
        </div>

        <div className="divide-y divide-slate-100 text-sm">
          {data.oilSales.length === 0 && !hasDutyOilInput && data.waterSales.length === 0 ? (
            <div className="px-4 py-4 text-xs text-slate-400">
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
                    <span className="font-bold text-slate-900">
                      {o.oilName} × {o.bottles} Bottle{o.bottles === 1 ? '' : 's'}
                    </span>
                    <span className="block text-[11px] text-slate-500 tabular-nums">
                      Oil Sale @ {formatCurrency(o.pricePerBottle)}
                    </span>
                  </div>
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(o.totalAmount)}
                  </span>
                </div>
              ))}

              {hasDutyOilInput && (
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-slate-900">
                      Duty Oil ({data.dutyOil.openingReading || '0'} →{' '}
                      {data.dutyOil.closingReading || '0'})
                    </span>
                    <span className="block text-[11px] text-slate-500 tabular-nums">
                      {formatLitres(dutyOilCalc.litresSold)}
                      {data.dutyOil.pricePerLitre
                        ? ` @ ₹${data.dutyOil.pricePerLitre}/L`
                        : ''}
                    </span>
                  </div>
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(dutyOilCalc.totalAmount)}
                  </span>
                </div>
              )}

              {data.waterSales.map((w) => (
                <div
                  key={w.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <span className="font-bold text-slate-900">
                      Distilled Water ({w.bottles} × {formatCurrency(w.pricePerBottle)})
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Bottle Sale
                    </span>
                  </div>
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(w.totalAmount)}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="px-4 py-3 bg-emerald-50/70 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F5132]">
            Total Oil, Duty Oil &amp; Water
          </span>
          <span className="text-base font-extrabold text-[#0F5132] tabular-nums">
            {formatCurrency(round2(combinedOilSales + summary.totalWaterSales))}
          </span>
        </div>
      </section>

      {/* CARD 4: Expenses & Duty Payments (Line-by-Line) */}
      <section className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <h3 className="text-base font-extrabold text-[#0F5132]">
              Expenses &amp; Duty Payments
            </h3>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {/* Expenses Sub-list */}
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Expenses
              </span>
              <span className="text-xs font-extrabold text-[#0F5132] tabular-nums">
                {formatCurrency(summary.totalExpenses)}
              </span>
            </div>

            {data.expenses.length === 0 ? (
              <div className="text-xs text-slate-400 py-1">
                No expenses recorded
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200/70 rounded-xl overflow-hidden">
                {data.expenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="px-3 py-2.5 bg-[#F8F9FA]/60 flex items-center justify-between text-sm"
                  >
                    <span className="font-bold text-slate-800">{exp.category}</span>
                    <span className="font-extrabold text-slate-900 tabular-nums">
                      {formatCurrency(exp.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Duty Payments Sub-list */}
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Duty Payments
              </span>
              <span className="text-xs font-extrabold text-[#0F5132] tabular-nums">
                {formatCurrency(summary.totalDutyPayments)}
              </span>
            </div>

            {groupedDutyPayments.length === 0 ? (
              <div className="text-xs text-slate-400 py-1">
                No duty payments recorded
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200/70 rounded-xl overflow-hidden">
                {groupedDutyPayments.map((dp) => (
                  <div
                    key={dp.name}
                    className="px-3 py-2.5 bg-[#F8F9FA]/60 flex items-center justify-between text-sm"
                  >
                    <span className="font-bold text-slate-800">{dp.name}</span>
                    <span className="font-extrabold text-slate-900 tabular-nums">
                      {formatCurrency(dp.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CARD 5: Final Sales Calculation (Crystal Clear Step-by-Step) */}
      <section className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Calculator className="w-4 h-4" />
          </div>
          <h3 className="text-base font-extrabold text-[#0F5132]">
            Final Sales Calculation
          </h3>
        </div>

        <div className="p-4 space-y-3">
          {/* Positive Sales Components */}
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Fuel Sales</span>
              <span className="font-bold text-slate-900 tabular-nums">
                {formatCurrency(summary.totalFuelSales)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">
                <span className="text-[#0F5132] font-extrabold mr-1.5">(+)</span>
                Oil Sales
              </span>
              <span className="font-bold text-slate-900 tabular-nums">
                {formatCurrency(summary.totalOilSales)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">
                <span className="text-[#0F5132] font-extrabold mr-1.5">(+)</span>
                Duty Oil Sales
              </span>
              <span className="font-bold text-slate-900 tabular-nums">
                {formatCurrency(summary.dutyOilSales)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">
                <span className="text-[#0F5132] font-extrabold mr-1.5">(+)</span>
                Distilled Water Sales
              </span>
              <span className="font-bold text-slate-900 tabular-nums">
                {formatCurrency(summary.totalWaterSales)}
              </span>
            </div>
          </div>

          {/* = Total Gross Sales */}
          <div className="px-3.5 py-3 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between">
            <span className="text-sm font-extrabold text-[#0F5132]">
              = Total Gross Sales
            </span>
            <span className="text-base font-extrabold text-[#0F5132] tabular-nums">
              {formatCurrency(summary.totalGrossSales)}
            </span>
          </div>

          {/* Deductions */}
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">
                <span className="text-red-600 font-extrabold mr-1.5">(-)</span>
                Account Credit
              </span>
              <span className="font-bold text-red-700 tabular-nums">
                {formatCurrency(summary.totalAccountCredit)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-700">
                  <span className="text-red-600 font-extrabold mr-1.5">(-)</span>
                  Today Paytm
                </span>
                <span className="block text-[11px] text-slate-400 pl-5 tabular-nums">
                  Normal {formatCurrency(paytmCalc.normalPaytm)} + Extra{' '}
                  {formatCurrency(paytmCalc.extraPaytm)}
                </span>
              </div>
              <span className="font-bold text-red-700 tabular-nums">
                {formatCurrency(summary.todayPaytm)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">
                <span className="text-red-600 font-extrabold mr-1.5">(-)</span>
                Total Expenses
              </span>
              <span className="font-bold text-red-700 tabular-nums">
                {formatCurrency(summary.totalExpenses)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">
                <span className="text-red-600 font-extrabold mr-1.5">(-)</span>
                Duty Payments
              </span>
              <span className="font-bold text-red-700 tabular-nums">
                {formatCurrency(summary.totalDutyPayments)}
              </span>
            </div>
          </div>

          {/* = Net Sales (Bold highlighted row) */}
          <div className="px-3.5 py-3 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-between">
            <span className="text-sm font-extrabold text-slate-900">
              = Net Sales
            </span>
            <span className="text-base font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(summary.netSales)}
            </span>
          </div>

          {/* (-) Outstanding */}
          <div className="flex items-center justify-between text-sm px-1">
            <span className="font-semibold text-slate-700">
              <span className="text-red-600 font-extrabold mr-1.5">(-)</span>
              Outstanding
            </span>
            <span className="font-bold text-red-700 tabular-nums">
              {formatCurrency(summary.totalOutstanding)}
            </span>
          </div>

          {/* = FINAL NET SALES (Large dark-green highlight box) */}
          <div className="rounded-2xl bg-[#0F5132] text-white p-4 shadow-md shadow-[#0F5132]/20 flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-extrabold tracking-wide text-[#F59E0B]">
                = FINAL NET SALES
              </div>
              <div className="text-xs text-emerald-100 font-medium mt-0.5">
                Expected Cash in Hand
              </div>
            </div>
            <div className="text-2xl font-extrabold tabular-nums">
              {formatCurrency(summary.finalNetSales)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
