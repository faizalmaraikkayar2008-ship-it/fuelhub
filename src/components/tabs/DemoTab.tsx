import React, { useState } from 'react';
import {
  ArrowRight,
  Banknote,
  BookOpen,
  CheckCircle2,
  Droplet,
  Fuel,
  Gauge,
  Languages,
  Mic,
  Sparkles,
  Truck,
  Wallet,
} from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { ActiveTab } from '../../types/fuelHub';

interface DemoTabProps {
  onNavigateTab: (tab: ActiveTab) => void;
  onOpenVoiceEntry: () => void;
}

interface GuideStep {
  stepNum: number;
  icon: React.FC<{ className?: string }>;
  titleEn: string;
  titleTa: string;
  summaryEn: string;
  summaryTa: string;
  bulletsEn: string[];
  bulletsTa: string[];
  tipEn: string;
  tipTa: string;
  actionLabelEn: string;
  actionLabelTa: string;
  targetTab?: ActiveTab;
  isVoice?: boolean;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    stepNum: 1,
    icon: Fuel,
    titleEn: 'Start Shift & Fuel Price',
    titleTa: 'ஷிப்ட் தொடக்கம் & எரிபொருள் விலை',
    summaryEn:
      'Tap "Start Shift" on the welcome screen, then set today’s Petrol, Diesel, and Power Petrol prices once.',
    summaryTa:
      'முகப்பு திரையில் "Start Shift" அழுத்தி உள்ளே வந்து, இன்றைய பெட்ரோல், டீசல், பவர் பெட்ரோல் விலையை ஒருமுறை செட் செய்யவும்.',
    bulletsEn: [
      'Open the Top-Right Menu (⋮) → Fuel Price to enter today’s rate or use Auto-Fetch.',
      'Saved fuel prices stay permanently across shifts and never reset on Complete Shift.',
      'Price boxes on Pump Reading & Accounts are locked automatically so nobody changes a rate by mistake.',
    ],
    bulletsTa: [
      'வலது மேல் மெனு (⋮) → எரிபொருள் விலை சென்று இன்றைய விலையை உள்ளிடவும் (அல்லது Auto-Fetch பயன்படுத்தவும்).',
      'சேமித்த விலை ஷிப்ட் முடிந்தாலும் அழியாது; அடுத்த ஷிப்டுக்கும் தானாகவே வரும்.',
      'பம்ப் ரீடிங் & கடன் கணக்கு பக்கங்களில் விலை பூட்டப்பட்டிருக்கும் (Lock); தவறுதலாக மாறாது.',
    ],
    tipEn: 'You can also set how many pumps your bunk has inside (⋮) → Pump Setup.',
    tipTa: 'உங்கள் பங்க்கில் உள்ள பம்புகளின் எண்ணிக்கையை (⋮) → பம்ப் அமைப்பு பகுதியில் மாற்றலாம்.',
    actionLabelEn: 'Open Fuel Price',
    actionLabelTa: 'எரிபொருள் விலை திறக்க',
    targetTab: 'fuelPrice',
  },
  {
    stepNum: 2,
    icon: Gauge,
    titleEn: 'Pump Reading & Testing (-5 L)',
    titleTa: 'பம்ப் ரீடிங் & டெஸ்டிங் (-5 L)',
    summaryEn:
      'Enter Opening Meter and Closing Meter for each pump. Every number saves live to your phone.',
    summaryTa:
      'ஒவ்வொரு பம்பிலும் ஆரம்ப மீட்டர் (Opening) மற்றும் இறுதி மீட்டர் (Closing) எண்ணை உள்ளிடவும். உடனுக்குடன் சேமிக்கப்படும்.',
    bulletsEn: [
      'Opening Meter remains saved throughout your entire shift until you press Complete Shift.',
      'Litres Sold and Amount (₹) calculate immediately as you type.',
      'Check "Testing (-5 L)" inside any pump card to deduct 5 litres from that pump’s sales.',
    ],
    bulletsTa: [
      'ஷிப்ட் முடித்து "கணக்கு முடித்தல்" (Complete Shift) அழுத்தும் வரை ஆரம்ப மீட்டர் சேமிக்கப்பட்டிருக்கும்.',
      'டைப் செய்யும் போதே விற்ற லிட்டர் & தொகை (₹) தானாக கணக்கிடப்படும்.',
      '5 லிட்டர் டெஸ்டிங் எடுத்தால், அந்த பம்ப் கார்டில் உள்ள "Testing (-5 L)" பெட்டியை டிக் செய்யவும் — 5 லிட்டர் தானாக குறையும்.',
    ],
    tipEn: 'Category totals (Petrol, Diesel, Power Petrol) and Total Fuel Sales update live at the top.',
    tipTa: 'பெட்ரோல், டீசல், பவர் பெட்ரோல் மற்றும் மொத்த விற்பனை உடனுக்குடன் மேலே காட்டப்படும்.',
    actionLabelEn: 'Go to Pump Reading',
    actionLabelTa: 'பம்ப் ரீடிங் செல்ல',
    targetTab: 'home',
  },
  {
    stepNum: 3,
    icon: Truck,
    titleEn: 'Accounts (Credit Lorries)',
    titleTa: 'கடன் கணக்கு (லாரிகள்)',
    summaryEn:
      'Tap a saved lorry/account pill, enter Litres, choose Fuel Type, and tap ADD ENTRY.',
    summaryTa:
      'சேமிக்கப்பட்ட லாரி/வாடிக்கையாளர் பெயரைத் தொட்டு, லிட்டர் மற்றும் எரிபொருள் வகையைத் தேர்ந்தெடுத்து ADD ENTRY அழுத்தவும்.',
    bulletsEn: [
      'Selected account highlights in Warm Cream—no Vehicle Number field needed.',
      'Price / Litre syncs automatically from Fuel Price settings and calculates Amount (Litres × Price).',
      'Multiple entries for the same lorry during one shift automatically group and sum inside its card.',
    ],
    bulletsTa: [
      'தேர்ந்தெடுத்த கணக்கு மஞ்சள் நிறத்தில் தெரியும்; வாகன எண் உள்ளிடத் தேவையில்லை.',
      'லிட்டர் விலை எரிபொருள் விலை அமைப்பிலிருந்து தானாக வரும்; மொத்த தொகை கணக்கிடப்படும்.',
      'ஒரே லாரிக்கு பல முறை எரிபொருள் போட்டாலும் அந்த கார்டுக்குள் தானாக மொத்தமாக சேர்ந்துவிடும்.',
    ],
    tipEn: 'Add new credit lorry names anytime using the Add Account box at the bottom.',
    tipTa: 'புதிய லாரி கணக்கை பக்கத்தின் கீழே உள்ள Add Account மூலம் சேர்க்கலாம்.',
    actionLabelEn: 'Open Accounts',
    actionLabelTa: 'கடன் கணக்கு திறக்க',
    targetTab: 'accounts',
  },
  {
    stepNum: 4,
    icon: Droplet,
    titleEn: 'Oil, Distilled Water & Duty Payment',
    titleTa: 'ஆயில், டிஸ்டில்ட் வாட்டர் & டியூட்டி பேமெண்ட்',
    summaryEn:
      'Record 2T/4T Oil packets, Duty Oil meters, Distilled Water bottles, and cash/UPI Duty Payments.',
    summaryTa:
      'ஆயில் பாக்கெட், டியூட்டி ஆயில் மீட்டர், வாட்டர் பாட்டில் விற்பனை மற்றும் ஓனர்/மேனேஜர் பணம் ஒப்படைப்பைப் பதிவு செய்யவும்.',
    bulletsEn: [
      'Oil: Duplicate oil names added in the same shift auto-merge quantities & totals cleanly.',
      'Distilled Water: Simply enter Quantity and Price per Bottle, then tap Add Sale.',
      'Duty Payment: Pick preset recipients (Owner GPay, MD Cash, Matram GPay, Manager UPI) or add new ones.',
    ],
    bulletsTa: [
      'ஆயில்: ஒரே ஷிப்டில் ஒரே ஆயிலை மீண்டும் சேர்த்தால் அளவும் தொகையும் தானாக ஒன்றாகக் கூட்டப்படும்.',
      'டிஸ்டில்ட் வாட்டர்: எண்ணிக்கை மற்றும் பாட்டில் விலையை மட்டும் போட்டு Add Sale அழுத்தவும்.',
      'டியூட்டி பேமெண்ட்: Owner GPay, MD Cash, Matram GPay, Manager UPI போன்றவற்றை விரைவாகத் தேர்வு செய்யலாம்.',
    ],
    tipEn: 'Deleted something by mistake? Tap UNDO on the 5-second toast at the bottom!',
    tipTa: 'தவறுதலாக நீக்கிவிட்டால் 5 வினாடிக்குள் கீழே வரும் UNDO பட்டனை அழுத்தி திரும்பப் பெறலாம்!',
    actionLabelEn: 'Open Oil & Duty Oil',
    actionLabelTa: 'ஆயில் பக்கம் திறக்க',
    targetTab: 'oil',
  },
  {
    stepNum: 5,
    icon: Wallet,
    titleEn: 'Paytm, Expenses, Outstanding & Denomination',
    titleTa: 'பேடிஎம், செலவுகள், அவுட்ஸ்டாண்டிங் & பணம் எண்ணிக்கை',
    summaryEn:
      'Close out digital collections, bunk expenses, pending balances, and physical cash notes.',
    summaryTa:
      'பேடிஎம் கணக்கு, பங்க் செலவுகள், நிலுவைத் தொகை மற்றும் கையில் உள்ள ரூபாய் நோட்டுகளை உள்ளிடவும்.',
    bulletsEn: [
      'Paytm: Enter Night Paytm − Yesterday Paytm = Normal Paytm + Extra = Today Paytm.',
      'Expenses: Pick a category (Tea / Food, Transport, Maintenance, Cleaning) and Amount.',
      'Outstanding & Denomination: Save pending balance and count ₹500 to Coins to spot Excess / Shortage.',
    ],
    bulletsTa: [
      'பேடிஎம்: இரவு பேடிஎம் − நேற்று பேடிஎம் = நார்மல் + எக்ஸ்ட்ரா = இன்றைய பேடிஎம் என தானாக கணக்கிடும்.',
      'செலவுகள்: வகை (Tea/Food, Transport, Maintenance, Cleaning) மற்றும் தொகையை உள்ளிடவும்.',
      'பணம் எண்ணிக்கை: ₹500 முதல் சில்லறை வரை எண்ணிக்கையை போட்டால் கையில் உள்ள பணமும் வித்தியாசமும் தெரியும்.',
    ],
    tipEn: 'Access Expenses, Water, Duty Payment, Outstanding, and Denomination from the Top-Left Menu (☰).',
    tipTa: 'செலவுகள், வாட்டர், டியூட்டி பேமெண்ட், பணம் எண்ணிக்கை ஆகியவற்றை இடது மேல் மெனு (☰) மூலம் திறக்கலாம்.',
    actionLabelEn: 'Open Paytm',
    actionLabelTa: 'பேடிஎம் திறக்க',
    targetTab: 'paytm',
  },
  {
    stepNum: 6,
    icon: Mic,
    titleEn: 'Voice Entry (🎤 Tamil & English)',
    titleTa: 'குரல் பதிவு (🎤 தமிழ் & ஆங்கிலம்)',
    summaryEn:
      'Tap "🎤 Speak" on any data page or in (⋮) → Voice Entry to fill entries hands-free by speaking.',
    summaryTa:
      'எந்த பக்கத்திலும் உள்ள "🎤 Speak" அல்லது (⋮) → குரல் பதிவு அழுத்தி பேசினாலே தானாக என்ட்ரி ஆகிவிடும்.',
    bulletsEn: [
      'Choose தமிழ் (ta-IN) or English (en-IN). Mic stays open continuously even if you pause.',
      'Examples: "Blue Bird 50 litres diesel entry" or "ப்ளூ பேர்ட் 50 லிட்டர் டீசல் என்ட்ரி".',
      'Say "Entry", "என்ட்ரி", "Save", or "சேவ்" at the end to auto-save immediately.',
    ],
    bulletsTa: [
      'தமிழ் (ta-IN) அல்லது English (en-IN) தேர்வு செய்யலாம். பேசும்போது இடைவெளி விட்டாலும் மைக் கட் ஆகாது.',
      'உதாரணம்: "ப்ளூ பேர்ட் 50 லிட்டர் டீசல் என்ட்ரி" அல்லது "டீ 100 ரூபாய் என்ட்ரி".',
      'வாக்கியத்தின் முடிவில் "என்ட்ரி" (Entry) அல்லது "சேவ்" (Save) என்று சொன்னால் உடனே தானாக சேமிக்கப்படும்.',
    ],
    tipEn: 'Always check the live transcript preview—you can also edit or tap Save manually.',
    tipTa: 'திரையில் தோன்றும் எழுத்து சரியாக உள்ளதா எனப் பார்த்து உடனே சேமிக்கலாம்.',
    actionLabelEn: 'Try Voice Entry Now',
    actionLabelTa: 'குரல் பதிவை முயற்சிக்க',
    isVoice: true,
  },
  {
    stepNum: 7,
    icon: CheckCircle2,
    titleEn: 'Settle, Share & Complete Shift',
    titleTa: 'கணக்கு முடித்தல், பகிர்தல் & ஷிப்ட் நிறைவு',
    summaryEn:
      'Review the complete step-by-step Settle report, share via WhatsApp / 4K Photo / PDF, and Complete Shift.',
    summaryTa:
      'இறுதி நிகர விற்பனையை சரிபார்த்து WhatsApp, HD புகைப்படம் அல்லது PDF ஆக பகிர்ந்து "Complete Shift" அழுத்தவும்.',
    bulletsEn: [
      'Check Gross Sales − Deductions − Outstanding = FINAL NET SALES and Excess / Shortage.',
      'Use Edit & Complete Shift first, or tap WhatsApp, Copy, Save Photo (HD PNG), or Save PDF below.',
      'Complete Shift saves the full report to Shift History and cleanly resets meters & entries for the next shift.',
    ],
    bulletsTa: [
      'மொத்த விற்பனை, கழிவுகள், இறுதி நிகர விற்பனை (FINAL NET SALES) மற்றும் பண வித்தியாசத்தை சரிபார்க்கவும்.',
      'கீழே உள்ள Edit / Complete Shift அல்லது WhatsApp, Copy, Save Photo (HD), Save PDF பட்டன்களைப் பயன்படுத்தவும்.',
      'Complete Shift அழுத்தினால் அறிக்கை Shift History-ல் சேமிக்கப்பட்டு அடுத்த ஷிப்டுக்கு அனைத்தும் புதிதாக தயாராகும்.',
    ],
    tipEn: 'Past shift reports stay stored in Top-Left Menu (☰) → Shift History for re-printing anytime.',
    tipTa: 'பழைய ஷிப்ட் கணக்குகளை எப்போது வேண்டுமானாலும் (☰) → Shift History-ல் பார்க்கலாம்.',
    actionLabelEn: 'Go to Settle',
    actionLabelTa: 'கணக்கு முடித்தல் செல்ல',
    targetTab: 'settle',
  },
];

