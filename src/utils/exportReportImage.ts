import type {
  AppLanguage,
  Denominations,
  FuelType,
} from '../types/fuelHub';
import {
  calculateDutyOil,
  calculateMeterSale,
  calculatePaytm,
  formatCurrency2,
  formatLitres2,
  round2,
  toNonNegInt,
  toNum,
} from './calculations';
import { getStrings, type AppStrings } from './i18n';
import type { ShareableShiftData } from './shareReport';

const DENOM_ROWS: {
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

const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Tamil", Arial, sans-serif';

function loadLogoImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timeout = window.setTimeout(() => resolve(null), 1500);
    img.onload = () => {
      window.clearTimeout(timeout);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fillStyle: string | CanvasGradient,
  strokeStyle?: string,
  lineWidth = 1
) {
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    size?: number;
    weight?: string;
    color?: string;
    align?: CanvasTextAlign;
    maxWidth?: number;
  } = {}
) {
  const {
    size = 12,
    weight = '600',
    color = '#2A0E0E',
    align = 'left',
    maxWidth,
  } = options;
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (maxWidth !== undefined) {
    ctx.fillText(text, x, y, maxWidth);
  } else {
    ctx.fillText(text, x, y);
  }
}

function buildFilenameDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface GroupedAccount {
  name: string;
  litres: number;
  amount: number;
}

function renderReportToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  data: ShareableShiftData,
  t: AppStrings,
  logoImg: HTMLImageElement | null,
  dryRun: boolean
): number {
  const { summary } = data;
  const dutyOilCalc = calculateDutyOil(data.dutyOil);
  const paytmCalc = calculatePaytm(data.paytm);
  const totalFuelLitres = round2(
    summary.petrolLitres + summary.dieselLitres + summary.powerPetrolLitres
  );
  const combinedOilWater = round2(
    summary.totalOilSales + summary.dutyOilSales + summary.totalWaterSales
  );

  // Aggregate accounts
  const accMap = new Map<string, GroupedAccount>();
  for (const e of data.accountEntries) {
    const l = Math.max(0, toNum(e.litres));
    const existing = accMap.get(e.lorryId);
    if (existing) {
      existing.litres = round2(existing.litres + l);
      existing.amount = round2(existing.amount + e.amount);
    } else {
      accMap.set(e.lorryId, {
        name: e.lorryName,
        litres: round2(l),
        amount: round2(e.amount),
      });
    }
  }
  const groupedAccounts = Array.from(accMap.values());

  // Aggregate expenses
  const expMap = new Map<string, number>();
  for (const exp of data.expenses) {
    const cat = exp.category.trim() || 'Tea / Food';
    expMap.set(cat, round2((expMap.get(cat) || 0) + exp.amount));
  }
  const groupedExpenses = Array.from(expMap.entries());

  // Aggregate duty payments
  const dutyMap = new Map<string, number>();
  for (const dp of data.dutyPayments) {
    dutyMap.set(dp.recipientName, round2((dutyMap.get(dp.recipientName) || 0) + dp.amount));
  }
  const groupedDuty = Array.from(dutyMap.entries());

  const padX = 16;
  const cardW = width - padX * 2;
  let y = 0;

  // Full receipt white background
  if (!dryRun) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, ctx.canvas.height);
  }

  // Top Header Banner (Maroon #560B0B -> #3B0606)
  const headerH = 82;
  if (!dryRun) {
    const grad = ctx.createLinearGradient(0, 0, width, headerH);
    grad.addColorStop(0, '#560B0B');
    grad.addColorStop(1, '#3B0606');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, headerH);

    // Logo badge
    const logoSize = 46;
    const logoX = padX;
    const logoY = (headerH - logoSize) / 2;
    fillRoundedRect(
      ctx,
      logoX,
      logoY,
      logoSize,
      logoSize,
      12,
      '#3B0606',
      'rgba(234, 210, 172, 0.55)',
      1.5
    );
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, logoX + 2, logoY + 2, logoSize - 4, logoSize - 4, 10);
      ctx.clip();
      ctx.drawImage(logoImg, logoX + 2, logoY + 2, logoSize - 4, logoSize - 4);
      ctx.restore();
    } else {
      drawText(ctx, 'FH', logoX + logoSize / 2, logoY + logoSize / 2, {
        size: 16,
        weight: '900',
        color: '#EAD2AC',
        align: 'center',
      });
    }

    drawText(ctx, `FUEL HUB — ${t.shiftSettlement.toUpperCase()}`, logoX + logoSize + 12, 31, {
      size: 14,
      weight: '900',
      color: '#EAD2AC',
      maxWidth: width - (logoX + logoSize + 28),
    });
    drawText(ctx, data.timestamp, logoX + logoSize + 12, 52, {
      size: 11,
      weight: '600',
      color: '#E6E0D6',
      maxWidth: width - (logoX + logoSize + 28),
    });
  }
  y = headerH + 14;

  // Helper to draw Card Section with maroon header
  const drawCardHeader = (title: string, rightText?: string) => {
    const h = 36;
    if (!dryRun) {
      fillRoundedRect(ctx, padX, y, cardW, h, 0, '#560B0B');
      drawText(ctx, title, padX + 12, y + h / 2, {
        size: 12,
        weight: '800',
        color: '#EAD2AC',
        maxWidth: cardW - 110,
      });
      if (rightText) {
        drawText(ctx, rightText, padX + cardW - 12, y + h / 2, {
          size: 11,
          weight: '700',
          color: '#FFFFFF',
          align: 'right',
        });
      }
    }
    return h;
  };

  const drawCardFrameStart = () => y;
  const drawCardFrameEnd = (startY: number) => {
    if (!dryRun) {
      drawRoundedRect(ctx, padX, startY, cardW, y - startY, 12);
      ctx.strokeStyle = '#E6E0D6';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
  };

  const drawDivider = () => {
    if (!dryRun) {
      ctx.beginPath();
      ctx.moveTo(padX + 12, y);
      ctx.lineTo(padX + cardW - 12, y);
      ctx.strokeStyle = '#EFECE6';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };

  // --- CARD 1: FUEL SALES BREAKDOWN ---
  {
    const startY = drawCardFrameStart();
    if (!dryRun) {
      ctx.save();
      drawRoundedRect(ctx, padX, startY, cardW, 20000, 12);
      ctx.clip();
    }
    y += drawCardHeader(t.fuelSalesBreakdown, formatLitres2(totalFuelLitres));

    const fuelSections: {
      type: FuelType;
      title: string;
      totalLabel: string;
      amount: number;
      litres: number;
    }[] = [
      {
        type: 'petrol',
        title: t.petrol,
        totalLabel: t.petrolTotal,
        amount: summary.petrolAmount,
        litres: summary.petrolLitres,
      },
      {
        type: 'diesel',
        title: t.diesel,
        totalLabel: t.dieselTotal,
        amount: summary.dieselAmount,
        litres: summary.dieselLitres,
      },
      {
        type: 'powerPetrol',
        title: t.powerPetrol,
        totalLabel: t.powerPetrolTotal,
        amount: summary.powerPetrolAmount,
        litres: summary.powerPetrolLitres,
      },
    ];

    for (const sec of fuelSections) {
      const pumps = data.pumps.filter((p) => p.fuelType === sec.type);
      if (pumps.length === 0) continue;
      const activePumps = pumps.filter(
        (p) =>
          p.openingMeter.trim() !== '' ||
          p.closingMeter.trim() !== '' ||
          Boolean(p.testingDeduction)
      );

      // Section sub-bar
      if (!dryRun) {
        ctx.fillStyle = '#F9F7F4';
        ctx.fillRect(padX, y, cardW, 26);
        drawText(ctx, sec.title.toUpperCase(), padX + 12, y + 13, {
          size: 11,
          weight: '900',
          color: '#560B0B',
        });
      }
      y += 26;

      if (activePumps.length === 0) {
        if (!dryRun) {
          drawText(ctx, '—', padX + 12, y + 12, { size: 11, color: '#7A6B6B' });
        }
        y += 24;
      } else {
        for (const p of activePumps) {
          const isTesting = Boolean(p.testingDeduction);
          const calc = calculateMeterSale(
            p.openingMeter,
            p.closingMeter,
            p.pricePerLitre,
            isTesting
          );
          if (!dryRun) {
            const label = `${sec.title} ${t.pumpWord} ${p.pumpNumber}${
              isTesting ? ' (-5L Test)' : ''
            }`;
            drawText(ctx, label, padX + 12, y + 13, {
              size: 11.5,
              weight: '700',
              color: '#2A0E0E',
              maxWidth: cardW - 185,
            });
            drawText(ctx, formatLitres2(calc.litresSold), padX + cardW - 102, y + 13, {
              size: 11,
              weight: '700',
              color: '#7A6B6B',
              align: 'right',
            });
            drawText(ctx, formatCurrency2(calc.totalAmount), padX + cardW - 12, y + 13, {
              size: 11.5,
              weight: '800',
              color: '#2A0E0E',
              align: 'right',
            });
          }
          y += 25;
          drawDivider();
        }
      }

      // Section subtotal row
      if (!dryRun) {
        ctx.fillStyle = '#F4F1EC';
        ctx.fillRect(padX, y, cardW, 28);
        drawText(
          ctx,
          `${sec.totalLabel} (${formatLitres2(sec.litres)})`,
          padX + 12,
          y + 14,
          { size: 11, weight: '800', color: '#2A0E0E', maxWidth: cardW - 120 }
        );
        drawText(ctx, formatCurrency2(sec.amount), padX + cardW - 12, y + 14, {
          size: 12,
          weight: '900',
          color: '#560B0B',
          align: 'right',
        });
      }
      y += 28;
    }

    // Total Fuel Sales maroon footer
    if (!dryRun) {
      ctx.fillStyle = '#560B0B';
      ctx.fillRect(padX, y, cardW, 36);
      drawText(ctx, t.totalFuelSales, padX + 12, y + 18, {
        size: 11.5,
        weight: '800',
        color: '#FFFFFF',
      });
      drawText(
        ctx,
        formatCurrency2(summary.totalFuelSales),
        padX + cardW - 12,
        y + 18,
        { size: 14, weight: '900', color: '#EAD2AC', align: 'right' }
      );
      ctx.restore();
    }
    y += 36;
    drawCardFrameEnd(startY);
  }
  y += 12;

  // --- CARD 2: ACCOUNT VEHICLES BREAKDOWN ---
  {
    const startY = drawCardFrameStart();
    if (!dryRun) {
      ctx.save();
      drawRoundedRect(ctx, padX, startY, cardW, 20000, 12);
      ctx.clip();
    }
    y += drawCardHeader(t.accountVehiclesBreakdown, `${groupedAccounts.length}`);

    if (groupedAccounts.length === 0) {
      if (!dryRun) {
        drawText(ctx, t.noTransactionsAccount, padX + 12, y + 15, {
          size: 11,
          color: '#7A6B6B',
          maxWidth: cardW - 24,
        });
      }
      y += 30;
    } else {
      for (const acc of groupedAccounts) {
        if (!dryRun) {
          drawText(ctx, acc.name.toUpperCase(), padX + 12, y + 14, {
            size: 11.5,
            weight: '800',
            color: '#2A0E0E',
            maxWidth: cardW - 180,
          });
          drawText(
            ctx,
            acc.litres > 0 ? formatLitres2(acc.litres) : '—',
            padX + cardW - 102,
            y + 14,
            { size: 11, weight: '700', color: '#7A6B6B', align: 'right' }
          );
          drawText(ctx, formatCurrency2(acc.amount), padX + cardW - 12, y + 14, {
            size: 11.5,
            weight: '900',
            color: '#2A0E0E',
            align: 'right',
          });
        }
        y += 28;
        drawDivider();
      }
    }

    if (!dryRun) {
      ctx.fillStyle = '#560B0B';
      ctx.fillRect(padX, y, cardW, 34);
      drawText(ctx, t.totalAccountCredit, padX + 12, y + 17, {
        size: 11,
        weight: '800',
        color: '#FFFFFF',
      });
      drawText(
        ctx,
        formatCurrency2(summary.totalAccountCredit),
        padX + cardW - 12,
        y + 17,
        { size: 13.5, weight: '900', color: '#EAD2AC', align: 'right' }
      );
      ctx.restore();
    }
    y += 34;
    drawCardFrameEnd(startY);
  }
  y += 12;

  // --- CARD 3: OIL, DUTY OIL & DISTILLED WATER ---
  {
    const startY = drawCardFrameStart();
    if (!dryRun) {
      ctx.save();
      drawRoundedRect(ctx, padX, startY, cardW, 20000, 12);
      ctx.clip();
    }
    y += drawCardHeader(t.oilDutyWaterCard);

    const hasDutyOil =
      dutyOilCalc.litresSold > 0 ||
      data.dutyOil.openingReading.trim() !== '' ||
      data.dutyOil.closingReading.trim() !== '';

    if (data.oilSales.length === 0 && !hasDutyOil && data.waterSales.length === 0) {
      if (!dryRun) {
        drawText(ctx, '—', padX + 12, y + 14, { size: 11, color: '#7A6B6B' });
      }
      y += 28;
    } else {
      for (const o of data.oilSales) {
        if (!dryRun) {
          drawText(
            ctx,
            `${o.oilName} (${o.bottles} × ${formatCurrency2(o.pricePerBottle)})`,
            padX + 12,
            y + 14,
            { size: 11.5, weight: '700', color: '#2A0E0E', maxWidth: cardW - 115 }
          );
          drawText(ctx, formatCurrency2(o.totalAmount), padX + cardW - 12, y + 14, {
            size: 11.5,
            weight: '800',
            color: '#2A0E0E',
            align: 'right',
          });
        }
        y += 27;
        drawDivider();
      }
      if (hasDutyOil) {
        if (!dryRun) {
          drawText(
            ctx,
            `${t.dutyOilSalesLine} (${formatLitres2(dutyOilCalc.litresSold)})`,
            padX + 12,
            y + 14,
            { size: 11.5, weight: '700', color: '#2A0E0E', maxWidth: cardW - 115 }
          );
          drawText(
            ctx,
            formatCurrency2(dutyOilCalc.totalAmount),
            padX + cardW - 12,
            y + 14,
            { size: 11.5, weight: '800', color: '#2A0E0E', align: 'right' }
          );
        }
        y += 27;
        drawDivider();
      }
      for (const w of data.waterSales) {
        if (!dryRun) {
          drawText(
            ctx,
            `${t.navWater} (${w.bottles} × ${formatCurrency2(w.pricePerBottle)})`,
            padX + 12,
            y + 14,
            { size: 11.5, weight: '700', color: '#2A0E0E', maxWidth: cardW - 115 }
          );
          drawText(ctx, formatCurrency2(w.totalAmount), padX + cardW - 12, y + 14, {
            size: 11.5,
            weight: '800',
            color: '#2A0E0E',
            align: 'right',
          });
        }
        y += 27;
        drawDivider();
      }
    }

    if (!dryRun) {
      ctx.fillStyle = '#EAD2AC';
      ctx.fillRect(padX, y, cardW, 32);
      drawText(ctx, `${t.oilSalesLine} + ${t.waterSalesLine}`, padX + 12, y + 16, {
        size: 11,
        weight: '900',
        color: '#560B0B',
        maxWidth: cardW - 115,
      });
      drawText(ctx, formatCurrency2(combinedOilWater), padX + cardW - 12, y + 16, {
        size: 13,
        weight: '900',
        color: '#560B0B',
        align: 'right',
      });
      ctx.restore();
    }
    y += 32;
    drawCardFrameEnd(startY);
  }
  y += 12;

  // --- CARD 4: EXPENSES & DUTY PAYMENTS ---
  {
    const startY = drawCardFrameStart();
    if (!dryRun) {
      ctx.save();
      drawRoundedRect(ctx, padX, startY, cardW, 20000, 12);
      ctx.clip();
    }
    y += drawCardHeader(t.expensesDutyCard);

    // Expenses sub-section
    if (!dryRun) {
      ctx.fillStyle = '#F9F7F4';
      ctx.fillRect(padX, y, cardW, 26);
      drawText(ctx, t.navExpenses.toUpperCase(), padX + 12, y + 13, {
        size: 11,
        weight: '900',
        color: '#560B0B',
      });
      drawText(ctx, formatCurrency2(summary.totalExpenses), padX + cardW - 12, y + 13, {
        size: 11.5,
        weight: '900',
        color: '#DC2626',
        align: 'right',
      });
    }
    y += 26;

    if (groupedExpenses.length === 0) {
      if (!dryRun) {
        drawText(ctx, '—', padX + 12, y + 12, { size: 11, color: '#7A6B6B' });
      }
      y += 24;
    } else {
      for (const [cat, total] of groupedExpenses) {
        if (!dryRun) {
          drawText(ctx, cat, padX + 12, y + 13, {
            size: 11.5,
            weight: '700',
            color: '#2A0E0E',
            maxWidth: cardW - 115,
          });
          drawText(ctx, formatCurrency2(total), padX + cardW - 12, y + 13, {
            size: 11.5,
            weight: '800',
            color: '#DC2626',
            align: 'right',
          });
        }
        y += 25;
        drawDivider();
      }
    }

    // Duty Payments sub-section
    if (!dryRun) {
      ctx.fillStyle = '#F9F7F4';
      ctx.fillRect(padX, y, cardW, 26);
      drawText(ctx, t.navDutyPayment.toUpperCase(), padX + 12, y + 13, {
        size: 11,
        weight: '900',
        color: '#560B0B',
      });
      drawText(
        ctx,
        formatCurrency2(summary.totalDutyPayments),
        padX + cardW - 12,
        y + 13,
        { size: 11.5, weight: '900', color: '#560B0B', align: 'right' }
      );
    }
    y += 26;

    if (groupedDuty.length === 0) {
      if (!dryRun) {
        drawText(ctx, '—', padX + 12, y + 12, { size: 11, color: '#7A6B6B' });
      }
      y += 24;
    } else {
      for (const [name, total] of groupedDuty) {
        if (!dryRun) {
          drawText(ctx, name, padX + 12, y + 13, {
            size: 11.5,
            weight: '700',
            color: '#2A0E0E',
            maxWidth: cardW - 115,
          });
          drawText(ctx, formatCurrency2(total), padX + cardW - 12, y + 13, {
            size: 11.5,
            weight: '800',
            color: '#2A0E0E',
            align: 'right',
          });
        }
        y += 25;
        drawDivider();
      }
    }

    if (!dryRun) ctx.restore();
    drawCardFrameEnd(startY);
  }
  y += 12;

  // --- CARD 5: FINAL SALES CALCULATION ---
  {
    const startY = drawCardFrameStart();
    if (!dryRun) {
      ctx.save();
      drawRoundedRect(ctx, padX, startY, cardW, 20000, 12);
      ctx.clip();
    }
    y += drawCardHeader(t.finalSalesCalculation);

    const calcRows: {
      label: string;
      val: number;
      tone: 'normal' | 'gross' | 'deduct' | 'net';
    }[] = [
      { label: t.fuelSalesLine, val: summary.totalFuelSales, tone: 'normal' },
      { label: `(+) ${t.oilSalesLine}`, val: summary.totalOilSales, tone: 'normal' },
      { label: `(+) ${t.dutyOilSalesLine}`, val: summary.dutyOilSales, tone: 'normal' },
      { label: `(+) ${t.waterSalesLine}`, val: summary.totalWaterSales, tone: 'normal' },
      { label: t.totalGrossSales, val: summary.totalGrossSales, tone: 'gross' },
      { label: `(-) ${t.accountCreditLine}`, val: summary.totalAccountCredit, tone: 'deduct' },
      {
        label: `(-) ${t.todayPaytmLine} (${formatCurrency2(paytmCalc.normalPaytm)} + ${formatCurrency2(
          paytmCalc.extraPaytm
        )})`,
        val: summary.todayPaytm,
        tone: 'deduct',
      },
      { label: `(-) ${t.totalExpensesLine}`, val: summary.totalExpenses, tone: 'deduct' },
      { label: `(-) ${t.dutyPaymentsLine}`, val: summary.totalDutyPayments, tone: 'deduct' },
      { label: t.netSales, val: summary.netSales, tone: 'net' },
      { label: `(-) ${t.outstandingLine}`, val: summary.totalOutstanding, tone: 'deduct' },
    ];

    for (const row of calcRows) {
      const h = row.tone === 'gross' || row.tone === 'net' ? 30 : 25;
      if (!dryRun) {
        if (row.tone === 'gross') {
          ctx.fillStyle = '#EAD2AC';
          ctx.fillRect(padX, y, cardW, h);
        } else if (row.tone === 'net') {
          ctx.fillStyle = '#F4F1EC';
          ctx.fillRect(padX, y, cardW, h);
        }
        drawText(ctx, row.label, padX + 12, y + h / 2, {
          size: row.tone === 'gross' || row.tone === 'net' ? 12 : 11.5,
          weight: row.tone === 'gross' || row.tone === 'net' ? '900' : '600',
          color: row.tone === 'gross' ? '#560B0B' : '#2A0E0E',
          maxWidth: cardW - 115,
        });
        drawText(ctx, formatCurrency2(row.val), padX + cardW - 12, y + h / 2, {
          size: row.tone === 'gross' || row.tone === 'net' ? 12.5 : 11.5,
          weight: '900',
          color:
            row.tone === 'deduct'
              ? '#DC2626'
              : row.tone === 'gross'
              ? '#560B0B'
              : '#2A0E0E',
          align: 'right',
        });
      }
      y += h;
      if (row.tone === 'normal' || row.tone === 'deduct') drawDivider();
    }

    // FINAL NET SALES highlight bar
    if (!dryRun) {
      ctx.fillStyle = '#560B0B';
      ctx.fillRect(padX, y, cardW, 44);
      drawText(ctx, t.finalNetSales, padX + 12, y + 16, {
        size: 12.5,
        weight: '900',
        color: '#EAD2AC',
      });
      drawText(ctx, t.expectedCashInHand, padX + 12, y + 32, {
        size: 10,
        weight: '600',
        color: '#E6E0D6',
      });
      drawText(
        ctx,
        formatCurrency2(summary.finalNetSales),
        padX + cardW - 12,
        y + 22,
        { size: 16, weight: '900', color: '#EAD2AC', align: 'right' }
      );
      ctx.restore();
    }
    y += 44;
    drawCardFrameEnd(startY);
  }
  y += 12;

  // --- CARD 6: SAVED CASH DENOMINATION ---
  {
    const startY = drawCardFrameStart();
    if (!dryRun) {
      ctx.save();
      drawRoundedRect(ctx, padX, startY, cardW, 20000, 12);
      ctx.clip();
    }
    y += drawCardHeader(t.savedCashDenomination);

    for (const row of DENOM_ROWS) {
      const rawVal = data.denominations[row.key];
      const count =
        row.multiplier === null
          ? Math.max(0, toNum(rawVal))
          : toNonNegInt(rawVal);
      const rowTotal = row.multiplier === null ? count : count * row.multiplier;

      if (!dryRun) {
        const noteLabel = row.key === 'coins' ? t.coins : row.label;
        const leftText =
          row.multiplier !== null ? `${noteLabel}  ×  ${count}` : noteLabel;
        drawText(ctx, leftText, padX + 12, y + 13, {
          size: 11.5,
          weight: '700',
          color: '#2A0E0E',
        });
        drawText(ctx, formatCurrency2(rowTotal), padX + cardW - 12, y + 13, {
          size: 11.5,
          weight: '800',
          color: '#2A0E0E',
          align: 'right',
        });
      }
      y += 25;
      drawDivider();
    }

    // Total Cash in Hand bar
    if (!dryRun) {
      ctx.fillStyle = '#560B0B';
      ctx.fillRect(padX, y, cardW, 34);
      drawText(ctx, t.totalCashInHand, padX + 12, y + 17, {
        size: 11,
        weight: '800',
        color: '#FFFFFF',
      });
      drawText(
        ctx,
        formatCurrency2(summary.totalCashInHand),
        padX + cardW - 12,
        y + 17,
        { size: 14, weight: '900', color: '#EAD2AC', align: 'right' }
      );
    }
    y += 34;

    // Difference banner
    const isExact = Math.abs(summary.difference) < 0.01;
    const isExcess = summary.difference > 0.01;
    const diffTitle = isExact
      ? t.cashTallyExact
      : isExcess
      ? t.excess
      : t.shortage;
    const diffDisplay = isExact
      ? '₹0.00'
      : isExcess
      ? `+${formatCurrency2(summary.difference)}`
      : formatCurrency2(summary.difference);

    if (!dryRun) {
      ctx.fillStyle = isExact ? '#EAD2AC' : isExcess ? '#3B0606' : '#FEF2F2';
      ctx.fillRect(padX, y, cardW, 36);
      drawText(ctx, diffTitle, padX + 12, y + 18, {
        size: 11.5,
        weight: '900',
        color: isExact ? '#560B0B' : isExcess ? '#EAD2AC' : '#DC2626',
      });
      drawText(ctx, diffDisplay, padX + cardW - 12, y + 18, {
        size: 13.5,
        weight: '900',
        color: isExact ? '#560B0B' : isExcess ? '#EAD2AC' : '#DC2626',
        align: 'right',
      });
      ctx.restore();
    }
    y += 36;
    drawCardFrameEnd(startY);
  }

  // Footer
  y += 14;
  if (!dryRun) {
    drawText(ctx, 'Fuel Hub • https://fuelhub-one.vercel.app', width / 2, y + 6, {
      size: 10,
      weight: '700',
      color: '#7A6B6B',
      align: 'center',
    });
  }
  y += 22;

  return y;
}

export async function exportShiftReportPhoto(
  data: ShareableShiftData,
  options: {
    language?: AppLanguage;
    reportDate?: Date;
  } = {}
): Promise<boolean> {
  if (typeof document === 'undefined') return false;

  const t = getStrings(options.language || 'en');
  const logicalWidth = 420;
  const pixelRatio = 3;
  const filename = `FuelHub-Shift-${buildFilenameDate(
    options.reportDate || new Date()
  )}.png`;

  const logoImg = await loadLogoImage('/maroon-logo.png');

  // Pass 1: Measure full receipt height accurately
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = logicalWidth;
  measureCanvas.height = 100;
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) return false;

  const totalHeight = Math.ceil(
    renderReportToCanvas(measureCtx, logicalWidth, data, t, logoImg, true)
  );

  // Pass 2: Render razor-sharp 3x HD receipt PNG
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = logicalWidth * pixelRatio;
  exportCanvas.height = totalHeight * pixelRatio;
  const ctx = exportCanvas.getContext('2d');
  if (!ctx) return false;

  ctx.scale(pixelRatio, pixelRatio);
  renderReportToCanvas(ctx, logicalWidth, data, t, logoImg, false);

  const blob = await new Promise<Blob | null>((resolve) =>
    exportCanvas.toBlob((b) => resolve(b), 'image/png', 1.0)
  );
  if (!blob) return false;

  // Trigger direct PNG download to phone gallery / downloads
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  // Also trigger mobile Web Share with image file when supported
  try {
    const file = new File([blob], filename, { type: 'image/png' });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        files: [file],
        title: `Fuel Hub — ${filename}`,
      });
    }
  } catch (err) {
    // Ignore user cancellation; download already completed
    void err;
  }

  return true;
}
