import React from 'react';
import type {
  AccountEntry,
  Denominations,
  DistilledWaterEntry,
  DutyOilReading,
  DutyPaymentEntry,
  ExpenseEntry,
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
  toNonNegInt,
  toNum,
} from '../utils/calculations';

export interface PrintableShiftData {
  title: string;
  timestamp: string;
  pumps: PumpReading[];
  dutyOil: DutyOilReading;
  oilSales: OilSaleEntry[];
  waterSales: DistilledWaterEntry[];
  accountEntries: AccountEntry[];
  dutyPayments: DutyPaymentEntry[];
  paytm: PaytmCalculation;
  outstandingEntries: OutstandingEntry[];
  expenses: ExpenseEntry[];
  denominations: Denominations;
  summary: ShiftSummarySnapshot;
}

const DENOM_META: { key: keyof Denominations; label: string; multiplier: number | null }[] = [
  { key: 'n500', label: '₹500', multiplier: 500 },
  { key: 'n200', label: '₹200', multiplier: 200 },
  { key: 'n100', label: '₹100', multiplier: 100 },
  { key: 'n50', label: '₹50', multiplier: 50 },
  { key: 'n20', label: '₹20', multiplier: 20 },
  { key: 'n10', label: '₹10', multiplier: 10 },
  { key: 'coins', label: 'Coins', multiplier: null },
];

