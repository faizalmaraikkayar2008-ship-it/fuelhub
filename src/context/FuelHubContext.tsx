import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AccountEntry,
  AppLanguage,
  AppState,
  CompletedShiftRecord,
  Denominations,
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
  ThemeMode,
} from '../types/fuelHub';
import {
  calculateShiftSummary,
  formatCurrency2,
  recalculateArchivedShift,
  reconcilePumpsWithCounts,
  round2,
} from '../utils/calculations';
import {
  EMPTY_DENOMINATIONS,
  completeShiftInState,
  generateId,
  loadAppState,
  loadThemeMode,
  saveAppState,
  savePermanentFuelPrices,
  saveShiftActiveFlag,
  saveThemeMode,
} from '../utils/storage';

const UNDO_WINDOW_MS = 5000;

interface InternalUndoRecord {
  id: string;
  label: string;
  expiresAt: number;
  restore: (prev: AppState) => AppState;
}

export interface ActiveUndoNotice {
  id: string;
  label: string;
  expiresAt: number;
}

interface FuelHubContextValue {
  state: AppState;
  summary: ShiftSummarySnapshot;
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => void;
  setLanguage: (language: AppLanguage) => void;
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
  addExpense: (category: string, amount: number, description?: string) => void;
  updateExpense: (
    id: string,
    category: string,
    amount: number,
    description?: string
  ) => void;
  deleteExpense: (id: string) => void;
  updateDenomination: (field: keyof Denominations, value: string) => void;
  saveDenominations: (denominations: Denominations) => void;
  deleteDenominations: () => void;
  clearDenominations: () => void;
  completeShift: () => CompletedShiftRecord;
  updateHistoryRecord: (record: CompletedShiftRecord) => void;
  deleteHistoryRecord: (id: string) => void;
  activeUndo: ActiveUndoNotice | null;
  undoLastDelete: () => void;
  dismissUndo: (id?: string) => void;
}

const FuelHubContext = createContext<FuelHubContextValue | null>(null);

