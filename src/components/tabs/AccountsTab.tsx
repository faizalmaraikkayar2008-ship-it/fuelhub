import React, { useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { AccountEntry, FuelType, LorryAccountTemplate } from '../../types/fuelHub';
import { formatCurrency, round2, toNum } from '../../utils/calculations';

const FUEL_TYPE_LABELS: Record<FuelType | 'other', string> = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  powerPetrol: 'Power Petrol',
  other: 'Other',
};

export const AccountsTab: React.FC = () => {
  const {
    state,
    summary,
    addLorry,
    renameLorry,
    deleteLorry,
    addAccountEntry,
    updateAccountEntry,
    deleteAccountEntry,
  } = useFuelHub();

  const [newLorryName, setNewLorryName] = useState('');
  const [selectedLorryId, setSelectedLorryId] = useState<string>('');
  const [vehicleName, setVehicleName] = useState('');
  const [fuelType, setFuelType] = useState<FuelType | 'other'>('diesel');
  const [pumpLabel, setPumpLabel] = useState('Pump 1');
  const [litres, setLitres] = useState('');
  const [amount, setAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Manage / Edit Accounts modal state
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteLorry, setConfirmDeleteLorry] =
    useState<LorryAccountTemplate | null>(null);

  // Available pumps for selected fuel type
  const pumpOptions = useMemo(() => {
    if (fuelType === 'other') return ['General'];
    const matching = state.pumps.filter((p) => p.fuelType === fuelType);
    if (matching.length === 0) return ['General'];
    return matching.map((p) => `Pump ${p.pumpNumber}`);
  }, [fuelType, state.pumps]);

  // Helper to resolve saved Fuel Price first, then pump fallback
  const resolveFuelRate = (targetFuel: FuelType | 'other', targetPump: string): number => {
    if (targetFuel === 'other') return 0;
    const savedRate = toNum(state.fuelPrices[targetFuel]);
    if (savedRate > 0) return savedRate;

    const matching = state.pumps.filter((p) => p.fuelType === targetFuel);
    const chosenNum = parseInt(targetPump.replace(/\D/g, ''), 10);
    const chosenPump = matching.find((p) => p.pumpNumber === chosenNum);
    return toNum(
      chosenPump?.pricePerLitre ||
        matching.find((p) => toNum(p.pricePerLitre) > 0)?.pricePerLitre
    );
  };

  const activeFuelPrice = resolveFuelRate(fuelType, pumpLabel);

  // Shift totals per lorryId (and name match fallback)
  const shiftTotalsByLorry = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of state.accountEntries) {
      map.set(entry.lorryId, round2((map.get(entry.lorryId) || 0) + entry.amount));
    }
    return map;
  }, [state.accountEntries]);

  // Grouped shift entries by lorry
  const groupedEntries = useMemo(() => {
    const groups = new Map<
      string,
      { lorryId: string; lorryName: string; total: number; entries: AccountEntry[] }
    >();
    for (const entry of state.accountEntries) {
      const existing = groups.get(entry.lorryId);
      if (existing) {
        existing.total = round2(existing.total + entry.amount);
        existing.entries.push(entry);
      } else {
        groups.set(entry.lorryId, {
          lorryId: entry.lorryId,
          lorryName: entry.lorryName,
          total: entry.amount,
          entries: [entry],
        });
      }
    }
    return Array.from(groups.values());
  }, [state.accountEntries]);

  const selectLorryCard = (lorry: LorryAccountTemplate) => {
    setSelectedLorryId(lorry.id);
    setVehicleName(lorry.name);
    setErrorMsg('');
  };

  const handleAddLorry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLorryName.trim();
    if (!trimmed) return;
    const existing = state.savedLorries.find(
      (l) => l.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      selectLorryCard(existing);
      setNewLorryName('');
      return;
    }
    const id = addLorry(trimmed);
    if (id) {
      setSelectedLorryId(id);
      setVehicleName(trimmed);
    }
    setNewLorryName('');
  };

  const handleLitresChange = (val: string) => {
    setLitres(val);
    if (val.trim() === '') {
      setAmount('');
      return;
    }
    const l = toNum(val);
    if (activeFuelPrice > 0) {
      setAmount(l > 0 ? String(round2(l * activeFuelPrice)) : '');
    }
  };

  const handleFuelTypeChange = (nextFuel: FuelType | 'other') => {
    setFuelType(nextFuel);
    const nextPump = nextFuel === 'other' ? 'General' : 'Pump 1';
    setPumpLabel(nextPump);

    if (litres.trim() !== '') {
      const nextRate = resolveFuelRate(nextFuel, nextPump);
      const l = toNum(litres);
      if (nextRate > 0 && l > 0) {
        setAmount(String(round2(l * nextRate)));
      }
    }
  };

  const handlePumpChange = (nextPump: string) => {
    setPumpLabel(nextPump);
    if (litres.trim() !== '') {
      const nextRate = resolveFuelRate(fuelType, nextPump);
      const l = toNum(litres);
      if (nextRate > 0 && l > 0) {
        setAmount(String(round2(l * nextRate)));
      }
    }
  };

  const resetForm = () => {
    setLitres('');
    setAmount('');
    setEditingId(null);
    setErrorMsg('');
  };

  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = vehicleName.trim();
    if (!trimmedName) {
      setErrorMsg('Please tap a saved account above or enter a Vehicle Name.');
      return;
    }

    const matchedLorry =
      state.savedLorries.find((l) => l.id === selectedLorryId && l.name.toLowerCase() === trimmedName.toLowerCase()) ||
      state.savedLorries.find((l) => l.name.toLowerCase() === trimmedName.toLowerCase());

    const targetLorryId = matchedLorry
      ? matchedLorry.id
      : `custom_${trimmedName.toLowerCase().replace(/\s+/g, '_')}`;
    const targetLorryName = matchedLorry ? matchedLorry.name : trimmedName;

    let numericAmount = toNum(amount);
    const numericLitres = toNum(litres);

    if (numericAmount <= 0 && numericLitres > 0 && activeFuelPrice > 0) {
      numericAmount = round2(numericLitres * activeFuelPrice);
    }

    if (numericAmount <= 0) {
      setErrorMsg('Enter an Amount (or Litres with a saved Fuel Price).');
      return;
    }

    const payload = {
      lorryId: targetLorryId,
      lorryName: targetLorryName,
      vehicleNumber: '',
      fuelType,
      pumpLabel,
      litres: litres.trim(),
      amount: round2(numericAmount),
    };

    if (editingId) {
      updateAccountEntry(editingId, payload);
    } else {
      addAccountEntry(payload);
    }
    resetForm();
  };

  const startEditEntry = (entry: AccountEntry) => {
    setEditingId(entry.id);
    setSelectedLorryId(entry.lorryId);
    setVehicleName(entry.lorryName);
    setFuelType(entry.fuelType);
    setPumpLabel(entry.pumpLabel);
    setLitres(entry.litres);
    setAmount(String(entry.amount));
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-5">
      {/* Total Account Credit Banner */}
      <div className="bg-[#0F5132] rounded-2xl p-4 text-white shadow-md shadow-[#0F5132]/20 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-emerald-100 uppercase tracking-wider">
            Total Account Credit
          </span>
          <div className="text-2xl font-extrabold tabular-nums mt-0.5">
            {formatCurrency(summary.totalAccountCredit)}
          </div>
        </div>
        <div className="text-right">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold text-[#F59E0B]">
            <Truck className="w-3.5 h-3.5" />
            {groupedEntries.length} Active Account{groupedEntries.length === 1 ? '' : 's'}
          </span>
          <div className="text-xs text-emerald-100/80 mt-1 font-medium">
            {state.accountEntries.length} entr
            {state.accountEntries.length === 1 ? 'y' : 'ies'} this shift
          </div>
        </div>
      </div>

      {/* Saved Lorry / Customer Names */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Saved Lorry / Customer Accounts
            </h2>
            <p className="text-[11px] font-medium text-slate-400">
              Tap to auto-fill Vehicle Name • Saved across shifts
            </p>
          </div>
          {state.savedLorries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteLorry(null);
                setRenamingId(null);
                setIsManageOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8F9FA] border border-slate-200 hover:border-[#0F5132]/40 text-xs font-bold text-slate-700 hover:text-[#0F5132] cursor-pointer shrink-0"
            >
              <Settings2 className="w-3.5 h-3.5" />
              Manage / Edit
            </button>
          )}
        </div>

        <form onSubmit={handleAddLorry} className="flex gap-2">
          <input
            type="text"
            value={newLorryName}
            onChange={(e) => setNewLorryName(e.target.value)}
            placeholder="Add lorry name (e.g. Blue Bird)"
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-bold text-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Lorry Name
          </button>
        </form>

        {state.savedLorries.length === 0 ? (
          <p className="text-xs text-slate-500 bg-[#F8F9FA] rounded-xl p-3 text-center">
            No saved lorry names yet. Add one above (e.g. Blue Bird, ST Roadways) to start recording credit.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {state.savedLorries.map((lorry) => {
              const isSelected = selectedLorryId === lorry.id;
              const currentTotal = shiftTotalsByLorry.get(lorry.id) || 0;
              return (
                <button
                  key={lorry.id}
                  type="button"
                  onClick={() => selectLorryCard(lorry)}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#0F5132] border-[#0F5132] text-white shadow-sm'
                      : 'bg-[#F8F9FA] border-slate-200 text-slate-800 hover:border-[#0F5132]/40'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#F59E0B]" />}
                  <span>{lorry.name}</span>
                  {currentTotal > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-100 text-[#0F5132]'
                      }`}
                    >
                      {formatCurrency(currentTotal)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick Entry Form (Vehicle Name auto-filled, no Vehicle Number, auto-calculated Amount from Fuel Price) */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              {editingId ? 'Edit Credit Entry' : 'Quick Credit Entry'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeFuelPrice > 0
                ? `Active ${FUEL_TYPE_LABELS[fuelType]} rate: ₹${activeFuelPrice}/L`
                : 'Select fuel type & enter litres or amount'}
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg bg-slate-100 cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmitEntry} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="account-vehicle-name"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
              >
                Vehicle Name
              </label>
              <input
                id="account-vehicle-name"
                type="text"
                value={vehicleName}
                onChange={(e) => setVehicleName(e.target.value)}
                placeholder="Tap account above or type name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-sm font-bold text-slate-900 placeholder:font-normal focus:outline-none focus:bg-white focus:border-[#0F5132]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Fuel Type
              </label>
              <select
                value={fuelType}
                onChange={(e) =>
                  handleFuelTypeChange(e.target.value as FuelType | 'other')
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
              >
                <option value="diesel">Diesel</option>
                <option value="petrol">Petrol</option>
                <option value="powerPetrol">Power Petrol</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Pump
              </label>
              <select
                value={pumpLabel}
                onChange={(e) => handlePumpChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
              >
                {pumpOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="account-litres"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
              >
                Litres {activeFuelPrice > 0 ? `(₹${activeFuelPrice}/L)` : '(Optional)'}
              </label>
              <input
                id="account-litres"
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="0.00"
                value={litres}
                onChange={(e) => handleLitresChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
              />
            </div>

            <div>
              <label
                htmlFor="account-amount"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
              >
                Amount (₹)
              </label>
              <input
                id="account-amount"
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-[#0F5132] focus:outline-none focus:bg-white focus:border-[#0F5132]"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 px-3 py-2 rounded-xl">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
          >
            {editingId ? 'Update Entry' : 'Add Entry'}
          </button>
        </form>
      </section>

      {/* Current Shift Accumulated Lorry Cards */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900 px-1">
          Current Shift Credit Accounts
        </h2>

        {groupedEntries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No credit entries recorded in this shift yet.
          </div>
        ) : (
          groupedEntries.map((group) => (
            <div
              key={group.lorryId}
              className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden"
            >
              <div className="p-4 bg-[#F8F9FA]/70 border-b border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {group.lorryName}
                  </h3>
                  <span className="text-xs font-semibold text-slate-500">
                    {group.entries.length} entr{group.entries.length === 1 ? 'y' : 'ies'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Shift Total
                  </span>
                  <span className="text-lg font-extrabold text-[#0F5132] tabular-nums">
                    {formatCurrency(group.total)}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {group.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-[#0F5132]">
                          {FUEL_TYPE_LABELS[entry.fuelType]}
                        </span>
                        <span className="text-xs font-semibold text-slate-600">
                          {entry.pumpLabel}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                        {entry.litres && (
                          <span className="font-semibold text-slate-700 tabular-nums">
                            {entry.litres} L
                          </span>
                        )}
                        <span>
                          {new Date(entry.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-extrabold text-slate-900 tabular-nums mr-1">
                        {formatCurrency(entry.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditEntry(entry)}
                        aria-label="Edit entry"
                        className="p-2 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingId === entry.id) resetForm();
                          deleteAccountEntry(entry.id);
                        }}
                        aria-label="Delete entry"
                        className="p-2 rounded-xl bg-slate-100 hover:bg-red-100 text-slate-600 hover:text-red-700 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Manage / Edit Accounts Modal */}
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
                  Manage Saved Accounts
                </h3>
                <p className="text-xs text-slate-500">
                  Edit or safely remove saved lorry names
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManageOpen(false)}
                aria-label="Close manage accounts"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              {confirmDeleteLorry && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 space-y-2.5">
                  <div className="text-xs font-bold text-red-900">
                    Delete saved account &ldquo;{confirmDeleteLorry.name}&rdquo;?
                  </div>
                  <p className="text-[11px] text-red-700">
                    It will be removed from your saved list for future selections.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLorry(null)}
                      className="flex-1 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedLorryId === confirmDeleteLorry.id) {
                          setSelectedLorryId('');
                        }
                        deleteLorry(confirmDeleteLorry.id);
                        setConfirmDeleteLorry(null);
                      }}
                      className="flex-1 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}

              {state.savedLorries.map((lorry) => {
                const isRenaming = renamingId === lorry.id;
                return (
                  <div
                    key={lorry.id}
                    className="p-3 rounded-2xl bg-[#F8F9FA] border border-slate-200/80 flex items-center justify-between gap-2"
                  >
                    {isRenaming ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          renameLorry(lorry.id, renameValue);
                          if (selectedLorryId === lorry.id) {
                            setVehicleName(renameValue.trim());
                          }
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
                          {lorry.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(lorry.id);
                              setRenameValue(lorry.name);
                            }}
                            aria-label={`Edit ${lorry.name}`}
                            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-amber-50 text-slate-600 hover:text-amber-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLorry(lorry)}
                            aria-label={`Delete ${lorry.name}`}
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
