import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  History,
  Pencil,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { CompletedShiftRecord } from '../types/fuelHub';
import { formatCurrency } from '../utils/calculations';
import { CashDenominationBreakdownCard } from './CashDenominationBreakdownCard';
import { EditArchivedShiftModal } from './EditArchivedShiftModal';
import { PrintableShiftReport } from './PrintableShiftReport';
import { ShiftReportBreakdown } from './ShiftReportBreakdown';

interface ShiftHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShiftHistoryModal: React.FC<ShiftHistoryModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { state, updateHistoryRecord, deleteHistoryRecord } = useFuelHub();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingRecord, setEditingRecord] = useState<CompletedShiftRecord | null>(
    null
  );
  const [printingRecord, setPrintingRecord] = useState<CompletedShiftRecord | null>(
    null
  );

  useEffect(() => {
    const handleAfterPrint = () => setPrintingRecord(null);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  if (!isOpen) return null;

  const handlePrintRecord = (record: CompletedShiftRecord) => {
    setPrintingRecord(record);
    setTimeout(() => {
      window.print();
    }, 60);
  };

  return (
    <>
      <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          onClick={onClose}
          aria-hidden="true"
        />

        <div className="relative z-10 w-full sm:max-w-3xl max-h-[92dvh] bg-[#F4F6F0] rounded-t-3xl sm:rounded-[16px] shadow-2xl flex flex-col overflow-hidden border border-[#E5E7EB]">
          <div className="px-5 py-4 bg-white border-b border-[#E5E7EB] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-[#111827]">
                  Shift History
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {state.shiftHistory.length} completed shift
                  {state.shiftHistory.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              className="p-2 rounded-xl text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 space-y-3 overflow-y-auto flex-1">
            {state.shiftHistory.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
                <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-700">
                  No completed shifts yet
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Complete a shift from the Settle tab to save its report here.
                </p>
              </div>
            ) : (
              state.shiftHistory.map((record) => {
                const isExpanded = expandedId === record.id;
                const isConfirmingDelete = confirmDeleteId === record.id;
                const { summary } = record;
                const isExact = Math.abs(summary.difference) < 0.01;
                const isExcess = summary.difference > 0.01;

                return (
                  <div
                    key={record.id}
                    className="bg-white rounded-[16px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)] overflow-hidden"
                  >
                    <div className="p-4 flex items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : record.id)
                        }
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="text-sm font-extrabold text-slate-900">
                          {new Date(record.completedAt).toLocaleDateString(undefined, {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          •{' '}
                          {new Date(record.completedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-xs font-semibold text-slate-500 tabular-nums">
                            Cash: {formatCurrency(summary.totalCashInHand)}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                              isExact
                                ? 'bg-emerald-50 text-[#0F5132]'
                                : isExcess
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {isExact
                              ? 'Exact'
                              : isExcess
                              ? `Excess +${formatCurrency(summary.difference)}`
                              : `Short ${formatCurrency(summary.difference)}`}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : record.id)
                          }
                          className="text-right cursor-pointer"
                        >
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">
                            Final Net
                          </span>
                          <span className="text-base font-extrabold text-[#0F5132] tabular-nums">
                            {formatCurrency(summary.finalNetSales)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteId(
                              isConfirmingDelete ? null : record.id
                            )
                          }
                          aria-label="Delete shift record"
                          className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : record.id)
                          }
                          aria-label={isExpanded ? 'Collapse shift' : 'Expand shift'}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Confirmation Prompt for Deleting Individual Shift */}
                    {isConfirmingDelete && (
                      <div className="px-4 py-3 bg-red-50 border-t border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <span className="text-xs font-bold text-red-900">
                          Are you sure you want to delete this shift record?
                        </span>
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3.5 py-1.5 rounded-xl bg-white border border-red-200 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (expandedId === record.id) setExpandedId(null);
                              setConfirmDeleteId(null);
                              deleteHistoryRecord(record.id);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Delete Permanently
                          </button>
                        </div>
                      </div>
                    )}

                    {isExpanded && (
                      <div className="p-4 bg-[#F4F6F0] border-t border-[#E5E7EB] space-y-4">
                        {/* Cards 1-5 */}
                        <ShiftReportBreakdown
                          data={{
                            pumps: record.pumps,
                            accountEntries: record.accountEntries,
                            oilSales: record.oilSales,
                            dutyOil: record.dutyOil,
                            waterSales: record.waterSales,
                            dutyPayments: record.dutyPayments,
                            paytm: record.paytm,
                            outstandingEntries: record.outstandingEntries,
                            expenses: record.expenses,
                            summary: record.summary,
                          }}
                        />

                        {/* Card 6 */}
                        <CashDenominationBreakdownCard
                          denominations={record.denominations}
                          summary={record.summary}
                        />

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingRecord(record)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(record.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintRecord(record)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white text-xs font-bold cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Print / Save as PDF
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {editingRecord && (
        <EditArchivedShiftModal
          record={editingRecord}
          onClose={() => setEditingRecord(null)}
          onSave={(updated) => {
            updateHistoryRecord(updated);
            setEditingRecord(null);
          }}
        />
      )}

      {printingRecord && (
        <PrintableShiftReport
          data={{
            title: 'Archived Shift Report',
            timestamp: new Date(printingRecord.completedAt).toLocaleString(),
            pumps: printingRecord.pumps,
            dutyOil: printingRecord.dutyOil,
            oilSales: printingRecord.oilSales,
            waterSales: printingRecord.waterSales,
            accountEntries: printingRecord.accountEntries,
            dutyPayments: printingRecord.dutyPayments,
            paytm: printingRecord.paytm,
            outstandingEntries: printingRecord.outstandingEntries,
            expenses: printingRecord.expenses,
            denominations: printingRecord.denominations,
            summary: printingRecord.summary,
          }}
        />
      )}
    </>
  );
};
