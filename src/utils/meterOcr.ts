/**
 * Client-side Fuel Dispenser Meter Detection & Multi-Pass 4-Zone Seven-Segment LCD OCR Utility.
 * 1. Detects actual backlit LCD Fuel Dispenser Meter photos (`Volume` / `Density` / `Rate`),
 *    strictly rejecting paper bills (`GSTIN`, `Receipt`, `Bill`, `IndianOil`), nozzles, and plates.
 * 2. Splits the backlit LCD screen into 4 zones:
 *    - Zone 1 (Top Row): Amount (`12500.00`)
 *    - Zone 2 (Second Row, above Volume (L)): Litres (`124.59`)
 *    - Zone 3 (Bottom-Left): Density (`817.7`)
 *    - Zone 4 (Bottom-Right): Rate (`100.33`)
 * 3. Renders 3 contrast/blur + 1px morphological stroke-dilation variations per zone, runs
 *    `tesseract.js` (`PSM.SINGLE_LINE` / `'7'`, `tessedit_char_whitelist: '0123456789.'`),
 *    normalizes 7-segment confusions, matches Zone 4 Rate to Fuel Type, and guarantees
 *    `LITRES` auto-fill via Zone 2 or `Zone1Amount / activeFuelPrice`.
 */

import type { FuelType } from '../types/fuelHub';

export const MAX_ENTRY_PHOTOS = 10;

export interface SavedFuelPriceMap {
  petrol?: number;
  diesel?: number;
  powerPetrol?: number;
}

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
  detectedFuelType: FuelType | null;
  meterPhotoIndex: number | null;
}

interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BacklitLcdDetection {
  detected: boolean;
  cropBox: NormalizedRect;
}

interface NumericCandidate {
  raw: string;
  num: number;
  decimals: number;
  lineIndex: number;
}

const PAPER_BILL_PATTERN =
  /\b(?:GSTIN|CREDIT\s*BILL|RECEIPT(?:\s*NO)?|BILL(?:\s*NO)?|INDIANOIL|INDIAN\s*OIL|VEHICLE\s*NO|SIGNATURE|THANKS|TAX\s*INVOICE|CASH\s*MEMO|THANK\s*YOU)\b/i;

const METER_LABEL_PATTERN =
  /(?:\b(?:VOLUME|VOL|DENSITY|DEN|RATE)\b|VOLUME\s*\(?L\)?|DENSITY\s*\(?KG|RATE\s*\(?)/i;

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load captured image'));
    img.src = url;
  });
}

async function loadImageFromFile(file: File): Promise<{
  img: HTMLImageElement;
  cleanup: () => void;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageFromUrl(objectUrl);
    return {
      img,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Compresses image cleanly so multiple vehicle entries × up to 10 photos fit inside localStorage.
 */
export async function compressMeterPhoto(
  file: File,
  maxDimension = 640,
  quality = 0.54
): Promise<string> {
  const { img, cleanup } = await loadImageFromFile(file);
  try {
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
    cleanup();
  }
}

/**
 * Detects a bright backlit white/light-gray rectangular LCD screen region containing dark digits,
 * rejecting dark circular tank nozzles and vivid yellow vehicle number plates.
 */
function detectBacklitLcdRegion(img: HTMLImageElement): BacklitLcdDetection {
  const maxDim = 240;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const isLcdPixel = new Uint8Array(w * h);
  const lumaMap = new Float32Array(w * h);
  const rowCounts = new Int32Array(h);
  const colCounts = new Int32Array(w);
  let totalBrightCount = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      lumaMap[idx] = luma;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;
      const isVividYellow = r - b > 70 && g - b > 55;

      if (luma >= 128 && chroma <= 80 && !isVividYellow) {
        isLcdPixel[idx] = 1;
        rowCounts[y]++;
        colCounts[x]++;
        totalBrightCount++;
      }
    }
  }

  const totalPixels = w * h;
  if (totalBrightCount / totalPixels < 0.035) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  const minRowBright = Math.max(4, Math.floor(w * 0.16));
  const minColBright = Math.max(4, Math.floor(h * 0.14));

  let minY = h;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    if (rowCounts[y] >= minRowBright) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  let minX = w;
  let maxX = -1;
  for (let x = 0; x < w; x++) {
    if (colCounts[x] >= minColBright) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  if (boxW < w * 0.18 || boxH < h * 0.15) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  let boxPixels = 0;
  let boxBrightSum = 0;
  let boxBrightPixels = 0;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = y * w + x;
      boxPixels++;
      if (isLcdPixel[idx]) {
        boxBrightPixels++;
        boxBrightSum += lumaMap[idx];
      }
    }
  }

  const brightFrac = boxBrightPixels / Math.max(1, boxPixels);
  if (brightFrac < 0.25) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  const avgLcdLuma = boxBrightSum / Math.max(1, boxBrightPixels);
  const darkCutoff = Math.min(125, avgLcdLuma - 38);
  let darkForeground = 0;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (lumaMap[y * w + x] <= darkCutoff) {
        darkForeground++;
      }
    }
  }

  const darkFrac = darkForeground / Math.max(1, boxPixels);
  if (darkFrac < 0.015 || darkFrac > 0.6) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  const padX = Math.round(boxW * 0.02);
  const padY = Math.round(boxH * 0.02);
  const x0 = Math.max(0, minX - padX);
  const y0 = Math.max(0, minY - padY);
  const x1 = Math.min(w, maxX + 1 + padX);
  const y1 = Math.min(h, maxY + 1 + padY);

  return {
    detected: true,
    cropBox: {
      x: x0 / w,
      y: y0 / h,
      width: (x1 - x0) / w,
      height: (y1 - y0) / h,
    },
  };
}

