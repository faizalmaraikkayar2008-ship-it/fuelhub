import React from 'react';
import { CheckCircle2, FileImage, Gauge, Mic } from 'lucide-react';

interface WelcomeOnboardingModalProps {
  isOpen: boolean;
  onAgreeAndContinue: () => void;
}

const HIGHLIGHTS: {
  icon: React.FC<{ className?: string }>;
  title: string;
  desc: string;
}[] = [
  {
    icon: Gauge,
    title: 'Fast & Accurate Shift Accounting',
    desc: 'Instant pump meter readings, lorry credit accounts, oil, Paytm & cash tally.',
  },
  {
    icon: Mic,
    title: 'Tamil Voice Entry & Offline Ready',
    desc: 'Hands-free Tamil voice entries with 100% secure local device storage.',
  },
  {
    icon: FileImage,
    title: 'Instant HD Reports',
    desc: 'Share shift summaries via WhatsApp, Ultra-HD Photo, or PDF in one tap.',
  },
];

export const WelcomeOnboardingModal: React.FC<WelcomeOnboardingModalProps> = ({
  isOpen,
  onAgreeAndContinue,
}) => {
  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-fuelhub-title"
        className="relative z-10 w-full max-w-md bg-white rounded-[22px] border border-[#EAD2AC]/60 shadow-2xl overflow-hidden text-left"
      >
        {/* Top Maroon & Warm Cream Header with /maroon-logo.png */}
        <div className="bg-gradient-to-br from-[#560B0B] to-[#3B0606] px-6 pt-6 pb-5 text-center border-b border-[#EAD2AC]/30">
          <div className="mx-auto w-20 h-20 rounded-2xl bg-[#560B0B] ring-2 ring-[#EAD2AC]/70 shadow-lg flex items-center justify-center overflow-hidden mb-3">
            <img
              src="/maroon-logo.png"
              alt="Fuel Hub Logo"
              className="w-18 h-18 object-contain"
            />
          </div>
          <h2
            id="welcome-fuelhub-title"
            className="text-xl sm:text-2xl font-black tracking-tight text-white"
          >
            Welcome to Fuel Hub
          </h2>
          <p className="text-xs sm:text-sm font-bold text-[#EAD2AC] mt-1 tracking-wide">
            Your Business, Our Technology.
          </p>
        </div>

        {/* Highlights & Action Body */}
        <div className="p-5 space-y-4 bg-[#F9F7F4]">
          <ul className="space-y-2.5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.title}
                  className="p-3 rounded-[14px] bg-white border border-[#E6E0D6] shadow-[0_1px_6px_rgba(86,11,11,0.04)] flex items-start gap-3"
                >
                  <div className="w-8 h-8 rounded-xl bg-[#EAD2AC]/45 border border-[#560B0B]/15 text-[#560B0B] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#2A0E0E]">
                      {item.title}
                    </div>
                    <p className="text-[11px] sm:text-xs text-[#6B5A5A] leading-relaxed mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={onAgreeAndContinue}
              className="w-full py-3.5 px-5 rounded-[14px] bg-[#560B0B] hover:bg-[#3B0606] active:scale-[0.99] text-[#EAD2AC] font-black text-sm sm:text-base shadow-md shadow-[#560B0B]/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4.5 h-4.5" />
              <span>Agree &amp; Continue</span>
            </button>

            <p className="text-center text-[11px] font-bold text-[#7A6B6B]">
              Developed by Mohammed Faizal M
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