export const DemoTab: React.FC<DemoTabProps> = ({
  onNavigateTab,
  onOpenVoiceEntry,
}) => {
  const { state, setLanguage } = useFuelHub();
  const isTa = state.language === 'ta';
  const [activeStep, setActiveStep] = useState<number>(1);

  return (
    <div className="space-y-4">
      {/* Top Banner Card with Quick Bilingual Toggle */}
      <section className="rounded-[16px] bg-gradient-to-br from-[#560B0B] to-[#3B0606] text-white p-4 shadow-md border border-[#560B0B]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAD2AC]/15 border border-[#EAD2AC]/30 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#EAD2AC]" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#EAD2AC]">
                <Sparkles className="w-3 h-3" />
                {isTa ? 'புதிய பணியாளர்களுக்கான வழிகாட்டி' : 'NEW WORKER QUICK GUIDE'}
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-white leading-tight mt-0.5">
                {isTa
                  ? 'Fuel Hub பயன்படுத்துவது எப்படி? (7 படிகள்)'
                  : 'How to Use Fuel Hub (7 Simple Steps)'}
              </h2>
            </div>
          </div>

          {/* Instant English / தமிழ் Switcher */}
          <div
            className="inline-flex items-center rounded-xl bg-[#3B0606] border border-[#EAD2AC]/35 p-1 shrink-0"
            role="group"
            aria-label="Guide Language Switcher"
          >
            <span className="px-2 text-[#EAD2AC] flex items-center">
              <Languages className="w-3.5 h-3.5" />
            </span>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                !isTa
                  ? 'bg-[#EAD2AC] text-[#560B0B] shadow-xs'
                  : 'text-[#EAD2AC]/85 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ta')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                isTa
                  ? 'bg-[#EAD2AC] text-[#560B0B] shadow-xs'
                  : 'text-[#EAD2AC]/85 hover:text-white'
              }`}
            >
              தமிழ்
            </button>
          </div>
        </div>

        <p className="text-xs text-[#EAD2AC]/90 mt-3 leading-relaxed">
          {isTa
            ? 'முதல் முறையாக இந்த செயலியைப் பயன்படுத்துகிறீர்களா? கீழே உள்ள 7 படிகளைப் பார்த்தாலே 2 நிமிடத்தில் ஷிப்ட் கணக்கை எளிதாக முடிக்கலாம்.'
            : 'Installing Fuel Hub for the first time? Follow these 7 steps from opening a shift to sharing your final report.'}
        </p>

        {/* Quick Step Jump Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 pb-0.5 no-scrollbar">
          {GUIDE_STEPS.map((step) => {
            const isSelected = activeStep === step.stepNum;
            return (
              <button
                key={step.stepNum}
                type="button"
                onClick={() => setActiveStep(step.stepNum)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#EAD2AC] text-[#560B0B] shadow-xs'
                    : 'bg-white/10 text-[#EAD2AC] hover:bg-white/20'
                }`}
              >
                {isTa ? `படி ${step.stepNum}` : `Step ${step.stepNum}`}
              </button>
            );
          })}
        </div>
      </section>

      {/* Step-by-Step Interactive Guide Cards */}
      <div className="space-y-3">
        {GUIDE_STEPS.map((step) => {
          const Icon = step.icon;
          const isFocused = activeStep === step.stepNum;
          const title = isTa ? step.titleTa : step.titleEn;
          const summary = isTa ? step.summaryTa : step.summaryEn;
          const bullets = isTa ? step.bulletsTa : step.bulletsEn;
          const tip = isTa ? step.tipTa : step.tipEn;
          const actionLabel = isTa ? step.actionLabelTa : step.actionLabelEn;

          return (
            <section
              key={step.stepNum}
              className={`bg-white rounded-[16px] border transition-all shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden ${
                isFocused
                  ? 'border-[#560B0B] ring-2 ring-[#EAD2AC]'
                  : 'border-[#E6E0D6]'
              }`}
            >
              {/* Card Header */}
              <button
                type="button"
                onClick={() => setActiveStep(step.stepNum)}
                className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  isFocused
                    ? 'bg-[#560B0B] text-white'
                    : 'bg-[#FAF8F5] hover:bg-[#F4EFE6] text-[#2A0E0E]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                      isFocused
                        ? 'bg-[#EAD2AC] text-[#560B0B]'
                        : 'bg-[#560B0B] text-[#EAD2AC]'
                    }`}
                  >
                    {step.stepNum}
                  </span>
                  <div className="min-w-0">
                    <span
                      className={`block text-[10px] font-extrabold uppercase tracking-wider ${
                        isFocused ? 'text-[#EAD2AC]' : 'text-[#560B0B]/70'
                      }`}
                    >
                      {isTa ? `படி ${step.stepNum} / 7` : `STEP ${step.stepNum} OF 7`}
                    </span>
                    <h3
                      className={`text-sm sm:text-base font-extrabold truncate ${
                        isFocused ? 'text-white' : 'text-[#2A0E0E]'
                      }`}
                    >
                      {title}
                    </h3>
                  </div>
                </div>
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    isFocused ? 'text-[#EAD2AC]' : 'text-[#560B0B]'
                  }`}
                />
              </button>

              {/* Card Body */}
              <div className="p-4 space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-[#2A0E0E] leading-relaxed">
                  {summary}
                </p>

                <ul className="space-y-2">
                  {bullets.map((line, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs text-[#4B3636] leading-relaxed"
                    >
                      <span className="w-4 h-4 rounded-full bg-[#EAD2AC] text-[#560B0B] font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        ✓
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                {/* Helpful Tip Pill */}
                <div className="rounded-xl bg-[#F9F7F4] border border-[#E6E0D6] px-3 py-2.5 text-[11px] font-semibold text-[#560B0B]">
                  <span className="font-extrabold uppercase tracking-wide mr-1.5">
                    {isTa ? 'குறிப்பு:' : 'TIP:'}
                  </span>
                  {tip}
                </div>

                {/* Try This Step Action Button */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (step.isVoice) {
                        onOpenVoiceEntry();
                      } else if (step.targetTab) {
                        onNavigateTab(step.targetTab);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    <span>{actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {step.stepNum < GUIDE_STEPS.length && (
                    <button
                      type="button"
                      onClick={() => setActiveStep(step.stepNum + 1)}
                      className="px-3 py-2 rounded-xl bg-[#F3F0EA] hover:bg-[#EAD2AC]/50 text-[#560B0B] text-xs font-bold transition-colors cursor-pointer"
                    >
                      {isTa ? 'அடுத்த படி →' : 'Next Step →'}
                    </button>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Zero-Setup Footer Card */}
      <div className="rounded-[16px] bg-[#EAD2AC]/45 border border-[#560B0B]/20 p-4 text-center space-y-2 mb-2">
        <div className="flex items-center justify-center gap-2 text-[#560B0B] font-extrabold text-sm">
          <Banknote className="w-4 h-4" />
          <span>
            {isTa
              ? '100% ஆஃப்லைன் சேமிப்பு • லாகின் தேவையில்லை'
              : 'Zero Login Setup • Instant Local Storage'}
          </span>
        </div>
        <p className="text-xs text-[#4B3636]">
          {isTa
            ? 'எல்லா கணக்குகளும் உங்கள் போனிலேயே பாதுகாப்பாக சேமிக்கப்படும்.'
            : 'All shift readings, prices, and history stay safely saved on this device.'}
        </p>
      </div>
    </div>
  );
};
