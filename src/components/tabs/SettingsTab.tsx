import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Globe,
  Info,
  Monitor,
  Moon,
  Palette,
  QrCode,
  Share2,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { AppLanguage, ThemeMode } from '../../types/fuelHub';
import { getStrings } from '../../utils/i18n';
import { generateQrMatrix } from '../../utils/qrCode';

const APP_SHARE_URL = 'https://fuelhub-one.vercel.app';

export const SettingsTab: React.FC = () => {
  const { state, setLanguage, themeMode, setThemeMode } = useFuelHub();
  const t = getStrings(state.language);
  const [linkCopied, setLinkCopied] = useState(false);
  const [showAboutView, setShowAboutView] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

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

  const themeOptions: {
    id: ThemeMode;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'light', label: t.themeLight, icon: Sun },
    { id: 'dark', label: t.themeDark, icon: Moon },
    { id: 'system', label: t.themeSystem, icon: Monitor },
  ];

  if (showAboutView) {
    return (
      <div className="space-y-4">
        {/* Sub-view Header with Back Button */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAboutView(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E6E0D6] hover:border-[#560B0B]/40 text-xs font-extrabold text-[#2A0E0E] hover:text-[#560B0B] shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{state.language === 'ta' ? 'பின்செல்' : 'Back'}</span>
          </button>
          <h1 className="text-lg sm:text-xl font-black text-[#2A0E0E] tracking-tight">
            {state.language === 'ta' ? 'செயலி & உருவாக்குநர்' : 'About & Developer'}
          </h1>
        </div>

        {/* 1. Top Luxury ATM / Membership-Style Maroon Card */}
        <section
          aria-label="Fuel Hub Membership Card"
          className="relative rounded-2xl aspect-[1.6/1] bg-gradient-to-br from-[#560B0B] via-[#470808] to-[#360505] border border-[#EAD2AC]/60 shadow-[0_14px_34px_rgba(86,11,11,0.34)] p-5 sm:p-6 flex flex-col justify-between overflow-hidden text-white"
        >
          {/* Subtle Metallic Gold/Silver Ambient Highlights */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full bg-[#EAD2AC]/12 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-12 w-40 h-40 rounded-full bg-[#A3A8A2]/10 blur-2xl"
          />

          {/* Top Row: /maroon-logo.png Left + Metallic v1.00 Badge Right */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <img
              src="/maroon-logo.png"
              alt="Fuel Hub Logo"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#560B0B] object-contain ring-1 ring-[#EAD2AC]/65 shadow-sm shrink-0"
            />
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-gradient-to-r from-[#EAD2AC] via-[#F2DFBE] to-[#A3A8A2] text-[#360505] text-xs font-black tracking-wide shadow-xs tabular-nums">
              v1.00
            </span>
          </div>

          {/* Center: Bold FUEL HUB Title + Your Business, Our Technology. Subtitle */}
          <div className="relative z-10 text-center my-auto py-1">
            <h2 className="text-2xl sm:text-3xl font-black tracking-[0.14em] text-white uppercase drop-shadow-xs">
              FUEL HUB
            </h2>
            <p className="text-xs sm:text-sm font-bold text-[#EAD2AC] mt-1 tracking-wide">
              Your Business, Our Technology.
            </p>
          </div>

          {/* Bottom: Developer Credit & Copyright */}
          <div className="relative z-10 flex flex-col gap-0.5 border-t border-[#EAD2AC]/25 pt-2.5">
            <div className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#EAD2AC]">
              DEVELOPED BY: MOHAMMED FAIZAL M
            </div>
            <div className="text-[10px] sm:text-[11px] font-medium text-[#A3A8A2]">
              © 2026 Mohammed Faizal M. All Rights Reserved.
            </div>
          </div>
        </section>

        {/* 2. Separate Description Box Below the Card */}
        <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 sm:p-5 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#560B0B]">
            {state.language === 'ta' ? 'Fuel Hub பற்றி' : 'About Fuel Hub'}
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed font-medium text-[#2A0E0E]">
            Smart, fast, and reliable daily shift management, pump meter reading, credit lorry ledger, and cash settlement calculator built for fuel stations.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Page Title + Subtle Online / Offline Ready Status Pill */}
      <div className="px-0.5 flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
            {t.settings}
          </h1>
          <p className="text-xs font-medium text-[#7A6B6B] mt-0.5">
            {t.settingsSubtitle}
          </p>
        </div>

        <div
          aria-label={t.appStatusLabel}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-extrabold shrink-0 ${
            isOnline
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-[#EAD2AC]/45 border-[#560B0B]/25 text-[#560B0B]'
          }`}
        >
          {isOnline ? (
            <Wifi className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{isOnline ? t.statusOnlineReady : t.statusOfflineReady}</span>
        </div>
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
                    ? 'fh-pill-selected bg-[#560B0B] border-[#3B0606] text-[#EAD2AC] shadow-sm'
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

      {/* 2. App Theme Selector (Light Mode / Dark Mode / System Default) */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
              {t.themeTitle}
            </h2>
            <p className="text-xs text-[#7A6B6B] font-medium">
              {t.themeDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setThemeMode(opt.id)}
                className={`px-2.5 py-3 rounded-[14px] border flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer ${
                  active
                    ? 'fh-pill-selected bg-[#560B0B] border-[#3B0606] text-[#EAD2AC] shadow-sm'
                    : 'bg-[#F4F1EC] border-[#E6E0D6] text-[#2A0E0E] hover:border-[#560B0B]/45'
                }`}
              >
                <Icon
                  className={`w-4.5 h-4.5 shrink-0 ${
                    active ? '' : 'text-[#560B0B]'
                  }`}
                />
                <span className="text-[11px] sm:text-xs font-extrabold leading-tight">
                  {opt.label}
                </span>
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
          <div className="qr-keep-white bg-white p-4 rounded-[16px] border-2 border-[#EAD2AC] shadow-sm inline-block">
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

      {/* 3. About & Developer Clickable Row Button */}
      <button
        type="button"
        onClick={() => setShowAboutView(true)}
        className="w-full bg-white rounded-[16px] border border-[#E6E0D6] hover:border-[#560B0B]/40 p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
            <Info className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-[#2A0E0E] group-hover:text-[#560B0B]">
              {state.language === 'ta' ? 'செயலி & உருவாக்குநர்' : 'About & Developer'}
            </div>
            <div className="text-xs text-[#7A6B6B] truncate">
              Fuel Hub v1.00 • Mohammed Faizal M
            </div>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-[#A3A8A2] group-hover:text-[#560B0B] shrink-0" />
      </button>
    </div>
  );
};