/**
 * Pass 1 image: Contrast-enhanced full frame for recognizing meter labels
 * (`Volume`, `Density`, `Rate`) and rejecting paper receipt text (`GSTIN`, `Bill`, etc.).
 */
function buildFullImageForLabelOcr(img: HTMLImageElement): string {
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
}

function computeOtsuThreshold(grayValues: Uint8Array): number {
  const hist = new Int32Array(256);
  for (let i = 0; i < grayValues.length; i++) {
    hist[grayValues[i]]++;
  }
  const total = grayValues.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];

  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let threshold = 128;

  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;

    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const betweenVar = wB * wF * (mB - mF) * (mB - mF);
    if (betweenVar > maxVar) {
      maxVar = betweenVar;
      threshold = t;
    }
  }
  return threshold;
}

/**
 * Separable Gaussian blur (`radiusMode`: '0.8px' or '1.5px') on grayscale intensities.
 * Subtle 0.8px keeps closely spaced seven-segment digits (e.g., `59`) sharp without splitting `9` into `89`.
 */
function blurGrayscale(
  src: Uint8Array,
  w: number,
  h: number,
  radiusMode: '0.8px' | '1.5px'
): Uint8Array {
  const kernel =
    radiusMode === '1.5px'
      ? [0.08, 0.22, 0.4, 0.22, 0.08] // 5-tap (~1.5px blur)
      : [0.12, 0.76, 0.12]; // 3-tap subtle ~0.8px blur
  const half = (kernel.length - 1) >> 1;

  const temp = new Float32Array(w * h);
  const out = new Uint8Array(w * h);

  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -half; k <= half; k++) {
        const sx = Math.min(w - 1, Math.max(0, x + k));
        acc += src[rowOff + sx] * kernel[k + half];
      }
      temp[rowOff + x] = acc;
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -half; k <= half; k++) {
        const sy = Math.min(h - 1, Math.max(0, y + k));
        acc += temp[sy * w + x] * kernel[k + half];
      }
      out[y * w + x] = Math.max(0, Math.min(255, Math.round(acc)));
    }
  }

  return out;
}

/**
 * Finds the horizontal white gap between Zone 1 (Amount) and Zone 2 (Litres)
 * inside the upper ~62% of the bright LCD window.
 */
function findRowSplitY(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): number {
  const probeW = Math.min(200, Math.max(32, Math.round(sw)));
  const probeH = Math.min(180, Math.max(24, Math.round(sh)));
  const canvas = document.createElement('canvas');
  canvas.width = probeW;
  canvas.height = probeH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Math.round(sh * 0.5);

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, probeW, probeH);
  const { data } = ctx.getImageData(0, 0, probeW, probeH);

  const gray = new Uint8Array(probeW * probeH);
  for (let i = 0; i < gray.length; i++) {
    const p = i * 4;
    gray[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
  }
  const thresh = Math.min(210, computeOtsuThreshold(gray));

  const xStart = Math.floor(probeW * 0.1);
  const xEnd = Math.ceil(probeW * 0.9);
  const rowDark = new Float32Array(probeH);

  for (let y = 0; y < probeH; y++) {
    let dark = 0;
    for (let x = xStart; x < xEnd; x++) {
      if (gray[y * probeW + x] <= thresh) dark++;
    }
    rowDark[y] = dark;
  }

  const searchMinY = Math.max(2, Math.floor(probeH * 0.25));
  const searchMaxY = Math.min(probeH - 3, Math.ceil(probeH * 0.68));
  let bestY = Math.round(probeH * 0.5);
  let minEnergy = Number.POSITIVE_INFINITY;

  for (let y = searchMinY; y <= searchMaxY; y++) {
    const energy =
      rowDark[y - 1] +
      rowDark[y] * 2 +
      rowDark[y + 1] +
      Math.abs(y / probeH - 0.48) * (xEnd - xStart) * 0.08;
    if (energy < minEnergy) {
      minEnergy = energy;
      bestY = y;
    }
  }

  return Math.max(12, Math.min(Math.round(sh) - 12, Math.round((bestY / probeH) * sh)));
}

/**
 * 3x3 Sharpen convolution filter (`[0,-1,0; -1,5,-1; 0,-1,0]`) on grayscale intensities
 * so slightly blurry meter LCD photos render crisp seven-segment edges before thresholding.
 */