export const PrintableShiftReport: React.FC<{ data: PrintableShiftData }> = ({
  data,
}) => {
  const { summary } = data;
  const dutyOilCalc = calculateDutyOil(data.dutyOil);
  const paytmCalc = calculatePaytm(data.paytm);
  const activePumps = data.pumps.filter((p) => {
    const calc = calculateMeterSale(
      p.openingMeter,
      p.closingMeter,
      p.pricePerLitre,
      Boolean(p.testingDeduction)
    );
    return calc.isComplete || p.openingMeter.trim() !== '' || p.closingMeter.trim() !== '';
  });

  const diffStatus =
    Math.abs(summary.difference) < 0.01
      ? 'Exact Match'
      : summary.difference > 0
      ? `Excess (+${formatCurrency(summary.difference)})`
      : `Shortage (-${formatCurrency(Math.abs(summary.difference))})`;

  return (
    <div className="print-only hidden text-slate-900 space-y-4 text-xs">
      <div className="flex items-center justify-between border-b-2 border-[#560B0B] pb-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#560B0B]">Fuel Hub — {data.title}</h1>
          <p className="text-slate-600 mt-0.5">{data.timestamp}</p>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-bold uppercase text-slate-500">
            Final Net Sales
          </div>
          <div className="text-xl font-extrabold text-[#560B0B] tabular-nums">
            {formatCurrency(summary.finalNetSales)}
          </div>
        </div>
      </div>

      {/* Pump Readings */}
      {activePumps.length > 0 && (
        <div className="border border-slate-300 rounded-xl p-3.5 print-break-inside-avoid">
          <h2 className="font-extrabold text-sm text-[#560B0B] mb-2">Pump Readings</h2>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1">Pump</th>
                <th className="py-1 text-right">Opening</th>
                <th className="py-1 text-right">Closing</th>
                <th className="py-1 text-right">Price/L</th>
                <th className="py-1 text-right">Litres</th>
                <th className="py-1 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {activePumps.map((p) => {
                const isTesting = Boolean(p.testingDeduction);
                const c = calculateMeterSale(
                  p.openingMeter,
                  p.closingMeter,
                  p.pricePerLitre,
                  isTesting
                );
                const label =
                  p.fuelType === 'petrol'
                    ? `Petrol #${p.pumpNumber}`
                    : p.fuelType === 'diesel'
                    ? `Diesel #${p.pumpNumber}`
                    : `Power #${p.pumpNumber}`;
                return (
                  <tr key={p.id}>
                    <td className="py-1 font-bold">
                      {label}
                      {isTesting ? ' (-5L Test)' : ''}
                    </td>
                    <td className="py-1 text-right">{p.openingMeter || '-'}</td>
                    <td className="py-1 text-right">{p.closingMeter || '-'}</td>
                    <td className="py-1 text-right">{p.pricePerLitre || '-'}</td>
                    <td className="py-1 text-right">{formatLitres(c.litresSold)}</td>
                    <td className="py-1 text-right font-bold">{formatCurrency(c.totalAmount)}</td>
                  </tr>
                );
              })}
              {(data.dutyOil.openingReading || data.dutyOil.closingReading) && (
                <tr>
                  <td className="py-1 font-bold">Duty Oil</td>
                  <td className="py-1 text-right">{data.dutyOil.openingReading || '-'}</td>
                  <td className="py-1 text-right">{data.dutyOil.closingReading || '-'}</td>
                  <td className="py-1 text-right">{data.dutyOil.pricePerLitre || '-'}</td>
                  <td className="py-1 text-right">{formatLitres(dutyOilCalc.litresSold)}</td>
                  <td className="py-1 text-right font-bold">
                    {formatCurrency(dutyOilCalc.totalAmount)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Oil, Water, Duty Payments, Paytm, Accounts, Expenses */}
      <div className="grid grid-cols-2 gap-3 print-break-inside-avoid">
        <div className="border border-slate-300 rounded-xl p-3.5 space-y-2">
          <h2 className="font-extrabold text-sm text-[#560B0B]">
            Oil, Water &amp; Deductions
          </h2>
          <div>
            <div className="font-bold text-slate-600 mb-0.5">
              Oil Sales ({formatCurrency(summary.totalOilSales)})
            </div>
            {data.oilSales.length === 0 ? (
              <div className="text-slate-400">None</div>
            ) : (
              data.oilSales.map((o) => (
                <div key={o.id} className="flex justify-between tabular-nums">
                  <span>
                    {o.oilName} ({o.bottles})
                  </span>
                  <span className="font-bold">{formatCurrency(o.totalAmount)}</span>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-slate-200 pt-1.5">
            <div className="flex justify-between font-bold text-slate-600">
              <span>Distilled Water</span>
              <span className="tabular-nums text-slate-900">
                {formatCurrency(summary.totalWaterSales)}
              </span>
            </div>
          </div>
          <div className="border-t border-slate-200 pt-1.5">
            <div className="font-bold text-slate-600 mb-0.5">
              Duty Payments ({formatCurrency(summary.totalDutyPayments)})
            </div>
            {data.dutyPayments.length === 0 ? (
              <div className="text-slate-400">None</div>
            ) : (
              data.dutyPayments.map((dp) => (
                <div key={dp.id} className="flex justify-between tabular-nums">
                  <span>{dp.recipientName}</span>
                  <span className="font-bold">{formatCurrency(dp.amount)}</span>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-slate-200 pt-1.5 tabular-nums">
            <div className="flex justify-between font-bold text-slate-600">
              <span>Paytm (Night {formatCurrency(paytmCalc.nightPaytm)} − Yest {formatCurrency(paytmCalc.yesterdayPaytm)} + Extra {formatCurrency(paytmCalc.extraPaytm)})</span>
              <span className="text-slate-900">{formatCurrency(paytmCalc.todayPaytm)}</span>
            </div>
          </div>
        </div>

        <div className="border border-slate-300 rounded-xl p-3.5 space-y-2">
          <h2 className="font-extrabold text-sm text-[#560B0B]">
            Accounts &amp; Expenses
          </h2>
          <div>
            <div className="font-bold text-slate-600 mb-0.5">
              Account Credit ({data.accountEntries.length})
            </div>
            {data.accountEntries.length === 0 ? (
              <div className="text-slate-400">None</div>
            ) : (
              data.accountEntries.map((a) => (
                <div key={a.id} className="flex justify-between tabular-nums">
                  <span className="truncate pr-2">
                    {a.lorryName} {a.litres ? `(${a.litres}L)` : ''}
                  </span>
                  <span className="font-bold">{formatCurrency(a.amount)}</span>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-slate-200 pt-1.5">
            <div className="font-bold text-slate-600 mb-0.5">
              Expenses ({data.expenses.length})
            </div>
            {data.expenses.length === 0 ? (
              <div className="text-slate-400">None</div>
            ) : (
              data.expenses.map((e) => (
                <div key={e.id} className="flex justify-between tabular-nums">
                  <span>{e.category}</span>
                  <span className="font-bold">{formatCurrency(e.amount)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Sales Calculation Card */}
      <div className="border border-slate-300 rounded-xl p-3.5 print-break-inside-avoid">
        <h2 className="font-extrabold text-sm text-[#560B0B] mb-2">
          Shift Sales Calculation
        </h2>
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span>Fuel Sales</span>
            <span className="font-bold tabular-nums">{formatCurrency(summary.totalFuelSales)}</span>
          </div>
          <div className="flex justify-between">
            <span>(+) Oil Sales</span>
            <span className="font-bold tabular-nums">{formatCurrency(summary.totalOilSales)}</span>
          </div>
          <div className="flex justify-between">
            <span>(+) Duty Oil Sales</span>
            <span className="font-bold tabular-nums">{formatCurrency(summary.dutyOilSales)}</span>
          </div>
          <div className="flex justify-between">
            <span>(+) Distilled Water Sales</span>
            <span className="font-bold tabular-nums">{formatCurrency(summary.totalWaterSales)}</span>
          </div>
          <div className="flex justify-between font-extrabold border-t border-slate-200 pt-1.5">
            <span>= Total Gross Sales</span>
            <span className="tabular-nums">{formatCurrency(summary.totalGrossSales)}</span>
          </div>

          <div className="pt-1 text-slate-700 space-y-1">
            <div className="flex justify-between">
              <span>Less: Total Account Credit</span>
              <span className="tabular-nums">-{formatCurrency(summary.totalAccountCredit)}</span>
            </div>
            <div className="flex justify-between">
              <span>Less: Today Paytm</span>
              <span className="tabular-nums">-{formatCurrency(summary.todayPaytm)}</span>
            </div>
            <div className="flex justify-between">
              <span>Less: Total Expenses</span>
              <span className="tabular-nums">-{formatCurrency(summary.totalExpenses)}</span>
            </div>
            <div className="flex justify-between">
              <span>Less: Total Duty Payments</span>
              <span className="tabular-nums">-{formatCurrency(summary.totalDutyPayments)}</span>
            </div>
          </div>

          <div className="flex justify-between font-extrabold border-t border-slate-200 pt-1.5">
            <span>= Net Sales</span>
            <span className="tabular-nums">{formatCurrency(summary.netSales)}</span>
          </div>
          <div className="flex justify-between">
            <span>Less: Total Outstanding</span>
            <span className="tabular-nums">-{formatCurrency(summary.totalOutstanding)}</span>
          </div>
          <div className="flex justify-between font-extrabold text-sm bg-[#EAD2AC]/25 p-2 rounded-lg border border-[#560B0B]/25">
            <span>= FINAL NET SALES (Expected Cash)</span>
            <span className="tabular-nums">{formatCurrency(summary.finalNetSales)}</span>
          </div>
        </div>
      </div>

      {/* Cash Denominations at Bottom */}
      <div className="border border-slate-300 rounded-xl p-3.5 print-break-inside-avoid">
        <h2 className="font-extrabold text-sm text-[#560B0B] mb-2">
          Cash Denomination Breakdown
        </h2>
        <div className="space-y-1 tabular-nums">
          {DENOM_META.map((row) => {
            const raw = data.denominations[row.key];
            const count =
              row.multiplier === null ? Math.max(0, toNum(raw)) : toNonNegInt(raw);
            const rowVal = row.multiplier === null ? count : count * row.multiplier;
            return (
              <div key={row.key} className="flex justify-between">
                <span>
                  {row.label} {row.multiplier !== null ? `× ${count}` : ''}
                </span>
                <span className="font-bold">{formatCurrency(rowVal)}</span>
              </div>
            );
          })}
          <div className="flex justify-between font-extrabold border-t border-slate-200 pt-1.5">
            <span>Total Cash in Hand</span>
            <span>{formatCurrency(summary.totalCashInHand)}</span>
          </div>
          <div className="flex justify-between font-extrabold">
            <span>Cash Verification</span>
            <span>{diffStatus}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
