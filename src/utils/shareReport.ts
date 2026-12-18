import type {
  AccountEntry,
  Denominations,
  DistilledWaterEntry,
  DutyOilReading,
  DutyPaymentEntry,
  ExpenseEntry,
  OilSaleEntry,
  PaytmCalculation,
  PumpReading,
  ShiftSummarySnapshot,
} from '../types/fuelHub';
import {
  calculatePaytm,
  formatCurrency2,
  formatLitres2,
  round2,
  toNonNegInt,
  toNum,
} from './calculations';

export interface ShareableShiftData {
  timestamp: string;
  pumps: PumpReading[];
  accountEntries: AccountEntry[];
  oilSales: OilSaleEntry[];
  dutyOil: DutyOilReading;
  waterSales: DistilledWaterEntry[];
  dutyPayments: DutyPaymentEntry[];
  paytm: PaytmCalculation;
  expenses: ExpenseEntry[];
  denominations: Denominations;
  summary: ShiftSummarySnapshot;
}

const DENOM_META: {
  key: keyof Denominations;
  label: string;
  multiplier: number | null;
}[] = [
  { key: 'n500', label: '₹500', multiplier: 500 },
  { key: 'n200', label: '₹200', multiplier: 200 },
  { key: 'n100', label: '₹100', multiplier: 100 },
  { key: 'n50', label: '₹50', multiplier: 50 },
  { key: 'n20', label: '₹20', multiplier: 20 },
  { key: 'n10', label: '₹10', multiplier: 10 },
  { key: 'coins', label: 'Coins', multiplier: null },
];

export function buildShiftSummaryText(data: ShareableShiftData): string {
  const { summary } = data;
  const paytmCalc = calculatePaytm(data.paytm);

  // Group accounts by lorryId with litres & amount
  const accountMap = new Map<
    string,
    { name: string; litres: number; amount: number }
  >();
  for (const entry of data.accountEntries) {
    const l = Math.max(0, toNum(entry.litres));
    const existing = accountMap.get(entry.lorryId);
    if (existing) {
      existing.litres = round2(existing.litres + l);
      existing.amount = round2(existing.amount + entry.amount);
    } else {
      accountMap.set(entry.lorryId, {
        name: entry.lorryName,
        litres: round2(l),
        amount: round2(entry.amount),
      });
    }
  }
  const groupedAccounts = Array.from(accountMap.values());

  // Group expenses by category
  const expenseMap = new Map<string, number>();
  for (const exp of data.expenses) {
    const cat = exp.category.trim() || 'Tea / Food';
    expenseMap.set(cat, round2((expenseMap.get(cat) || 0) + exp.amount));
  }
  const groupedExpenses = Array.from(expenseMap.entries());

  // Group duty payments by recipient
  const dutyMap = new Map<string, number>();
  for (const dp of data.dutyPayments) {
    dutyMap.set(dp.recipientName, round2((dutyMap.get(dp.recipientName) || 0) + dp.amount));
  }
  const groupedDuty = Array.from(dutyMap.entries());

  const diffText =
    Math.abs(summary.difference) < 0.01
      ? 'Exact (₹0.00)'
      : summary.difference > 0
      ? `Excess (+${formatCurrency2(summary.difference)})`
      : `Shortage (${formatCurrency2(summary.difference)})`;

  const lines: string[] = [
    '*FUEL HUB — SHIFT REPORT*',
    `Date & Time: ${data.timestamp}`,
    '',
    '*FUEL SALES:*',
    `• Petrol: ${formatLitres2(summary.petrolLitres)} — ${formatCurrency2(summary.petrolAmount)}`,
    `• Diesel: ${formatLitres2(summary.dieselLitres)} — ${formatCurrency2(summary.dieselAmount)}`,
    `• Power Petrol: ${formatLitres2(summary.powerPetrolLitres)} — ${formatCurrency2(summary.powerPetrolAmount)}`,
    `*Total Fuel Sales:* ${formatCurrency2(summary.totalFuelSales)}`,
    '',
    '*OTHER SALES:*',
    `• Oil Sales: ${formatCurrency2(summary.totalOilSales)}`,
  ];

  if (data.oilSales.length > 0) {
    for (const oil of data.oilSales) {
      lines.push(
        `  - ${oil.oilName} (${oil.bottles} × ${formatCurrency2(oil.pricePerBottle)}): ${formatCurrency2(oil.totalAmount)}`
      );
    }
  }

  lines.push(
    `• Duty Oil: ${formatLitres2(summary.dutyOilLitres)} — ${formatCurrency2(summary.dutyOilSales)}`,
    `• Distilled Water: ${formatCurrency2(summary.totalWaterSales)}`,
    `*Total Gross Sales:* ${formatCurrency2(summary.totalGrossSales)}`,
    '',
    '*DEDUCTIONS:*',
    `• Account Credit: ${formatCurrency2(summary.totalAccountCredit)}`
  );

  if (groupedAccounts.length > 0) {
    for (const acc of groupedAccounts) {
      const litresPart = acc.litres > 0 ? `${formatLitres2(acc.litres)} — ` : '';
      lines.push(`  - ${acc.name}: ${litresPart}${formatCurrency2(acc.amount)}`);
    }
  }

  lines.push(
    `• Today Paytm: ${formatCurrency2(summary.todayPaytm)} (Normal ${formatCurrency2(paytmCalc.normalPaytm)} + Extra ${formatCurrency2(paytmCalc.extraPaytm)})`,
    `• Expenses: ${formatCurrency2(summary.totalExpenses)}`
  );

  if (groupedExpenses.length > 0) {
    for (const [cat, amt] of groupedExpenses) {
      lines.push(`  - ${cat}: ${formatCurrency2(amt)}`);
    }
  }

  lines.push(`• Duty Payments: ${formatCurrency2(summary.totalDutyPayments)}`);
  if (groupedDuty.length > 0) {
    for (const [rcpt, amt] of groupedDuty) {
      lines.push(`  - ${rcpt}: ${formatCurrency2(amt)}`);
    }
  }

  lines.push(
    '',
    '*NET SALES & OUTSTANDING:*',
    `• Net Sales: ${formatCurrency2(summary.netSales)}`,
    `• (-) Outstanding: ${formatCurrency2(summary.totalOutstanding)}`,
    `*FINAL NET SALES:* ${formatCurrency2(summary.finalNetSales)}`,
    '',
    '*CASH DENOMINATION:*'
  );

  for (const row of DENOM_META) {
    const raw = data.denominations[row.key];
    const count = row.multiplier === null ? Math.max(0, toNum(raw)) : toNonNegInt(raw);
    const val = row.multiplier === null ? count : count * row.multiplier;
    if (row.multiplier !== null) {
      lines.push(`• ${row.label} × ${count} = ${formatCurrency2(val)}`);
    } else {
      lines.push(`• Coins = ${formatCurrency2(val)}`);
    }
  }

  lines.push(
    `*Total Cash in Hand:* ${formatCurrency2(summary.totalCashInHand)}`,
    `*Difference:* ${diffText}`
  );

  return lines.join('\n');
}

export function shareReportOnWhatsApp(data: ShareableShiftData): void {
  const text = buildShiftSummaryText(data);
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    window.location.href = url;
  }
}

export async function copyShiftSummaryToClipboard(
  data: ShareableShiftData
): Promise<boolean> {
  const text = buildShiftSummaryText(data);
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to textarea selection
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
