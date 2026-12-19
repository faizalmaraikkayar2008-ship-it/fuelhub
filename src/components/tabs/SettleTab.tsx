import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  History,
  ImageDown,
  MessageCircle,
  Pencil,
  Printer,
  X,
} from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { ActiveTab } from '../../types/fuelHub';
import { formatCurrency2 } from '../../utils/calculations';
import { exportShiftReportPhoto } from '../../utils/exportReportImage';
import { getStrings } from '../../utils/i18n';
import {
  copyShiftSummaryToClipboard,
  shareReportOnWhatsApp,
} from '../../utils/shareReport';
import { CashDenominationBreakdownCard } from '../CashDenominationBreakdownCard';
import { PrintableShiftReport } from '../PrintableShiftReport';
import { ShiftReportBreakdown } from '../ShiftReportBreakdown';

const QUICK_EDIT_LINKS: { tab: ActiveTab; label: string; desc: string }[] = [
  { tab: 'home', label: 'Pump Reading', desc: 'Opening, Closing & Pump Meters' },
  { tab: 'fuelPrice', label: 'Fuel Price', desc: 'Petrol, Diesel & Power Petrol Rates' },
  { tab: 'accounts', label: 'Accounts', desc: 'Credit Vehicles / Lorry Entries' },
  { tab: 'oil', label: 'Oil & Duty Oil', desc: 'Oil Bottles & Loose Meter Oil' },
  { tab: 'water', label: 'Distilled Water', desc: 'Battery Water Bottle Sales' },
  { tab: 'dutyPayment', label: 'Duty Payment', desc: 'Owner GPay / MD Cash / UPI' },
  { tab: 'paytm', label: 'Paytm', desc: 'Night, Yesterday & Extra Paytm' },
  { tab: 'outstanding', label: 'Outstanding', desc: 'Pending Shift Balances' },
  { tab: 'expenses', label: 'Expenses', desc: 'Tea/Food, Maintenance, Transport' },
  { tab: 'denomination', label: 'Denomination', desc: 'Currency Note Counts & Coins' },
];

