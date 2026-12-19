import type {
  AccountEntry,
  ActiveTab,
  AppState,
  Denominations,
  DistilledWaterEntry,
  DutyOilReading,
  DutyPaymentEntry,
  OilSaleEntry,
  PaytmCalculation,
  PumpReading,
} from '../types/fuelHub';
import { formatCurrency2, round2, toNum } from './calculations';
import type { AppStrings } from './i18n';
import type { ParsedVoiceCommand } from './voiceParser';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isCommandReadyForAutoSave(cmd: ParsedVoiceCommand): boolean {
  switch (cmd.kind) {
    case 'pump':
      return Boolean(cmd.openingMeter || cmd.closingMeter || cmd.testingDeduction);
    case 'account':
      return cmd.litres > 0 || cmd.amount > 0;
    case 'oil':
    case 'water':
      return cmd.bottles > 0 && cmd.pricePerBottle > 0;
    case 'dutyOil':
      return Boolean(cmd.openingReading || cmd.closingReading || cmd.pricePerLitre);
    case 'paytm':
      return Boolean(cmd.nightPaytm || cmd.yesterdayPaytm || cmd.extraPaytm);
    case 'denomination':
      return Object.keys(cmd.updates).length > 0;
    case 'dutyPayment':
    case 'expense':
    case 'outstanding':
      return cmd.amount > 0;
    case 'action':
    case 'navigate':
      return true;
    case 'unrecognized':
      return false;
  }
}

export interface VoiceMutationActions {
  updatePumpReading: (
    id: string,
    field: keyof Pick<PumpReading, 'openingMeter' | 'closingMeter' | 'pricePerLitre'>,
    value: string
  ) => void;
  togglePumpTesting: (id: string) => void;
  addAccountEntry: (entry: Omit<AccountEntry, 'id' | 'createdAt'>) => void;
  addOilSale: (entry: Omit<OilSaleEntry, 'id' | 'createdAt' | 'totalAmount'>) => void;
  updateDutyOil: (field: keyof DutyOilReading, value: string) => void;
  addWaterSale: (
    entry: Omit<DistilledWaterEntry, 'id' | 'createdAt' | 'totalAmount'>
  ) => void;
  addDutyPayment: (entry: Omit<DutyPaymentEntry, 'id' | 'createdAt'>) => void;
  updatePaytm: (field: keyof PaytmCalculation, value: string) => void;
  addOutstanding: (amount: number) => void;
  addExpense: (category: string, amount: number, description?: string) => void;
  saveDenominations: (denominations: Denominations) => void;
}

export type VoiceExecuteResult =
  | { ok: true; targetTab: ActiveTab; toastMessage: string }
  | { ok: false; errorMessage: string };