function sharpenGrayscale3x3(src: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(src);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      const val =
        5 * src[idx] - src[idx - 1] - src[idx + 1] - src[idx - w] - src[idx + w];
      out[idx] = val < 0 ? 0 : val > 255 ? 255 : val;
    }
  }
  return out;
}

/**
 * Renders 3 sharper contrast variations for a single LCD zone:
 * Upscales 3x with bicubic smoothing, applies a 3x3 Sharpen filter, and applies Otsu thresholding
 * (plus one subtle 0.8px fallback variation for faint hairline LCD bars).
 */
function renderZoneThreeVariations(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): string[] {
  const safeW = Math.max(16, Math.round(sw));
  const safeH = Math.max(16, Math.round(sh));

  // Scale cropped zone up 3x using high-quality bicubic smoothing
  const targetW = Math.min(1440, Math.max(480, safeW * 3));
  const scale = targetW / safeW;
  const targetH = Math.max(36, Math.round(safeH * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = targetW;
  srcCanvas.height = targetH;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) return [];

  srcCtx.fillStyle = '#FFFFFF';
  srcCtx.fillRect(0, 0, targetW, targetH);
  srcCtx.imageSmoothingEnabled = true;
  srcCtx.imageSmoothingQuality = 'high';
  srcCtx.drawImage(img, sx, sy, safeW, safeH, 0, 0, targetW, targetH);

  const srcFrame = srcCtx.getImageData(0, 0, targetW, targetH);
  const srcData = srcFrame.data;
  const pixelCount = targetW * targetH;
  const baseGray = new Uint8Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    baseGray[i] = Math.round(
      0.299 * srcData[p] + 0.587 * srcData[p + 1] + 0.114 * srcData[p + 2]
    );
  }

  // Apply 3x3 Sharpen convolution before Otsu thresholding
  const sharpened = sharpenGrayscale3x3(baseGray, targetW, targetH);
  const blurred08 = blurGrayscale(sharpened, targetW, targetH, '0.8px');
  const otsuSharp = computeOtsuThreshold(sharpened);
  const otsu08 = computeOtsuThreshold(blurred08);

  const specs: { buf: Uint8Array; cutoff: number; dilate: boolean }[] = [
    { buf: sharpened, cutoff: Math.min(220, otsuSharp + 2), dilate: false },
    { buf: sharpened, cutoff: Math.max(40, otsuSharp - 14), dilate: false },
    { buf: blurred08, cutoff: Math.min(226, otsu08 + 10), dilate: true },
  ];

  const pad = 24;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW + pad * 2;
  outCanvas.height = targetH + pad * 2;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return [];

  const workCanvas = document.createElement('canvas');
  workCanvas.width = targetW;
  workCanvas.height = targetH;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) return [];

  const dataUrls: string[] = [];

  for (const spec of specs) {
    const binary = new Uint8Array(pixelCount);
    for (let i = 0; i < pixelCount; i++) {
      binary[i] = spec.buf[i] <= spec.cutoff ? 1 : 0;
    }

    let finalMask = binary;
    if (spec.dilate) {
      const dilated = new Uint8Array(binary);
      for (let y = 1; y < targetH - 1; y++) {
        for (let x = 1; x < targetW - 1; x++) {
          const idx = y * targetW + x;
          if (
            binary[idx] === 1 ||
            binary[idx - 1] === 1 ||
            binary[idx + 1] === 1 ||
            binary[idx - targetW] === 1 ||
            binary[idx + targetW] === 1
          ) {
            dilated[idx] = 1;
          }
        }
      }
      finalMask = dilated;
    }

    const workFrame = workCtx.createImageData(targetW, targetH);
    const outPixels = workFrame.data;
    for (let i = 0; i < pixelCount; i++) {
      const val = finalMask[i] === 1 ? 0 : 255;
      const p = i * 4;
      outPixels[p] = val;
      outPixels[p + 1] = val;
      outPixels[p + 2] = val;
      outPixels[p + 3] = 255;
    }
    workCtx.putImageData(workFrame, 0, 0);

    outCtx.fillStyle = '#FFFFFF';
    outCtx.fillRect(0, 0, outCanvas.width, outCanvas.height);
    outCtx.drawImage(workCanvas, pad, pad);
    dataUrls.push(outCanvas.toDataURL('image/png'));
  }

  return dataUrls;
}

/**
 * Crops the verified backlit LCD screen into its 4 zones:
 * - Zone 1 (Top Row): Amount (`12500.00`)
 * - Zone 2 (Second Row, above Volume (L)): Litres (`124.59`)
 * - Zone 3 (Bottom-Left): Density (`817.7` - excluded from Litres)
 * - Zone 4 (Bottom-Right): Rate (`100.33`)
 * Returns 3 enhanced variations each for Zone 1, Zone 2, and Zone 4.
 */
