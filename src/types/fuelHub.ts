export type FuelType = 'petrol' | 'diesel' | 'powerPetrol';

export type AppLanguage = 'en' | 'ta';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ActiveTab =
  | 'home'
  | 'fuelPrice'
  | 'accounts'
  | 'oil'
  | 'water'
  | 'dutyPayment'
  | 'paytm'
  | 'outstanding'
  | 'expenses'
  | 'denomination'
  | 'settle'
  | 'settings'
  | 'demo';

export interface PumpCounts {
  petrol: number;
  diesel: number;
  powerPetrol: number;
}

export interface FuelPrices {
  petrol: string;
  diesel: string;
  powerPetrol: string;
}

export interface PumpReading {
  id: string;
  fuelType: FuelType;
  pumpNumber: number;
  openingMeter: string;
  closingMeter: string;
  pricePerLitre: string;
  testingDeduction?: boolean;
}

export interface LorryAccountTemplate {
  id: string;
  name: string;
  createdAt: string;
}

export interface AccountEntry {
  id: string;
  lorryId: string;
  lorryName: string;
  vehicleNumber: string;
  fuelType: FuelType | 'other';
  pumpLabel: string;
  litres: string;
  amount: number;
  meterPhoto?: string;
  meterPhotos?: string[];
  createdAt: string;
}

export interface OilSaleEntry {
  id: string;
  oilName: string;
  bottles: number;
  pricePerBottle: number;
  totalAmount: number;
  createdAt: string;
}

export interface DutyOilReading {
  openingReading: string;
  closingReading: string;
  pricePerLitre: string;
}

export interface DistilledWaterEntry {
  id: string;
  bottles: number;
  pricePerBottle: number;
  totalAmount: number;
  createdAt: string;
}

export interface DutyPaymentRecipient {
  id: string;
  name: string;
  createdAt: string;
}

export interface DutyPaymentEntry {
  id: string;
  recipientId: string;
  recipientName: string;
  description?: string;
  amount: number;
  createdAt: string;
}

export interface PaytmCalculation {
  nightPaytm: string;
  yesterdayPaytm: string;
  extraPaytm: string;
}

export interface OutstandingEntry {
  id: string;
  amount: number;
  createdAt: string;
}

export interface ExpenseEntry {
  id: string;
  category: string;
  description?: string;
  amount: number;
  createdAt: string;
}

export interface Denominations {
  n500: string;
  n200: string;
  n100: string;
  n50: string;
  n20: string;
  n10: string;
  coins: string;
}

export interface ShiftSummarySnapshot {
  petrolLitres: number;
  petrolAmount: number;
  dieselLitres: number;
  dieselAmount: number;
  powerPetrolLitres: number;
  powerPetrolAmount: number;
  totalFuelSales: number;
  totalOilSales: number;
  dutyOilLitres: number;
  dutyOilSales: number;
  totalWaterSales: number;
  totalGrossSales: number;
  totalAccountCredit: number;
  normalPaytm: number;
  todayPaytm: number;
  totalExpenses: number;
  totalDutyPayments: number;
  netSales: number;
  totalOutstanding: number;
  finalNetSales: number;
  totalCashInHand: number;
  difference: number;
}

export interface CompletedShiftRecord {
  id: string;
  shiftStartedAt: string;
  completedAt: string;
  pumpCounts: PumpCounts;
  pumps: PumpReading[];
  accountEntries: AccountEntry[];
  oilSales: OilSaleEntry[];
  dutyOil: DutyOilReading;
  waterSales: DistilledWaterEntry[];
  dutyPayments: DutyPaymentEntry[];
  paytm: PaytmCalculation;
  outstandingEntries: OutstandingEntry[];
  expenses: ExpenseEntry[];
  denominations: Denominations;
  summary: ShiftSummarySnapshot;
}

export interface AppState {
  isShiftActive: boolean;
  shiftStartedAt: string | null;
  language: AppLanguage;
  pumpCounts: PumpCounts;
  fuelPrices: FuelPrices;
  pumps: PumpReading[];
  savedLorries: LorryAccountTemplate[];
  accountEntries: AccountEntry[];
  savedOilNames: string[];
  oilSales: OilSaleEntry[];
  dutyOil: DutyOilReading;
  waterSales: DistilledWaterEntry[];
  savedRecipients: DutyPaymentRecipient[];
  dutyPayments: DutyPaymentEntry[];
  paytm: PaytmCalculation;
  outstandingEntries: OutstandingEntry[];
  savedExpenseCategories: string[];
  expenses: ExpenseEntry[];
  denominations: Denominations;
  denominationsSavedAt: string | null;
  shiftHistory: CompletedShiftRecord[];
}
