/**
 * Client-side Fuel Dispenser Meter Detection & Anti-Glare `Volume (L)` Seven-Segment OCR Utility.
 * 1. Verifies actual backlit LCD Fuel Dispenser Meter photos (`Volume` / `Density` / `Rate`),
 *    strictly rejecting paper bills (`GSTIN`, `Receipt`, `Bill`, `IndianOil`), nozzles, and plates.
 * 2. Crops strictly the `Volume (L)` digit region (lower half of upper LCD: 28%–55% height,
 *    right 70% width — completely ignoring top `Amount` sun glare and bottom `Density`/`Rate`).
 * 3. Equalizes uneven sunlight glare via 2D Integral-Image Local Adaptive Thresholding, applies
 *    1.2px Gaussian blur + sharp binary thresholding at 3x upscale, and runs `tesseract.js`
 *    (`PSM.SINGLE_LINE` / `'7'`, `tessedit_char_whitelist: '0123456789.'`).
 * 4. Enforces strict 2-decimal `XX.XX` / `XXX.XX` Volume formatting directly into `LITRES`.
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
  volumeStripPreviewDataUrl: string | null;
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

/**
 * Fast O(W*H) Local Adaptive Contrast Equalization using a 2D Integral Image.
 * Neutralizes uneven sunlight glare across the plastic meter cover so dark 7-segment LCD bars
 * stand out uniformly whether on sunlit glare or shaded regions.
 */
function applyLocalAdaptiveContrastEqualization(
  gray: Uint8Array,
  w: number,
  h: number,
  gain: number
): Uint8Array {
  const stride = w + 1;
  const integral = new Float64Array((w + 1) * (h + 1));

  for (let y = 1; y <= h; y++) {
    let rowSum = 0;
    const gRow = (y - 1) * w;
    const iRow = y * stride;
    const prevRow = (y - 1) * stride;
    for (let x = 1; x <= w; x++) {
      rowSum += gray[gRow + (x - 1)];
      integral[iRow + x] = integral[prevRow + x] + rowSum;
    }
  }

  const rx = Math.max(16, Math.round(h * 0.48));
  const ry = Math.max(12, Math.round(h * 0.36));
  const equalized = new Uint8Array(w * h);

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - ry);
    const y1 = Math.min(h - 1, y + ry);
    const rowOff = y * w;

    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rx);
      const x1 = Math.min(w - 1, x + rx);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        integral[(y1 + 1) * stride + (x1 + 1)] -
        integral[y0 * stride + (x1 + 1)] -
        integral[(y1 + 1) * stride + x0] +
        integral[y0 * stride + x0];

      const localMean = sum / area;
      const diff = localMean - gray[rowOff + x];
      if (diff <= 3) {
        equalized[rowOff + x] = 255;
      } else {
        const val = 255 - diff * gain;
        equalized[rowOff + x] = val < 0 ? 0 : Math.round(val);
      }
    }
  }

  return equalized;
}

/**
 * Separable Gaussian blur (~1.2px radius) to fuse hairline seven-segment LCD bar gaps
 * cleanly into solid digits before final binary thresholding.
 */
