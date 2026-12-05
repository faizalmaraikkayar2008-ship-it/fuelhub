import React, { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Receipt, Tag, Trash2 } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { ExpenseEntry } from '../../types/fuelHub';
import { formatCurrency, round2, toNum } from '../../utils/calculations';

export const ExpensesTab: React.FC = () => {
  const {
    state,
    summary,
    addExpenseCategory,
    addExpense,
    updateExpense,
    deleteExpense,
  } = useFuelHub();

  const [category, setCategory] = useState(
    state.savedExpenseCategories[0] || 'Tea / Food'
  );
  const [newCategoryName, setNewCategoryName] = useState('');
  const [amount, setAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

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
    <div className="space-y-5">
      {/* Total Expenses Banner */}
      <div className="bg-[#0F5132] rounded-2xl p-4 text-white shadow-md shadow-[#0F5132]/20 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-emerald-100 uppercase tracking-wider">
            Total Expenses
          </span>
          <div className="text-2xl font-extrabold tabular-nums mt-0.5">
            {formatCurrency(summary.totalExpenses)}
          </div>
        </div>
        <div className="text-right">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold text-[#F59E0B]">
            <Receipt className="w-3.5 h-3.5" />
            {state.expenses.length} Item{state.expenses.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Fast Expense Form */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">
            {editingId ? 'Edit Expense' : 'Add Expense'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setCategory(state.savedExpenseCategories[0] || 'Tea / Food');
                setAmount('');
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg bg-slate-100 cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {/* + Add Category */}
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="New category (e.g. Generator Diesel)"
            className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-[#F8F9FA] border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0F5132]"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Category
          </button>
        </form>

        {/* Saved Category Cards / Buttons */}
        <div className="flex flex-wrap gap-2">
          {state.savedExpenseCategories.map((preset) => {
            const active = category.toLowerCase() === preset.toLowerCase();
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setCategory(preset)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0F5132] text-white shadow-xs'
                    : 'bg-[#F8F9FA] text-slate-700 border border-slate-200 hover:border-[#0F5132]/40'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5 text-[#F59E0B]" />}
                <span>{preset}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Category
              </label>
              <input
                type="text"
                placeholder="Select or type category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
          >
            {editingId ? 'Update Expense' : 'Save Expense'}
          </button>
        </form>
      </section>

      {/* Category-wise Totals */}
      {categoryTotals.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#F59E0B]" />
            <h2 className="text-sm font-extrabold text-slate-900">
              Category-wise Totals
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {categoryTotals.map(([cat, total]) => (
              <div
                key={cat}
                className="p-3 rounded-xl bg-[#F8F9FA] border border-slate-200/70"
              >
                <div className="text-xs font-bold text-slate-500 truncate">{cat}</div>
                <div className="text-base font-extrabold text-[#0F5132] tabular-nums mt-0.5">
                  {formatCurrency(total)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Saved Expense Entries */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold text-slate-900 px-1">
          Saved Expense Entries
        </h2>

        {state.expenses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No expenses recorded in this shift yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {state.expenses.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/85 p-3.5 shadow-xs flex items-center justify-between gap-3"
              >
                <div>
                  <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/70">
                    {item.category}
                  </span>
                  <div className="text-xs text-slate-400 font-medium mt-1">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold text-slate-900 tabular-nums mr-1">
                    {formatCurrency(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label="Edit expense"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 cursor-pointer"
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
