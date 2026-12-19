import type {
  AppState,
  CompletedShiftRecord,
  Denominations,
  DutyOilReading,
  FuelPrices,
  FuelType,
  PaytmCalculation,
  PumpCounts,
  PumpReading,
  ShiftSummarySnapshot,
} from '../types/fuelHub';

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function toNum(value: string | number | undefined | null): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  const parsed = parseFloat(String(value).trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

export function toNonNegInt(value: string): number {
  if (!value) return 0;
  const parsed = parseInt(value.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

export function formatCurrency(amount: number): string {
  const safe = round2(amount);
  const absFormatted = Math.abs(safe).toLocaleString('en-IN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export function formatCurrency2(amount: number): string {
  const safe = round2(amount);
  const absFormatted = Math.abs(safe).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export function formatLitres(litres: number): string {
  const safe = round2(litres);
  return `${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} L`;
}

export function formatLitres2(litres: number): string {
  const safe = round2(litres);
  return `${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} L`;
}

export interface MeterCalcResult {
  rawLitres: number;
  litresSold: number;
  totalAmount: number;
  hasInvalidMeter: boolean;
  isComplete: boolean;
}

export function calculateMeterSale(
  openingStr: string,
  closingStr: string,
  priceStr: string,
  testingDeduction = false
): MeterCalcResult {
  const hasOpening = openingStr.trim() !== '';
  const hasClosing = closingStr.trim() !== '';
  const opening = toNum(openingStr);
  const closing = toNum(closingStr);
  const price = Math.max(0, toNum(priceStr));

  if (!hasOpening || !hasClosing) {
    return {
      rawLitres: 0,
      litresSold: 0,
      totalAmount: 0,
      hasInvalidMeter: false,
      isComplete: false,
    };
  }

  if (closing < opening) {
    return {
      rawLitres: 0,
      litresSold: 0,
      totalAmount: 0,
      hasInvalidMeter: true,
      isComplete: false,
    };
  }

  const rawLitres = round2(closing - opening);
  const litresSold = testingDeduction ? round2(Math.max(0, rawLitres - 5)) : rawLitres;
  const totalAmount = round2(litresSold * price);

  return {
    rawLitres,
    litresSold,
    totalAmount,
    hasInvalidMeter: false,
    isComplete: true,
  };
}

export function calculateDutyOil(dutyOil: DutyOilReading): MeterCalcResult {
  return calculateMeterSale(
    dutyOil.openingReading,
    dutyOil.closingReading,
    dutyOil.pricePerLitre
  );
}

export function calculatePaytm(paytm: PaytmCalculation): {
  nightPaytm: number;
  yesterdayPaytm: number;
  normalPaytm: number;
  extraPaytm: number;
  todayPaytm: number;
} {
  const nightPaytm = toNum(paytm.nightPaytm);
  const yesterdayPaytm = toNum(paytm.yesterdayPaytm);
  const extraPaytm = toNum(paytm.extraPaytm);
  const normalPaytm = round2(nightPaytm - yesterdayPaytm);
  const todayPaytm = round2(normalPaytm + extraPaytm);

  return {
    nightPaytm,
    yesterdayPaytm,
    normalPaytm,
    extraPaytm,
    todayPaytm,
  };
}

export function calculateDenominationsTotal(denominations: Denominations): number {
  const total =
    toNonNegInt(denominations.n500) * 500 +
    toNonNegInt(denominations.n200) * 200 +
    toNonNegInt(denominations.n100) * 100 +
    toNonNegInt(denominations.n50) * 50 +
    toNonNegInt(denominations.n20) * 20 +
    toNonNegInt(denominations.n10) * 10 +
    Math.max(0, toNum(denominations.coins));
  return round2(total);
}

export function summarizeFuelType(
  pumps: PumpReading[],
  fuelType: FuelType
): { litres: number; amount: number } {
  return pumps
    .filter((p) => p.fuelType === fuelType)
    .reduce(
      (acc, pump) => {
        const calc = calculateMeterSale(
          pump.openingMeter,
          pump.closingMeter,
          pump.pricePerLitre,
          Boolean(pump.testingDeduction)
        );
        return {
          litres: round2(acc.litres + calc.litresSold),
          amount: round2(acc.amount + calc.totalAmount),
        };
      },
      { litres: 0, amount: 0 }
    );
}

export function calculateShiftSummaryFromData(data: {
  pumps: PumpReading[];
  accountEntries: AppState['accountEntries'];
  oilSales: AppState['oilSales'];
  dutyOil: DutyOilReading;
  waterSales: AppState['waterSales'];
  dutyPayments: AppState['dutyPayments'];
  paytm: PaytmCalculation;
  outstandingEntries: AppState['outstandingEntries'];
  expenses: AppState['expenses'];
  denominations: Denominations;
}): ShiftSummarySnapshot {
  const petrol = summarizeFuelType(data.pumps, 'petrol');
  const diesel = summarizeFuelType(data.pumps, 'diesel');
  const powerPetrol = summarizeFuelType(data.pumps, 'powerPetrol');

  const totalFuelSales = round2(petrol.amount + diesel.amount + powerPetrol.amount);

  const totalOilSales = round2(
    data.oilSales.reduce((sum, entry) => sum + entry.totalAmount, 0)
  );

  const dutyOilCalc = calculateDutyOil(data.dutyOil);
  const dutyOilLitres = dutyOilCalc.litresSold;
  const dutyOilSales = dutyOilCalc.totalAmount;

  const totalWaterSales = round2(
    data.waterSales.reduce((sum, entry) => sum + entry.totalAmount, 0)
  );

  // 1. Total Gross Sales = Total Fuel Sales + Oil Sales + Duty Oil Sales + Distilled Water Sales
  const totalGrossSales = round2(
    totalFuelSales + totalOilSales + dutyOilSales + totalWaterSales
  );

  // 2. Deductions
  const totalAccountCredit = round2(
    data.accountEntries.reduce((sum, entry) => sum + entry.amount, 0)
  );
  const paytmCalc = calculatePaytm(data.paytm);
  const normalPaytm = paytmCalc.normalPaytm;
  const todayPaytm = paytmCalc.todayPaytm;

  const totalExpenses = round2(
    data.expenses.reduce((sum, entry) => sum + entry.amount, 0)
  );

  const totalDutyPayments = round2(
    data.dutyPayments.reduce((sum, entry) => sum + entry.amount, 0)
  );

  // 3. Net Sales = Total Gross Sales - (Account Credit + Today Paytm + Expenses + Duty Payments)
  const totalDeductions = round2(
    totalAccountCredit + todayPaytm + totalExpenses + totalDutyPayments
  );
  const netSales = round2(totalGrossSales - totalDeductions);

  // 4. Less: Total Outstanding
  const totalOutstanding = round2(
    data.outstandingEntries.reduce((sum, entry) => sum + entry.amount, 0)
  );

  // 5. FINAL NET SALES (Expected Cash) = Net Sales - Total Outstanding
  const finalNetSales = round2(netSales - totalOutstanding);

  const totalCashInHand = calculateDenominationsTotal(data.denominations);
  const difference = round2(totalCashInHand - finalNetSales);

  return {
    petrolLitres: petrol.litres,
    petrolAmount: petrol.amount,
    dieselLitres: diesel.litres,
    dieselAmount: diesel.amount,
    powerPetrolLitres: powerPetrol.litres,
    powerPetrolAmount: powerPetrol.amount,
    totalFuelSales,
    totalOilSales,
    dutyOilLitres,
    dutyOilSales,
    totalWaterSales,
    totalGrossSales,
    totalAccountCredit,
    normalPaytm,
    todayPaytm,
    totalExpenses,
    totalDutyPayments,
    netSales,
    totalOutstanding,
    finalNetSales,
    totalCashInHand,
    difference,
  };
}

export function calculateShiftSummary(state: AppState): ShiftSummarySnapshot {
  return calculateShiftSummaryFromData(state);
}

export function recalculateArchivedShift(
  record: CompletedShiftRecord
): CompletedShiftRecord {
  return {
    ...record,
    summary: calculateShiftSummaryFromData(record),
  };
}

export function reconcilePumpsWithCounts(
  existingPumps: PumpReading[],
  counts: PumpCounts,
  fuelPrices?: FuelPrices
): PumpReading[] {
  const existingMap = new Map<string, PumpReading>();
  for (const p of existingPumps) {
    existingMap.set(p.id, p);
  }

  const fuelOrder: FuelType[] = ['petrol', 'diesel', 'powerPetrol'];
  const result: PumpReading[] = [];

  for (const fuelType of fuelOrder) {
    const count = Math.max(0, Math.min(20, Math.floor(counts[fuelType] || 0)));
    const defaultPrice = fuelPrices?.[fuelType]?.trim() || '';
    for (let i = 1; i <= count; i++) {
      const id = `${fuelType}-${i}`;
      const existing = existingMap.get(id);
      result.push(
        existing
          ? {
              ...existing,
              fuelType,
              pumpNumber: i,
              pricePerLitre: defaultPrice !== '' ? defaultPrice : existing.pricePerLitre,
              testingDeduction: Boolean(existing.testingDeduction),
            }
          : {
              id,
              fuelType,
              pumpNumber: i,
              openingMeter: '',
              closingMeter: '',
              pricePerLitre: defaultPrice,
              testingDeduction: false,
            }
      );
    }
  }

  return result;
}
