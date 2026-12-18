import React, { useMemo, useState } from 'react';
import { Check, Mic, Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { ExpenseEntry } from '../../types/fuelHub';
import { formatCurrency2, round2, toNum } from '../../utils/calculations';
import { getStrings } from '../../utils/i18n';

export const ExpensesTab: React.FC<{ onOpenVoiceEntry?: () => void }> = ({
  onOpenVoiceEntry,
}) => {
  const {
    state,
    summary,
    addExpenseCategory,
    deleteExpenseCategory,
    addExpense,
    updateExpense,
    deleteExpense,
  } = useFuelHub();
  const t = getStrings(state.language);

  const [category, setCategory] = useState(
    state.savedExpenseCategories[0] || 'Tea / Food'
  );
  const [newCategoryName, setNewCategoryName] = useState('');
  const [amount, setAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isManageMode, setIsManageMode] = useState(false);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const exp of state.expenses) {
      const key = exp.category.trim() || 'Tea / Food';
      map.set(key, round2((map.get(key) || 0) + exp.amount));
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [state.expenses]);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    addExpenseCategory(trimmed);
    setCategory(trimmed);
    setNewCategoryName('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = toNum(amount);
    const trimmedCategory = category.trim() || 'Tea / Food';
    if (numericAmount <= 0) return;

    if (editingId) {
      updateExpense(editingId, trimmedCategory, numericAmount);
      setEditingId(null);
    } else {
      addExpense(trimmedCategory, numericAmount);
    }
    setAmount('');
  };

  const startEdit = (item: ExpenseEntry) => {
    setEditingId(item.id);
    setCategory(item.category);
    setAmount(String(item.amount));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
            {t.navExpenses}
          </h1>
          <p className="text-xs font-medium text-[#7A6B6B] mt-0.5">
            {t.expensesSubtitle}
          </p>
        </div>

        {onOpenVoiceEntry && (
          <button
            type="button"
            onClick={onOpenVoiceEntry}
            aria-label={t.voiceEntry}
            title={t.voiceEntry}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#560B0B] hover:bg-[#3B0606] text-xs font-extrabold text-[#EAD2AC] shadow-2xs cursor-pointer shrink-0"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{t.voiceEntry}</span>
          </button>
        )}
      </div>

      {/* Top Card: ADD EXPENSE */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {editingId ? t.editExpense : t.addExpense}
          </h2>
          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setCategory(state.savedExpenseCategories[0] || 'Tea / Food');
                  setAmount('');
                }}
                className="text-xs font-bold text-[#7A6B6B] hover:text-[#2A0E0E] px-2.5 py-1 rounded-lg bg-[#F4F1EC] cursor-pointer"
              >
                {t.cancelEdit}
              </button>
            )}
            {state.savedExpenseCategories.length > 0 && (
              <button
                type="button"
                onClick={() => setIsManageMode((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-bold cursor-pointer ${
                  isManageMode
                    ? 'bg-[#560B0B] border-[#3B0606] text-[#EAD2AC]'
                    : 'bg-[#F4F1EC] border-[#E6E0D6] text-[#2A0E0E] hover:border-[#560B0B]/40'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
                {isManageMode ? t.done : t.manage}
              </button>
            )}
          </div>
        </div>

        {/* Saved Category Pills */}
        <div className="grid grid-cols-2 gap-2">
          {state.savedExpenseCategories.map((preset) => {
            const active = category.toLowerCase() === preset.toLowerCase();
            return (
              <div
                key={preset}
                className={`flex items-center justify-between rounded-[12px] border transition-all ${
                  active && !isManageMode
                    ? 'bg-[#560B0B] border-[#3B0606] text-[#EAD2AC] shadow-2xs'
                    : 'bg-[#F4F1EC] border-[#E6E0D6] text-[#2A0E0E]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setCategory(preset)}
                  className="flex-1 px-3 py-2.5 text-xs font-extrabold flex items-center gap-1.5 text-left min-w-0 cursor-pointer"
                >
                  {active && !isManageMode && (
                    <Check className="w-3.5 h-3.5 text-[#EAD2AC] shrink-0 stroke-[3]" />
                  )}
                  <span className="truncate">{preset}</span>
                </button>
                {isManageMode && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteExpenseCategory(preset);
                      if (category.toLowerCase() === preset.toLowerCase()) {
                        const remaining = state.savedExpenseCategories.filter(
                          (c) => c.toLowerCase() !== preset.toLowerCase()
                        );
                        setCategory(remaining[0] || '');
                      }
                    }}
                    aria-label={`Delete ${preset}`}
                    className="pr-2.5 pl-1 py-2 text-[#DC2626] hover:brightness-90 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="expense-category"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
              >
                {t.category}
              </label>
              <input
                id="expense-category"
                type="text"
                placeholder="Select or type category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-extrabold text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
              />
            </div>

            <div>
              <label
                htmlFor="expense-amount"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
              >
                {t.amount} (₹)
              </label>
              <input
                id="expense-amount"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-base font-extrabold tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-sm shadow-sm transition-colors cursor-pointer"
          >
            {editingId ? t.editExpense : t.addExpense}
          </button>
        </form>
      </section>

      {/* Middle Summary Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B] block">
            {t.entries}
          </span>
          <div className="text-2xl font-black text-[#2A0E0E] tabular-nums mt-1">
            {state.expenses.length}
          </div>
        </div>

        <div className="bg-[#DC2626] rounded-[16px] p-4 shadow-md shadow-[#DC2626]/20 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-red-100 block">
            {t.totalExpenses}
          </span>
          <div className="text-2xl font-black text-white tabular-nums mt-1">
            {formatCurrency2(summary.totalExpenses)}
          </div>
        </div>
      </section>

      {/* CATEGORY TOTALS Card */}
      {categoryTotals.length > 0 && (
        <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E6E0D6]">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
              {t.categoryTotals}
            </h2>
          </div>
          <div className="divide-y divide-[#E6E0D6]/70">
            {categoryTotals.map(([cat, total]) => (
              <div
                key={cat}
                className="px-4 py-3 flex items-center justify-between gap-2 text-sm"
              >
                <span className="font-bold text-[#2A0E0E]">{cat}</span>
                <span className="font-black text-[#DC2626] tabular-nums">
                  {formatCurrency2(total)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SHIFT ENTRIES Card */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E6E0D6] flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.shiftEntries}
          </h2>
          <span className="text-[11px] font-bold text-[#7A6B6B]">
            {state.expenses.length} {t.entries}
          </span>
        </div>

        {state.expenses.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#7A6B6B]">
            {t.noExpensesYet}
          </div>
        ) : (
          <div className="divide-y divide-[#E6E0D6]/70">
            {state.expenses.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#560B0B] text-[#EAD2AC]">
                    {item.category}
                  </span>
                  <div className="text-[11px] text-[#7A6B6B] font-medium mt-1">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-[#2A0E0E] tabular-nums mr-1">
                    {formatCurrency2(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label="Edit expense"
                    className="p-2 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/50 text-[#2A0E0E] hover:text-[#560B0B] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingId === item.id) setEditingId(null);
                      deleteExpense(item.id);
                    }}
                    aria-label="Delete expense"
                    className="p-2 rounded-xl bg-[#F4F1EC] hover:bg-red-100 text-[#2A0E0E] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Card: ADD CUSTOM CATEGORY */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
          {t.addCustomCategory}
        </h2>
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="e.g. Generator Diesel"
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-bold text-[#2A0E0E] placeholder:font-normal placeholder:text-[#A3A8A2] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.addCategory}
          </button>
        </form>
      </section>
    </div>
  );
};
