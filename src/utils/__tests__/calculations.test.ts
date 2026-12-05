import { describe, expect, it } from 'vitest';
import {
  calculateDenominationsTotal,
  calculateMeterSale,
  calculatePaytm,
  calculateShiftSummary,
  recalculateArchivedShift,
  reconcilePumpsWithCounts,
} from '../calculations';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_OIL_NAMES,
  completeShiftInState,
  createInitialState,
} from '../storage';

describe('Fuel Hub calculations & shift lifecycle', () => {
  it('calculates pump meter sales and flags invalid closing < opening', () => {
    const valid = calculateMeterSale('1000.5', '1250.75', '100');
    expect(valid.isComplete).toBe(true);
    expect(valid.hasInvalidMeter).toBe(false);
    expect(valid.litresSold).toBe(250.25);
    expect(valid.totalAmount).toBe(25025);

    const invalid = calculateMeterSale('500', '450', '100');
    expect(invalid.isComplete).toBe(false);
    expect(invalid.hasInvalidMeter).toBe(true);
    expect(invalid.litresSold).toBe(0);
    expect(invalid.totalAmount).toBe(0);

    const incomplete = calculateMeterSale('500', '', '100');
    expect(incomplete.isComplete).toBe(false);
    expect(incomplete.hasInvalidMeter).toBe(false);
  });

  it('calculates Night Paytm exactly per formula', () => {
    const res = calculatePaytm({
      nightPaytm: '5000',
      yesterdayPaytm: '3000',
      extraPaytm: '2000',
    });
    expect(res.normalPaytm).toBe(2000);
    expect(res.todayPaytm).toBe(4000);
  });

  it('calculates cash denominations accurately', () => {
    const total = calculateDenominationsTotal({
      n500: '10', // 5000
      n200: '5',  // 1000
      n100: '8',  // 800
      n50: '4',   // 200
      n20: '5',   // 100
      n10: '10',  // 100
      coins: '45', // 45
    });
    expect(total).toBe(7245);
  });

  it('calculates full shift settlement summary strictly following the 5-step formula', () => {
    const state = createInitialState();
    state.isShiftActive = true;

    // Petrol pump 1: 100L * 100 = 10,000
    state.pumps[0].openingMeter = '1000';
    state.pumps[0].closingMeter = '1100';
    state.pumps[0].pricePerLitre = '100';

    // Diesel pump 1: 200L * 90 = 18,000
    const diesel1 = state.pumps.find((p) => p.id === 'diesel-1')!;
    diesel1.openingMeter = '2000';
    diesel1.closingMeter = '2200';
    diesel1.pricePerLitre = '90';

    // Oil sales: 5 * 200 = 1,000
    state.oilSales.push({
      id: 'oil1',
      oilName: 'Servo 4T',
      bottles: 5,
      pricePerBottle: 200,
      totalAmount: 1000,
      createdAt: '2026-12-05T10:00:00Z',
    });

    // Duty oil: 10L * 150 = 1,500
    state.dutyOil = {
      openingReading: '100',
      closingReading: '110',
      pricePerLitre: '150',
    };

    // Water sales: 10 * 30 = 300
    state.waterSales.push({
      id: 'w1',
      bottles: 10,
      pricePerBottle: 30,
      totalAmount: 300,
      createdAt: '2026-12-05T10:00:00Z',
    });

    // Total Gross Sales = 28000 + 1000 + 1500 + 300 = 30800

    // Deductions:
    // Account credit = 5000 + 3000 = 8000
    state.accountEntries.push(
      {
        id: 'a1',
        lorryId: 'l1',
        lorryName: 'Blue Bird',
        vehicleNumber: 'TN01',
        fuelType: 'diesel',
        pumpLabel: 'Pump 1',
        litres: '50',
        amount: 5000,
        createdAt: '2026-12-05T10:00:00Z',
      },
      {
        id: 'a2',
        lorryId: 'l1',
        lorryName: 'Blue Bird',
        vehicleNumber: '',
        fuelType: 'diesel',
        pumpLabel: 'Pump 1',
        litres: '',
        amount: 3000,
        createdAt: '2026-12-05T10:05:00Z',
      }
    );

    // Today Paytm = (5000 - 3000) + 2000 = 4000
    state.paytm = {
      nightPaytm: '5000',
      yesterdayPaytm: '3000',
      extraPaytm: '2000',
    };

    // Expenses = 500
    state.expenses.push({
      id: 'e1',
      category: 'Tea/Food',
      amount: 500,
      createdAt: '2026-12-05T10:00:00Z',
    });

    // Duty Payments = 5000
    state.dutyPayments.push({
      id: 'dp1',
      recipientId: 'r1',
      recipientName: 'Owner GPay',
      amount: 5000,
      createdAt: '2026-12-05T10:00:00Z',
    });

    // Net Sales = 30800 - (8000 + 4000 + 500 + 5000) = 13300

    // Outstanding = 1300
    state.outstandingEntries.push({
      id: 'o1',
      amount: 1300,
      createdAt: '2026-12-05T10:00:00Z',
    });

    // Final Net Sales = 13300 - 1300 = 12000

    // Cash in hand = 24 * 500 = 12000
    state.denominations.n500 = '24';

    const summary = calculateShiftSummary(state);
    expect(summary.totalFuelSales).toBe(28000);
    expect(summary.totalGrossSales).toBe(30800);
    expect(summary.totalAccountCredit).toBe(8000);
    expect(summary.todayPaytm).toBe(4000);
    expect(summary.totalExpenses).toBe(500);
    expect(summary.totalDutyPayments).toBe(5000);
    expect(summary.netSales).toBe(13300);
    expect(summary.totalOutstanding).toBe(1300);
    expect(summary.finalNetSales).toBe(12000);
    expect(summary.totalCashInHand).toBe(12000);
    expect(summary.difference).toBe(0);
  });

  it('completes shift, archives history, keeps templates, and resets all shift readings cleanly', () => {
    const state = createInitialState();
    state.isShiftActive = true;
    // Initial state has 4 default duty recipients (Owner GPay, MD Cash, Matram GPay, Manager UPI)
    const initialRecipientCount = state.savedRecipients.length;
    expect(initialRecipientCount).toBe(4);
    expect(state.savedOilNames).toEqual(DEFAULT_OIL_NAMES);
    state.savedLorries.push({
      id: 'l1',
      name: 'Blue Bird',
      createdAt: '2026-12-05T08:00:00Z',
    });
    state.savedRecipients.push({
      id: 'r1',
      name: 'Custom UPI',
      createdAt: '2026-12-05T08:00:00Z',
    });

    state.fuelPrices = { petrol: '102', diesel: '94', powerPetrol: '109' };
    state.pumps[0].openingMeter = '1000';
    state.pumps[0].closingMeter = '1500';
    state.pumps[0].pricePerLitre = '102';
    state.pumps[0].testingDeduction = true;

    state.pumps[1].openingMeter = '2500';
    state.pumps[1].closingMeter = '';

    state.dutyOil = {
      openingReading: '300',
      closingReading: '325',
      pricePerLitre: '160',
    };

    state.expenses.push({
      id: 'e1',
      category: 'Cleaning',
      amount: 200,
      createdAt: '2026-12-05T09:00:00Z',
    });

    const { nextState, record } = completeShiftInState(state);

    expect(nextState.isShiftActive).toBe(false);
    expect(nextState.shiftHistory).toHaveLength(1);
    expect(record.summary.totalFuelSales).toBe(50490); // (500 - 5) * 102
    expect(nextState.pumps[0].openingMeter).toBe('');
    expect(nextState.pumps[0].closingMeter).toBe('');
    expect(nextState.pumps[0].testingDeduction).toBe(false);
    expect(nextState.pumps[0].pricePerLitre).toBe('102');
    expect(nextState.pumps[1].openingMeter).toBe('');
    expect(nextState.dutyOil.openingReading).toBe('');
    expect(nextState.dutyOil.closingReading).toBe('');
    expect(nextState.dutyOil.pricePerLitre).toBe('');
    expect(nextState.savedLorries).toHaveLength(1);
    expect(nextState.savedRecipients).toHaveLength(initialRecipientCount + 1);
    expect(nextState.expenses).toHaveLength(0);
    expect(nextState.denominationsSavedAt).toBeNull();
  });

  it('provides updated defaults and auto-fills fuel prices & archived edits', () => {
    const state = createInitialState();
    expect(state.savedExpenseCategories).toEqual([
      'Tea / Food',
      'Maintenance',
      'Cleaning',
      'Transport',
    ]);
    expect(DEFAULT_EXPENSE_CATEGORIES).not.toContain('Stationery');
    expect(DEFAULT_EXPENSE_CATEGORIES).not.toContain('Misc');
    expect(state.savedRecipients.map((r) => r.name)).toEqual([
      'Owner GPay',
      'MD Cash',
      'Matram GPay',
      'Manager UPI',
    ]);

    const pumps = reconcilePumpsWithCounts([], { petrol: 2, diesel: 2, powerPetrol: 1 }, {
      petrol: '101.5',
      diesel: '92.4',
      powerPetrol: '108.9',
    });
    expect(pumps.filter((p) => p.fuelType === 'petrol').every((p) => p.pricePerLitre === '101.5')).toBe(true);
    expect(pumps.find((p) => p.fuelType === 'diesel')?.pricePerLitre).toBe('92.4');

    state.isShiftActive = true;
    state.pumps[0].openingMeter = '100';
    state.pumps[0].closingMeter = '150';
    state.pumps[0].pricePerLitre = '100';
    const { record } = completeShiftInState(state);
    expect(record.summary.finalNetSales).toBe(5000);

    // Edit archived record & recalculate
    const edited = recalculateArchivedShift({
      ...record,
      expenses: [{ id: 'e1', category: 'Tea / Food', amount: 250, createdAt: '2026-12-05T10:00:00Z' }],
      denominations: { ...record.denominations, n500: '10' },
    });
    expect(edited.summary.finalNetSales).toBe(4750);
    expect(edited.summary.totalCashInHand).toBe(5000);
    expect(edited.summary.difference).toBe(250);
  });

  it('reconciles pump counts without losing existing readings', () => {
    const initial = createInitialState().pumps;
    initial[0].openingMeter = '1234';
    const resized = reconcilePumpsWithCounts(initial, {
      petrol: 6,
      diesel: 2,
      powerPetrol: 4,
    });
    expect(resized.filter((p) => p.fuelType === 'petrol')).toHaveLength(6);
    expect(resized.filter((p) => p.fuelType === 'diesel')).toHaveLength(2);
    expect(resized.find((p) => p.id === 'petrol-1')?.openingMeter).toBe('1234');
  });

  it('applies 5L testing deduction per pump and resets it on shift completion', () => {
    const tested = calculateMeterSale('1000', '1100', '100', true);
    expect(tested.rawLitres).toBe(100);
    expect(tested.litresSold).toBe(95);
    expect(tested.totalAmount).toBe(9500);

    // Clamps at 0 when raw litres < 5
    const clamped = calculateMeterSale('1000', '1003', '100', true);
    expect(clamped.litresSold).toBe(0);
    expect(clamped.totalAmount).toBe(0);

    const state = createInitialState();
    state.isShiftActive = true;
    state.pumps[0].openingMeter = '1000';
    state.pumps[0].closingMeter = '1100';
    state.pumps[0].pricePerLitre = '100';
    state.pumps[0].testingDeduction = true;

    const summary = calculateShiftSummary(state);
    expect(summary.petrolLitres).toBe(95);
    expect(summary.petrolAmount).toBe(9500);
    expect(summary.totalFuelSales).toBe(9500);

    const { nextState, record } = completeShiftInState(state);
    expect(record.pumps[0].testingDeduction).toBe(true);
    expect(record.summary.totalFuelSales).toBe(9500);
    expect(nextState.pumps[0].testingDeduction).toBe(false);
  });
});
