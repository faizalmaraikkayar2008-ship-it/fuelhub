/**
 * Client-side Fuel Dispenser Meter OCR & Photo Compression Utility.
 * Uses canvas preprocessing + lazy-loaded tesseract.js (works offline/online with zero paid API keys).
 */

export interface MeterScanResult {
  photoDataUrl: string;
  detectedLitres: string | null;
  rawText: string;
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load captured meter image'));
    img.src = url;
  });
}

/**
 * Compresses captured camera image to a sharp, storage-friendly JPEG thumbnail/preview.
 */
export async function compressMeterPhoto(
  file: File,
  maxDimension = 840,
  quality = 0.7
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageFromUrl(objectUrl);
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Converts a dispenser meter photo into a high-contrast grayscale canvas image
 * so backlit LCD / 7-segment digits are easier for Tesseract OCR to read.
 */
async function buildOcrEnhancedDataUrl(sourceDataUrl: string): Promise<string> {
  const img = await loadImageFromUrl(sourceDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return sourceDataUrl;

  ctx.drawImage(img, 0, 0);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = frame.data;

  for (let i = 0; i < data.length; i += 4) {
    // Weighted luminance + high-contrast stretch
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const boosted = Math.max(0, Math.min(255, (gray - 115) * 1.65 + 128));
    data[i] = boosted;
    data[i + 1] = boosted;
    data[i + 2] = boosted;
  }

  ctx.putImageData(frame, 0, 0);
  return canvas.toDataURL('image/png');
}

function normalizeOcrDigits(raw: string): string {
  return raw
    .replace(/,/g, '.')
    .replace(/(?<=\d)[Oo](?=\d|\.)|(?<=\.)[Oo](?=\d)/g, '0')
    .replace(/(?<=\d)[Il|](?=\d|\.)|(?<=\.)[Il|](?=\d)/g, '1')
    .replace(/(?<=\d)[Ss](?=\d|\.)|(?<=\.)[Ss](?=\d)/g, '5')
    .replace(/(?<=\d)B(?=\d|\.)|(?<=\.)B(?=\d)/g, '8')
    .replace(/\s*\.\s*/g, '.');
}

/**
 * Extracts the best Litres volume candidate from OCR text read off a fuel pump dispenser.
 */
export function extractLitresFromOcrText(
  rawText: string,
  knownRate?: number
): string | null {
  const normalized = normalizeOcrDigits(rawText);

  // 1. Direct unit/label cue (e.g., "52.10 L", "VOL 50.00", "LITRE 63.45")
  const explicitMatch =
    normalized.match(/(\d+(?:\.\d{1,3})?)\s*(?:L|LTR|LTRS|LITRE|LITRES)\b/i) ||
    normalized.match(/(?:VOL|VOLUME|LITRES?|LTR)\s*[:\-]?\s*(\d+(?:\.\d{1,3})?)/i);
  if (explicitMatch?.[1]) {
    const val = parseFloat(explicitMatch[1]);
    if (Number.isFinite(val) && val > 0 && val <= 5000) {
      return val.toFixed(2);
    }
  }

  // 2. Collect numeric tokens across lines (typical dispenser shows Amount, Litres, Price/L)
  const rawTokens = normalized.match(/\d+(?:\.\d{1,3})?/g) || [];
  const candidates = rawTokens
    .map((tok) => ({
      raw: tok,
      num: parseFloat(tok),
      hasDecimal: tok.includes('.'),
    }))
    .filter((c) => Number.isFinite(c.num) && c.num >= 0.2 && c.num <= 3000);

  if (candidates.length === 0) return null;

  // 3. If known fuel price/L is set, look for exact (Sale ≈ Litres × Rate) relationship
  if (knownRate && knownRate > 10) {
    const filtered = candidates.filter(
      (c) => Math.abs(c.num - knownRate) > 0.5
    );
    for (const qty of filtered) {
      const expectedSale = qty.num * knownRate;
      const hasMatchingSale = filtered.some(
        (sale) => sale !== qty && Math.abs(sale.num - expectedSale) <= Math.max(2, expectedSale * 0.02)
      );
      if (hasMatchingSale) {
        return qty.num.toFixed(2);
      }
    }
    if (filtered.length > 0) {
      const decimalPref = filtered.find((c) => c.hasDecimal && c.num <= 1000);
      if (decimalPref) return decimalPref.num.toFixed(2);
    }
  }

  // 4. Otherwise prefer well-formed decimal numbers (like XX.XX on volume display)
  const decimalMatches = candidates.filter((c) => c.hasDecimal);
  if (decimalMatches.length >= 2) {
    // Dispenser order top-to-bottom is usually Sale (largest), Volume (middle/smaller), Rate
    const nonRate = knownRate
      ? decimalMatches.filter((c) => Math.abs(c.num - knownRate) > 0.5)
      : decimalMatches;
    if (nonRate.length >= 2) {
      // Pick the smaller reasonable litre value when top line is Sale ₹
      const sorted = [...nonRate].sort((a, b) => a.num - b.num);
      return sorted[0].num.toFixed(2);
    }
  }

  if (decimalMatches.length > 0) {
    return decimalMatches[0].num.toFixed(2);
  }

  return candidates[0].num.toFixed(2);
}

/**
 * Compresses photo, runs client-side OCR via tesseract.js, and returns both
 * the compressed photo Data URL and any detected Litres value.
 */
export async function scanMeterPhotoForLitres(
  file: File,
  knownRate?: number
): Promise<MeterScanResult> {
  const photoDataUrl = await compressMeterPhoto(file);
  let rawText = '';
  let detectedLitres: string | null = null;

  try {
    const enhancedUrl = await buildOcrEnhancedDataUrl(photoDataUrl);
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
      await worker.setParameters({
        tessedit_char_whitelist: '0123456789.,LTRVOlrs ',
      });
      const result = await worker.recognize(enhancedUrl);
      rawText = result.data?.text || '';
      detectedLitres = extractLitresFromOcrText(rawText, knownRate);
    } finally {
      await worker.terminate();
    }
  } catch {
    // Graceful fallback: photo still attaches cleanly even if OCR engine cannot initialize offline
    detectedLitres = null;
  }

  return {
    photoDataUrl,
    detectedLitres,
    rawText,
  };
}