export function executeParsedVoiceCommand(
  entry: ParsedVoiceCommand,
  state: AppState,
  _t: AppStrings,
  actions: VoiceMutationActions
): VoiceExecuteResult {
  if (entry.kind === 'pump') {
    const pump = state.pumps.find((p) => p.id === entry.pumpId);
    if (!pump) {
      return { ok: false, errorMessage: 'பம்ப் கிடைக்கவில்லை.' };
    }
    if (entry.openingMeter !== undefined) {
      actions.updatePumpReading(pump.id, 'openingMeter', entry.openingMeter);
    }
    if (entry.closingMeter !== undefined) {
      actions.updatePumpReading(pump.id, 'closingMeter', entry.closingMeter);
    }
    if (entry.testingDeduction && !pump.testingDeduction) {
      actions.togglePumpTesting(pump.id);
    }
    const fuelName =
      pump.fuelType === 'petrol'
        ? 'Petrol'
        : pump.fuelType === 'diesel'
        ? 'Diesel'
        : 'Power Petrol';
    let toastMessage = `Saved: ${fuelName} Pump ${pump.pumpNumber}`;
    if (entry.openingMeter !== undefined && entry.closingMeter === undefined && !entry.testingDeduction) {
      toastMessage = `Saved: ${fuelName} Pump ${pump.pumpNumber} Opening - ${entry.openingMeter}`;
    } else if (entry.closingMeter !== undefined && entry.openingMeter === undefined && !entry.testingDeduction) {
      toastMessage = `Saved: ${fuelName} Pump ${pump.pumpNumber} Closing - ${entry.closingMeter}`;
    } else {
      const parts: string[] = [];
      if (entry.openingMeter !== undefined) parts.push(`Opening - ${entry.openingMeter}`);
      if (entry.closingMeter !== undefined) parts.push(`Closing - ${entry.closingMeter}`);
      if (entry.testingDeduction) parts.push('-5 L Test');
      if (parts.length > 0) {
        toastMessage = `Saved: ${fuelName} Pump ${pump.pumpNumber} (${parts.join(', ')})`;
      }
    }
    return {
      ok: true,
      targetTab: 'home',
      toastMessage,
    };
  }

  if (entry.kind === 'account') {
    if (entry.litres <= 0 && entry.amount <= 0) {
      return {
        ok: false,
        errorMessage: 'லிட்டர் அல்லது தொகையைத் தெளிவாகக் கூறவும்.',
      };
    }
    const syncedRate = round2(toNum(state.fuelPrices[entry.fuelType]));
    const finalAmount =
      entry.amount > 0
        ? round2(entry.amount)
        : round2(entry.litres * syncedRate);

    if (finalAmount <= 0) {
      return {
        ok: false,
        errorMessage:
          'தொகை ₹0 ஆக உள்ளது. முதலில் எரிபொருள் விலையை அமைக்கவும்.',
      };
    }

    actions.addAccountEntry({
      lorryId: entry.lorryId,
      lorryName: entry.lorryName,
      vehicleNumber: '',
      fuelType: entry.fuelType,
      pumpLabel: entry.pumpLabel,
      litres: entry.litres > 0 ? String(entry.litres) : '',
      amount: finalAmount,
    });

    const detail =
      entry.litres > 0 ? `${entry.litres} L` : formatCurrency2(finalAmount);
    return {
      ok: true,
      targetTab: 'accounts',
      toastMessage: `Saved to Accounts: ${entry.lorryName} - ${detail}`,
    };
  }

  if (entry.kind === 'oil') {
    if (entry.bottles <= 0 || entry.pricePerBottle <= 0) {
      return {
        ok: false,
        errorMessage: 'பாட்டில் எண்ணிக்கை மற்றும் தொகையை உள்ளிடவும்.',
      };
    }
    actions.addOilSale({
      oilName: entry.oilName,
      bottles: entry.bottles,
      pricePerBottle: entry.pricePerBottle,
    });
    return {
      ok: true,
      targetTab: 'oil',
      toastMessage: `Saved to Oil: ${entry.oilName} (${entry.bottles}) - ${formatCurrency2(
        round2(entry.bottles * entry.pricePerBottle)
      )}`,
    };
  }

  if (entry.kind === 'dutyOil') {
    const parts: string[] = [];
    if (entry.openingReading !== undefined) {
      actions.updateDutyOil('openingReading', entry.openingReading);
      parts.push(`Opening ${entry.openingReading}`);
    }
    if (entry.closingReading !== undefined) {
      actions.updateDutyOil('closingReading', entry.closingReading);
      parts.push(`Closing ${entry.closingReading}`);
    }
    if (entry.pricePerLitre !== undefined) {
      actions.updateDutyOil('pricePerLitre', entry.pricePerLitre);
      parts.push(`Rate ₹${entry.pricePerLitre}`);
    }
    const detail = parts.length > 0 ? ` (${parts.join(', ')})` : '';
    return {
      ok: true,
      targetTab: 'oil',
      toastMessage: `Saved to Duty Oil${detail}`,
    };
  }

  if (entry.kind === 'water') {
    if (entry.bottles <= 0 || entry.pricePerBottle <= 0) {
      return {
        ok: false,
        errorMessage: 'பாட்டில் எண்ணிக்கை மற்றும் தொகையை உள்ளிடவும்.',
      };
    }
    actions.addWaterSale({
      bottles: entry.bottles,
      pricePerBottle: entry.pricePerBottle,
    });
    return {
      ok: true,
      targetTab: 'water',
      toastMessage: `Saved to Distilled Water: ${entry.bottles} - ${formatCurrency2(
        round2(entry.bottles * entry.pricePerBottle)
      )}`,
    };
  }

  if (entry.kind === 'dutyPayment') {
    if (entry.amount <= 0) {
      return { ok: false, errorMessage: 'தொகையைக் கூறவும்.' };
    }
    actions.addDutyPayment({
      recipientId: entry.recipientId,
      recipientName: entry.recipientName,
      amount: entry.amount,
    });
    return {
      ok: true,
      targetTab: 'dutyPayment',
      toastMessage: `Saved to Duty Payment: ${entry.recipientName} - ${formatCurrency2(
        entry.amount
      )}`,
    };
  }

  if (entry.kind === 'paytm') {
    if (entry.nightPaytm !== undefined) {
      actions.updatePaytm('nightPaytm', entry.nightPaytm);
    }
    if (entry.yesterdayPaytm !== undefined) {
      actions.updatePaytm('yesterdayPaytm', entry.yesterdayPaytm);
    }
    if (entry.extraPaytm !== undefined) {
      actions.updatePaytm('extraPaytm', entry.extraPaytm);
    }
    return {
      ok: true,
      targetTab: 'paytm',
      toastMessage: 'Saved to Paytm',
    };
  }

  if (entry.kind === 'outstanding') {
    if (entry.amount <= 0) {
      return { ok: false, errorMessage: 'தொகையைக் கூறவும்.' };
    }
    actions.addOutstanding(entry.amount);
    return {
      ok: true,
      targetTab: 'outstanding',
      toastMessage: `Saved to Outstanding: ${formatCurrency2(entry.amount)}`,
    };
  }

  if (entry.kind === 'expense') {
    if (entry.amount <= 0) {
      return { ok: false, errorMessage: 'தொகையைக் கூறவும்.' };
    }
    actions.addExpense(entry.category, entry.amount);
    return {
      ok: true,
      targetTab: 'expenses',
      toastMessage: `Saved to Expenses: ${entry.category} - ${formatCurrency2(
        entry.amount
      )}`,
    };
  }

  if (entry.kind === 'action' || entry.kind === 'navigate') {
    return {
      ok: true,
      targetTab: 'home',
      toastMessage: '',
    };
  }

  if (entry.kind === 'unrecognized') {
    return {
      ok: false,
      errorMessage: 'Name not recognized — please try again',
    };
  }

  const merged: Denominations = {
    ...state.denominations,
    ...entry.updates,
  };
  actions.saveDenominations(merged);
  return {
    ok: true,
    targetTab: 'denomination',
    toastMessage: 'Saved to Denomination',
  };
}
