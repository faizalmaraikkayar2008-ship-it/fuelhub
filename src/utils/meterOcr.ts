/**
 * Client-side Fuel Dispenser Meter OCR & Photo Compression Utility.
 * Scans multiple Camera/Gallery photos via a single shared tesseract.js worker,
 * identifies ONLY actual Fuel Dispenser Meter displays (Amount / Volume (L) / Density / Rate),
 * and strictly ignores non-meter photos (number plates, bill slips, tank nozzles).
 */

export const MAX_ENTRY_PHOTOS = 7;

export interface SingleMeterOcrAnalysis {
  isMeterPhoto: boolean;
  detectedLitres: string | null;
  detectedAmount: string | null;
  rawText: string;
}

export interface BatchPhotoScanResult {
  photoDataUrls: string[];
  detectedLitres: string | null;
  detectedAmount: string | null;
  meterPhotoIndex: number | null;
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load captured image'));
    img.src = url;
  });
}

/**
 * Compresses image cleanly so 10+ vehicle entries × up to 7 photos fit safely inside localStorage.
 */
export async function compressMeterPhoto(
  file: File,
  maxDimension = 640,
  quality = 0.56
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
 * Builds a sharper grayscale contrast-enhanced image straight from the original File for OCR accuracy.
 */
async function buildOcrEnhancedDataUrlFromFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageFromUrl(objectUrl);
    const maxOcrDim = 1280;
    const scale = Math.min(1, maxOcrDim / Math.max(img.width, img.height, 1));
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

    const frame = ctx.getImageData(0, 0, targetW, targetH);
    const data = frame.data;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const boosted = Math.max(0, Math.min(255, (gray - 115) * 1.65 + 128));
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
    }
    ctx.putImageData(frame, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function normalizeOcrDigits(raw: string): string {
  // Strip Indian vehicle number plates (e.g., "TN 99 C 6918", "KL07AB1234") before scanning numbers
  const withoutPlates = raw.replace(
    /\b[A-Z]{2}\s*[- ]?\s*\d{1,2}\s*[- ]?\s*[A-Z]{1,3}\s*[- ]?\s*\d{3,4}\b/gi,
    ' '
  );

  return withoutPlates
    .replace(/,/g, '.')
    .replace(/(?<=\d)[Oo](?=\d|\.)|(?<=\.)[Oo](?=\d)/g, '0')
    .replace(/(?<=\d)[Il|](?=\d|\.)|(?<=\.)[Il|](?=\d)/g, '1')
    .replace(/(?<=\d)[Ss](?=\d|\.)|(?<=\.)[Ss](?=\d)/g, '5')
    .replace(/(?<=\d)B(?=\d|\.)|(?<=\.)B(?=\d)/g, '8')
    .replace(/\s*\.\s*/g, '.');
}

/**
 * Strictly inspects OCR text for Fuel Dispenser Meter indicators (`Amount`, `Volume (L)`, `Density`, `Rate`)
 * and formatted decimal Volume/Amount numbers, ignoring number plates / bills / non-meter photos.
 */
export function analyzeDispenserMeterOcr(
  rawText: string,
  knownRate?: number
): SingleMeterOcrAnalysis {
  const normalized = normalizeOcrDigits(rawText);

  const hasMeterKeywords =
    /\b(?:AMOUNT|AMT|VOLUME|VOL|DENSITY|RATE|SALE|LITRES?|LTR|LTRS|PRICE|RS|INR)\b/i.test(
      normalized
    );

  // Extract formatted decimal values (fuel dispenser Amount & Volume displays always show decimals)
  const decimalMatches = normalized.match(/\d+\.\d{1,3}/g) || [];
  const decimalCandidates = decimalMatches
    .map((tok) => ({
      raw: tok,
      num: parseFloat(tok),
    }))
    .filter((c) => Number.isFinite(c.num) && c.num >= 0.2 && c.num <= 250000);

  // Reject non-meter photos (e.g., vehicle license plate, tank nozzle, random scene without meter cues)
  if (decimalCandidates.length === 0 && !hasMeterKeywords) {
    return {
      isMeterPhoto: false,
      detectedLitres: null,
      detectedAmount: null,
      rawText,
    };
  }

  // Filter out Density lines (~680.0 - 880.0 kg/m3 next to DENSITY label)
  const densityMatch = normalized.match(
    /(?:DENSITY|DEN)[^\d]{0,12}(\d{3}\.\d{1,2})/i
  );
  const densityVal = densityMatch ? parseFloat(densityMatch[1]) : null;

  const isDensityNoise = (num: number) =>
    densityVal !== null && Math.abs(num - densityVal) < 0.2;

  // 1. Label-anchored Volume (L) extraction
  const volLabelMatch =
    normalized.match(/(\d+\.\d{1,3})[^\n]{0,12}\n[^\n]*(?:VOLUME|VOL\b|LITRES?|LTR)/i) ||
    normalized.match(/(?:VOLUME|VOL\b|LITRES?|LTR)[^\d]{0,18}(\d+\.\d{1,3})/i) ||
    normalized.match(/(\d+\.\d{1,3})\s*(?:L|LTR|LITRES?)\b/i);

  const amtLabelMatch =
    normalized.match(/(\d+\.\d{2})[^\n]{0,12}\n[^\n]*(?:AMOUNT|AMT|SALE)/i) ||
    normalized.match(/(?:AMOUNT|AMT|SALE|RS)[^\d]{0,18}(\d+\.\d{2})/i);

  if (volLabelMatch?.[1]) {
    const vol = parseFloat(volLabelMatch[1]);
    if (Number.isFinite(vol) && vol >= 0.2 && vol <= 3000) {
      let amtStr: string | null = amtLabelMatch?.[1]
        ? parseFloat(amtLabelMatch[1]).toFixed(2)
        : null;
      if (!amtStr && knownRate && knownRate > 10) {
        const expected = vol * knownRate;
        const matchedAmt = decimalCandidates.find(
          (c) => Math.abs(c.num - expected) <= Math.max(5, expected * 0.03)
        );
        if (matchedAmt) amtStr = matchedAmt.num.toFixed(2);
      }
      return {
        isMeterPhoto: true,
        detectedLitres: vol.toFixed(2),
        detectedAmount: amtStr,
        rawText,
      };
    }
  }

  // Require at least 2 decimal readings (Amount + Volume) OR meter keywords + decimal to confirm Dispenser display
  const cleanDecimals = decimalCandidates.filter((c) => !isDensityNoise(c.num));
  if (!hasMeterKeywords && cleanDecimals.length < 2) {
    return {
      isMeterPhoto: false,
      detectedLitres: null,
      detectedAmount: null,
      rawText,
    };
  }

  // 2. Match Amount ≈ Litres × Rate if known fuel price is configured
  if (knownRate && knownRate > 10 && cleanDecimals.length >= 2) {
    const nonRate = cleanDecimals.filter((c) => Math.abs(c.num - knownRate) > 0.5);
    for (const qty of nonRate) {
      if (qty.num > 3000) continue;
      const expectedSale = qty.num * knownRate;
      const saleMatch = nonRate.find(
        (sale) =>
          sale !== qty &&
          sale.num > qty.num &&
          Math.abs(sale.num - expectedSale) <= Math.max(5, expectedSale * 0.03)
      );
      if (saleMatch) {
        return {
          isMeterPhoto: true,
          detectedLitres: qty.num.toFixed(2),
          detectedAmount: saleMatch.num.toFixed(2),
          rawText,
        };
      }
    }
  }

  // 3. Top-to-bottom dispenser pair: Top large decimal = Amount (₹), second decimal = Volume (L)
  // Validated by realistic implied fuel rate (₹50 - ₹200 / L)
  for (let i = 0; i < cleanDecimals.length; i++) {
    const topAmt = cleanDecimals[i].num;
    for (let j = i + 1; j < cleanDecimals.length; j++) {
      const vol = cleanDecimals[j].num;
      if (vol <= 0 || vol > 3000 || topAmt <= vol) continue;
      const impliedRate = topAmt / vol;
      if (impliedRate >= 50 && impliedRate <= 200) {
        return {
          isMeterPhoto: true,
          detectedLitres: vol.toFixed(2),
          detectedAmount: topAmt.toFixed(2),
          rawText,
        };
      }
    }
  }

  if (hasMeterKeywords && cleanDecimals.length > 0) {
    const nonRate =
      knownRate && knownRate > 10
        ? cleanDecimals.filter((c) => Math.abs(c.num - knownRate) > 0.5)
        : cleanDecimals;
    const target = nonRate.find((c) => c.num <= 3000) || cleanDecimals[0];
    return {
      isMeterPhoto: true,
      detectedLitres: target.num.toFixed(2),
      detectedAmount: amtLabelMatch?.[1]
        ? parseFloat(amtLabelMatch[1]).toFixed(2)
        : null,
      rawText,
    };
  }

  return {
    isMeterPhoto: false,
    detectedLitres: null,
    detectedAmount: null,
    rawText,
  };
}

/**
 * Compresses up to N images and runs a single shared Tesseract worker to detect ONLY
 * the Dispenser Meter photo among Camera/Gallery selections.
 */
export async function scanPhotosForDispenserMeter(
  files: File[],
  knownRate?: number
): Promise<BatchPhotoScanResult> {
  const photoDataUrls: string[] = [];
  const ocrInputs: string[] = [];

  for (const file of files) {
    const compressed = await compressMeterPhoto(file);
    photoDataUrls.push(compressed);
    try {
      const enhanced = await buildOcrEnhancedDataUrlFromFile(file);
      ocrInputs.push(enhanced);
    } catch {
      ocrInputs.push(compressed);
    }
  }

  let detectedLitres: string | null = null;
  let detectedAmount: string | null = null;
  let meterPhotoIndex: number | null = null;

  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
      for (let i = 0; i < ocrInputs.length; i++) {
        const result = await worker.recognize(ocrInputs[i]);
        const rawText = result.data?.text || '';
        const analysis = analyzeDispenserMeterOcr(rawText, knownRate);
        if (analysis.isMeterPhoto && analysis.detectedLitres) {
          detectedLitres = analysis.detectedLitres;
          detectedAmount = analysis.detectedAmount;
          meterPhotoIndex = i;
          break;
        }
      }
    } finally {
      await worker.terminate();
    }
  } catch {
    // Graceful fallback if offline before OCR traineddata is cached: photos still attach cleanly
  }

  return {
    photoDataUrls,
    detectedLitres,
    detectedAmount,
    meterPhotoIndex,
  };
}