function buildFourZoneLcdVariations(
  img: HTMLImageElement,
  lcdBox: NormalizedRect
): {
  zone1AmountVars: string[];
  zone2LitresVars: string[];
  zone4RateVars: string[];
} {
  const rawX = Math.max(0, Math.floor(lcdBox.x * img.width));
  const rawY = Math.max(0, Math.floor(lcdBox.y * img.height));
  const rawW = Math.max(32, Math.min(img.width - rawX, Math.ceil(lcdBox.width * img.width)));
  const fullLcdH = Math.max(
    32,
    Math.min(img.height - rawY, Math.ceil(lcdBox.height * img.height))
  );

  const insetX = Math.round(rawW * 0.02);
  const stripX = rawX + insetX;
  const stripW = Math.max(24, rawW - insetX * 2);

  // Upper 62% contains Zone 1 (Amount) and Zone 2 (Volume/Litres)
  const upperH = Math.max(24, Math.round(fullLcdH * 0.62));
  const splitY = findRowSplitY(img, stripX, rawY, stripW, upperH);

  // Zone 1 (Top Row = Amount)
  const zone1AmountVars = renderZoneThreeVariations(
    img,
    stripX,
    rawY,
    stripW,
    splitY
  );

  // Zone 2 (Second Row = Litres)
  const zone2LitresVars = renderZoneThreeVariations(
    img,
    stripX,
    rawY + splitY,
    stripW,
    upperH - splitY
  );

  // Zone 4 (Bottom-Right = Rate)
  const bottomY = rawY + Math.round(fullLcdH * 0.6);
  const bottomH = Math.max(16, fullLcdH - Math.round(fullLcdH * 0.6));
  const rightX = rawX + Math.round(rawW * 0.46);
  const rightW = Math.max(16, rawW - Math.round(rawW * 0.46) - insetX);
  const zone4RateVars = renderZoneThreeVariations(
    img,
    rightX,
    bottomY,
    rightW,
    bottomH
  );

  return {
    zone1AmountVars,
    zone2LitresVars,
    zone4RateVars,
  };
}

/**
 * Normalizes common seven-segment OCR character confusions:
 * O/D -> 0, I/l/] -> 1, Z -> 2, S -> 5, G/b -> 6, B -> 8, g/q -> 9, and spaces around `.`
 */
export function normalizeSevenSegmentDigits(raw: string): string {
  return raw
    .replace(/,/g, '.')
    .replace(/[OoD]/g, '0')
    .replace(/[Il\]|i]/g, '1')
    .replace(/[Zz]/g, '2')
    .replace(/[Ss]/g, '5')
    .replace(/[Gb]/g, '6')
    .replace(/B/g, '8')
    .replace(/[gq]/g, '9')
    .replace(/\s*\.\s*/g, '.');
}

function normalizeOcrDigits(raw: string): string {
  const withoutPlates = raw.replace(
    /\b[A-Z]{2}\s*[- ]?\s*\d{1,2}\s*[- ]?\s*[A-Z]{1,3}\s*[- ]?\s*\d{3,4}\b/gi,
    ' '
  );

  return withoutPlates
    .replace(/,/g, '.')
    .replace(/(?<=\d)[OoD](?=\d|\.)|(?<=\.)[OoD](?=\d)/g, '0')
    .replace(/(?<=\d)[Il\]|](?=\d|\.)|(?<=\.)[Il\]|](?=\d)/g, '1')
    .replace(/(?<=\d)[Zz](?=\d|\.)|(?<=\.)[Zz](?=\d)/g, '2')
    .replace(/(?<=\d)[Ss](?=\d|\.)|(?<=\.)[Ss](?=\d)/g, '5')
    .replace(/(?<=\d)[Gb](?=\d|\.)|(?<=\.)[Gb](?=\d)/g, '6')
    .replace(/(?<=\d)B(?=\d|\.)|(?<=\.)B(?=\d)/g, '8')
    .replace(/(?<=\d)[gq](?=\d|\.)|(?<=\.)[gq](?=\d)/g, '9')
    .replace(/\s*\.\s*/g, '.');
}

function extractStripCandidates(rawStripText: string): NumericCandidate[] {
  const normalized = normalizeSevenSegmentDigits(rawStripText);
  const compact = normalized.replace(/(?<=\d)\s+(?=\d)/g, '');
  const candidates: NumericCandidate[] = [];

  const decimalMatches = compact.match(/\d+\.\d{1,3}/g) || [];
  for (const tok of decimalMatches) {
    const num = parseFloat(tok);
    if (Number.isFinite(num) && num > 0 && num <= 250000) {
      const dotIdx = tok.indexOf('.');
      candidates.push({
        raw: tok,
        num,
        decimals: dotIdx >= 0 ? tok.length - dotIdx - 1 : 0,
        lineIndex: 0,
      });
    }
  }

  // Fallback for dropped decimal dot on 7-segment displays (e.g., "12459" -> 124.59)
  const intMatches = compact.match(/\d{2,8}/g) || [];
  for (const tok of intMatches) {
    if (decimalMatches.some((d) => d.replace('.', '') === tok || d.startsWith(tok))) {
      continue;
    }
    const rawNum = parseFloat(tok);
    if (Number.isFinite(rawNum) && rawNum > 0 && rawNum <= 250000) {
      candidates.push({
        raw: tok,
        num: rawNum,
        decimals: 0,
        lineIndex: 0,
      });
    }
    if (tok.length >= 4 && tok.length <= 8) {
      const shifted = rawNum / 100;
      if (Number.isFinite(shifted) && shifted > 0 && shifted <= 250000) {
        candidates.push({
          raw: shifted.toFixed(2),
          num: shifted,
          decimals: 2,
          lineIndex: 0,
        });
      }
    }
  }

  return candidates;
}

