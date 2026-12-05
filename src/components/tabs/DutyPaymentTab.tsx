import React, { useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { DutyPaymentEntry, DutyPaymentRecipient } from '../../types/fuelHub';
import { formatCurrency, round2, toNum } from '../../utils/calculations';

export const DutyPaymentTab: React.FC = () => {
  const {
    state,
    summary,
    addRecipient,
    renameRecipient,
    deleteRecipient,
    addDutyPayment,
    updateDutyPayment,
    deleteDutyPayment,
  } = useFuelHub();

  const [newRecipient, setNewRecipient] = useState('');
  const [selectedRecipientId, setSelectedRecipientId] = useState(
    state.savedRecipients[0]?.id || ''
  );
  const [paymentAmount, setPaymentAmount] = useState('');
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);

  // Manage Recipients modal state (safe delete/edit with confirmation)
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteRcpt, setConfirmDeleteRcpt] =
    useState<DutyPaymentRecipient | null>(null);

  const paymentTotalsByRecipient = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of state.dutyPayments) {
      map.set(p.recipientId, round2((map.get(p.recipientId) || 0) + p.amount));
    }
    return map;
  }, [state.dutyPayments]);

  const groupedDutyPayments = useMemo(() => {
    const groups = new Map<
      string,
      { recipientId: string; recipientName: string; total: number; entries: DutyPaymentEntry[] }
    >();
    for (const p of state.dutyPayments) {
      const existing = groups.get(p.recipientId);
      if (existing) {
        existing.total = round2(existing.total + p.amount);
        existing.entries.push(p);
      } else {
        groups.set(p.recipientId, {
          recipientId: p.recipientId,
          recipientName: p.recipientName,
          total: p.amount,
          entries: [p],
        });
      }
    }
    return Array.from(groups.values());
  }, [state.dutyPayments]);

  const selectedRecipient = state.savedRecipients.find(
    (r) => r.id === selectedRecipientId
  );

  const handleAddRecipient = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRecipient.trim();
    if (!trimmed) return;
    const existing = state.savedRecipients.find(
      (r) => r.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setSelectedRecipientId(existing.id);
      setNewRecipient('');
      return;
    }
    const id = addRecipient(trimmed);
    if (id) setSelectedRecipientId(id);
    setNewRecipient('');
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = toNum(paymentAmount);
    if (amt <= 0) return;

    const targetRecipient =
      selectedRecipient ||
      (() => {
        const existingEntry = state.dutyPayments.find(
          (p) => p.id === editingPaymentId
        );
        return existingEntry
          ? { id: existingEntry.recipientId, name: existingEntry.recipientName }
          : null;
      })();

    if (!targetRecipient) return;

    const payload = {
      recipientId: targetRecipient.id,
      recipientName: targetRecipient.name,
      amount: amt,
    };

    if (editingPaymentId) {
      updateDutyPayment(editingPaymentId, payload);
      setEditingPaymentId(null);
    } else {
      addDutyPayment(payload);
    }
    setPaymentAmount('');
  };

  const startEditPayment = (entry: DutyPaymentEntry) => {
    setEditingPaymentId(entry.id);
    setSelectedRecipientId(entry.recipientId);
    setPaymentAmount(String(entry.amount));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-5">
      {/* Total Duty Payments Banner */}
      <div className="bg-[#0F5132] rounded-2xl p-4 text-white shadow-md shadow-[#0F5132]/20 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-emerald-100 uppercase tracking-wider">
            Total Duty Payments
          </span>
          <div className="text-2xl font-extrabold tabular-nums mt-0.5">
            {formatCurrency(summary.totalDutyPayments)}
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold text-[#F59E0B]">
          <Wallet className="w-3.5 h-3.5" />
          {state.dutyPayments.length} Transfer
          {state.dutyPayments.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Duty Payment Form Card (styled like Expenses category buttons) */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900">
            {editingPaymentId ? 'Edit Duty Payment' : 'Add Duty Payment'}
          </h2>
          <div className="flex items-center gap-2">
            {editingPaymentId && (
              <button
                type="button"
                onClick={() => {
                  setEditingPaymentId(null);
                  setPaymentAmount('');
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg bg-slate-100 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
            {state.savedRecipients.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteRcpt(null);
                  setRenamingId(null);
                  setIsManageOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F8F9FA] border border-slate-200 hover:border-[#0F5132]/40 text-xs font-bold text-slate-700 hover:text-[#0F5132] cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Manage
              </button>
            )}
          </div>
        </div>

        {/* + Add Recipient */}
        <form onSubmit={handleAddRecipient} className="flex gap-2">
          <input
            type="text"
            placeholder="New recipient name"
            value={newRecipient}
            onChange={(e) => setNewRecipient(e.target.value)}
            className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-[#F8F9FA] border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0F5132]"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Recipient
          </button>
        </form>

        {/* Saved Recipient Buttons (No accidental delete X icons) */}
        <div className="flex flex-wrap gap-2">
          {state.savedRecipients.map((rcpt) => {
            const active = selectedRecipientId === rcpt.id;
            const total = paymentTotalsByRecipient.get(rcpt.id) || 0;
            return (
              <button
                key={rcpt.id}
                type="button"
                onClick={() => setSelectedRecipientId(rcpt.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0F5132] text-white shadow-xs'
                    : 'bg-[#F8F9FA] text-slate-700 border border-slate-200 hover:border-[#0F5132]/40'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5 text-[#F59E0B]" />}
                <span>{rcpt.name}</span>
                {total > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-emerald-100 text-[#0F5132]'
                    }`}
                  >
                    {formatCurrency(total)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSavePayment} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              {selectedRecipient
                ? `Amount for ${selectedRecipient.name} (₹)`
                : 'Amount (₹)'}
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder={
                selectedRecipient ? '0.00' : 'Select recipient above first'
              }
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
            />
          </div>

          <button
            type="submit"
            disabled={!selectedRecipientId && !editingPaymentId}
            className="w-full py-3 px-4 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] disabled:opacity-45 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
          >
            {editingPaymentId ? 'Update Payment' : 'Save Payment'}
          </button>
        </form>
      </section>

      {/* Grouped Saved Duty Payments */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold text-slate-900 px-1">
          Current Shift Duty Payments
        </h2>
        {groupedDutyPayments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No duty payments recorded in this shift yet.
          </div>
        ) : (
          <div className="space-y-3">
            {groupedDutyPayments.map((group) => (
              <div
                key={group.recipientId}
                className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden"
              >
                <div className="px-4 py-3 bg-[#F8F9FA]/70 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-base font-extrabold text-slate-900">
                      {group.recipientName}
                    </div>
                    <div className="text-xs font-semibold text-slate-500">
                      {group.entries.length} entr
                      {group.entries.length === 1 ? 'y' : 'ies'}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Total
                    </span>
                    <span className="text-lg font-extrabold text-[#0F5132] tabular-nums">
                      {formatCurrency(group.total)}
                    </span>
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {group.entries.map((item) => (
                    <div
                      key={item.id}
                      className="px-4 py-2.5 flex items-center justify-between"
                    >
                      <span className="text-xs text-slate-500">
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-extrabold text-slate-900 tabular-nums mr-1">
                          {formatCurrency(item.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => startEditPayment(item)}
                          aria-label="Edit payment"
                          className="p-2 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingPaymentId === item.id) setEditingPaymentId(null);
                            deleteDutyPayment(item.id);
                          }}
                          aria-label="Delete payment"
                          className="p-2 rounded-xl bg-slate-100 hover:bg-red-100 text-slate-600 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Manage Recipients Modal */}
      {isManageOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setIsManageOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md max-h-[85dvh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Manage Recipients
                </h3>
                <p className="text-xs text-slate-500">
                  Edit or safely remove saved payment names
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManageOpen(false)}
                aria-label="Close manage recipients"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              {confirmDeleteRcpt && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 space-y-2.5">
                  <div className="text-xs font-bold text-red-900">
                    Delete recipient &ldquo;{confirmDeleteRcpt.name}&rdquo;?
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteRcpt(null)}
                      className="flex-1 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedRecipientId === confirmDeleteRcpt.id) {
                          setSelectedRecipientId('');
                        }
                        deleteRecipient(confirmDeleteRcpt.id);
                        setConfirmDeleteRcpt(null);
                      }}
                      className="flex-1 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}

              {state.savedRecipients.map((rcpt) => {
                const isRenaming = renamingId === rcpt.id;
                return (
                  <div
                    key={rcpt.id}
                    className="p-3 rounded-2xl bg-[#F8F9FA] border border-slate-200/80 flex items-center justify-between gap-2"
                  >
                    {isRenaming ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          renameRecipient(rcpt.id, renameValue);
                          setRenamingId(null);
                        }}
                        className="flex-1 flex gap-2"
                      >
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          autoFocus
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white border border-[#0F5132] text-sm font-bold text-slate-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <>
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {rcpt.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(rcpt.id);
                              setRenameValue(rcpt.name);
                            }}
                            aria-label={`Edit ${rcpt.name}`}
                            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-amber-50 text-slate-600 hover:text-amber-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRcpt(rcpt)}
                            aria-label={`Delete ${rcpt.name}`}
                            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-red-50 text-slate-600 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