function blurGrayscale1_2px(src: Uint8Array, w: number, h: number): Uint8Array {
  const kernel = [0.06, 0.21, 0.46, 0.21, 0.06];
  const half = 2;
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
 * Upscales a Volume (L) crop 3x, applies Local Adaptive Thresholding / contrast equalization,
 * blurs 1.2px to fuse 7-segment bars, and applies sharp binary thresholding.
 */
function renderVolumeAntiGlareStrip(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  gain: number,
  sharpCutoff: number
): string | null {
  const safeW = Math.max(16, Math.round(sw));
  const safeH = Math.max(16, Math.round(sh));

  // Upscale 3x with bicubic smoothing
  const targetW = Math.min(1440, Math.max(420, safeW * 3));
  const scale = targetW / safeW;
  const targetH = Math.max(36, Math.round(safeH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = targetW;
  workCanvas.height = targetH;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) return null;

  workCtx.fillStyle = '#FFFFFF';
  workCtx.fillRect(0, 0, targetW, targetH);
  workCtx.imageSmoothingEnabled = true;
  workCtx.imageSmoothingQuality = 'high';
  workCtx.drawImage(img, sx, sy, safeW, safeH, 0, 0, targetW, targetH);

  const frame = workCtx.getImageData(0, 0, targetW, targetH);
  const pixels = frame.data;
  const pixelCount = targetW * targetH;
  const gray = new Uint8Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    gray[i] = Math.round(
      0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]
    );
  }

  // 1) Local Adaptive Contrast Equalization (defeats uneven sun glare)
  const equalized = applyLocalAdaptiveContrastEqualization(gray, targetW, targetH, gain);
  // 2) 1.2px blur to fuse seven-segment gaps
  const fused = blurGrayscale1_2px(equalized, targetW, targetH);
  // 3) Sharp binary threshold
  for (let i = 0; i < pixelCount; i++) {
    const val = fused[i] <= sharpCutoff ? 0 : 255;
    const p = i * 4;
    pixels[p] = val;
    pixels[p + 1] = val;
    pixels[p + 2] = val;
    pixels[p + 3] = 255;
  }
  workCtx.putImageData(frame, 0, 0);

  const pad = 24;
  const paddedCanvas = document.createElement('canvas');
  paddedCanvas.width = targetW + pad * 2;
  paddedCanvas.height = targetH + pad * 2;
  const paddedCtx = paddedCanvas.getContext('2d');
  if (!paddedCtx) return workCanvas.toDataURL('image/png');

  paddedCtx.fillStyle = '#FFFFFF';
  paddedCtx.fillRect(0, 0, paddedCanvas.width, paddedCanvas.height);
  paddedCtx.drawImage(workCanvas, pad, pad);
  return paddedCanvas.toDataURL('image/png');
}

/**
 * Crops strictly the `Volume (L)` digit region on the verified backlit LCD screen:
 * - Primary focus: 28%–55% height of full LCD, right 70% width (directly above `Volume (L)` label),
 *   completely ignoring top `Amount` row sun glare and bottom `Density`/`Rate` boxes.
 * - Cushion pass: 25%–58% height, right 78% width in case framing shifts slightly.
 * - Also renders a compact, crisp visual preview strip of that exact `Volume (L)` window.
 */