function extractNumericCandidates(rawText: string): NumericCandidate[] {
  const normalized = normalizeOcrDigits(rawText);
  const lines = normalized.split(/\r?\n/);
  const list: NumericCandidate[] = [];

  lines.forEach((line, lineIndex) => {
    const matches = line.match(/\d+(?:\.\d{1,3})?/g) || [];
    for (const tok of matches) {
      const num = parseFloat(tok);
      if (!Number.isFinite(num) || num <= 0 || num > 250000) continue;
      const dotIdx = tok.indexOf('.');
      const decimals = dotIdx >= 0 ? tok.length - dotIdx - 1 : 0;
      list.push({
        raw: tok,
        num,
        decimals,
        lineIndex,
      });
    }
  });

  return list;
}

function isLikelyDensity(rawToken: string, num: number, explicitDensity: number | null): boolean {
  if (explicitDensity !== null && Math.abs(num - explicitDensity) < 0.25) {
    return true;
  }
  if (num >= 700 && num <= 900 && /^\d{3}\.\d$/.test(rawToken)) {
    return true;
  }
  return false;
}

/**
 * Checks strict text gate: must contain meter-specific labels (`Volume`, `Density`, `Rate`)
 * and must NOT contain paper bill / receipt words (`GSTIN`, `Receipt`, `Bill`, `IndianOil`, etc.).
 */
export function isStrictDispenserMeterText(rawText: string): boolean {
  const normalized = normalizeOcrDigits(rawText);
  if (PAPER_BILL_PATTERN.test(normalized)) {
    return false;
  }
  return METER_LABEL_PATTERN.test(normalized);
}

function matchRateToFuelType(
  detectedRate: number | undefined,
  savedPrices?: SavedFuelPriceMap
): { fuelType: FuelType | null; matchedPrice: number | undefined } {
  if (!savedPrices || !detectedRate || detectedRate <= 10) {
    return { fuelType: null, matchedPrice: undefined };
  }

  const entries: { type: FuelType; price: number }[] = [];
  if (savedPrices.petrol && savedPrices.petrol > 10) {
    entries.push({ type: 'petrol', price: savedPrices.petrol });
  }
  if (savedPrices.diesel && savedPrices.diesel > 10) {
    entries.push({ type: 'diesel', price: savedPrices.diesel });
  }
  if (savedPrices.powerPetrol && savedPrices.powerPetrol > 10) {
    entries.push({ type: 'powerPetrol', price: savedPrices.powerPetrol });
  }

  let best: { type: FuelType; price: number; diff: number } | null = null;
  for (const item of entries) {
    const diff = Math.abs(item.price - detectedRate);
    if (diff <= 0.55 && (!best || diff < best.diff)) {
      best = { type: item.type, price: item.price, diff };
    }
  }

  return best
    ? { fuelType: best.type, matchedPrice: best.price }
    : { fuelType: null, matchedPrice: undefined };
}

/**
 * Scores and collects clean numeric candidates across the 3 OCR variations for a zone,
 * favoring decimals confirmed across multiple variations.
 */
function aggregateZoneCandidates(variationTexts: string[]): {
  cand: NumericCandidate;
  votes: number;
}[] {
  const map = new Map<string, { cand: NumericCandidate; votes: number }>();

  for (const rawText of variationTexts) {
    const cands = extractStripCandidates(rawText);
    const seenThisPass = new Set<string>();
    for (const c of cands) {
      const key = `${c.num.toFixed(2)}:${c.decimals > 0 ? 'd' : 'i'}`;
      if (seenThisPass.has(key)) continue;
      seenThisPass.add(key);

      const prev = map.get(key);
      if (prev) {
        prev.votes += 1;
      } else {
        map.set(key, { cand: c, votes: 1 });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.votes !== b.votes) return b.votes - a.votes;
    if ((a.cand.decimals > 0) !== (b.cand.decimals > 0)) {
      return a.cand.decimals > 0 ? -1 : 1;
    }
    return 0;
  });
}

/**
 * Normalizes a Row 2 (Volume / Litres) OCR reading cleanly to standard 2-decimal Indian meter
 * format (`XX.XX` or `XXX.XX`):
 * - `124.59` -> `124.59`
 * - `12459` (missed dot) -> `124.59`
 * - `1245.89` (shifted dot with 4 digits before `.`) -> `124.59`
 */
