import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AccountEntry,
  AppLanguage,
  AppState,
  CompletedShiftRecord,
  Denominations,
  DisplayMode,
  DistilledWaterEntry,
  DutyOilReading,
  DutyPaymentEntry,
  FuelPrices,
  FuelType,
  OilSaleEntry,
  PaytmCalculation,
  PumpCounts,
  PumpReading,
  ShiftSummarySnapshot,
} from '../types/fuelHub';
import {
  calculateShiftSummary,
  recalculateArchivedShift,
  reconcilePumpsWithCounts,
  round2,
} from '../utils/calculations';
import {
  EMPTY_DENOMINATIONS,
  completeShiftInState,
  generateId,
  loadAppState,
  saveAppState,
} from '../utils/storage';

interface FuelHubContextValue {
  state: AppState;
  summary: ShiftSummarySnapshot;
  resolvedTheme: 'day' | 'night';
  setLanguage: (language: AppLanguage) => void;
  setDisplayMode: (mode: DisplayMode) => void;
  startShift: () => void;
  updatePumpReading: (
    id: string,
    field: keyof Pick<PumpReading, 'openingMeter' | 'closingMeter' | 'pricePerLitre'>,
    value: string
  ) => void;
  togglePumpTesting: (id: string) => void;
  applyPriceToFuelType: (fuelType: FuelType, pricePerLitre: string) => void;
  updateFuelPrices: (prices: FuelPrices) => void;
  updatePumpCounts: (counts: PumpCounts) => void;
  addLorry: (name: string) => string | null;
  renameLorry: (id: string, name: string) => void;
  deleteLorry: (id: string) => void;
  addAccountEntry: (entry: Omit<AccountEntry, 'id' | 'createdAt'>) => void;
  updateAccountEntry: (id: string, entry: Omit<AccountEntry, 'id' | 'createdAt'>) => void;
  deleteAccountEntry: (id: string) => void;
  addOilName: (name: string) => void;
  deleteOilName: (name: string) => void;
  addOilSale: (entry: Omit<OilSaleEntry, 'id' | 'createdAt' | 'totalAmount'>) => void;
  updateOilSale: (id: string, entry: Omit<OilSaleEntry, 'id' | 'createdAt' | 'totalAmount'>) => void;
  deleteOilSale: (id: string) => void;
  updateDutyOil: (field: keyof DutyOilReading, value: string) => void;
  addWaterSale: (entry: Omit<DistilledWaterEntry, 'id' | 'createdAt' | 'totalAmount'>) => void;
  updateWaterSale: (id: string, entry: Omit<DistilledWaterEntry, 'id' | 'createdAt' | 'totalAmount'>) => void;
  deleteWaterSale: (id: string) => void;
  addRecipient: (name: string) => string | null;
  renameRecipient: (id: string, name: string) => void;
  deleteRecipient: (id: string) => void;
  addDutyPayment: (entry: Omit<DutyPaymentEntry, 'id' | 'createdAt'>) => void;
  updateDutyPayment: (id: string, entry: Omit<DutyPaymentEntry, 'id' | 'createdAt'>) => void;
  deleteDutyPayment: (id: string) => void;
  updatePaytm: (field: keyof PaytmCalculation, value: string) => void;
  addOutstanding: (amount: number) => void;
  updateOutstanding: (id: string, amount: number) => void;
  deleteOutstanding: (id: string) => void;
  addExpenseCategory: (name: string) => void;
  deleteExpenseCategory: (name: string) => void;
  addExpense: (category: string, amount: number) => void;
  updateExpense: (id: string, category: string, amount: number) => void;
  deleteExpense: (id: string) => void;
  updateDenomination: (field: keyof Denominations, value: string) => void;
  saveDenominations: (denominations: Denominations) => void;
  deleteDenominations: () => void;
  clearDenominations: () => void;
  completeShift: () => CompletedShiftRecord;
  updateHistoryRecord: (record: CompletedShiftRecord) => void;
  deleteHistoryRecord: (id: string) => void;
}

