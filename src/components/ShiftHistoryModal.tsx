import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  ImageDown,
  MessageCircle,
  Pencil,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { CompletedShiftRecord } from '../types/fuelHub';
import { formatCurrency } from '../utils/calculations';
import { exportShiftReportPhoto } from '../utils/exportReportImage';
import { getStrings } from '../utils/i18n';
import {
  copyShiftSummaryToClipboard,
  shareReportOnWhatsApp,
} from '../utils/shareReport';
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
  const t = getStrings(state.language);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingRecord, setEditingRecord] = useState<CompletedShiftRecord | null>(
    null
  );
  const [printingRecord, setPrintingRecord] = useState<CompletedShiftRecord | null>(
    null
  );
  const [copiedRecordId, setCopiedRecordId] = useState<string | null>(null);
  const [savingPhotoId, setSavingPhotoId] = useState<string | null>(null);
  const [savedPhotoId, setSavedPhotoId] = useState<string | null>(null);

  useEffect(() => {
    const handleAfterPrint = () => setPrintingRecord(null);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  if (!isOpen) return null;

  const buildShareData = (record: CompletedShiftRecord) => ({
    timestamp: new Date(record.completedAt).toLocaleString(),
    pumps: record.pumps,
    accountEntries: record.accountEntries,
    oilSales: record.oilSales,
    dutyOil: record.dutyOil,
    waterSales: record.waterSales,
    dutyPayments: record.dutyPayments,
    paytm: record.paytm,
    expenses: record.expenses,
    denominations: record.denominations,
    summary: record.summary,
  });

  const handlePrintRecord = (record: CompletedShiftRecord) => {
    setPrintingRecord(record);
    setTimeout(() => {
      window.print();
    }, 60);
  };

  const handleCopyRecord = async (record: CompletedShiftRecord) => {
    const ok = await copyShiftSummaryToClipboard(buildShareData(record));
    if (ok) {
      setCopiedRecordId(record.id);
      setTimeout(() => {
        setCopiedRecordId((curr) => (curr === record.id ? null : curr));
      }, 2000);
    }
  };

  const handleSavePhotoRecord = async (record: CompletedShiftRecord) => {
    if (savingPhotoId) return;
    setSavingPhotoId(record.id);
    try {
      const ok = await exportShiftReportPhoto(buildShareData(record), {
        language: state.language,
        reportDate: new Date(record.completedAt),
      });
      if (ok) {
        setSavedPhotoId(record.id);
        setTimeout(() => {
          setSavedPhotoId((curr) => (curr === record.id ? null : curr));
        }, 2200);
      }
    } finally {
      setSavingPhotoId((curr) => (curr === record.id ? null : curr));
    }
  };

  return (
    <>
      <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          onClick={onClose}
          aria-hidden="true"
        />

        <div className="relative z-10 w-full sm:max-w-3xl max-h-[92dvh] bg-[#F9F7F4] rounded-t-3xl sm:rounded-[16px] shadow-2xl flex flex-col overflow-hidden border border-[#E6E0D6]">
          <div className="px-5 py-4 bg-white border-b border-[#E6E0D6] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-[#2A0E0E]">
                  {t.shiftHistory}
                </h2>
                <p className="text-xs text-[#7A6B6B]">
                  {t.completedShiftsCount(state.shiftHistory.length)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              className="p-2 rounded-xl text-[#7A6B6B] hover:text-[#2A0E0E] hover:bg-[#F4F1EC] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 space-y-3 overflow-y-auto flex-1">
            {state.shiftHistory.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
                <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-700">
                  {t.noCompletedShifts}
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
                    className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden"
                  >
                    <div className="p-4 flex items-center justify-between gap-2 hover:bg-[#F9F7F4] transition-colors">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : record.id)
                        }
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="text-sm font-extrabold text-[#2A0E0E]">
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
                          <span className="text-xs font-semibold text-[#7A6B6B] tabular-nums">
                            Cash: {formatCurrency(summary.totalCashInHand)}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                              isExact
                                ? 'bg-[#EAD2AC]/45 text-[#560B0B]'
                                : isExcess
                                ? 'bg-[#3B0606] text-[#EAD2AC]'
                                : 'bg-red-50 text-[#DC2626]'
                            }`}
                          >
                            {isExact
                              ? t.cashTallyExact
                              : isExcess
                              ? `${t.excess} +${formatCurrency(summary.difference)}`
                              : `${t.shortage} ${formatCurrency(summary.difference)}`}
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
                          <span className="text-[10px] font-bold uppercase text-[#7A6B6B] block">
                            {t.finalNetSales}
                          </span>
                          <span className="text-base font-black text-[#560B0B] tabular-nums">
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
                            {t.cancel}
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
                            {t.confirmDelete}
                          </button>
                        </div>
                      </div>
                    )}

                    {isExpanded && (
                      <div className="p-4 bg-[#F9F7F4] border-t border-[#E6E0D6] space-y-4">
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

                        {/* Action Bar Card (4 clean equal-sized buttons below report) */}
                        <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-3.5 shadow-[0_2px_10px_rgba(86,11,11,0.04)]">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            <button
                              type="button"
                              onClick={() => shareReportOnWhatsApp(buildShareData(record))}
                              className="py-2.5 px-3 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.whatsappBtn}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyRecord(record)}
                              className="py-2.5 px-3 rounded-[12px] bg-[#EAD2AC] hover:brightness-95 border border-[#560B0B]/25 text-[#560B0B] font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                            >
                              {copiedRecordId === record.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 stroke-[2.8] shrink-0" />
                                  <span>{t.copied}</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t.copyBtn}</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSavePhotoRecord(record)}
                              disabled={savingPhotoId === record.id}
                              className="py-2.5 px-3 rounded-[12px] bg-[#3B0606] hover:bg-[#560B0B] text-[#EAD2AC] font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                            >
                              {savedPhotoId === record.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 stroke-[2.8] shrink-0" />
                                  <span>{t.photoSaved}</span>
                                </>
                              ) : (
                                <>
                                  <ImageDown className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {savingPhotoId === record.id
                                      ? t.savingPhoto
                                      : t.savePhotoBtn}
                                  </span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handlePrintRecord(record)}
                              className="py-2.5 px-3 rounded-[12px] bg-white border-2 border-[#560B0B] text-[#560B0B] hover:bg-[#EAD2AC]/20 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.savePdfBtn}</span>
                            </button>
                          </div>
                        </section>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setEditingRecord(record)}
                            className="py-2.5 px-3.5 rounded-xl bg-white border border-[#E6E0D6] hover:border-[#560B0B]/40 text-[#2A0E0E] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#560B0B]" />
                            {t.edit}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(record.id)}
                            className="py-2.5 px-3.5 rounded-xl bg-red-50 hover:bg-red-100 text-[#DC2626] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {t.delete}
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
