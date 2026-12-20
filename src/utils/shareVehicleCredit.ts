import type { AccountEntry, FuelPrices, FuelType } from '../types/fuelHub';
import { formatCurrency2, formatLitres2, round2, toNum } from './calculations';

const FUEL_LABELS: Record<FuelType | 'other', string> = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  powerPetrol: 'Power Petrol',
  other: 'Other',
};

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  try {
    const [header, base64] = dataUrl.split(',');
    if (!base64) return null;
    const mimeMatch = header.match(/data:([^;]+);base64/);
    const mimeType = mimeMatch?.[1] || 'image/jpeg';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], filename, { type: mimeType });
  } catch {
    return null;
  }
}

export function buildVehicleCreditSummaryText(params: {
  lorryName: string;
  entries: AccountEntry[];
  totalLitres: number;
  totalAmount: number;
  fuelPrices: FuelPrices;
}): string {
  const { lorryName, entries, totalLitres, totalAmount, fuelPrices } = params;
  const nowStr = new Date().toLocaleString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const lines: string[] = [
    '*FUEL HUB — CREDIT ACCOUNT*',
    `*Vehicle Name:* ${lorryName.toUpperCase()}`,
    `*Date & Time:* ${nowStr}`,
    '',
  ];

  if (entries.length === 0) {
    lines.push('No transactions in current shift.');
  } else {
    entries.forEach((entry, idx) => {
      const qty = toNum(entry.litres);
      const savedRate =
        entry.fuelType !== 'other' ? toNum(fuelPrices[entry.fuelType]) : 0;
      const derivedRate =
        savedRate > 0 ? savedRate : qty > 0 ? round2(entry.amount / qty) : 0;
      const timeStr = new Date(entry.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      lines.push(
        `${idx + 1}. *${FUEL_LABELS[entry.fuelType]}* (${entry.pumpLabel})`,
        `   • Litres: ${qty > 0 ? formatLitres2(qty) : '—'}`,
        `   • Price / L: ${derivedRate > 0 ? formatCurrency2(derivedRate) : '—'}`,
        `   • Amount: *${formatCurrency2(entry.amount)}*`,
        `   • Time: ${timeStr}`
      );
    });
  }

  lines.push(
    '',
    `*TOTAL LITRES:* ${formatLitres2(totalLitres)}`,
    `*TOTAL AMOUNT:* *${formatCurrency2(totalAmount)}*`
  );

  return lines.join('\n');
}

export async function shareVehicleCreditOnWhatsApp(params: {
  lorryName: string;
  entries: AccountEntry[];
  totalLitres: number;
  totalAmount: number;
  fuelPrices: FuelPrices;
}): Promise<void> {
  const summaryText = buildVehicleCreditSummaryText(params);

  const safeSlug =
    params.lorryName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'vehicle';

  const photoFiles: File[] = [];
  params.entries.forEach((entry, idx) => {
    if (!entry.meterPhoto) return;
    const file = dataUrlToFile(
      entry.meterPhoto,
      `${safeSlug}-meter-${idx + 1}.jpg`
    );
    if (file) photoFiles.push(file);
  });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    photoFiles.length > 0 &&
    navigator.canShare?.({ files: photoFiles })
  ) {
    try {
      await navigator.share({
        title: `${params.lorryName} — Fuel Hub Credit`,
        text: summaryText,
        files: photoFiles,
      });
      return;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      // Fall through to wa.me URL fallback if Web Share fails
    }
  }

  const waUrl = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;
  const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
  if (!win) {
    window.location.href = waUrl;
  }
}