function normalizeRow2LitresValue(cand: NumericCandidate): number | null {
  if (!Number.isFinite(cand.num) || cand.num <= 0) return null;

  if (cand.decimals === 0) {
    if (cand.raw.length >= 4 && cand.raw.length <= 5) {
      const val = Number((cand.num / 100).toFixed(2));
      return val > 0 && val < 1000 ? val : null;
    }
    return cand.num < 1000 ? Number(cand.num.toFixed(2)) : null;
  }

  if (cand.num >= 10000 && cand.num < 100000) {
    return Number((cand.num / 100).toFixed(2));
  }
  if (cand.num >= 1000 && cand.num < 10000) {
    return Number((cand.num / 10).toFixed(2));
  }
  return Number(cand.num.toFixed(2));
}

/**
 * Resolves 4-Zone LCD OCR outputs (`Zone 1` Amount, `Zone 2` Litres, `Zone 4` Rate).
 * Always trusts Row 2 (`Volume / Litres`) directly with 2-decimal meter normalization, and ONLY
 * falls back to `Row1Amount / Rate` if `Row1Amount > 100` AND Row 2 (`Litres`) is completely empty.
 */
export function resolveFourZoneMeterValues(params: {
  zone1Texts: string[];
  zone2Texts: string[];
  zone4Texts: string[];
  fullText: string;
  activeFuelPrice?: number;
  savedFuelPrices?: SavedFuelPriceMap;
}): {
  detectedLitres: string | null;
  detectedAmount: string | null;
  detectedFuelType: FuelType | null;
} {
  const {
    zone1Texts,
    zone2Texts,
    zone4Texts,
    fullText,
    activeFuelPrice,
    savedFuelPrices,
  } = params;

  const normalizedFull = normalizeOcrDigits(fullText);
  const densityMatch = normalizedFull.match(/(?:DENSITY|DEN)[^\d]{0,12}(\d{3}\.\d{1,2})/i);
  const explicitDensity = densityMatch ? parseFloat(densityMatch[1]) : null;
  const rateLabelMatch = normalizedFull.match(/(?:RATE|PRICE)[^\d]{0,12}(\d{2,3}\.\d{1,2})/i);

  // Determine Zone 4 Rate & auto-detect matching Fuel Type if savedFuelPrices matches
  const z4Agg = aggregateZoneCandidates(zone4Texts).filter(
    (entry) =>
      entry.cand.decimals > 0 &&
      entry.cand.num >= 40 &&
      entry.cand.num <= 250 &&
      !isLikelyDensity(entry.cand.raw, entry.cand.num, explicitDensity)
  );
  const z4Rate =
    z4Agg[0]?.cand.num ??
    (rateLabelMatch ? parseFloat(rateLabelMatch[1]) : undefined);

  const { fuelType: matchedFuelType, matchedPrice } = matchRateToFuelType(
    z4Rate,
    savedFuelPrices
  );
  const priceP =
    matchedPrice && matchedPrice > 10
      ? matchedPrice
      : activeFuelPrice && activeFuelPrice > 10
      ? activeFuelPrice
      : z4Rate && z4Rate > 10
      ? z4Rate
      : undefined;

  const z1Agg = aggregateZoneCandidates(zone1Texts).filter(
    (entry) =>
      !isLikelyDensity(entry.cand.raw, entry.cand.num, explicitDensity) &&
      (!priceP || Math.abs(entry.cand.num - priceP) > 0.5)
  );
  const z2Agg = aggregateZoneCandidates(zone2Texts).filter(
    (entry) =>
      !isLikelyDensity(entry.cand.raw, entry.cand.num, explicitDensity) &&
      (!priceP || Math.abs(entry.cand.num - priceP) > 0.5)
  );

  const validZone1Amount = z1Agg.find((e) => e.cand.num > 100)?.cand.num ?? null;

  // 1. Always trust Row 2 (`Volume / Litres`) directly with 2-decimal meter normalization
  if (z2Agg.length > 0) {
    const normVotes = new Map<
      string,
      { val: number; votes: number; hadDot: boolean }
    >();

    for (const entry of z2Agg) {
      const normalizedLitres = normalizeRow2LitresValue(entry.cand);
      if (normalizedLitres === null || normalizedLitres <= 0 || normalizedLitres >= 1000) {
        continue;
      }
      if (priceP && Math.abs(normalizedLitres - priceP) <= 0.5) continue;

      const key = normalizedLitres.toFixed(2);
      const hadDot = entry.cand.decimals > 0;
      const existing = normVotes.get(key);
      if (existing) {
        existing.votes += entry.votes;
        if (hadDot) existing.hadDot = true;
      } else {
        normVotes.set(key, { val: normalizedLitres, votes: entry.votes, hadDot });
      }
    }

    const rankedRow2 = Array.from(normVotes.values()).sort((a, b) => {
      if (a.votes !== b.votes) return b.votes - a.votes;
      if (a.hadDot !== b.hadDot) return a.hadDot ? -1 : 1;
      return 0;
    });

    if (rankedRow2.length > 0) {
      const chosenLitres = rankedRow2[0].val;
      const hasConsistentAmt =
        validZone1Amount !== null &&
        (!priceP ||
          Math.abs(chosenLitres * priceP - validZone1Amount) <=
            Math.max(25, validZone1Amount * 0.1));

      return {
        detectedLitres: chosenLitres.toFixed(2),
        detectedAmount: hasConsistentAmt
          ? validZone1Amount!.toFixed(2)
          : priceP && priceP > 10
          ? (chosenLitres * priceP).toFixed(2)
          : null,
        detectedFuelType: matchedFuelType,
      };
    }
  }

  // 2. Only when Row 2 (Litres) is completely empty (`0`) AND Row 1 (Amount) > 100: compute Amount / Rate
  if (validZone1Amount !== null && validZone1Amount > 100 && priceP && priceP > 10) {
    const calcL = Number((validZone1Amount / priceP).toFixed(2));
    if (Number.isFinite(calcL) && calcL > 0 && calcL < 2000) {
      return {
        detectedLitres: calcL.toFixed(2),
        detectedAmount: validZone1Amount.toFixed(2),
        detectedFuelType: matchedFuelType,
      };
    }
  }

  // 3. Final fallback: cross-check full Pass 1 text numbers
  const fullFallback = validateMeterNumbersWithPrice(fullText, fullText, priceP);
  return {
    detectedLitres: fullFallback.detectedLitres,
    detectedAmount: fullFallback.detectedAmount,
    detectedFuelType: matchedFuelType,
  };
}