function buildVolumeAntiGlareVariations(
  img: HTMLImageElement,
  lcdBox: NormalizedRect
): {
  volumeAntiGlareVars: string[];
  volumeStripPreviewDataUrl: string | null;
} {
  const rawX = Math.max(0, Math.floor(lcdBox.x * img.width));
  const rawY = Math.max(0, Math.floor(lcdBox.y * img.height));
  const rawW = Math.max(32, Math.min(img.width - rawX, Math.ceil(lcdBox.width * img.width)));
  const fullLcdH = Math.max(
    32,
    Math.min(img.height - rawY, Math.ceil(lcdBox.height * img.height))
  );

  // Strict Volume (L) window: 28% to 55% height, right 70% width
  const volX = rawX + Math.round(rawW * 0.3);
  const volW = Math.max(24, Math.round(rawW * 0.68));
  const volY = rawY + Math.round(fullLcdH * 0.28);
  const volH = Math.max(20, Math.round(fullLcdH * 0.27));

  // Slight cushion window: 25% to 58% height, right 78% width
  const wideX = rawX + Math.round(rawW * 0.22);
  const wideW = Math.max(24, Math.round(rawW * 0.76));
  const wideY = rawY + Math.round(fullLcdH * 0.25);
  const wideH = Math.max(20, Math.round(fullLcdH * 0.33));

  const volumeAntiGlareVars: string[] = [];
  const passes = [
    { x: volX, y: volY, w: volW, h: volH, gain: 4.4, cutoff: 175 },
    { x: volX, y: volY, w: volW, h: volH, gain: 3.2, cutoff: 155 },
    { x: wideX, y: wideY, w: wideW, h: wideH, gain: 4.0, cutoff: 170 },
  ];

  for (const pass of passes) {
    const url = renderVolumeAntiGlareStrip(
      img,
      pass.x,
      pass.y,
      pass.w,
      pass.h,
      pass.gain,
      pass.cutoff
    );
    if (url) volumeAntiGlareVars.push(url);
  }

  // Render crisp compact preview strip of strictly the `Volume (L)` window (26%..58% height, right 72%)
  let volumeStripPreviewDataUrl: string | null = null;
  try {
    const prevX = rawX + Math.round(rawW * 0.26);
    const prevW = Math.max(24, Math.round(rawW * 0.72));
    const prevY = rawY + Math.round(fullLcdH * 0.26);
    const prevH = Math.max(20, Math.round(fullLcdH * 0.32));

    const outW = Math.min(560, Math.max(280, prevW * 2));
    const outScale = outW / prevW;
    const outH = Math.max(24, Math.round(prevH * outScale));

    const prevCanvas = document.createElement('canvas');
    prevCanvas.width = outW;
    prevCanvas.height = outH;
    const prevCtx = prevCanvas.getContext('2d');
    if (prevCtx) {
      prevCtx.fillStyle = '#FFFFFF';
      prevCtx.fillRect(0, 0, outW, outH);
      prevCtx.imageSmoothingEnabled = true;
      prevCtx.imageSmoothingQuality = 'high';
      prevCtx.drawImage(img, prevX, prevY, prevW, prevH, 0, 0, outW, outH);
      volumeStripPreviewDataUrl = prevCanvas.toDataURL('image/jpeg', 0.88);
    }
  } catch {
    volumeStripPreviewDataUrl = null;
  }

  return {
    volumeAntiGlareVars,
    volumeStripPreviewDataUrl,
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

/**
 * Enforces strict 2-decimal Volume (L) formatting (`XX.XX` or `XXX.XX`) from a raw Volume crop read:
 * - `74.39` -> `74.39`
 * - `121.01` -> `121.01`
 * - `7439` (missed dot) -> `74.39`
 * - `12101` (missed dot) -> `121.01`
 * - `1245.89` (shifted dot) -> `124.59`
 */
export function enforceVolumeTwoDecimals(
  rawToken: string
): { value: number; hasDotOrFullDigits: boolean } | null {
  const clean = rawToken.trim();
  if (!clean) return null;

  if (clean.includes('.')) {
    const num = parseFloat(clean);
    if (!Number.isFinite(num) || num <= 0) return null;

    if (num >= 10000 && num < 100000) {
      const shifted = Number((num / 100).toFixed(2));
      return shifted > 0 && shifted < 1000
        ? { value: shifted, hasDotOrFullDigits: true }
        : null;
    }
    if (num >= 1000 && num < 10000) {
      const shifted = Number((num / 10).toFixed(2));
      return shifted > 0 && shifted < 1000
        ? { value: shifted, hasDotOrFullDigits: true }
        : null;
    }
    return num < 1000
      ? { value: Number(num.toFixed(2)), hasDotOrFullDigits: true }
      : null;
  }

  // Integer without decimal dot (glare dropped the `.`)
  const intNum = parseInt(clean, 10);
  if (!Number.isFinite(intNum) || intNum <= 0) return null;

  if (clean.length === 4 || clean.length === 5) {
    // `7439` -> `74.39`, `12101` -> `121.01`
    const restored = Number((intNum / 100).toFixed(2));
    return restored > 0 && restored < 1000
      ? { value: restored, hasDotOrFullDigits: true }
      : null;
  }

  if (intNum > 0 && intNum < 1000) {
    return { value: Number(intNum.toFixed(2)), hasDotOrFullDigits: false };
  }

  return null;
}

/**
 * Extracts and ranks Volume (L) candidates strictly from the anti-glare Volume OCR passes.
 * Never uses the top Amount row.
 */
export function resolveVolumeOnlyFromOcrPasses(params: {
  volumePassTexts: string[];
  fullText: string;
  activeFuelPrice?: number;
}): string | null {
  const { volumePassTexts, fullText, activeFuelPrice } = params;
  const normalizedFull = normalizeOcrDigits(fullText);

  const densityMatch = normalizedFull.match(/(?:DENSITY|DEN)[^\d]{0,12}(\d{3}\.\d{1,2})/i);
  const explicitDensity = densityMatch ? parseFloat(densityMatch[1]) : null;
  const rateMatch = normalizedFull.match(/(?:RATE|PRICE)[^\d]{0,12}(\d{2,3}\.\d{1,2})/i);
  const knownRate =
    activeFuelPrice && activeFuelPrice > 10
      ? activeFuelPrice
      : rateMatch
      ? parseFloat(rateMatch[1])
      : undefined;

  const votes = new Map<
    string,
    { value: number; count: number; hasDotOrFullDigits: boolean }
  >();

  for (const passText of volumePassTexts) {
    const cleaned = normalizeSevenSegmentDigits(passText).replace(
      /(?<=\d)\s+(?=\d)/g,
      ''
    );
    const tokens = cleaned.match(/\d+(?:\.\d{1,3})?/g) || [];
    const seenThisPass = new Set<string>();

    for (const tok of tokens) {
      const parsedRaw = parseFloat(tok);
      if (isLikelyDensity(tok, parsedRaw, explicitDensity)) continue;
      if (knownRate && Math.abs(parsedRaw - knownRate) <= 0.4) continue;

      const normalized = enforceVolumeTwoDecimals(tok);
      if (!normalized || normalized.value < 0.2 || normalized.value >= 1000) continue;

      const key = normalized.value.toFixed(2);
      if (seenThisPass.has(key)) continue;
      seenThisPass.add(key);

      const prev = votes.get(key);
      if (prev) {
        prev.count += 1;
        if (normalized.hasDotOrFullDigits) prev.hasDotOrFullDigits = true;
      } else {
        votes.set(key, {
          value: normalized.value,
          count: 1,
          hasDotOrFullDigits: normalized.hasDotOrFullDigits,
        });
      }
    }
  }

  const ranked = Array.from(votes.values()).sort((a, b) => {
    if (a.hasDotOrFullDigits !== b.hasDotOrFullDigits) {
      return a.hasDotOrFullDigits ? -1 : 1;
    }
    if (a.count !== b.count) return b.count - a.count;
    return 0;
  });

  if (ranked.length > 0) {
    return ranked[0].value.toFixed(2);
  }

  // Last-resort check for explicit "VOLUME (L)" label in Pass 1 fullText
  const volLabelMatch =
    normalizedFull.match(/(\d{1,3}\.\d{2})[^\n]{0,12}\n[^\n]*(?:VOLUME|VOL\b|LITRES?|LTR)/i) ||
    normalizedFull.match(/(?:VOLUME|VOL\b|LITRES?|LTR)[^\d]{0,18}(\d{1,3}\.\d{2})/i);
  if (volLabelMatch?.[1]) {
    const fallbackVal = enforceVolumeTwoDecimals(volLabelMatch[1]);
    if (fallbackVal && fallbackVal.value >= 0.2 && fallbackVal.value < 1000) {
      return fallbackVal.value.toFixed(2);
    }
  }

  return null;
}

function matchRateFromFullTextToFuelType(
  fullText: string,
  savedPrices?: SavedFuelPriceMap
): FuelType | null {
  if (!savedPrices) return null;
  const normalizedFull = normalizeOcrDigits(fullText);
  const rateMatch = normalizedFull.match(/(?:RATE|PRICE)[^\d]{0,12}(\d{2,3}\.\d{1,2})/i);
  if (!rateMatch?.[1]) return null;

  const detectedRate = parseFloat(rateMatch[1]);
  if (!Number.isFinite(detectedRate) || detectedRate <= 10) return null;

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

  let best: { type: FuelType; diff: number } | null = null;
  for (const item of entries) {
    const diff = Math.abs(item.price - detectedRate);
    if (diff <= 0.55 && (!best || diff < best.diff)) {
      best = { type: item.type, diff };
    }
  }

  return best?.type ?? null;
}

/**
 * Pure helper kept for unit/text checks using the strict Meter label + Volume-only rules.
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

  const detectedLitres = resolveVolumeOnlyFromOcrPasses({
    volumePassTexts: [],
    fullText: rawText,
    activeFuelPrice: knownRate,
  });

  return {
    isMeterPhoto: true,
    detectedLitres,
    detectedAmount: null,
    rawText,
  };
}

/**
 * Compresses up to 10 images, detects backlit LCD screens visually, runs Pass 1 label gate
 * (strictly excluding paper bills/receipts & nozzles/plates), then crops ONLY the `Volume (L)`
 * digit region (28%-55% height × right 70% width) with Local Adaptive Thresholding + 1.2px blur.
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
    volumeAntiGlareVars: string[];
    volumeStripPreviewDataUrl: string | null;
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
            volumeAntiGlareVars: [],
            volumeStripPreviewDataUrl: null,
          });
        } else {
          const fullOcrDataUrl = buildFullImageForLabelOcr(img);
          const { volumeAntiGlareVars, volumeStripPreviewDataUrl } =
            buildVolumeAntiGlareVariations(img, lcdCheck.cropBox);
          preparedImages.push({
            hasLcd: true,
            fullOcrDataUrl,
            volumeAntiGlareVars,
            volumeStripPreviewDataUrl,
          });
        }
      } finally {
        cleanup();
      }
    } catch {
      preparedImages.push({
        hasLcd: false,
        fullOcrDataUrl: null,
        volumeAntiGlareVars: [],
        volumeStripPreviewDataUrl: null,
      });
    }
  }

  let detectedLitres: string | null = null;
  let detectedFuelType: FuelType | null = null;
  let meterPhotoIndex: number | null = null;
  let volumeStripPreviewDataUrl: string | null = null;

  const hasAnyLcdCandidate = preparedImages.some((item) => item.hasLcd);
  if (!hasAnyLcdCandidate) {
    return {
      photoDataUrls,
      detectedLitres: null,
      detectedAmount: null,
      detectedFuelType: null,
      meterPhotoIndex: null,
      volumeStripPreviewDataUrl: null,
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
        volumeStripPreviewDataUrl = item.volumeStripPreviewDataUrl;
        detectedFuelType = matchRateFromFullTextToFuelType(fullText, savedFuelPrices);

        const resolvedRate = detectedFuelType
          ? savedFuelPrices?.[detectedFuelType] ?? activeFuelPrice
          : activeFuelPrice;

        // Pass 2: Extract ONLY `Volume (L)` digits using anti-glare single-line OCR (PSM 7)
        const volumePassTexts: string[] = [];
        try {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.SINGLE_LINE,
            tessedit_char_whitelist: '0123456789.',
          });

          for (const dataUrl of item.volumeAntiGlareVars) {
            const res = await worker.recognize(dataUrl);
            if (res.data?.text) {
              volumePassTexts.push(res.data.text);
            }
          }
        } finally {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.AUTO,
            tessedit_char_whitelist: '',
          });
        }

        detectedLitres = resolveVolumeOnlyFromOcrPasses({
          volumePassTexts,
          fullText,
          activeFuelPrice: resolvedRate,
        });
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
    detectedAmount: null,
    detectedFuelType,
    meterPhotoIndex,
    volumeStripPreviewDataUrl,
  };
}
