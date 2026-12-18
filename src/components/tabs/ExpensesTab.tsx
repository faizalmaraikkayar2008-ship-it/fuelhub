import React, { useEffect, useMemo, useState } from 'react';
import { Mic, Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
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
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isManageMode, setIsManageMode] = useState(false);

  // Keep selected category valid if saved categories list changes
  useEffect(() => {
    if (
      state.savedExpenseCategories.length > 0 &&
      !state.savedExpenseCategories.some(
        (c) => c.toLowerCase() === category.toLowerCase()
      ) &&
      !editingId
    ) {
      setCategory(state.savedExpenseCategories[0]);
    }
  }, [state.savedExpenseCategories, category, editingId]);

  const categoryOptions = useMemo(() => {
    const list = [...state.savedExpenseCategories];
    if (
      category.trim() &&
      !list.some((c) => c.toLowerCase() === category.trim().toLowerCase())
    ) {
      list.push(category.trim());
    }
    return list;
  }, [state.savedExpenseCategories, category]);

  // Line-by-line category totals including saved categories + any entry category
  const categoryTotals = useMemo(() => {
    const orderedNames: string[] = [];
    const seen = new Set<string>();

    for (const saved of state.savedExpenseCategories) {
      const key = saved.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        orderedNames.push(saved);
      }
    }
    for (const exp of state.expenses) {
      const cat = exp.category.trim() || 'Tea / Food';
      const key = cat.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        orderedNames.push(cat);
      }
    }

    const totalsMap = new Map<string, number>();
    for (const exp of state.expenses) {
      const key = (exp.category.trim() || 'Tea / Food').toLowerCase();
      totalsMap.set(key, round2((totalsMap.get(key) || 0) + exp.amount));
    }

    return orderedNames.map((name) => ({
      name,
      total: totalsMap.get(name.toLowerCase()) || 0,
    }));
  }, [state.savedExpenseCategories, state.expenses]);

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
      updateExpense(editingId, trimmedCategory, numericAmount, description);
      setEditingId(null);
    } else {
      addExpense(trimmedCategory, numericAmount, description);
    }
    setDescription('');
    setAmount('');
  };

  const startEdit = (item: ExpenseEntry) => {
    setEditingId(item.id);
    setCategory(item.category);
    setDescription(item.description || '');
    setAmount(String(item.amount));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
          {t.navExpenses}
        </h1>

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

      {/* Card 1: ADD EXPENSE */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {editingId ? t.editExpense : t.addExpense}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setCategory(state.savedExpenseCategories[0] || 'Tea / Food');
                setDescription('');
                setAmount('');
              }}
              className="text-xs font-bold text-[#7A6B6B] hover:text-[#2A0E0E] px-2.5 py-1 rounded-lg bg-[#F4F1EC] cursor-pointer"
            >
              {t.cancelEdit}
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="expense-category"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.category}
            </label>
            <select
              id="expense-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-extrabold text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="expense-description"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.description}
            </label>
            <input
              id="expense-description"
              type="text"
              placeholder={t.optionalNote}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-bold text-[#2A0E0E] placeholder:font-normal placeholder:text-[#A3A8A2] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            />
          </div>

          <div>
            <label
              htmlFor="expense-amount"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.amount}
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

          <button
            type="submit"
            className="w-full py-3.5 px-4 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] active:scale-[0.99] text-[#EAD2AC] font-extrabold text-sm shadow-sm transition-all cursor-pointer"
          >
            {editingId ? t.editExpense : t.addExpense}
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
            {state.expenses.length}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#991B1B] via-[#7F1D1D] to-[#560B0B] rounded-[16px] p-4 border border-[#EAD2AC]/30 shadow-md shadow-[#560B0B]/25 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90 block">
            {t.totalExpenses}
          </span>
          <div className="text-2xl font-black text-[#EAD2AC] tabular-nums mt-1">
            {formatCurrency2(summary.totalExpenses)}
          </div>
        </div>
      </section>

      {/* Card 2: CATEGORY TOTALS */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E6E0D6]">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.categoryTotals}
          </h2>
        </div>

        <div className="divide-y divide-[#E6E0D6]/70">
          {categoryTotals.map((row) => (
            <div
              key={row.name}
              className="px-4 py-3 flex items-center justify-between gap-2 text-sm"
            >
              <span className="font-bold text-[#2A0E0E]">{row.name}</span>
              <span
                className={`font-black tabular-nums ${
                  row.total > 0 ? 'text-[#560B0B]' : 'text-[#7A6B6B]'
                }`}
              >
                {formatCurrency2(row.total)}
              </span>
            </div>
          ))}

          <div className="px-4 py-3 bg-[#F4F1EC] flex items-center justify-between gap-2 text-sm">
            <span className="font-black text-[#2A0E0E]">{t.totalExpensesRow}</span>
            <span className="font-black text-[#560B0B] tabular-nums">
              {formatCurrency2(summary.totalExpenses)}
            </span>
          </div>
        </div>
      </section>

      {/* Card 3: SHIFT EXPENSES */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E6E0D6] flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.shiftExpenses}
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
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F1EC] border-b border-[#E6E0D6] text-[10px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
                  <th className="py-2.5 pl-4 pr-2 whitespace-nowrap">{t.time}</th>
                  <th className="py-2.5 px-2 whitespace-nowrap">{t.category}</th>
                  <th className="py-2.5 px-2">{t.description}</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">
                    {t.amount}
                  </th>
                  <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E0D6]/70 text-xs sm:text-sm">
                {state.expenses.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F9F7F4]/60">
                    <td className="py-3 pl-4 pr-2 text-[11px] font-semibold text-[#7A6B6B] whitespace-nowrap tabular-nums">
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span className="inline-block text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-[#560B0B] text-[#EAD2AC]">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-xs font-semibold text-[#2A0E0E] max-w-[140px] truncate">
                      {item.description?.trim() || '—'}
                    </td>
                    <td className="py-3 px-2 text-right font-black text-[#2A0E0E] tabular-nums whitespace-nowrap">
                      {formatCurrency2(item.amount)}
                    </td>
                    <td className="py-3 pl-2 pr-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          aria-label="Edit expense"
                          className="p-1.5 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/50 text-[#2A0E0E] hover:text-[#560B0B] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingId === item.id) {
                              setEditingId(null);
                              setDescription('');
                              setAmount('');
                            }
                            deleteExpense(item.id);
                          }}
                          aria-label="Delete expense"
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

      {/* Card 4: ADD CUSTOM CATEGORY */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.addCustomCategory}
          </h2>
          {state.savedExpenseCategories.length > 0 && (
            <button
              type="button"
              onClick={() => setIsManageMode((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-bold cursor-pointer ${
                isManageMode
                  ? 'bg-[#560B0B] border-[#3B0606] text-[#EAD2AC]'
                  : 'bg-[#F4F1EC] border-[#E6E0D6] text-[#2A0E0E] hover:border-[#560B0B]/40'
              }`}
            >
              <Settings2 className="w-3 h-3" />
              {isManageMode ? t.done : t.manage}
            </button>
          )}
        </div>

        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder={t.newCategoryPlaceholder}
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

        {isManageMode && state.savedExpenseCategories.length > 0 && (
          <div className="pt-1 flex flex-wrap gap-2">
            {state.savedExpenseCategories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F4F1EC] border border-[#E6E0D6] text-xs font-bold text-[#2A0E0E]"
              >
                <span>{cat}</span>
                <button
                  type="button"
                  onClick={() => deleteExpenseCategory(cat)}
                  aria-label={`Delete ${cat}`}
                  className="text-[#DC2626] hover:brightness-90 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