const FuelHubContext = createContext<FuelHubContextValue | null>(null);

export function resolveDisplayTheme(mode: DisplayMode, now = new Date()): 'day' | 'night' {
  if (mode === 'day') return 'day';
  if (mode === 'night') return 'night';
  const hour = now.getHours();
  return hour >= 6 && hour < 18 ? 'day' : 'night';
}

export const FuelHubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [clockTick, setClockTick] = useState(() => Date.now());

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    if (state.displayMode !== 'auto') return;
    const timer = window.setInterval(() => {
      setClockTick(Date.now());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [state.displayMode]);

  const resolvedTheme = useMemo(
    () => resolveDisplayTheme(state.displayMode, new Date(clockTick)),
    [state.displayMode, clockTick]
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', resolvedTheme);
    }
  }, [resolvedTheme]);

  const setLanguage = useCallback((language: AppLanguage) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const setDisplayMode = useCallback((displayMode: DisplayMode) => {
    setState((prev) => ({ ...prev, displayMode }));
  }, []);

  const summary = useMemo(() => calculateShiftSummary(state), [state]);

  const startShift = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isShiftActive: true,
      shiftStartedAt: prev.shiftStartedAt || new Date().toISOString(),
    }));
  }, []);

  const updatePumpReading = useCallback(
    (
      id: string,
      field: keyof Pick<PumpReading, 'openingMeter' | 'closingMeter' | 'pricePerLitre'>,
      value: string
    ) => {
      setState((prev) => ({
        ...prev,
        pumps: prev.pumps.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
      }));
    },
    []
  );

  const togglePumpTesting = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      pumps: prev.pumps.map((p) =>
        p.id === id ? { ...p, testingDeduction: !p.testingDeduction } : p
      ),
    }));
  }, []);

  const applyPriceToFuelType = useCallback((fuelType: FuelType, pricePerLitre: string) => {
    setState((prev) => ({
      ...prev,
      fuelPrices: { ...prev.fuelPrices, [fuelType]: pricePerLitre },
      pumps: prev.pumps.map((p) =>
        p.fuelType === fuelType ? { ...p, pricePerLitre } : p
      ),
    }));
  }, []);

  const updateFuelPrices = useCallback((prices: FuelPrices) => {
    const cleaned: FuelPrices = {
      petrol: prices.petrol.trim(),
      diesel: prices.diesel.trim(),
      powerPetrol: prices.powerPetrol.trim(),
    };
    setState((prev) => ({
      ...prev,
      fuelPrices: cleaned,
      pumps: prev.pumps.map((p) => {
        const nextPrice = cleaned[p.fuelType];
        return nextPrice !== '' ? { ...p, pricePerLitre: nextPrice } : p;
      }),
    }));
  }, []);

  const updatePumpCounts = useCallback((counts: PumpCounts) => {
    const clamped: PumpCounts = {
      petrol: Math.max(0, Math.min(20, Math.floor(counts.petrol))),
      diesel: Math.max(0, Math.min(20, Math.floor(counts.diesel))),
      powerPetrol: Math.max(0, Math.min(20, Math.floor(counts.powerPetrol))),
    };
    setState((prev) => ({
      ...prev,
      pumpCounts: clamped,
      pumps: reconcilePumpsWithCounts(prev.pumps, clamped, prev.fuelPrices),
    }));
  }, []);

  const addLorry = useCallback((rawName: string): string | null => {
    const trimmed = rawName.trim();
    if (!trimmed) return null;
    const id = generateId('lorry');
    setState((prev) => {
      const exists = prev.savedLorries.some(
        (l) => l.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        savedLorries: [
          ...prev.savedLorries,
          { id, name: trimmed, createdAt: new Date().toISOString() },
        ],
      };
    });
    return id;
  }, []);

  const renameLorry = useCallback((id: string, rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      savedLorries: prev.savedLorries.map((l) =>
        l.id === id ? { ...l, name: trimmed } : l
      ),
      accountEntries: prev.accountEntries.map((e) =>
        e.lorryId === id ? { ...e, lorryName: trimmed } : e
      ),
    }));
  }, []);

  const deleteLorry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedLorries: prev.savedLorries.filter((l) => l.id !== id),
    }));
  }, []);

  const addAccountEntry = useCallback(
    (entry: Omit<AccountEntry, 'id' | 'createdAt'>) => {
      setState((prev) => ({
        ...prev,
        accountEntries: [
          {
            ...entry,
            amount: round2(entry.amount),
            id: generateId('acc'),
            createdAt: new Date().toISOString(),
          },
          ...prev.accountEntries,
        ],
      }));
    },
    []
  );

  const updateAccountEntry = useCallback(
    (id: string, entry: Omit<AccountEntry, 'id' | 'createdAt'>) => {
      setState((prev) => ({
        ...prev,
        accountEntries: prev.accountEntries.map((item) =>
          item.id === id ? { ...item, ...entry, amount: round2(entry.amount) } : item
        ),
      }));
    },
    []
  );

  const deleteAccountEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      accountEntries: prev.accountEntries.filter((item) => item.id !== id),
    }));
  }, []);

  const addOilName = useCallback((rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    setState((prev) => {
      const exists = prev.savedOilNames.some(
        (n) => n.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        savedOilNames: [...prev.savedOilNames, trimmed],
      };
    });
  }, []);

  const deleteOilName = useCallback((name: string) => {
    setState((prev) => ({
      ...prev,
      savedOilNames: prev.savedOilNames.filter(
        (n) => n.toLowerCase() !== name.trim().toLowerCase()
      ),
    }));
  }, []);

  const addOilSale = useCallback(
    (entry: Omit<OilSaleEntry, 'id' | 'createdAt' | 'totalAmount'>) => {
      const trimmedName = entry.oilName.trim();
      const addedAmount = round2(entry.bottles * entry.pricePerBottle);
      setState((prev) => {
        const existingIdx = prev.oilSales.findIndex(
          (item) => item.oilName.trim().toLowerCase() === trimmedName.toLowerCase()
        );
        if (existingIdx !== -1) {
          return {
            ...prev,
            oilSales: prev.oilSales.map((item, idx) => {
              if (idx !== existingIdx) return item;
              const mergedBottles = round2(item.bottles + entry.bottles);
              const mergedTotal = round2(item.totalAmount + addedAmount);
              const mergedPrice =
                mergedBottles > 0 ? round2(mergedTotal / mergedBottles) : entry.pricePerBottle;
              return {
                ...item,
                bottles: mergedBottles,
                pricePerBottle: mergedPrice,
                totalAmount: mergedTotal,
              };
            }),
          };
        }
        return {
          ...prev,
          oilSales: [
            {
              ...entry,
              oilName: trimmedName,
              totalAmount: addedAmount,
              id: generateId('oil'),
              createdAt: new Date().toISOString(),
            },
            ...prev.oilSales,
          ],
        };
      });
    },
    []
  );

  const updateOilSale = useCallback(
    (id: string, entry: Omit<OilSaleEntry, 'id' | 'createdAt' | 'totalAmount'>) => {
      const totalAmount = round2(entry.bottles * entry.pricePerBottle);
      setState((prev) => ({
        ...prev,
        oilSales: prev.oilSales.map((item) =>
          item.id === id ? { ...item, ...entry, totalAmount } : item
        ),
      }));
    },
    []
  );

  const deleteOilSale = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      oilSales: prev.oilSales.filter((item) => item.id !== id),
    }));
  }, []);

  const updateDutyOil = useCallback((field: keyof DutyOilReading, value: string) => {
    setState((prev) => ({
      ...prev,
      dutyOil: { ...prev.dutyOil, [field]: value },
    }));
  }, []);

  const addWaterSale = useCallback(
    (entry: Omit<DistilledWaterEntry, 'id' | 'createdAt' | 'totalAmount'>) => {
      const totalAmount = round2(entry.bottles * entry.pricePerBottle);
      setState((prev) => ({
        ...prev,
        waterSales: [
          {
            ...entry,
            totalAmount,
            id: generateId('water'),
            createdAt: new Date().toISOString(),
          },
          ...prev.waterSales,
        ],
      }));
    },
    []
  );

  const updateWaterSale = useCallback(
    (id: string, entry: Omit<DistilledWaterEntry, 'id' | 'createdAt' | 'totalAmount'>) => {
      const totalAmount = round2(entry.bottles * entry.pricePerBottle);
      setState((prev) => ({
        ...prev,
        waterSales: prev.waterSales.map((item) =>
          item.id === id ? { ...item, ...entry, totalAmount } : item
        ),
      }));
    },
    []
  );

  const deleteWaterSale = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      waterSales: prev.waterSales.filter((item) => item.id !== id),
    }));
  }, []);

  const addRecipient = useCallback((rawName: string): string | null => {
    const trimmed = rawName.trim();
    if (!trimmed) return null;
    const id = generateId('rcpt');
    setState((prev) => {
      const exists = prev.savedRecipients.some(
        (r) => r.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        savedRecipients: [
          ...prev.savedRecipients,
          { id, name: trimmed, createdAt: new Date().toISOString() },
        ],
      };
    });
    return id;
  }, []);

  const renameRecipient = useCallback((id: string, rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      savedRecipients: prev.savedRecipients.map((r) =>
        r.id === id ? { ...r, name: trimmed } : r
      ),
      dutyPayments: prev.dutyPayments.map((p) =>
        p.recipientId === id ? { ...p, recipientName: trimmed } : p
      ),
    }));
  }, []);

  const deleteRecipient = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedRecipients: prev.savedRecipients.filter((r) => r.id !== id),
    }));
  }, []);

  const addDutyPayment = useCallback(
    (entry: Omit<DutyPaymentEntry, 'id' | 'createdAt'>) => {
      setState((prev) => ({
        ...prev,
        dutyPayments: [
          {
            ...entry,
            amount: round2(entry.amount),
            id: generateId('pay'),
            createdAt: new Date().toISOString(),
          },
          ...prev.dutyPayments,
        ],
      }));
    },
    []
  );

  const updateDutyPayment = useCallback(
    (id: string, entry: Omit<DutyPaymentEntry, 'id' | 'createdAt'>) => {
      setState((prev) => ({
        ...prev,
        dutyPayments: prev.dutyPayments.map((item) =>
          item.id === id ? { ...item, ...entry, amount: round2(entry.amount) } : item
        ),
      }));
    },
    []
  );

  const deleteDutyPayment = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      dutyPayments: prev.dutyPayments.filter((item) => item.id !== id),
    }));
  }, []);

  const updatePaytm = useCallback((field: keyof PaytmCalculation, value: string) => {
    setState((prev) => ({
      ...prev,
      paytm: { ...prev.paytm, [field]: value },
    }));
  }, []);

  const addOutstanding = useCallback((amount: number) => {
    setState((prev) => ({
      ...prev,
      outstandingEntries: [
        {
          id: generateId('out'),
          amount: round2(amount),
          createdAt: new Date().toISOString(),
        },
        ...prev.outstandingEntries,
      ],
    }));
  }, []);

  const updateOutstanding = useCallback((id: string, amount: number) => {
    setState((prev) => ({
      ...prev,
      outstandingEntries: prev.outstandingEntries.map((item) =>
        item.id === id ? { ...item, amount: round2(amount) } : item
      ),
    }));
  }, []);

  const deleteOutstanding = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      outstandingEntries: prev.outstandingEntries.filter((item) => item.id !== id),
    }));
  }, []);

  const addExpenseCategory = useCallback((rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    setState((prev) => {
      const exists = prev.savedExpenseCategories.some(
        (c) => c.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        savedExpenseCategories: [...prev.savedExpenseCategories, trimmed],
      };
    });
  }, []);

  const deleteExpenseCategory = useCallback((name: string) => {
    setState((prev) => ({
      ...prev,
      savedExpenseCategories: prev.savedExpenseCategories.filter(
        (c) => c.toLowerCase() !== name.toLowerCase()
      ),
    }));
  }, []);

  const addExpense = useCallback((category: string, amount: number) => {
    setState((prev) => ({
      ...prev,
      expenses: [
        {
          id: generateId('exp'),
          category: category.trim() || 'Tea / Food',
          amount: round2(amount),
          createdAt: new Date().toISOString(),
        },
        ...prev.expenses,
      ],
    }));
  }, []);

  const updateExpense = useCallback((id: string, category: string, amount: number) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((item) =>
        item.id === id
          ? { ...item, category: category.trim() || 'Tea / Food', amount: round2(amount) }
          : item
      ),
    }));
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((item) => item.id !== id),
    }));
  }, []);

  const updateDenomination = useCallback((field: keyof Denominations, value: string) => {
    setState((prev) => ({
      ...prev,
      denominations: { ...prev.denominations, [field]: value },
    }));
  }, []);

  const saveDenominations = useCallback((denominations: Denominations) => {
    setState((prev) => ({
      ...prev,
      denominations: { ...denominations },
      denominationsSavedAt: new Date().toISOString(),
    }));
  }, []);

  const deleteDenominations = useCallback(() => {
    setState((prev) => ({
      ...prev,
      denominations: { ...EMPTY_DENOMINATIONS },
      denominationsSavedAt: null,
    }));
  }, []);

  const clearDenominations = useCallback(() => {
    setState((prev) => ({
      ...prev,
      denominations: { ...EMPTY_DENOMINATIONS },
      denominationsSavedAt: null,
    }));
  }, []);

  const completeShift = useCallback((): CompletedShiftRecord => {
    const { nextState, record } = completeShiftInState(state);
    setState(nextState);
    return record;
  }, [state]);

  const updateHistoryRecord = useCallback((record: CompletedShiftRecord) => {
    const recalculated = recalculateArchivedShift(record);
    setState((prev) => ({
      ...prev,
      shiftHistory: prev.shiftHistory.map((item) =>
        item.id === recalculated.id ? recalculated : item
      ),
    }));
  }, []);

  const deleteHistoryRecord = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      shiftHistory: prev.shiftHistory.filter((item) => item.id !== id),
    }));
  }, []);

  const value: FuelHubContextValue = {
    state,
    summary,
    resolvedTheme,
    setLanguage,
    setDisplayMode,
    startShift,
    updatePumpReading,
    togglePumpTesting,
    applyPriceToFuelType,
    updateFuelPrices,
    updatePumpCounts,
    addLorry,
    renameLorry,
    deleteLorry,
    addAccountEntry,
    updateAccountEntry,
    deleteAccountEntry,
    addOilName,
    deleteOilName,
    addOilSale,
    updateOilSale,
    deleteOilSale,
    updateDutyOil,
    addWaterSale,
    updateWaterSale,
    deleteWaterSale,
    addRecipient,
    renameRecipient,
    deleteRecipient,
    addDutyPayment,
    updateDutyPayment,
    deleteDutyPayment,
    updatePaytm,
    addOutstanding,
    updateOutstanding,
    deleteOutstanding,
    addExpenseCategory,
    deleteExpenseCategory,
    addExpense,
    updateExpense,
    deleteExpense,
    updateDenomination,
    saveDenominations,
    deleteDenominations,
    clearDenominations,
    completeShift,
    updateHistoryRecord,
    deleteHistoryRecord,
  };

  return <FuelHubContext.Provider value={value}>{children}</FuelHubContext.Provider>;
};

export function useFuelHub(): FuelHubContextValue {
  const ctx = useContext(FuelHubContext);
  if (!ctx) {
    throw new Error('useFuelHub must be used within a FuelHubProvider');
  }
  return ctx;
}
