import React, { useEffect, useMemo, useState } from 'react';
import { Mic, Pencil, Plus, Settings2, Trash2, X } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { DutyPaymentEntry, DutyPaymentRecipient } from '../../types/fuelHub';
import { formatCurrency2, round2, toNum } from '../../utils/calculations';
import { getStrings } from '../../utils/i18n';

export const DutyPaymentTab: React.FC<{ onOpenVoiceEntry?: () => void }> = ({
  onOpenVoiceEntry,
}) => {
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
  const t = getStrings(state.language);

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

  // Keep selectedRecipientId valid if recipients list changes
  useEffect(() => {
    if (
      state.savedRecipients.length > 0 &&
      !state.savedRecipients.some((r) => r.id === selectedRecipientId) &&
      !editingPaymentId
    ) {
      setSelectedRecipientId(state.savedRecipients[0].id);
    }
  }, [state.savedRecipients, selectedRecipientId, editingPaymentId]);

  const recipientOptions = useMemo(() => {
    const list = state.savedRecipients.map((r) => ({ id: r.id, name: r.name }));
    if (
      editingPaymentId &&
      selectedRecipientId &&
      !list.some((r) => r.id === selectedRecipientId)
    ) {
      const entry = state.dutyPayments.find((p) => p.id === editingPaymentId);
      if (entry) {
        list.push({ id: entry.recipientId, name: entry.recipientName });
      }
    }
    return list;
  }, [state.savedRecipients, editingPaymentId, selectedRecipientId, state.dutyPayments]);

  // Line-by-line recipient totals (saved recipients + any entry-only recipients from deleted names)
  const recipientTotals = useMemo(() => {
    const ordered: { id: string; name: string; isSaved: boolean }[] = [];
    const seen = new Set<string>();

    for (const r of state.savedRecipients) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        ordered.push({ id: r.id, name: r.name, isSaved: true });
      }
    }
    for (const p of state.dutyPayments) {
      if (!seen.has(p.recipientId)) {
        seen.add(p.recipientId);
        ordered.push({ id: p.recipientId, name: p.recipientName, isSaved: false });
      }
    }

    const totalsMap = new Map<string, number>();
    for (const p of state.dutyPayments) {
      totalsMap.set(
        p.recipientId,
        round2((totalsMap.get(p.recipientId) || 0) + p.amount)
      );
    }

    return ordered.map((item) => ({
      id: item.id,
      name: item.name,
      isSaved: item.isSaved,
      total: totalsMap.get(item.id) || 0,
    }));
  }, [state.savedRecipients, state.dutyPayments]);

  const selectedRecipient = recipientOptions.find(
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

    const payload: Omit<DutyPaymentEntry, 'id' | 'createdAt'> = {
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
        <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
          {t.navDutyPayment}
        </h1>
      </div>

      {/* Card 1: ADD DUTY PAYMENT */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {editingPaymentId ? t.editDutyPayment : t.addDutyPayment}
          </h2>
          <div className="flex items-center gap-2">
            {editingPaymentId && (
              <button
                type="button"
                onClick={() => {
                  setEditingPaymentId(null);
                  setPaymentAmount('');
                }}
                className="text-xs font-bold text-[#7A6B6B] hover:text-[#2A0E0E] px-2.5 py-1 rounded-lg bg-[#F4F1EC] cursor-pointer"
              >
                {t.cancelEdit}
              </button>
            )}
            {onOpenVoiceEntry && (
              <button
                type="button"
                onClick={onOpenVoiceEntry}
                aria-label={t.speakBtn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] text-xs font-extrabold shadow-2xs cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{t.speakBtn}</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSavePayment} className="space-y-3">
          <div>
            <label
              htmlFor="duty-recipient-select"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.recipientName}
            </label>
            <select
              id="duty-recipient-select"
              value={selectedRecipientId}
              onChange={(e) => setSelectedRecipientId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-extrabold text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            >
              {recipientOptions.map((rcpt) => (
                <option key={rcpt.id} value={rcpt.id}>
                  {rcpt.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="duty-payment-amount"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.amount}
            </label>
            <input
              id="duty-payment-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              placeholder="0.00"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-base font-extrabold tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            />
          </div>

          <button
            type="submit"
            disabled={!selectedRecipientId && !editingPaymentId}
            className="w-full py-3.5 px-4 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] active:scale-[0.99] disabled:opacity-45 text-[#EAD2AC] font-extrabold text-sm shadow-sm transition-all cursor-pointer"
          >
            {editingPaymentId ? t.updatePayment : t.addPayment}
          </button>
        </form>
      </section>

      {/* Summary Row (2 Side-by-Side Cards) */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B] block">
            {t.entries}
          </span>
          <div className="text-2xl font-black text-[#2A0E0E] tabular-nums mt-1">
            {state.dutyPayments.length}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#560B0B] to-[#3B0606] rounded-[16px] p-4 border border-[#EAD2AC]/30 shadow-md shadow-[#560B0B]/25 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90 block">
            {t.totalDutyPayments}
          </span>
          <div className="text-2xl font-black text-[#EAD2AC] tabular-nums mt-1">
            {formatCurrency2(summary.totalDutyPayments)}
          </div>
        </div>
      </section>

      {/* Card 2: RECIPIENT TOTALS (with direct Delete option for all recipients + 5s Undo) */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E6E0D6]">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.recipientTotals}
          </h2>
        </div>

        <div className="divide-y divide-[#E6E0D6]/70">
          {recipientTotals.length === 0 ? (
            <div className="px-4 py-4 text-xs text-center text-[#7A6B6B]">
              {state.language === 'ta'
                ? 'பெறுநர் இல்லை. கீழே புதிய பெறுநரைச் சேர்க்கவும்.'
                : 'No saved recipients. Add one below.'}
            </div>
          ) : (
            recipientTotals.map((item) => (
              <div
                key={item.id}
                className="px-4 py-2.5 flex items-center justify-between gap-2 text-sm"
              >
                <span className="font-bold text-[#2A0E0E] truncate">{item.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-black tabular-nums ${
                      item.total > 0 ? 'text-[#560B0B]' : 'text-[#7A6B6B]'
                    }`}
                  >
                    {formatCurrency2(item.total)}
                  </span>
                  {item.isSaved && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedRecipientId === item.id) {
                          setSelectedRecipientId('');
                        }
                        deleteRecipient(item.id);
                      }}
                      aria-label={`Delete recipient ${item.name}`}
                      className="p-1.5 rounded-xl bg-[#F4F1EC] hover:bg-red-100 text-[#7A6B6B] hover:text-[#DC2626] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}

          <div className="px-4 py-3 bg-[#F4F1EC] flex items-center justify-between gap-2 text-sm">
            <span className="font-black text-[#2A0E0E]">
              {t.totalDutyPaymentsRow}
            </span>
            <span className="font-black text-[#560B0B] tabular-nums">
              {formatCurrency2(summary.totalDutyPayments)}
            </span>
          </div>
        </div>
      </section>

      {/* Card 3: SHIFT DUTY PAYMENTS */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E6E0D6] flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.shiftDutyPayments}
          </h2>
          <span className="text-[11px] font-bold text-[#7A6B6B]">
            {state.dutyPayments.length} {t.entries}
          </span>
        </div>

        {state.dutyPayments.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#7A6B6B]">
            {t.noDutyPaymentsYet}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F1EC] border-b border-[#E6E0D6] text-[10px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
                  <th className="py-2.5 pl-4 pr-2 whitespace-nowrap">{t.time}</th>
                  <th className="py-2.5 px-2 whitespace-nowrap">
                    {t.recipientColumn}
                  </th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">
                    {t.amount}
                  </th>
                  <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E0D6]/70 text-xs sm:text-sm">
                {state.dutyPayments.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F9F7F4]/60">
                    <td className="py-3 pl-4 pr-2 text-[11px] font-semibold text-[#7A6B6B] whitespace-nowrap tabular-nums">
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span className="inline-block text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-[#560B0B] text-[#EAD2AC]">
                        {item.recipientName}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-black text-[#2A0E0E] tabular-nums whitespace-nowrap">
                      {formatCurrency2(item.amount)}
                    </td>
                    <td className="py-3 pl-2 pr-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => startEditPayment(item)}
                          aria-label="Edit payment"
                          className="p-1.5 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/50 text-[#2A0E0E] hover:text-[#560B0B] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingPaymentId === item.id) {
                              setEditingPaymentId(null);
                              setPaymentAmount('');
                            }
                            deleteDutyPayment(item.id);
                          }}
                          aria-label="Delete payment"
                          className="p-1.5 rounded-xl bg-[#F4F1EC] hover:bg-red-100 text-[#2A0E0E] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Card 4: ADD CUSTOM RECIPIENT */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.addCustomRecipient}
          </h2>
          {state.savedRecipients.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteRcpt(null);
                setRenamingId(null);
                setIsManageOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F4F1EC] border border-[#E6E0D6] hover:border-[#560B0B]/40 text-[11px] font-bold text-[#2A0E0E] hover:text-[#560B0B] cursor-pointer shrink-0"
            >
              <Settings2 className="w-3 h-3" />
              {t.manage}
            </button>
          )}
        </div>

        <form onSubmit={handleAddRecipient} className="flex gap-2">
          <input
            type="text"
            placeholder={t.newRecipientPlaceholder}
            value={newRecipient}
            onChange={(e) => setNewRecipient(e.target.value)}
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-bold text-[#2A0E0E] placeholder:font-normal placeholder:text-[#A3A8A2] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.addRecipient}
          </button>
        </form>
      </section>

      {/* Manage Recipients Modal */}
      {isManageOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setIsManageOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md max-h-[85dvh] bg-white rounded-t-3xl sm:rounded-[16px] shadow-2xl flex flex-col overflow-hidden border border-[#E6E0D6]">
            <div className="px-5 py-4 border-b border-[#E6E0D6] flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#2A0E0E]">
                  {t.manageRecipients}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsManageOpen(false)}
                aria-label="Close manage recipients"
                className="p-2 rounded-xl text-[#7A6B6B] hover:text-[#2A0E0E] hover:bg-[#F4F1EC] cursor-pointer"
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
                      className="flex-1 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-[#2A0E0E] cursor-pointer"
                    >
                      {t.cancel}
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
                      {t.confirmDelete}
                    </button>
                  </div>
                </div>
              )}

              {state.savedRecipients.map((rcpt) => {
                const isRenaming = renamingId === rcpt.id;
                return (
                  <div
                    key={rcpt.id}
                    className="p-3 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6] flex items-center justify-between gap-2"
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
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white border border-[#560B0B] text-sm font-bold text-[#2A0E0E] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-xl bg-[#560B0B] text-[#EAD2AC] text-xs font-bold cursor-pointer"
                        >
                          {t.save}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#E6E0D6] text-[#2A0E0E] text-xs font-bold cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                      </form>
                    ) : (
                      <>
                        <span className="text-sm font-bold text-[#2A0E0E] truncate">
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
                            className="p-2 rounded-xl bg-white border border-[#E6E0D6] hover:bg-[#EAD2AC]/40 text-[#2A0E0E] hover:text-[#560B0B] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRcpt(rcpt)}
                            aria-label={`Delete ${rcpt.name}`}
                            className="p-2 rounded-xl bg-white border border-[#E6E0D6] hover:bg-red-50 text-[#2A0E0E] hover:text-[#DC2626] cursor-pointer"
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
