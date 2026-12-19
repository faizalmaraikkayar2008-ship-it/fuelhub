import React, { useMemo, useState } from 'react';
import { Check, Globe, Info, QrCode, Share2 } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { AppLanguage } from '../../types/fuelHub';
import { getStrings } from '../../utils/i18n';
import { generateQrMatrix } from '../../utils/qrCode';

const APP_SHARE_URL = 'https://fuelhub-one.vercel.app';

export const SettingsTab: React.FC = () => {
  const { state, setLanguage } = useFuelHub();
  const t = getStrings(state.language);
  const [linkCopied, setLinkCopied] = useState(false);

  const qrMatrix = useMemo(() => generateQrMatrix(APP_SHARE_URL), []);
  const qrSize = qrMatrix.length;
  const quietZone = 4;
  const viewBoxSize = qrSize + quietZone * 2;

  const handleShareLink = async () => {
    const shareText = `Open & install Fuel Hub — Petrol Pump Shift Management App: ${APP_SHARE_URL}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Fuel Hub',
          text: 'Open & install Fuel Hub on your phone:',
          url: APP_SHARE_URL,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(APP_SHARE_URL);
        setLinkCopied(true);
        setTimeout(() => setLinkCopied(false), 2000);
      }
    } catch {
      // Ignore clipboard failure
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!win) {
      window.location.href = waUrl;
    }
  };

  const languageOptions: { id: AppLanguage; label: string; native: string }[] = [
    { id: 'en', label: 'English', native: 'EN' },
    { id: 'ta', label: 'தமிழ் (Tamil)', native: 'த' },
  ];

  return (
    <div className="space-y-4">
      {/* Page Title */}
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
          {t.settings}
        </h1>
        <p className="text-xs font-medium text-[#7A6B6B] mt-0.5">
          {t.settingsSubtitle}
        </p>
      </div>

      {/* 1. One-Tap Language Switcher (English / தமிழ்) */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
              {t.languageTitle}
            </h2>
            <p className="text-xs text-[#7A6B6B] font-medium">
              {t.languageDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {languageOptions.map((opt) => {
            const active = state.language === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLanguage(opt.id)}
                className={`px-3.5 py-3 rounded-[14px] border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#560B0B] border-[#3B0606] text-[#EAD2AC] shadow-sm'
                    : 'bg-[#F4F1EC] border-[#E6E0D6] text-[#2A0E0E] hover:border-[#560B0B]/45'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-[#EAD2AC] text-[#560B0B]'
                        : 'bg-white text-[#560B0B] border border-[#E6E0D6]'
                    }`}
                  >
                    {opt.native}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold truncate">
                    {opt.label}
                  </span>
                </div>
                {active && (
                  <Check className="w-4 h-4 text-[#EAD2AC] shrink-0 stroke-[3]" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. In-App QR Code Share Card */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 sm:p-5 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4" />
          </div>
          <h2 className="text-sm sm:text-base font-black text-[#2A0E0E]">
            {t.qrShareTitle}
          </h2>
        </div>

        <div className="flex flex-col items-center text-center space-y-3">
          <div className="bg-white p-4 rounded-[16px] border-2 border-[#EAD2AC] shadow-sm inline-block">
            <svg
              width={200}
              height={200}
              viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
              shapeRendering="crispEdges"
              role="img"
              aria-label={`QR Code for ${APP_SHARE_URL}`}
              className="block w-48 h-48 sm:w-52 sm:h-52"
            >
              <rect
                width={viewBoxSize}
                height={viewBoxSize}
                fill="#FFFFFF"
              />
              {qrMatrix.map((row, r) =>
                row.map((isDark, c) =>
                  isDark ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c + quietZone}
                      y={r + quietZone}
                      width={1}
                      height={1}
                      fill="#140707"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-extrabold text-[#560B0B] select-all">
              {APP_SHARE_URL}
            </div>
            <p className="text-xs font-medium text-[#7A6B6B] max-w-xs mx-auto">
              {t.qrShareCaption}
            </p>
          </div>

          <button
            type="button"
            onClick={handleShareLink}
            className="w-full py-3.5 px-5 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {linkCopied ? (
              <>
                <Check className="w-4 h-4 stroke-[2.8]" />
                <span>{t.linkCopied}</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span>{t.shareLink}</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* 3. About & Developer Card (Bilingual English / Tamil Labels) */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
        {/* Card Header */}
        <div className="px-4 py-3.5 border-b border-[#E6E0D6] flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <h2 className="text-sm sm:text-base font-black text-[#2A0E0E]">
            {state.language === 'ta'
              ? 'செயலி & உருவாக்குநர் விவரம் (About & Developer)'
              : 'About & Developer'}
          </h2>
        </div>

        {/* Maroon & Warm Cream Brand Showcase */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-3.5 p-3.5 rounded-[14px] bg-gradient-to-br from-[#560B0B] to-[#3B0606] text-white border border-[#EAD2AC]/30 shadow-sm">
            <img
              src="/maroon-logo.png"
              alt="Fuel Hub Logo"
              className="w-14 h-14 rounded-2xl bg-[#560B0B] object-contain ring-2 ring-[#EAD2AC]/60 shadow-xs shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-black tracking-tight text-[#EAD2AC]">
                  Fuel Hub
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#EAD2AC] text-[#560B0B] tabular-nums">
                  v1.00
                </span>
              </div>
              <p className="text-xs font-bold text-white/90 mt-0.5 truncate">
                Mohammed Faizal M
              </p>
            </div>
          </div>

          {/* Exact App & Developer Rows */}
          <div className="rounded-[12px] bg-[#F9F7F4] border border-[#E6E0D6] divide-y divide-[#E6E0D6]/80 text-xs sm:text-sm">
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="font-bold text-[#7A6B6B]">
                {state.language === 'ta' ? 'செயலி பெயர்' : 'App Name'}
              </span>
              <span className="font-extrabold text-[#2A0E0E]">Fuel Hub</span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="font-bold text-[#7A6B6B]">
                {state.language === 'ta' ? 'உருவாக்குநர்' : 'Developer'}
              </span>
              <span className="font-extrabold text-[#560B0B]">
                Mohammed Faizal M
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="font-bold text-[#7A6B6B]">
                {state.language === 'ta' ? 'செயலி பதிப்பு' : 'App Version'}
              </span>
              <span className="font-black text-[#2A0E0E] tabular-nums">
                1.00
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="rounded-[12px] bg-[#EAD2AC]/25 border border-[#EAD2AC] p-3.5 space-y-1">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#560B0B]">
              {state.language === 'ta' ? 'விளக்கம்' : 'Description'}
            </span>
            <p className="text-xs leading-relaxed font-medium text-[#2A0E0E]">
              Smart, fast, and reliable daily shift management, pump meter reading, credit account tracking, and cash settlement calculator built for fuel stations.
            </p>
          </div>

          {/* Copyright Footer */}
          <div className="pt-1 text-center space-y-0.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7A6B6B]">
              {state.language === 'ta' ? 'பதிப்புரிமை' : 'Copyright'}
            </span>
            <p className="text-[11px] font-bold text-[#560B0B]">
              © 2026 Mohammed Faizal M. All Rights Reserved.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