export const FuelHubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const stateRef = useRef<AppState>(state);
  stateRef.current = state;

  const [undoQueue, setUndoQueue] = useState<InternalUndoRecord[]>([]);

  const pushUndo = useCallback(
    (label: string, restore: (prev: AppState) => AppState) => {
      const now = Date.now();
      const record: InternalUndoRecord = {
        id: generateId('undo'),
        label,
        expiresAt: now + UNDO_WINDOW_MS,
        restore,
      };
      setUndoQueue((prev) => [...prev.filter((item) => item.expiresAt > now), record]);
    },
    []
  );

  // Auto-expire 5s undo items when any pending undo toast exists
  useEffect(() => {
    if (undoQueue.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setUndoQueue((prev) => {
        const filtered = prev.filter((item) => item.expiresAt > now);
        return filtered.length === prev.length ? prev : filtered;
      });
    }, 200);
    return () => window.clearInterval(timer);
  }, [undoQueue.length]);

  const activeUndo = useMemo<ActiveUndoNotice | null>(() => {
    if (undoQueue.length === 0) return null;
    const latest = undoQueue[undoQueue.length - 1];
    return {
      id: latest.id,
      label: latest.label,
      expiresAt: latest.expiresAt,
    };
  }, [undoQueue]);

  const undoLastDelete = useCallback(() => {
    const now = Date.now();
    const valid = undoQueue.filter((item) => item.expiresAt > now);
    const target = valid[valid.length - 1];
    if (!target) {
      setUndoQueue([]);
      return;
    }
    setState((prev) => target.restore(prev));
    setUndoQueue(valid.slice(0, -1));
  }, [undoQueue]);

  const dismissUndo = useCallback((id?: string) => {
    if (!id) {
      setUndoQueue((prev) => prev.slice(0, -1));
      return;
    }
    setUndoQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => loadThemeMode());
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    setSystemPrefersDark(mq.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    themeMode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : themeMode;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const isDark = resolvedTheme === 'dark';
      document.documentElement.setAttribute('data-theme', resolvedTheme);
      document.documentElement.classList.toggle('dark', isDark);
      document.body.classList.toggle('dark', isDark);
    }
  }, [resolvedTheme]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    saveThemeMode(mode);
    setThemeModeState(mode);
  }, []);

  const setLanguage = useCallback((language: AppLanguage) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const summary = useMemo(() => calculateShiftSummary(state), [state]);

  const startShift = useCallback(() => {
    saveShiftActiveFlag(true);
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
    savePermanentFuelPrices(cleaned);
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
      petrol: Math.max(1, Math.min(8, Math.floor(counts.petrol))),
      diesel: Math.max(1, Math.min(8, Math.floor(counts.diesel))),
      powerPetrol: Math.max(0, Math.min(4, Math.floor(counts.powerPetrol))),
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

  const deleteLorry = useCallback(
    (id: string) => {
      const curr = stateRef.current;
      const idx = curr.savedLorries.findIndex((l) => l.id === id);
      if (idx === -1) return;
      const deleted = curr.savedLorries[idx];

      setState((prev) => ({
        ...prev,
        savedLorries: prev.savedLorries.filter((l) => l.id !== id),
      }));

      pushUndo(deleted.name, (prev) => {
        if (prev.savedLorries.some((l) => l.id === deleted.id)) return prev;
        const copy = [...prev.savedLorries];
        copy.splice(Math.min(idx, copy.length), 0, deleted);
        return { ...prev, savedLorries: copy };
      });
    },
    [pushUndo]
  );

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

  const deleteAccountEntry = useCallback(
    (id: string) => {
      const curr = stateRef.current;
      const idx = curr.accountEntries.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const deleted = curr.accountEntries[idx];

      setState((prev) => ({
        ...prev,
        accountEntries: prev.accountEntries.filter((item) => item.id !== id),
      }));

      pushUndo(`${deleted.lorryName} (${formatCurrency2(deleted.amount)})`, (prev) => {
        if (prev.accountEntries.some((item) => item.id === deleted.id)) return prev;
        const copy = [...prev.accountEntries];
        copy.splice(Math.min(idx, copy.length), 0, deleted);
        return { ...prev, accountEntries: copy };
      });
    },
    [pushUndo]
  );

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

  const deleteOilName = useCallback(
    (name: string) => {
      const curr = stateRef.current;
      const idx = curr.savedOilNames.findIndex(
        (n) => n.toLowerCase() === name.trim().toLowerCase()
      );
      if (idx === -1) return;
      const deleted = curr.savedOilNames[idx];

      setState((prev) => ({
        ...prev,
        savedOilNames: prev.savedOilNames.filter(
          (n) => n.toLowerCase() !== name.trim().toLowerCase()
        ),
      }));

      pushUndo(deleted, (prev) => {
        if (
          prev.savedOilNames.some(
            (n) => n.toLowerCase() === deleted.toLowerCase()
          )
        ) {
          return prev;
        }
        const copy = [...prev.savedOilNames];
        copy.splice(Math.min(idx, copy.length), 0, deleted);
        return { ...prev, savedOilNames: copy };
      });
    },
    [pushUndo]
  );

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

  const deleteOilSale = useCallback(
    (id: string) => {
      const curr = stateRef.current;
      const idx = curr.oilSales.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const deleted = curr.oilSales[idx];

      setState((prev) => ({
        ...prev,
        oilSales: prev.oilSales.filter((item) => item.id !== id),
      }));

      pushUndo(`${deleted.oilName} (${formatCurrency2(deleted.totalAmount)})`, (prev) => {
        if (prev.oilSales.some((item) => item.id === deleted.id)) return prev;
        const copy = [...prev.oilSales];
        copy.splice(Math.min(idx, copy.length), 0, deleted);
        return { ...prev, oilSales: copy };
      });
    },
    [pushUndo]
  );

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

  const deleteWaterSale = useCallback(
    (id: string) => {
      const curr = stateRef.current;
      const idx = curr.waterSales.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const deleted = curr.waterSales[idx];

      setState((prev) => ({
        ...prev,
        waterSales: prev.waterSales.filter((item) => item.id !== id),
      }));

      pushUndo(
        `${deleted.bottles} × ${formatCurrency2(deleted.pricePerBottle)}`,
        (prev) => {
          if (prev.waterSales.some((item) => item.id === deleted.id)) return prev;
          const copy = [...prev.waterSales];
          copy.splice(Math.min(idx, copy.length), 0, deleted);
          return { ...prev, waterSales: copy };
        }
      );
    },
    [pushUndo]
  );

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

  const deleteRecipient = useCallback(
    (id: string) => {
      const curr = stateRef.current;
      const idx = curr.savedRecipients.findIndex((r) => r.id === id);
      if (idx === -1) return;
      const deleted = curr.savedRecipients[idx];

      setState((prev) => ({
        ...prev,
        savedRecipients: prev.savedRecipients.filter((r) => r.id !== id),
      }));

      pushUndo(deleted.name, (prev) => {
        if (prev.savedRecipients.some((r) => r.id === deleted.id)) return prev;
        const copy = [...prev.savedRecipients];
        copy.splice(Math.min(idx, copy.length), 0, deleted);
        return { ...prev, savedRecipients: copy };
      });
    },
    [pushUndo]
  );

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

  const deleteDutyPayment = useCallback(
    (id: string) => {
      const curr = stateRef.current;
      const idx = curr.dutyPayments.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const deleted = curr.dutyPayments[idx];

      setState((prev) => ({
        ...prev,
        dutyPayments: prev.dutyPayments.filter((item) => item.id !== id),
      }));

      pushUndo(
        `${deleted.recipientName} (${formatCurrency2(deleted.amount)})`,
        (prev) => {
          if (prev.dutyPayments.some((item) => item.id === deleted.id)) return prev;
          const copy = [...prev.dutyPayments];
          copy.splice(Math.min(idx, copy.length), 0, deleted);
          return { ...prev, dutyPayments: copy };
        }
      );
    },
    [pushUndo]
  );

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

  const deleteOutstanding = useCallback(
    (id: string) => {
      const curr = stateRef.current;
      const idx = curr.outstandingEntries.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const deleted = curr.outstandingEntries[idx];

      setState((prev) => ({
        ...prev,
        outstandingEntries: prev.outstandingEntries.filter((item) => item.id !== id),
      }));

      pushUndo(formatCurrency2(deleted.amount), (prev) => {
        if (prev.outstandingEntries.some((item) => item.id === deleted.id)) return prev;
        const copy = [...prev.outstandingEntries];
        copy.splice(Math.min(idx, copy.length), 0, deleted);
        return { ...prev, outstandingEntries: copy };
      });
    },
    [pushUndo]
  );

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

  const deleteExpenseCategory = useCallback(
    (name: string) => {
      const curr = stateRef.current;
      const idx = curr.savedExpenseCategories.findIndex(
        (c) => c.toLowerCase() === name.toLowerCase()
      );
      if (idx === -1) return;
      const deleted = curr.savedExpenseCategories[idx];

      setState((prev) => ({
        ...prev,
        savedExpenseCategories: prev.savedExpenseCategories.filter(
          (c) => c.toLowerCase() !== name.toLowerCase()
        ),
      }));

      pushUndo(deleted, (prev) => {
        if (
          prev.savedExpenseCategories.some(
            (c) => c.toLowerCase() === deleted.toLowerCase()
          )
        ) {
          return prev;
        }
        const copy = [...prev.savedExpenseCategories];
        copy.splice(Math.min(idx, copy.length), 0, deleted);
        return { ...prev, savedExpenseCategories: copy };
      });
    },
    [pushUndo]
  );

  const addExpense = useCallback(
    (category: string, amount: number, description?: string) => {
      const trimmedDesc = description?.trim() || '';
      setState((prev) => ({
        ...prev,
        expenses: [
          {
            id: generateId('exp'),
            category: category.trim() || 'Tea / Food',
            ...(trimmedDesc ? { description: trimmedDesc } : {}),
            amount: round2(amount),
            createdAt: new Date().toISOString(),
          },
          ...prev.expenses,
        ],
      }));
    },
    []
  );

  const updateExpense = useCallback(
    (id: string, category: string, amount: number, description?: string) => {
      const trimmedDesc = description?.trim() || '';
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((item) =>
          item.id === id
            ? {
                ...item,
                category: category.trim() || 'Tea / Food',
                ...(trimmedDesc ? { description: trimmedDesc } : { description: undefined }),
                amount: round2(amount),
              }
            : item
        ),
      }));
    },
    []
  );

  const deleteExpense = useCallback(
    (id: string) => {
      const curr = stateRef.current;
      const idx = curr.expenses.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const deleted = curr.expenses[idx];

      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((item) => item.id !== id),
      }));

      pushUndo(`${deleted.category} (${formatCurrency2(deleted.amount)})`, (prev) => {
        if (prev.expenses.some((item) => item.id === deleted.id)) return prev;
        const copy = [...prev.expenses];
        copy.splice(Math.min(idx, copy.length), 0, deleted);
        return { ...prev, expenses: copy };
      });
    },
    [pushUndo]
  );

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
    const curr = stateRef.current;
    const hadValues =
      Boolean(curr.denominationsSavedAt) ||
      Object.values(curr.denominations).some((v) => String(v).trim() !== '');
    const snapshot = { ...curr.denominations };
    const savedAt = curr.denominationsSavedAt;

    setState((prev) => ({
      ...prev,
      denominations: { ...EMPTY_DENOMINATIONS },
      denominationsSavedAt: null,
    }));

    if (hadValues) {
      pushUndo('Cash Denomination', (prev) => ({
        ...prev,
        denominations: { ...snapshot },
        denominationsSavedAt: savedAt,
      }));
    }
  }, [pushUndo]);

  const clearDenominations = useCallback(() => {
    setState((prev) => ({
      ...prev,
      denominations: { ...EMPTY_DENOMINATIONS },
      denominationsSavedAt: null,
    }));
  }, []);

  const completeShift = useCallback((): CompletedShiftRecord => {
    const { nextState, record } = completeShiftInState(state);
    saveShiftActiveFlag(false);
    saveAppState(nextState);
    setState(nextState);
    setUndoQueue([]);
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

  const deleteHistoryRecord = useCallback(
    (id: string) => {
      const curr = stateRef.current;
      const idx = curr.shiftHistory.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const deleted = curr.shiftHistory[idx];

      setState((prev) => ({
        ...prev,
        shiftHistory: prev.shiftHistory.filter((item) => item.id !== id),
      }));

      const dateStr = new Date(deleted.completedAt).toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'short',
      });
      pushUndo(
        `${dateStr} (${formatCurrency2(deleted.summary.finalNetSales)})`,
        (prev) => {
          if (prev.shiftHistory.some((item) => item.id === deleted.id)) return prev;
          const copy = [...prev.shiftHistory];
          copy.splice(Math.min(idx, copy.length), 0, deleted);
          return { ...prev, shiftHistory: copy };
        }
      );
    },
    [pushUndo]
  );

  const value: FuelHubContextValue = {
    state,
    summary,
    themeMode,
    resolvedTheme,
    setThemeMode,
    setLanguage,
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
    activeUndo,
    undoLastDelete,
    dismissUndo,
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