export const SettleTab: React.FC<{
  suppressPrint?: boolean;
  onOpenHistory: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
  voiceActionTrigger?: { kind: 'edit' | 'completeShift'; seq: number } | null;
}> = ({
  suppressPrint = false,
  onOpenHistory,
  onNavigateTab,
  voiceActionTrigger = null,
}) => {
  const { state, summary, completeShift } = useFuelHub();
  const t = getStrings(state.language);

  const quickEditLinks: { tab: ActiveTab; label: string; desc: string }[] = [
    { tab: 'home', label: t.navHomeFull, desc: QUICK_EDIT_LINKS[0].desc },
    { tab: 'fuelPrice', label: t.navFuelPrice, desc: QUICK_EDIT_LINKS[1].desc },
    { tab: 'accounts', label: t.navAccounts, desc: QUICK_EDIT_LINKS[2].desc },
    { tab: 'oil', label: t.navOilFull, desc: QUICK_EDIT_LINKS[3].desc },
    { tab: 'water', label: t.navWater, desc: QUICK_EDIT_LINKS[4].desc },
    { tab: 'dutyPayment', label: t.navDutyPayment, desc: QUICK_EDIT_LINKS[5].desc },
    { tab: 'paytm', label: t.navPaytm, desc: QUICK_EDIT_LINKS[6].desc },
    { tab: 'outstanding', label: t.navOutstanding, desc: QUICK_EDIT_LINKS[7].desc },
    { tab: 'expenses', label: t.navExpenses, desc: QUICK_EDIT_LINKS[8].desc },
    { tab: 'denomination', label: t.navDenomination, desc: QUICK_EDIT_LINKS[9].desc },
  ];

  const [showConfirmComplete, setShowConfirmComplete] = useState(false);
  const [showQuickEdit, setShowQuickEdit] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    if (!voiceActionTrigger) return;
    if (voiceActionTrigger.kind === 'edit') {
      setShowConfirmComplete(false);
      setShowQuickEdit(true);
    } else if (voiceActionTrigger.kind === 'completeShift') {
      setShowQuickEdit(false);
      setShowConfirmComplete(true);
    }
  }, [voiceActionTrigger]);

  const isExact = Math.abs(summary.difference) < 0.01;
  const isExcess = summary.difference > 0.01;
  const isShortage = summary.difference < -0.01;

  const hasSavedDenomination =
    Boolean(state.denominationsSavedAt) ||
    Object.values(state.denominations).some((v) => String(v).trim() !== '');

  const currentShareData = {
    timestamp: new Date().toLocaleString(),
    pumps: state.pumps,
    accountEntries: state.accountEntries,
    oilSales: state.oilSales,
    dutyOil: state.dutyOil,
    waterSales: state.waterSales,
    dutyPayments: state.dutyPayments,
    paytm: state.paytm,
    expenses: state.expenses,
    denominations: state.denominations,
    summary,
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopySummary = async () => {
    const ok = await copyShiftSummaryToClipboard(currentShareData);
    if (ok) {
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    }
  };

  const handleShareWhatsApp = () => {
    shareReportOnWhatsApp(currentShareData);
  };

  const handleSavePhoto = async () => {
    if (photoStatus === 'saving') return;
    setPhotoStatus('saving');
    try {
      const ok = await exportShiftReportPhoto(currentShareData, {
        language: state.language,
        reportDate: new Date(),
      });
      if (ok) {
        setPhotoStatus('saved');
        setTimeout(() => setPhotoStatus('idle'), 2200);
      } else {
        setPhotoStatus('idle');
      }
    } catch {
      setPhotoStatus('idle');
    }
  };

  const handleConfirmComplete = () => {
    completeShift();
    setShowConfirmComplete(false);
  };

  return (
    <>
      <div className="no-print space-y-4">
        {/* Top bar with quick Shift History button */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
              {t.shiftSettlement}
            </h1>
            <p className="text-xs font-medium text-[#7A6B6B] mt-0.5">
              {t.settlementSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E6E0D6] hover:border-[#560B0B]/40 text-xs font-extrabold text-[#2A0E0E] hover:text-[#560B0B] shadow-2xs cursor-pointer shrink-0"
          >
            <History className="w-4 h-4 text-[#560B0B]" />
            <span>{t.historyBtn(state.shiftHistory.length)}</span>
          </button>
        </div>

        {/* Cards 1-5: Summary Cards -> Fuel Sales -> Account Vehicles -> Oil/Water -> Expenses/Duty Payments -> Final Sales Calculation */}
        <ShiftReportBreakdown
          data={{
            pumps: state.pumps,
            accountEntries: state.accountEntries,
            oilSales: state.oilSales,
            dutyOil: state.dutyOil,
            waterSales: state.waterSales,
            dutyPayments: state.dutyPayments,
            paytm: state.paytm,
            outstandingEntries: state.outstandingEntries,
            expenses: state.expenses,
            summary,
          }}
        />

        {/* Card 6: Saved Cash Denomination Breakdown */}
        <CashDenominationBreakdownCard
          denominations={state.denominations}
          summary={summary}
          hasSavedDenomination={hasSavedDenomination}
          onEditDenomination={() => onNavigateTab('denomination')}
        />

        {/* Edit & Complete Shift Row (Above Sharing Bar) */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setShowQuickEdit(true)}
            className="py-3.5 px-4 rounded-[16px] bg-white border border-[#E6E0D6] hover:border-[#560B0B]/40 text-[#2A0E0E] font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4 text-[#560B0B]" />
            {t.edit}
          </button>

          <button
            type="button"
            onClick={() => setShowConfirmComplete(true)}
            className="py-3.5 px-4 rounded-[16px] bg-gradient-to-r from-[#560B0B] to-[#3B0606] hover:brightness-110 text-[#EAD2AC] font-extrabold text-sm shadow-lg shadow-[#560B0B]/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#EAD2AC]" />
            {t.completeShift}
          </button>
        </div>

        {/* Action Bar Card (4 clean equal-sized buttons below Edit & Complete Shift) */}
        <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-3.5 shadow-[0_2px_10px_rgba(86,11,11,0.04)] mb-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="py-3 px-3 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-xs sm:text-sm shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>{t.whatsappBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              className="py-3 px-3 rounded-[12px] bg-[#EAD2AC] hover:brightness-95 border border-[#560B0B]/25 text-[#560B0B] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-4 h-4 stroke-[2.8] shrink-0" />
                  <span>{t.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>{t.copyBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSavePhoto}
              disabled={photoStatus === 'saving'}
              className="py-3 px-3 rounded-[12px] bg-[#3B0606] hover:bg-[#560B0B] text-[#EAD2AC] font-extrabold text-xs sm:text-sm shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              {photoStatus === 'saved' ? (
                <>
                  <Check className="w-4 h-4 stroke-[2.8] shrink-0" />
                  <span>{t.photoSaved}</span>
                </>
              ) : (
                <>
                  <ImageDown className="w-4 h-4 shrink-0" />
                  <span>
                    {photoStatus === 'saving' ? t.savingPhoto : t.savePhotoBtn}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="py-3 px-3 rounded-[12px] bg-white border-2 border-[#560B0B] text-[#560B0B] hover:bg-[#EAD2AC]/20 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>{t.savePdfBtn}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Printable view of current shift */}
      {!suppressPrint && (
        <PrintableShiftReport
          data={{
            title: 'Shift Settlement Report',
            timestamp: new Date().toLocaleString(),
            pumps: state.pumps,
            dutyOil: state.dutyOil,
            oilSales: state.oilSales,
            waterSales: state.waterSales,
            accountEntries: state.accountEntries,
            dutyPayments: state.dutyPayments,
            paytm: state.paytm,
            outstandingEntries: state.outstandingEntries,
            expenses: state.expenses,
            denominations: state.denominations,
            summary,
          }}
        />
      )}

      {/* Quick Edit Jump Modal */}
      {showQuickEdit && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setShowQuickEdit(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md max-h-[85dvh] bg-white rounded-t-3xl sm:rounded-[16px] shadow-2xl flex flex-col overflow-hidden border border-[#E6E0D6]">
            <div className="px-5 py-4 border-b border-[#E6E0D6] flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#2A0E0E]">
                  Edit Shift Figures
                </h3>
                <p className="text-xs text-[#7A6B6B]">
                  Choose a section to update entries
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickEdit(false)}
                aria-label="Close quick edit"
                className="p-2 rounded-xl text-[#7A6B6B] hover:text-[#2A0E0E] hover:bg-[#F4F1EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-2 overflow-y-auto">
              {quickEditLinks.map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => {
                    setShowQuickEdit(false);
                    onNavigateTab(item.tab);
                  }}
                  className="w-full p-3.5 rounded-[12px] bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 border border-[#E6E0D6] flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-extrabold text-[#2A0E0E]">
                      {item.label}
                    </div>
                    <div className="text-xs text-[#7A6B6B]">{item.desc}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#A3A8A2]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Complete Shift Confirmation Modal */}
      {showConfirmComplete && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setShowConfirmComplete(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-[16px] shadow-2xl p-6 space-y-4 border border-[#E6E0D6]">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-[#2A0E0E]">
                  {t.completeShiftTitle}
                </h3>
                <p className="text-xs text-[#7A6B6B] mt-1 leading-relaxed">
                  {t.completeShiftDesc}
                </p>
              </div>
            </div>

            <div className="rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6] p-3.5 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#2A0E0E] font-semibold">{t.finalNetSales}</span>
                <span className="font-black text-[#560B0B] tabular-nums">
                  {formatCurrency2(summary.finalNetSales)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#2A0E0E] font-semibold">{t.totalCashInHand}</span>
                <span className="font-black text-[#2A0E0E] tabular-nums">
                  {formatCurrency2(summary.totalCashInHand)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E6E0D6] pt-1.5">
                <span className="text-[#2A0E0E] font-semibold">{t.difference}</span>
                <span
                  className={`font-black tabular-nums ${
                    isExact
                      ? 'text-[#560B0B]'
                      : isShortage
                      ? 'text-[#DC2626]'
                      : 'text-[#2A0E0E]'
                  }`}
                >
                  {isExact
                    ? `₹0.00 (${t.cashTallyExact})`
                    : isExcess
                    ? `+${formatCurrency2(summary.difference)} (${t.excess})`
                    : `${formatCurrency2(summary.difference)} (${t.shortage})`}
                </span>
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowConfirmComplete(false)}
                className="flex-1 py-3 px-4 rounded-[12px] border border-[#E6E0D6] bg-white font-bold text-sm text-[#2A0E0E] hover:bg-[#F4F1EC] cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmComplete}
                className="flex-1 py-3 px-4 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] font-extrabold text-sm text-[#EAD2AC] shadow-md shadow-[#560B0B]/20 cursor-pointer"
              >
                {t.saveAndComplete}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
