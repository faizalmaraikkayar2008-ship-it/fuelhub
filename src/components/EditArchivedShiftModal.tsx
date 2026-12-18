import React, { useState } from 'react';
import { CheckCircle2, Trash2, X } from 'lucide-react';
import type { CompletedShiftRecord, Denominations } from '../types/fuelHub';
import {
  calculateShiftSummaryFromData,
  formatCurrency,
  round2,
  toNum,
} from '../utils/calculations';

interface EditArchivedShiftModalProps {
  record: CompletedShiftRecord;
  onClose: () => void;
  onSave: (updated: CompletedShiftRecord) => void;
}

const DENOM_FIELDS: { key: keyof Denominations; label: string }[] = [
  { key: 'n500', label: '₹500 Count' },
  { key: 'n200', label: '₹200 Count' },
  { key: 'n100', label: '₹100 Count' },
  { key: 'n50', label: '₹50 Count' },
  { key: 'n20', label: '₹20 Count' },
  { key: 'n10', label: '₹10 Count' },
  { key: 'coins', label: 'Coins (₹)' },
];

export const EditArchivedShiftModal: React.FC<EditArchivedShiftModalProps> = ({
  record,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<CompletedShiftRecord>(() =>
    JSON.parse(JSON.stringify(record)) as CompletedShiftRecord
  );

  const liveSummary = calculateShiftSummaryFromData(draft);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...draft, summary: liveSummary });
  };

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <form
        onSubmit={handleSave}
        className="relative z-10 w-full sm:max-w-2xl max-h-[92dvh] bg-[#F1F5F9] rounded-t-3xl sm:rounded-[16px] shadow-2xl flex flex-col overflow-hidden border border-[#E2E8F0]"
      >
        <div className="px-5 py-4 bg-white border-b border-[#E5E7EB] flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Edit Archived Shift
            </h3>
            <p className="text-xs text-slate-500">
              {new Date(record.completedAt).toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit archived shift"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Live Preview Banner */}
          <div className="bg-gradient-to-br from-[#093E78] to-[#062952] border border-[#B8F200]/35 text-white rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase text-white/80 block">
                Updated Final Net Sales
              </span>
              <span className="text-lg font-black text-[#B8F200] tabular-nums">
                {formatCurrency(liveSummary.finalNetSales)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase text-white/80 block">
                Cash: {formatCurrency(liveSummary.totalCashInHand)}
              </span>
              <span className="text-xs font-extrabold text-[#B8F200] tabular-nums">
                Diff:{' '}
                {liveSummary.difference > 0
                  ? `+${formatCurrency(liveSummary.difference)}`
                  : formatCurrency(liveSummary.difference)}
              </span>
            </div>
          </div>

          {/* Pump Readings */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Pump Readings
            </h4>
            {draft.pumps.map((pump, idx) => (
              <div
                key={pump.id}
                className="p-2.5 rounded-xl bg-[#F3F4F6] border border-slate-200/70 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-extrabold text-slate-800">
                    {pump.fuelType === 'petrol'
                      ? 'Petrol'
                      : pump.fuelType === 'diesel'
                      ? 'Diesel'
                      : 'Power Petrol'}{' '}
                    Pump {pump.pumpNumber}
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(pump.testingDeduction)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setDraft((prev) => ({
                          ...prev,
                          pumps: prev.pumps.map((p, i) =>
                            i === idx ? { ...p, testingDeduction: checked } : p
                          ),
                        }));
                      }}
                      className="w-3.5 h-3.5 accent-[#093E78]"
                    />
                    Testing (-5 L)
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 block">
                      Opening
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={pump.openingMeter}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          pumps: prev.pumps.map((p, i) =>
                            i === idx ? { ...p, openingMeter: val } : p
                          ),
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 block">
                      Closing
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={pump.closingMeter}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          pumps: prev.pumps.map((p, i) =>
                            i === idx ? { ...p, closingMeter: val } : p
                          ),
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 block">
                      Price/L
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={pump.pricePerLitre}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          pumps: prev.pumps.map((p, i) =>
                            i === idx ? { ...p, pricePerLitre: val } : p
                          ),
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-bold tabular-nums"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Duty Oil */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Duty Oil
            </h4>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="text-[10px] font-bold text-slate-500 block">
                  Opening
                </span>
                <input
                  type="number"
                  step="any"
                  value={draft.dutyOil.openingReading}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      dutyOil: { ...prev.dutyOil, openingReading: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 block">
                  Closing
                </span>
                <input
                  type="number"
                  step="any"
                  value={draft.dutyOil.closingReading}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      dutyOil: { ...prev.dutyOil, closingReading: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 block">
                  Price/L
                </span>
                <input
                  type="number"
                  step="any"
                  value={draft.dutyOil.pricePerLitre}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      dutyOil: { ...prev.dutyOil, pricePerLitre: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Oil Sales & Water Sales */}
          {(draft.oilSales.length > 0 || draft.waterSales.length > 0) && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Oil &amp; Distilled Water Sales
              </h4>
              {draft.oilSales.map((o, idx) => (
                <div key={o.id} className="grid grid-cols-[1fr_70px_80px_32px] gap-2 items-center">
                  <input
                    type="text"
                    value={o.oilName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        oilSales: prev.oilSales.map((item, i) =>
                          i === idx ? { ...item, oilName: val } : item
                        ),
                      }));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold"
                  />
                  <input
                    type="number"
                    step="any"
                    value={o.bottles}
                    onChange={(e) => {
                      const bottles = toNum(e.target.value);
                      setDraft((prev) => ({
                        ...prev,
                        oilSales: prev.oilSales.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                bottles,
                                totalAmount: round2(bottles * item.pricePerBottle),
                              }
                            : item
                        ),
                      }));
                    }}
                    className="px-2 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                  />
                  <input
                    type="number"
                    step="any"
                    value={o.pricePerBottle}
                    onChange={(e) => {
                      const pricePerBottle = toNum(e.target.value);
                      setDraft((prev) => ({
                        ...prev,
                        oilSales: prev.oilSales.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                pricePerBottle,
                                totalAmount: round2(item.bottles * pricePerBottle),
                              }
                            : item
                        ),
                      }));
                    }}
                    className="px-2 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        oilSales: prev.oilSales.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-1.5 rounded-lg bg-red-50 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {draft.waterSales.map((w, idx) => (
                <div key={w.id} className="grid grid-cols-[1fr_70px_80px_32px] gap-2 items-center">
                  <span className="font-bold text-slate-700 px-1">Water Bottles</span>
                  <input
                    type="number"
                    step="any"
                    value={w.bottles}
                    onChange={(e) => {
                      const bottles = toNum(e.target.value);
                      setDraft((prev) => ({
                        ...prev,
                        waterSales: prev.waterSales.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                bottles,
                                totalAmount: round2(bottles * item.pricePerBottle),
                              }
                            : item
                        ),
                      }));
                    }}
                    className="px-2 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                  />
                  <input
                    type="number"
                    step="any"
                    value={w.pricePerBottle}
                    onChange={(e) => {
                      const pricePerBottle = toNum(e.target.value);
                      setDraft((prev) => ({
                        ...prev,
                        waterSales: prev.waterSales.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                pricePerBottle,
                                totalAmount: round2(item.bottles * pricePerBottle),
                              }
                            : item
                        ),
                      }));
                    }}
                    className="px-2 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        waterSales: prev.waterSales.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-1.5 rounded-lg bg-red-50 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Account Credit Entries */}
          {draft.accountEntries.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Account Credit Entries
              </h4>
              {draft.accountEntries.map((acc, idx) => (
                <div key={acc.id} className="grid grid-cols-[1fr_95px_32px] gap-2 items-center">
                  <div className="truncate font-bold text-slate-800">
                    {acc.lorryName}{' '}
                    <span className="text-slate-400 font-normal">
                      {acc.vehicleNumber ? `(${acc.vehicleNumber})` : ''}
                    </span>
                  </div>
                  <input
                    type="number"
                    step="any"
                    value={acc.amount}
                    onChange={(e) => {
                      const amount = round2(toNum(e.target.value));
                      setDraft((prev) => ({
                        ...prev,
                        accountEntries: prev.accountEntries.map((item, i) =>
                          i === idx ? { ...item, amount } : item
                        ),
                      }));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        accountEntries: prev.accountEntries.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-1.5 rounded-lg bg-red-50 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Duty Payments & Outstanding & Expenses */}
          {(draft.dutyPayments.length > 0 ||
            draft.outstandingEntries.length > 0 ||
            draft.expenses.length > 0) && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Duty Payments, Expenses &amp; Outstanding
              </h4>
              {draft.dutyPayments.map((dp, idx) => (
                <div key={dp.id} className="grid grid-cols-[1fr_95px_32px] gap-2 items-center">
                  <span className="font-bold text-slate-800 truncate">
                    Duty: {dp.recipientName}
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={dp.amount}
                    onChange={(e) => {
                      const amount = round2(toNum(e.target.value));
                      setDraft((prev) => ({
                        ...prev,
                        dutyPayments: prev.dutyPayments.map((item, i) =>
                          i === idx ? { ...item, amount } : item
                        ),
                      }));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        dutyPayments: prev.dutyPayments.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-1.5 rounded-lg bg-red-50 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {draft.expenses.map((exp, idx) => (
                <div key={exp.id} className="grid grid-cols-[1fr_95px_32px] gap-2 items-center">
                  <input
                    type="text"
                    value={exp.category}
                    onChange={(e) => {
                      const category = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        expenses: prev.expenses.map((item, i) =>
                          i === idx ? { ...item, category } : item
                        ),
                      }));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold"
                  />
                  <input
                    type="number"
                    step="any"
                    value={exp.amount}
                    onChange={(e) => {
                      const amount = round2(toNum(e.target.value));
                      setDraft((prev) => ({
                        ...prev,
                        expenses: prev.expenses.map((item, i) =>
                          i === idx ? { ...item, amount } : item
                        ),
                      }));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        expenses: prev.expenses.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-1.5 rounded-lg bg-red-50 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {draft.outstandingEntries.map((out, idx) => (
                <div key={out.id} className="grid grid-cols-[1fr_95px_32px] gap-2 items-center">
                  <span className="font-bold text-slate-800">Outstanding #{idx + 1}</span>
                  <input
                    type="number"
                    step="any"
                    value={out.amount}
                    onChange={(e) => {
                      const amount = round2(toNum(e.target.value));
                      setDraft((prev) => ({
                        ...prev,
                        outstandingEntries: prev.outstandingEntries.map((item, i) =>
                          i === idx ? { ...item, amount } : item
                        ),
                      }));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        outstandingEntries: prev.outstandingEntries.filter(
                          (_, i) => i !== idx
                        ),
                      }))
                    }
                    className="p-1.5 rounded-lg bg-red-50 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Paytm */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Paytm Figures
            </h4>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="text-[10px] font-bold text-slate-500 block">
                  Night Paytm
                </span>
                <input
                  type="number"
                  step="any"
                  value={draft.paytm.nightPaytm}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      paytm: { ...prev.paytm, nightPaytm: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 block">
                  Yesterday Paytm
                </span>
                <input
                  type="number"
                  step="any"
                  value={draft.paytm.yesterdayPaytm}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      paytm: { ...prev.paytm, yesterdayPaytm: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 block">
                  Extra Paytm
                </span>
                <input
                  type="number"
                  step="any"
                  value={draft.paytm.extraPaytm}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      paytm: { ...prev.paytm, extraPaytm: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Cash Denominations */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Cash Denominations
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DENOM_FIELDS.map((f) => (
                <div key={f.key}>
                  <span className="text-[10px] font-bold text-slate-500 block">
                    {f.label}
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={draft.denominations[f.key]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        denominations: {
                          ...prev.denominations,
                          [f.key]: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] border border-slate-200 font-bold tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-slate-200 font-bold text-sm text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 py-3 rounded-xl bg-[#093E78] hover:bg-[#072F5C] border border-[#B8F200]/50 text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#B8F200]" />
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
};