/**
 * Cross-checks text numbers with Fuel Price `P`:
 * Verifies `L > 0 && L < 2000` and `Math.abs((L * P) - A) <= Math.max(10, A * 0.03)`.
 */
export function validateMeterNumbersWithPrice(
  lcdText: string,
  fullText: string,
  knownRate?: number
): { detectedLitres: string | null; detectedAmount: string | null } {
  const normalizedFull = normalizeOcrDigits(fullText);

  const densityMatch = normalizedFull.match(/(?:DENSITY|DEN)[^\d]{0,12}(\d{3}\.\d{1,2})/i);
  const explicitDensity = densityMatch ? parseFloat(densityMatch[1]) : null;

  const rateMatch = normalizedFull.match(/(?:RATE|PRICE)[^\d]{0,12}(\d{2,3}\.\d{1,2})/i);
  const priceP =
    knownRate && knownRate > 10
      ? knownRate
      : rateMatch
      ? parseFloat(rateMatch[1])
      : undefined;

  const combined = extractNumericCandidates(lcdText).filter(
    (c) => !isLikelyDensity(c.raw, c.num, explicitDensity)
  );

  if (priceP && priceP > 10) {
    let bestMatch: { litres: number; amount: number; err: number; rowBonus: number } | null =
      null;

    for (const lCand of combined) {
      if (lCand.decimals === 0) continue;
      if (lCand.num <= 0 || lCand.num >= 2000) continue;
      if (Math.abs(lCand.num - priceP) <= 0.5) continue;

      for (const aCand of combined) {
        if (aCand === lCand) continue;
        if (aCand.num <= lCand.num) continue;
        if (Math.abs(aCand.num - priceP) <= 0.5) continue;

        const expectedA = lCand.num * priceP;
        const err = Math.abs(expectedA - aCand.num);
        const tolerance = Math.max(10, aCand.num * 0.03);

        if (err <= tolerance) {
          const rowBonus = aCand.lineIndex < lCand.lineIndex ? 0 : 1;
          if (
            !bestMatch ||
            rowBonus < bestMatch.rowBonus ||
            (rowBonus === bestMatch.rowBonus && err < bestMatch.err)
          ) {
            bestMatch = {
              litres: lCand.num,
              amount: aCand.num,
              err,
              rowBonus,
            };
          }
        }
      }
    }

    if (bestMatch) {
      return {
        detectedLitres: bestMatch.litres.toFixed(2),
        detectedAmount: bestMatch.amount.toFixed(2),
      };
    }
  }

  return {
    detectedLitres: null,
    detectedAmount: null,
  };
}

/**
 * Pure helper kept for unit/text checks using the strict Meter label + math rules.
 */
export function analyzeDispenserMeterOcr(
  rawText: string,
  knownRate?: number
): SingleMeterOcrAnalysis {
  if (!isStrictDispenserMeterText(rawText)) {
    return {
      isMeterPhoto: false,
      detectedLitres: null,
      detectedAmount: null,
      rawText,
    };
  }

  const { detectedLitres, detectedAmount } = validateMeterNumbersWithPrice(
    rawText,
    rawText,
    knownRate
  );

  return {
    isMeterPhoto: true,
    detectedLitres,
    detectedAmount,
    rawText,
  };
}

