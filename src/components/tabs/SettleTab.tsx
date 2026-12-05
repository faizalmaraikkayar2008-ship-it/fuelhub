import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  History,
  Pencil,
  Printer,
  X,
} from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { ActiveTab } from '../../types/fuelHub';
import { formatCurrency } from '../../utils/calculations';
import { CashDenominationBreakdownCard } from '../CashDenominationBreakdownCard';
import { PrintableShiftReport } from '../PrintableShiftReport';
import { ShiftReportBreakdown } from '../ShiftReportBreakdown';

const QUICK_EDIT_LINKS: { tab: ActiveTab; label: string; desc: string }[] = [
  { tab: 'home', label: 'Pump Reading', desc: 'Opening, Closing & Pump Meters' },
  { tab: 'fuelPrice', label: 'Fuel Price', desc: 'Petrol, Diesel & Power Petrol Rates' },
  { tab: 'accounts', label: 'Accounts', desc: 'Credit Vehicles / Lorry Entries' },
  { tab: 'oil', label: 'Oil & Duty Oil', desc: 'Oil Bottles & Loose Meter Oil' },
  { tab: 'water', label: 'Distilled Water', desc: 'Battery Water Bottle Sales' },
  { tab: 'dutyPayment', label: 'Duty Payment', desc: 'Owner GPay / MD Cash / UPI' },
  { tab: 'paytm', label: 'Paytm', desc: 'Night, Yesterday & Extra Paytm' },
  { tab: 'outstanding', label: 'Outstanding', desc: 'Pending Shift Balances' },
  { tab: 'expenses', label: 'Expenses', desc: 'Tea/Food, Maintenance, Transport' },
  { tab: 'denomination', label: 'Denomination', desc: 'Currency Note Counts & Coins' },
];

export const SettleTab: React.FC<{
  suppressPrint?: boolean;
  onOpenHistory: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
}> = ({ suppressPrint = false, onOpenHistory, onNavigateTab }) => {
  const { state, summary, completeShift } = useFuelHub();

  const [showConfirmComplete, setShowConfirmComplete] = useState(false);
  const [showQuickEdit, setShowQuickEdit] = useState(false);

  const isExact = Math.abs(summary.difference) < 0.01;
  const isExcess = summary.difference > 0.01;
  const isShortage = summary.difference < -0.01;

  const hasSavedDenomination =
    Boolean(state.denominationsSavedAt) ||
    Object.values(state.denominations).some((v) => String(v).trim() !== '');

  const handlePrint = () => {
    window.print();
  };

  const handleConfirmComplete = () => {
    completeShift();
    setShowConfirmComplete(false);
  };

  return (
    <>
      <div className="no-print space-y-4">
        {/* Top bar with quick Shift History button */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">
              Shift Settlement
            </h1>
            <p className="text-xs text-slate-500">
              Review line-by-line breakdowns, verify cash, and complete shift
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#0F5132]/40 text-xs font-extrabold text-slate-700 hover:text-[#0F5132] shadow-xs cursor-pointer shrink-0"
          >
            <History className="w-4 h-4 text-[#0F5132]" />
            <span>History ({state.shiftHistory.length})</span>
          </button>
        </div>

        {/* Cards 1-5: Summary Cards -> Fuel Sales -> Account Vehicles -> Oil/Water -> Expenses/Duty Payments -> Final Sales Calculation */}
        <ShiftReportBreakdown
          data={{
            pumps: state.pumps,
            accountEntries: state.accountEntries,
            oilSales: state.oilSales,
            dutyOil: state.dutyOil,
            waterSales: state.waterSales,
            dutyPayments: state.dutyPayments,
            paytm: state.paytm,
            outstandingEntries: state.outstandingEntries,
            expenses: state.expenses,
            summary,
          }}
        />

        {/* Card 6: Saved Cash Denomination Breakdown */}
        <CashDenominationBreakdownCard
          denominations={state.denominations}
          summary={summary}
          hasSavedDenomination={hasSavedDenomination}
          onEditDenomination={() => onNavigateTab('denomination')}
        />

        {/* Actions: Edit, Print / Save as PDF, Complete Shift */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-2">
          <button
            type="button"
            onClick={() => setShowQuickEdit(true)}
            className="py-3.5 px-4 rounded-2xl bg-amber-50 border-2 border-[#F59E0B] text-amber-900 hover:bg-amber-100 font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            Edit
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="py-3.5 px-4 rounded-2xl bg-white border-2 border-[#0F5132] text-[#0F5132] hover:bg-emerald-50 font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print / Save as PDF
          </button>

          <button
            type="button"
            onClick={() => setShowConfirmComplete(true)}
            className="py-3.5 px-4 rounded-2xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-sm shadow-lg shadow-[#0F5132]/25 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#F59E0B]" />
            Complete Shift
          </button>
        </div>
      </div>

      {/* Printable view of current shift */}
      {!suppressPrint && (
        <PrintableShiftReport
          data={{
            title: 'Shift Settlement Report',
            timestamp: new Date().toLocaleString(),
            pumps: state.pumps,
            dutyOil: state.dutyOil,
            oilSales: state.oilSales,
            waterSales: state.waterSales,
            accountEntries: state.accountEntries,
            dutyPayments: state.dutyPayments,
            paytm: state.paytm,
            outstandingEntries: state.outstandingEntries,
            expenses: state.expenses,
            denominations: state.denominations,
            summary,
          }}
        />
      )}

      {/* Quick Edit Jump Modal */}
      {showQuickEdit && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setShowQuickEdit(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md max-h-[85dvh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Edit Shift Figures
                </h3>
                <p className="text-xs text-slate-500">
                  Choose a section to update entries
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickEdit(false)}
                aria-label="Close quick edit"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-2 overflow-y-auto">
              {QUICK_EDIT_LINKS.map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => {
                    setShowQuickEdit(false);
                    onNavigateTab(item.tab);
                  }}
                  className="w-full p-3.5 rounded-2xl bg-[#F8F9FA] hover:bg-emerald-50/70 border border-slate-200/80 flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-500">{item.desc}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Complete Shift Confirmation Modal */}
      {showConfirmComplete && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setShowConfirmComplete(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#F59E0B]/15 text-amber-700 flex items-center justify-center shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Complete Current Shift?
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Saves the full shift report to Shift History and completely resets
                  all active shift data (including Opening &amp; Closing Meters) so
                  the next shift starts clean from scratch.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F8F9FA] border border-slate-200 p-3.5 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 font-medium">Final Net Sales</span>
                <span className="font-extrabold text-[#0F5132] tabular-nums">
                  {formatCurrency(summary.finalNetSales)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-medium">Cash in Hand</span>
                <span className="font-extrabold text-slate-900 tabular-nums">
                  {formatCurrency(summary.totalCashInHand)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5">
                <span className="text-slate-600 font-medium">Difference</span>
                <span
                  className={`font-extrabold tabular-nums ${
                    isExact
                      ? 'text-[#0F5132]'
                      : isShortage
                      ? 'text-red-600'
                      : 'text-amber-700'
                  }`}
                >
                  {isExact
                    ? '₹0 (Exact)'
                    : isExcess
                    ? `+${formatCurrency(summary.difference)} (Excess)`
                    : `${formatCurrency(summary.difference)} (Shortage)`}
                </span>
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowConfirmComplete(false)}
                className="flex-1 py-3 px-4 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmComplete}
                className="flex-1 py-3 px-4 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] font-bold text-sm text-white shadow-md shadow-[#0F5132]/20 cursor-pointer"
              >
                Save &amp; Complete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
