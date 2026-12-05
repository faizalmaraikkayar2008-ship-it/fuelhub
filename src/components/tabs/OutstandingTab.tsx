import React, { useState } from 'react';
import { Clock, Pencil, Trash2 } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { OutstandingEntry } from '../../types/fuelHub';
import { formatCurrency, toNum } from '../../utils/calculations';

export const OutstandingTab: React.FC = () => {
  const {
    state,
    summary,
    addOutstanding,
    updateOutstanding,
    deleteOutstanding,
  } = useFuelHub();

  const [outstandingAmount, setOutstandingAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = toNum(outstandingAmount);
    if (amt <= 0) return;

    if (editingId) {
      updateOutstanding(editingId, amt);
      setEditingId(null);
    } else {
      addOutstanding(amt);
    }
    setOutstandingAmount('');
  };

  const startEdit = (entry: OutstandingEntry) => {
    setEditingId(entry.id);
    setOutstandingAmount(String(entry.amount));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-5">
      {/* Total Outstanding Banner */}
      <div className="bg-[#0F5132] rounded-2xl p-4 text-white shadow-md shadow-[#0F5132]/20 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-emerald-100 uppercase tracking-wider">
            Total Outstanding
          </span>
          <div className="text-2xl font-extrabold tabular-nums mt-0.5">
            {formatCurrency(summary.totalOutstanding)}
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold text-[#F59E0B]">
          <Clock className="w-3.5 h-3.5" />
          {state.outstandingEntries.length} Entr
          {state.outstandingEntries.length === 1 ? 'y' : 'ies'}
        </span>
      </div>

      {/* Simple Clean Amount + Save Card */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {editingId ? 'Edit Outstanding' : 'Add Outstanding'}
            </h2>
            <p className="text-xs text-slate-500">Enter pending shift balance</p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setOutstandingAmount('');
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg bg-slate-100 cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="flex gap-2">
          <input
            type="number"
            inputMode="decimal"
            step="any"
            placeholder="Enter Amount (₹)"
            value={outstandingAmount}
            onChange={(e) => setOutstandingAmount(e.target.value)}
            className="flex-1 min-w-0 px-3.5 py-3 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
          />
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-bold text-sm shrink-0 cursor-pointer"
          >
            {editingId ? 'Update' : 'Save'}
          </button>
        </form>
      </section>

      {/* Saved Outstanding Entries */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold text-slate-900 px-1">
          Saved Outstanding Entries
        </h2>
        {state.outstandingEntries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No outstanding entries recorded in this shift yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {state.outstandingEntries.map((item, idx) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/85 p-3.5 shadow-xs flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                    #{state.outstandingEntries.length - idx}
                  </span>
                  <span className="text-xs text-slate-500">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-base font-extrabold text-slate-900 tabular-nums mr-1">
                    {formatCurrency(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label="Edit outstanding entry"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingId === item.id) setEditingId(null);
                      deleteOutstanding(item.id);
                    }}
                    aria-label="Delete outstanding entry"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-red-100 text-slate-600 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