/**
 * Compresses up to 10 images, detects backlit LCD screens visually, runs Pass 1 label gate
 * (strictly excluding paper bills/receipts & nozzles/plates), then splits verified Meter LCD
 * into 4 zones (`Amount`, `Litres`, `Density`, `Rate`) with 3 blur/threshold + 1px dilation passes.
 */
export async function scanPhotosForDispenserMeter(
  files: File[],
  activeFuelPrice?: number,
  savedFuelPrices?: SavedFuelPriceMap
): Promise<BatchPhotoScanResult> {
  const photoDataUrls: string[] = [];
  const preparedImages: {
    hasLcd: boolean;
    fullOcrDataUrl: string | null;
    zone1AmountVars: string[];
    zone2LitresVars: string[];
    zone4RateVars: string[];
  }[] = [];

  for (const file of files) {
    const compressed = await compressMeterPhoto(file);
    photoDataUrls.push(compressed);

    try {
      const { img, cleanup } = await loadImageFromFile(file);
      try {
        const lcdCheck = detectBacklitLcdRegion(img);
        if (!lcdCheck.detected) {
          preparedImages.push({
            hasLcd: false,
            fullOcrDataUrl: null,
            zone1AmountVars: [],
            zone2LitresVars: [],
            zone4RateVars: [],
          });
        } else {
          const fullOcrDataUrl = buildFullImageForLabelOcr(img);
          const { zone1AmountVars, zone2LitresVars, zone4RateVars } =
            buildFourZoneLcdVariations(img, lcdCheck.cropBox);
          preparedImages.push({
            hasLcd: true,
            fullOcrDataUrl,
            zone1AmountVars,
            zone2LitresVars,
            zone4RateVars,
          });
        }
      } finally {
        cleanup();
      }
    } catch {
      preparedImages.push({
        hasLcd: false,
        fullOcrDataUrl: null,
        zone1AmountVars: [],
        zone2LitresVars: [],
        zone4RateVars: [],
      });
    }
  }

  let detectedLitres: string | null = null;
  let detectedAmount: string | null = null;
  let detectedFuelType: FuelType | null = null;
  let meterPhotoIndex: number | null = null;

  const hasAnyLcdCandidate = preparedImages.some((item) => item.hasLcd);
  if (!hasAnyLcdCandidate) {
    return {
      photoDataUrls,
      detectedLitres: null,
      detectedAmount: null,
      detectedFuelType: null,
      meterPhotoIndex: null,
    };
  }

  try {
    const { createWorker, PSM } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
      for (let i = 0; i < preparedImages.length; i++) {
        const item = preparedImages[i];
        if (!item.hasLcd || !item.fullOcrDataUrl) {
          continue;
        }

        // Pass 1: Full-image text check (Meter labels required; paper bills/receipts rejected)
        await worker.setParameters({
          tessedit_pageseg_mode: PSM.AUTO,
          tessedit_char_whitelist: '',
        });
        const pass1 = await worker.recognize(item.fullOcrDataUrl);
        const fullText = pass1.data?.text || '';

        if (!isStrictDispenserMeterText(fullText)) {
          continue;
        }

        meterPhotoIndex = i;

        // Pass 2: Multi-pass 3-variation OCR across Zone 1 (Amount), Zone 2 (Litres), Zone 4 (Rate)
        const zone1Texts: string[] = [];
        const zone2Texts: string[] = [];
        const zone4Texts: string[] = [];

        try {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.SINGLE_LINE,
            tessedit_char_whitelist: '0123456789.',
          });

          for (const dataUrl of item.zone1AmountVars) {
            const res = await worker.recognize(dataUrl);
            if (res.data?.text) zone1Texts.push(res.data.text);
          }

          for (const dataUrl of item.zone2LitresVars) {
            const res = await worker.recognize(dataUrl);
            if (res.data?.text) zone2Texts.push(res.data.text);
          }

          for (const dataUrl of item.zone4RateVars) {
            const res = await worker.recognize(dataUrl);
            if (res.data?.text) {
              zone4Texts.push(res.data.text);
              // Stop early on Zone 4 once a clear decimal Rate (₹40–₹250) is detected
              const quickRate = extractStripCandidates(res.data.text).find(
                (c) => c.decimals > 0 && c.num >= 40 && c.num <= 250
              );
              if (quickRate) break;
            }
          }
        } finally {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.AUTO,
            tessedit_char_whitelist: '',
          });
        }

        const resolved = resolveFourZoneMeterValues({
          zone1Texts,
          zone2Texts,
          zone4Texts,
          fullText,
          activeFuelPrice,
          savedFuelPrices,
        });

        detectedLitres = resolved.detectedLitres;
        detectedAmount = resolved.detectedAmount;
        detectedFuelType = resolved.detectedFuelType;
        break;
      }
    } finally {
      await worker.terminate();
    }
  } catch {
    // Graceful fallback if offline before OCR language data is cached
  }

  return {
    photoDataUrls,
    detectedLitres,
    detectedAmount,
    detectedFuelType,
    meterPhotoIndex,
  };
}
