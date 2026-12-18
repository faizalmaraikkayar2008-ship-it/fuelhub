import React, { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { OutstandingEntry } from '../../types/fuelHub';
import { formatCurrency2, toNum } from '../../utils/calculations';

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
    <div className="space-y-4">
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#0B0B0C] tracking-tight">
          Outstanding
        </h1>
        <p className="text-xs font-medium text-[#64748B] mt-0.5">
          Pending shift balance deducted from Net Sales
        </p>
      </div>

      {/* Top Card: ADD OUTSTANDING */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-[0_2px_10px_rgba(11,11,12,0.04)] space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
            {editingId ? 'EDIT OUTSTANDING' : 'ADD OUTSTANDING'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setOutstandingAmount('');
              }}
              className="text-xs font-bold text-[#64748B] hover:text-[#0B0B0C] px-2.5 py-1 rounded-lg bg-[#F1F5F9] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label
              htmlFor="outstanding-amount"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1"
            >
              AMOUNT (₹)
            </label>
            <div className="flex gap-2">
              <input
                id="outstanding-amount"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0.00"
                value={outstandingAmount}
                onChange={(e) => setOutstandingAmount(e.target.value)}
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F9] border border-transparent text-base font-extrabold tabular-nums text-[#0B0B0C] focus:outline-none focus:bg-white focus:border-[#093E78] focus:ring-2 focus:ring-[#B8F200]/50"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-[12px] bg-[#093E78] hover:bg-[#072F5C] border border-[#B8F200]/45 text-white font-extrabold text-sm shrink-0 cursor-pointer"
              >
                {editingId ? 'Update' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Middle Summary Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-[0_2px_10px_rgba(11,11,12,0.04)]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B] block">
            ENTRIES
          </span>
          <div className="text-2xl font-black text-[#0B0B0C] tabular-nums mt-1">
            {state.outstandingEntries.length}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#093E78] to-[#062952] rounded-[16px] p-4 border border-[#B8F200]/35 shadow-md shadow-[#093E78]/25 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/85 block">
            TOTAL OUTSTANDING
          </span>
          <div className="text-2xl font-black text-[#B8F200] tabular-nums mt-1">
            {formatCurrency2(summary.totalOutstanding)}
          </div>
        </div>
      </section>

      {/* SHIFT ENTRIES Card */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
            SHIFT ENTRIES
          </h2>
          <span className="text-[11px] font-bold text-[#64748B]">
            {state.outstandingEntries.length} entr
            {state.outstandingEntries.length === 1 ? 'y' : 'ies'}
          </span>
        </div>

        {state.outstandingEntries.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#64748B]">
            No outstanding entries recorded in this shift yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]/70">
            {state.outstandingEntries.map((item, idx) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#093E78] text-[#B8F200]">
                    #{state.outstandingEntries.length - idx}
                  </span>
                  <span className="text-xs text-[#64748B]">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-[#0B0B0C] tabular-nums mr-1">
                    {formatCurrency2(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label="Edit outstanding entry"
                    className="p-2 rounded-xl bg-[#F1F5F9] hover:bg-[#093E78]/10 text-[#334155] hover:text-[#093E78] cursor-pointer"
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
                    className="p-2 rounded-xl bg-[#F1F5F9] hover:bg-red-100 text-[#334155] hover:text-[#DC2626] cursor-pointer"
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
