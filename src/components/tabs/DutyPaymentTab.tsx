import React, { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Settings2, Trash2, X } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { DutyPaymentEntry, DutyPaymentRecipient } from '../../types/fuelHub';
import { formatCurrency2, round2, toNum } from '../../utils/calculations';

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

  const recipientTotals = useMemo(() => {
    const groups = new Map<string, { id: string; name: string; total: number }>();
    for (const p of state.dutyPayments) {
      const existing = groups.get(p.recipientId);
      if (existing) {
        existing.total = round2(existing.total + p.amount);
      } else {
        groups.set(p.recipientId, {
          id: p.recipientId,
          name: p.recipientName,
          total: round2(p.amount),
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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <h1 className="text-xl font-black text-[#0B0B0C] tracking-tight">
            Duty Payment
          </h1>
          <p className="text-xs font-medium text-[#64748B] mt-0.5">
            Cash &amp; UPI handovers during shift
          </p>
        </div>

        {state.savedRecipients.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteRcpt(null);
              setRenamingId(null);
              setIsManageOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#093E78]/40 text-xs font-bold text-[#0B0B0C] hover:text-[#093E78] shadow-2xs cursor-pointer shrink-0"
          >
            <Settings2 className="w-3.5 h-3.5" />
            Manage
          </button>
        )}
      </div>

      {/* Top Card: ADD DUTY PAYMENT */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-[0_2px_10px_rgba(11,11,12,0.04)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
            {editingPaymentId ? 'EDIT DUTY PAYMENT' : 'ADD DUTY PAYMENT'}
          </h2>
          {editingPaymentId && (
            <button
              type="button"
              onClick={() => {
                setEditingPaymentId(null);
                setPaymentAmount('');
              }}
              className="text-xs font-bold text-[#64748B] hover:text-[#0B0B0C] px-2.5 py-1 rounded-lg bg-[#F1F5F9] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {/* Preset Recipient Buttons */}
        <div className="grid grid-cols-2 gap-2">
          {state.savedRecipients.map((rcpt) => {
            const active = selectedRecipientId === rcpt.id;
            const total = paymentTotalsByRecipient.get(rcpt.id) || 0;
            return (
              <button
                key={rcpt.id}
                type="button"
                onClick={() => setSelectedRecipientId(rcpt.id)}
                className={`px-3.5 py-2.5 rounded-[12px] border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#093E78] border-[#B8F200] text-white shadow-2xs'
                    : 'bg-[#F1F5F9] border-[#E2E8F0] text-[#0B0B0C] hover:border-[#093E78]/50'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{rcpt.name}</div>
                  {total > 0 && (
                    <div
                      className={`text-[10px] font-extrabold tabular-nums mt-0.5 ${
                        active ? 'text-[#B8F200]' : 'text-[#093E78]'
                      }`}
                    >
                      {formatCurrency2(total)}
                    </div>
                  )}
                </div>
                {active && (
                  <Check className="w-3.5 h-3.5 text-[#B8F200] shrink-0 stroke-[3]" />
                )}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSavePayment} className="space-y-3">
          <div>
            <label
              htmlFor="duty-payment-amount"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1"
            >
              {selectedRecipient
                ? `AMOUNT FOR ${selectedRecipient.name.toUpperCase()} (₹)`
                : 'AMOUNT (₹)'}
            </label>
            <input
              id="duty-payment-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              placeholder={
                selectedRecipient ? '0.00' : 'Select recipient above first'
              }
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F9] border border-transparent text-base font-extrabold tabular-nums text-[#0B0B0C] focus:outline-none focus:bg-white focus:border-[#093E78] focus:ring-2 focus:ring-[#B8F200]/50"
            />
          </div>

          <button
            type="submit"
            disabled={!selectedRecipientId && !editingPaymentId}
            className="w-full py-3 px-4 rounded-[12px] bg-[#093E78] hover:bg-[#072F5C] border border-[#B8F200]/45 disabled:opacity-45 text-white font-extrabold text-sm shadow-sm transition-colors cursor-pointer"
          >
            {editingPaymentId ? 'Update Payment' : 'Add Payment'}
          </button>
        </form>
      </section>

      {/* Middle Summary Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-[0_2px_10px_rgba(11,11,12,0.04)]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B] block">
            ENTRIES
          </span>
          <div className="text-2xl font-black text-[#0B0B0C] tabular-nums mt-1">
            {state.dutyPayments.length}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#093E78] to-[#062952] rounded-[16px] p-4 border border-[#B8F200]/35 shadow-md shadow-[#093E78]/25 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/85 block">
            TOTAL DUTY PAYMENTS
          </span>
          <div className="text-2xl font-black text-[#B8F200] tabular-nums mt-1">
            {formatCurrency2(summary.totalDutyPayments)}
          </div>
        </div>
      </section>

      {/* RECIPIENT TOTALS Card */}
      {recipientTotals.length > 0 && (
        <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0]">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
              RECIPIENT TOTALS
            </h2>
          </div>
          <div className="divide-y divide-[#E2E8F0]/70">
            {recipientTotals.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-2 text-sm"
              >
                <span className="font-bold text-[#0B0B0C]">{item.name}</span>
                <span className="font-black text-[#093E78] tabular-nums">
                  {formatCurrency2(item.total)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SHIFT ENTRIES Card */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
            SHIFT ENTRIES
          </h2>
          <span className="text-[11px] font-bold text-[#64748B]">
            {state.dutyPayments.length} transfer{state.dutyPayments.length === 1 ? '' : 's'}
          </span>
        </div>

        {state.dutyPayments.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#64748B]">
            No duty payments recorded in this shift yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]/70">
            {state.dutyPayments.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#093E78] text-[#B8F200]">
                    {item.recipientName}
                  </span>
                  <div className="text-[11px] text-[#64748B] mt-1">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-[#0B0B0C] tabular-nums mr-1">
                    {formatCurrency2(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditPayment(item)}
                    aria-label="Edit payment"
                    className="p-2 rounded-xl bg-[#F1F5F9] hover:bg-[#093E78]/10 text-[#334155] hover:text-[#093E78] cursor-pointer"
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

      {/* Bottom Card: ADD CUSTOM RECIPIENT */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-[0_2px_10px_rgba(11,11,12,0.04)] space-y-3">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
          ADD CUSTOM RECIPIENT
        </h2>
        <form onSubmit={handleAddRecipient} className="flex gap-2">
          <input
            type="text"
            placeholder="New recipient name"
            value={newRecipient}
            onChange={(e) => setNewRecipient(e.target.value)}
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F9] border border-transparent text-sm font-bold text-[#0B0B0C] placeholder:font-normal placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:border-[#093E78] focus:ring-2 focus:ring-[#B8F200]/50"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-[12px] bg-[#093E78] hover:bg-[#072F5C] border border-[#B8F200]/45 text-white font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#B8F200]" />
            Add Recipient
          </button>
        </form>
      </section>

      {/* Manage Recipients Modal */}
      {isManageOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setIsManageOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md max-h-[85dvh] bg-white rounded-t-3xl sm:rounded-[16px] shadow-2xl flex flex-col overflow-hidden border border-[#E2E8F0]">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#0B0B0C]">
                  Manage Recipients
                </h3>
                <p className="text-xs text-[#64748B]">
                  Edit or safely remove saved payment names
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManageOpen(false)}
                aria-label="Close manage recipients"
                className="p-2 rounded-xl text-[#64748B] hover:text-[#0B0B0C] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              {confirmDeleteRcpt && (
                <div className="p-3.5 rounded-[12px] bg-red-50 border border-red-200 space-y-2.5">
                  <div className="text-xs font-bold text-red-900">
                    Delete recipient &ldquo;{confirmDeleteRcpt.name}&rdquo;?
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteRcpt(null)}
                      className="flex-1 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-[#0B0B0C] cursor-pointer"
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
                      className="flex-1 py-2 rounded-xl bg-[#DC2626] text-white text-xs font-bold cursor-pointer"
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
                    className="p-3 rounded-[12px] bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-between gap-2"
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
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white border border-[#093E78] text-sm font-bold text-[#0B0B0C] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-xl bg-[#093E78] text-white text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#E2E8F0] text-[#0B0B0C] text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <>
                        <span className="text-sm font-bold text-[#0B0B0C] truncate">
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
                            className="p-2 rounded-xl bg-white border border-[#E2E8F0] hover:bg-[#093E78]/10 text-[#334155] hover:text-[#093E78] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRcpt(rcpt)}
                            aria-label={`Delete ${rcpt.name}`}
                            className="p-2 rounded-xl bg-white border border-[#E2E8F0] hover:bg-red-50 text-[#334155] hover:text-[#DC2626] cursor-pointer"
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
