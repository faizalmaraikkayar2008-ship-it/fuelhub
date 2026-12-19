import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Mic,
  MicOff,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { ActiveTab, Denominations, FuelType } from '../types/fuelHub';
import { formatCurrency2, round2, toNum } from '../utils/calculations';
import { getStrings } from '../utils/i18n';
import {
  detectVoiceSubmitTrigger,
  parseVoiceCommand,
  type ParsedVoiceCommand,
  type VoicePreferredContext,
} from '../utils/voiceParser';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function isCommandReadyForAutoSave(cmd: ParsedVoiceCommand): boolean {
  switch (cmd.kind) {
    case 'pump':
      return Boolean(cmd.openingMeter || cmd.closingMeter);
    case 'account':
      return cmd.litres > 0 || cmd.amount > 0;
    case 'oil':
    case 'water':
      return cmd.bottles > 0 && cmd.pricePerBottle > 0;
    case 'dutyOil':
      return Boolean(cmd.openingReading || cmd.closingReading || cmd.pricePerLitre);
    case 'paytm':
      return Boolean(cmd.nightPaytm || cmd.yesterdayPaytm || cmd.extraPaytm);
    case 'denomination':
      return Object.keys(cmd.updates).length > 0;
    case 'dutyPayment':
    case 'expense':
    case 'outstanding':
      return cmd.amount > 0;
  }
}

interface VoiceEntryModalProps {
  isOpen: boolean;
  preferredContext?: VoicePreferredContext;
  onClose: () => void;
  onSavedNavigate?: (tab: ActiveTab) => void;
  onSavedToast?: (message: string) => void;
}

export const VoiceEntryModal: React.FC<VoiceEntryModalProps> = ({
  isOpen,
  preferredContext = 'auto',
  onClose,
  onSavedNavigate,
  onSavedToast,
}) => {
  const {
    state,
    updatePumpReading,
    togglePumpTesting,
    addAccountEntry,
    addOilSale,
    updateDutyOil,
    addWaterSale,
    addDutyPayment,
    updatePaytm,
    addOutstanding,
    addExpense,
    saveDenominations,
  } = useFuelHub();
  const t = getStrings(state.language);

  const [speechLang, setSpeechLang] = useState<'ta-IN' | 'en-IN'>(() =>
    state.language === 'ta' ? 'ta-IN' : 'en-IN'
  );
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [draft, setDraft] = useState<ParsedVoiceCommand | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const userStoppedRef = useRef(true);
  const committedTranscriptRef = useRef('');
  const sessionTranscriptRef = useRef('');
  const autoSubmittedRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);

  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const latestContextRef = useRef(preferredContext);
  latestContextRef.current = preferredContext;
  const latestSpeechLangRef = useRef(speechLang);
  latestSpeechLangRef.current = speechLang;

  const hasSpeechApi = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  const clearRestartTimer = () => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  };

  const stopListening = useCallback(() => {
    userStoppedRef.current = true;
    clearRestartTimer();
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSpeechLang(state.language === 'ta' ? 'ta-IN' : 'en-IN');
      setErrorMsg('');
      setSavedNotice('');
      autoSubmittedRef.current = false;
      committedTranscriptRef.current = '';
      sessionTranscriptRef.current = '';
    } else {
      userStoppedRef.current = true;
      clearRestartTimer();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, [isOpen, state.language]);

  useEffect(() => {
    const parsed = parseVoiceCommand(transcript, state, preferredContext);
    setDraft(parsed);
  }, [transcript, state, preferredContext]);

  const executeSaveEntry = useCallback(
    (entry: ParsedVoiceCommand): boolean => {
      const activeLang = latestSpeechLangRef.current;
      const currState = latestStateRef.current;
      let summaryText = '';

      if (entry.kind === 'pump') {
        const pump = currState.pumps.find((p) => p.id === entry.pumpId);
        if (!pump) return false;
        if (entry.openingMeter !== undefined) {
          updatePumpReading(pump.id, 'openingMeter', entry.openingMeter);
        }
        if (entry.closingMeter !== undefined) {
          updatePumpReading(pump.id, 'closingMeter', entry.closingMeter);
        }
        if (entry.testingDeduction && !pump.testingDeduction) {
          togglePumpTesting(pump.id);
        }
        const fuelName =
          pump.fuelType === 'petrol'
            ? t.petrol
            : pump.fuelType === 'diesel'
            ? t.diesel
            : t.powerPetrol;
        summaryText = `Voice Entry Saved: ${fuelName} ${t.pumpWord} ${pump.pumpNumber}`;
        onSavedNavigate?.('home');
      } else if (entry.kind === 'account') {
        if (entry.litres <= 0 && entry.amount <= 0) return false;
        const syncedRate = round2(toNum(currState.fuelPrices[entry.fuelType]));
        const finalAmount =
          entry.amount > 0
            ? round2(entry.amount)
            : round2(entry.litres * syncedRate);

        if (finalAmount <= 0) {
          setErrorMsg(
            activeLang === 'ta-IN'
              ? 'தொகை ₹0 ஆக உள்ளது. முதலில் எரிபொருள் விலையை அமைக்கவும்.'
              : 'Amount is ₹0. Please set Fuel Price in Fuel Price settings first.'
          );
          return false;
        }

        addAccountEntry({
          lorryId: entry.lorryId,
          lorryName: entry.lorryName,
          vehicleNumber: '',
          fuelType: entry.fuelType,
          pumpLabel: entry.pumpLabel,
          litres: entry.litres > 0 ? String(entry.litres) : '',
          amount: finalAmount,
        });
        summaryText =
          entry.litres > 0
            ? `Voice Entry Saved: ${entry.lorryName} - ${entry.litres} L`
            : `Voice Entry Saved: ${entry.lorryName} - ${formatCurrency2(finalAmount)}`;
        onSavedNavigate?.('accounts');
      } else if (entry.kind === 'oil') {
        if (entry.bottles <= 0 || entry.pricePerBottle <= 0) {
          setErrorMsg(
            activeLang === 'ta-IN'
              ? 'பாட்டில் எண்ணிக்கை மற்றும் தொகையை உள்ளிடவும்.'
              : 'Please specify Oil bottles and amount.'
          );
          return false;
        }
        addOilSale({
          oilName: entry.oilName,
          bottles: entry.bottles,
          pricePerBottle: entry.pricePerBottle,
        });
        summaryText = `Voice Entry Saved: ${entry.oilName} (${entry.bottles}) - ${formatCurrency2(
          round2(entry.bottles * entry.pricePerBottle)
        )}`;
        onSavedNavigate?.('oil');
      } else if (entry.kind === 'dutyOil') {
        if (entry.openingReading !== undefined) {
          updateDutyOil('openingReading', entry.openingReading);
        }
        if (entry.closingReading !== undefined) {
          updateDutyOil('closingReading', entry.closingReading);
        }
        if (entry.pricePerLitre !== undefined) {
          updateDutyOil('pricePerLitre', entry.pricePerLitre);
        }
        summaryText = `Voice Entry Saved: ${t.dutyOilTitle}`;
        onSavedNavigate?.('oil');
      } else if (entry.kind === 'water') {
        if (entry.bottles <= 0 || entry.pricePerBottle <= 0) {
          setErrorMsg(
            activeLang === 'ta-IN'
              ? 'பாட்டில் எண்ணிக்கை மற்றும் தொகையை உள்ளிடவும்.'
              : 'Please specify Water quantity and amount.'
          );
          return false;
        }
        addWaterSale({
          bottles: entry.bottles,
          pricePerBottle: entry.pricePerBottle,
        });
        summaryText = `Voice Entry Saved: ${t.navWater} (${entry.bottles}) - ${formatCurrency2(
          round2(entry.bottles * entry.pricePerBottle)
        )}`;
        onSavedNavigate?.('water');
      } else if (entry.kind === 'dutyPayment') {
        if (entry.amount <= 0) return false;
        addDutyPayment({
          recipientId: entry.recipientId,
          recipientName: entry.recipientName,
          amount: entry.amount,
        });
        summaryText = `Voice Entry Saved: ${entry.recipientName} - ${formatCurrency2(
          entry.amount
        )}`;
        onSavedNavigate?.('dutyPayment');
      } else if (entry.kind === 'paytm') {
        if (entry.nightPaytm !== undefined) {
          updatePaytm('nightPaytm', entry.nightPaytm);
        }
        if (entry.yesterdayPaytm !== undefined) {
          updatePaytm('yesterdayPaytm', entry.yesterdayPaytm);
        }
        if (entry.extraPaytm !== undefined) {
          updatePaytm('extraPaytm', entry.extraPaytm);
        }
        summaryText = `Voice Entry Saved: ${t.navPaytm}`;
        onSavedNavigate?.('paytm');
      } else if (entry.kind === 'outstanding') {
        if (entry.amount <= 0) return false;
        addOutstanding(entry.amount);
        summaryText = `Voice Entry Saved: ${t.navOutstanding} - ${formatCurrency2(
          entry.amount
        )}`;
        onSavedNavigate?.('outstanding');
      } else if (entry.kind === 'expense') {
        if (entry.amount <= 0) return false;
        addExpense(entry.category, entry.amount);
        summaryText = `Voice Entry Saved: ${entry.category} - ${formatCurrency2(
          entry.amount
        )}`;
        onSavedNavigate?.('expenses');
      } else if (entry.kind === 'denomination') {
        const merged: Denominations = {
          ...currState.denominations,
          ...entry.updates,
        };
        saveDenominations(merged);
        summaryText = `Voice Entry Saved: ${t.navDenomination}`;
        onSavedNavigate?.('denomination');
      }

      if (!summaryText) return false;

      setSavedNotice(summaryText);
      onSavedToast?.(summaryText);
      stopListening();
      setTranscript('');
      committedTranscriptRef.current = '';
      sessionTranscriptRef.current = '';

      window.setTimeout(() => {
        setSavedNotice('');
        onClose();
      }, 950);

      return true;
    },
    [
      addAccountEntry,
      addDutyPayment,
      addExpense,
      addOilSale,
      addOutstanding,
      addWaterSale,
      onClose,
      onSavedNavigate,
      onSavedToast,
      saveDenominations,
      stopListening,
      t,
      togglePumpTesting,
      updateDutyOil,
      updatePaytm,
      updatePumpReading,
    ]
  );

  const launchRecognitionSession = useCallback(
    (langOverride?: 'ta-IN' | 'en-IN') => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) return;

      const recognition = new Ctor();
      recognition.lang = langOverride || latestSpeechLangRef.current;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let sessionText = '';
        for (let i = 0; i < event.results.length; i++) {
          sessionText += event.results[i][0].transcript + ' ';
        }
        sessionTranscriptRef.current = sessionText.trim();

        const combined = [
          committedTranscriptRef.current,
          sessionTranscriptRef.current,
        ]
          .filter(Boolean)
          .join(' ')
          .trim();

        setTranscript(combined);

        if (!autoSubmittedRef.current && detectVoiceSubmitTrigger(combined)) {
          const candidate = parseVoiceCommand(
            combined,
            latestStateRef.current,
            latestContextRef.current
          );
          if (candidate && isCommandReadyForAutoSave(candidate)) {
            autoSubmittedRef.current = true;
            const saved = executeSaveEntry(candidate);
            if (!saved) {
              stopListening();
            }
          }
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          userStoppedRef.current = true;
          setIsListening(false);
          setErrorMsg(
            latestSpeechLangRef.current === 'ta-IN'
              ? 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. அமைப்புகளில் அனுமதிக்கவும்.'
              : 'Microphone permission denied. Please allow mic access in browser settings.'
          );
        } else if (event.error === 'no-speech') {
          // Continuous mode: ignore brief silence timeouts
        } else if (event.error !== 'aborted') {
          setErrorMsg(
            latestSpeechLangRef.current === 'ta-IN'
              ? `குரல் பிழை: ${event.error}`
              : `Speech recognition error: ${event.error}`
          );
        }
      };

      recognition.onend = () => {
        if (!userStoppedRef.current && !autoSubmittedRef.current) {
          committedTranscriptRef.current = [
            committedTranscriptRef.current,
            sessionTranscriptRef.current,
          ]
            .filter(Boolean)
            .join(' ')
            .trim();
          sessionTranscriptRef.current = '';

          clearRestartTimer();
          restartTimerRef.current = window.setTimeout(() => {
            if (!userStoppedRef.current && !autoSubmittedRef.current) {
              launchRecognitionSession();
            }
          }, 120);
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        userStoppedRef.current = true;
        setIsListening(false);
      }
    },
    [executeSaveEntry, stopListening]
  );

  const startListening = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMsg(
        speechLang === 'ta-IN'
          ? 'இந்த பிரவுசரில் குரல் பதிவு ஆதரவு இல்லை. கீழே உள்ள பெட்டியில் தட்டச்சு செய்யலாம்.'
          : 'Speech recognition is not supported on this browser. You can type a command below to test.'
      );
      return;
    }

    clearRestartTimer();
    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore
    }

    userStoppedRef.current = false;
    autoSubmittedRef.current = false;
    committedTranscriptRef.current = '';
    sessionTranscriptRef.current = '';
    setTranscript('');
    setErrorMsg('');
    setSavedNotice('');

    launchRecognitionSession(speechLang);
  };

  const handleConfirmSave = () => {
    if (!draft) return;
    autoSubmittedRef.current = true;
    executeSaveEntry(draft);
  };

  if (!isOpen) return null;

  const isTaSpeech = speechLang === 'ta-IN';

  const getSectionBadgeLabel = (kind: ParsedVoiceCommand['kind']) => {
    switch (kind) {
      case 'pump':
        return t.navHomeFull;
      case 'account':
        return t.navAccounts;
      case 'oil':
        return t.navOil;
      case 'dutyOil':
        return t.dutyOilTitle;
      case 'water':
        return t.navWater;
      case 'dutyPayment':
        return t.navDutyPayment;
      case 'paytm':
        return t.navPaytm;
      case 'outstanding':
        return t.navOutstanding;
      case 'expense':
        return t.navExpenses;
      case 'denomination':
        return t.navDenomination;
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={() => {
          stopListening();
          onClose();
        }}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.voiceEntry}
        className="relative z-10 w-full sm:max-w-md max-h-[90dvh] bg-white rounded-t-3xl sm:rounded-[20px] shadow-2xl border border-[#E6E0D6] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#560B0B] text-[#EAD2AC] flex items-center justify-between border-b border-[#3B0606] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EAD2AC] text-[#560B0B] flex items-center justify-center shrink-0">
              <Mic className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-tight">
                {t.voiceEntry}
              </h2>
              <p className="text-[11px] font-bold text-[#EAD2AC]/80">
                {isTaSpeech
                  ? 'தொடர்ந்து பேசலாம் • சேமிக்க "என்ட்ரி" / "Entry" எனக் கூறவும்'
                  : 'Continuous Mic • Say "Entry" or "Save" to auto-save'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            aria-label="Close voice entry"
            className="p-2 rounded-xl text-[#EAD2AC] hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Language Toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                if (isListening) stopListening();
                setSpeechLang('ta-IN');
              }}
              className={`px-3 py-2.5 rounded-[12px] border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                speechLang === 'ta-IN'
                  ? 'bg-[#560B0B] border-[#3B0606] text-[#EAD2AC]'
                  : 'bg-[#F4F1EC] border-[#E6E0D6] text-[#2A0E0E]'
              }`}
            >
              <span>தமிழ் (Tamil)</span>
              {speechLang === 'ta-IN' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (isListening) stopListening();
                setSpeechLang('en-IN');
              }}
              className={`px-3 py-2.5 rounded-[12px] border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                speechLang === 'en-IN'
                  ? 'bg-[#560B0B] border-[#3B0606] text-[#EAD2AC]'
                  : 'bg-[#F4F1EC] border-[#E6E0D6] text-[#2A0E0E]'
              }`}
            >
              <span>English</span>
              {speechLang === 'en-IN' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </button>
          </div>

          {/* Mic + Stop Button */}
          <div className="flex flex-col items-center justify-center py-2 space-y-2.5">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                isListening
                  ? 'bg-[#DC2626] text-white ring-4 ring-red-200 animate-pulse'
                  : 'bg-gradient-to-br from-[#560B0B] to-[#3B0606] text-[#EAD2AC] hover:scale-105 ring-4 ring-[#EAD2AC]/50'
              }`}
              aria-label={isListening ? 'Stop Mic' : 'Start Listening'}
            >
              {isListening ? (
                <MicOff className="w-8 h-8" />
              ) : (
                <Mic className="w-8 h-8" />
              )}
            </button>

            <span className="text-xs font-extrabold text-[#560B0B] text-center">
              {isListening
                ? isTaSpeech
                  ? 'தொடர்ந்து கேட்கிறது... பேசிவிட்டு "என்ட்ரி" எனக் கூறவும்'
                  : 'Listening continuously... Say "Entry" or "Save" when done'
                : hasSpeechApi
                ? isTaSpeech
                  ? 'பேச மைக்கைத் தட்டவும்'
                  : 'Tap Mic to speak'
                : isTaSpeech
                ? 'மைக் ஆதரவு இல்லை — கீழே தட்டச்சு செய்யவும்'
                : 'Mic unavailable — type command below'}
            </span>

            {isListening && (
              <button
                type="button"
                onClick={stopListening}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{isTaSpeech ? 'நிறுத்து (Stop)' : 'Stop'}</span>
              </button>
            )}
          </div>

          {/* Live Transcript Preview */}
          <div>
            <label
              htmlFor="voice-transcript-box"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {isTaSpeech ? 'கேட்ட வாக்கியம் (LIVE TRANSCRIPT)' : 'LIVE TRANSCRIPT'}
            </label>
            <textarea
              id="voice-transcript-box"
              rows={2}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={
                isTaSpeech
                  ? 'உதாரணம்: "ப்ளூ பேர்ட் 50 லிட்டர் டீசல் என்ட்ரி" • "டீ 100 ரூபாய் என்ட்ரி"'
                  : 'e.g. "Blue Bird 50 litres diesel entry" • "500 rupees 10 notes"'
              }
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6] text-sm font-bold text-[#2A0E0E] placeholder:font-normal placeholder:text-[#7A6B6B] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70 resize-none"
            />
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-red-50 border border-red-200 text-xs font-bold text-[#DC2626]">
              {errorMsg}
            </div>
          )}

          {savedNotice && (
            <div className="px-3.5 py-3 rounded-[12px] bg-[#16A34A] text-white text-xs font-extrabold flex items-center gap-2 shadow-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          {/* Parsed Live Preview Card Across All 9 Modules */}
          {draft && (
            <div className="rounded-[16px] bg-[#F9F7F4] border border-[#E6E0D6] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#560B0B]">
                  <Sparkles className="w-3.5 h-3.5" />
                  {getSectionBadgeLabel(draft.kind)}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAD2AC] text-[#560B0B]">
                  {isTaSpeech ? 'சரிபார்த்து சேமிக்கவும்' : 'Verify & Confirm'}
                </span>
              </div>

              {draft.kind === 'pump' && (
                <div className="space-y-2.5">
                  <select
                    value={draft.pumpId}
                    onChange={(e) => {
                      const p = state.pumps.find((x) => x.id === e.target.value);
                      if (!p) return;
                      setDraft((prev) =>
                        prev && prev.kind === 'pump'
                          ? {
                              ...prev,
                              pumpId: p.id,
                              fuelType: p.fuelType,
                              pumpNumber: p.pumpNumber,
                            }
                          : prev
                      );
                    }}
                    className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-xs font-extrabold text-[#2A0E0E]"
                  >
                    {state.pumps.map((p) => (
                      <option key={p.id} value={p.id}>
                        {(p.fuelType === 'petrol'
                          ? t.petrol
                          : p.fuelType === 'diesel'
                          ? t.diesel
                          : t.powerPetrol) + ` ${t.pumpWord} ${p.pumpNumber}`}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                        {t.openingMeter}
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={draft.openingMeter ?? ''}
                        onChange={(e) =>
                          setDraft((prev) =>
                            prev && prev.kind === 'pump'
                              ? { ...prev, openingMeter: e.target.value }
                              : prev
                          )
                        }
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                        {t.closingMeter}
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={draft.closingMeter ?? ''}
                        onChange={(e) =>
                          setDraft((prev) =>
                            prev && prev.kind === 'pump'
                              ? { ...prev, closingMeter: e.target.value }
                              : prev
                          )
                        }
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {draft.kind === 'account' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                        {t.navAccounts}
                      </span>
                      <select
                        value={draft.lorryId}
                        onChange={(e) => {
                          const found = state.savedLorries.find(
                            (l) => l.id === e.target.value
                          );
                          if (!found) return;
                          setDraft((prev) =>
                            prev && prev.kind === 'account'
                              ? { ...prev, lorryId: found.id, lorryName: found.name }
                              : prev
                          );
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-xs font-extrabold text-[#2A0E0E]"
                      >
                        {state.savedLorries.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                        {t.fuelType}
                      </span>
                      <select
                        value={draft.fuelType}
                        onChange={(e) => {
                          const nextFuel = e.target.value as FuelType;
                          const syncedRate = round2(toNum(state.fuelPrices[nextFuel]));
                          const label =
                            nextFuel === 'petrol'
                              ? 'Petrol Pump 1'
                              : nextFuel === 'diesel'
                              ? 'Diesel Pump 1'
                              : 'Power Petrol Pump 1';
                          setDraft((prev) => {
                            if (!prev || prev.kind !== 'account') return prev;
                            return {
                              ...prev,
                              fuelType: nextFuel,
                              pumpLabel: label,
                              pricePerLitre: syncedRate,
                              amount: round2(prev.litres * syncedRate),
                            };
                          });
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-xs font-extrabold text-[#2A0E0E]"
                      >
                        <option value="petrol">{t.petrol}</option>
                        <option value="diesel">{t.diesel}</option>
                        <option value="powerPetrol">{t.powerPetrol}</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                        {t.litres}
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={draft.litres || ''}
                        onChange={(e) => {
                          const l = Math.max(0, toNum(e.target.value));
                          setDraft((prev) =>
                            prev && prev.kind === 'account'
                              ? {
                                  ...prev,
                                  litres: l,
                                  amount: round2(l * prev.pricePerLitre),
                                }
                              : prev
                          );
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                        {t.pricePerLitre}
                      </span>
                      <input
                        type="number"
                        readOnly
                        tabIndex={-1}
                        value={draft.pricePerLitre || ''}
                        className="w-full px-2.5 py-2 rounded-xl bg-[#F4F1EC] border border-[#E6E0D6] text-sm font-black tabular-nums text-[#560B0B] cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#EAD2AC]/35 border border-[#560B0B]/20 text-xs">
                    <span className="font-extrabold text-[#560B0B]">{t.amount}</span>
                    <span className="text-base font-black text-[#560B0B] tabular-nums">
                      {formatCurrency2(draft.amount)}
                    </span>
                  </div>
                </div>
              )}

              {draft.kind === 'oil' && (
                <div className="space-y-2.5">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      {t.oilName}
                    </span>
                    <input
                      type="text"
                      value={draft.oilName}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev && prev.kind === 'oil'
                            ? { ...prev, oilName: e.target.value }
                            : prev
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-xs font-extrabold text-[#2A0E0E]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                        {t.bottlesSold}
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={draft.bottles || ''}
                        onChange={(e) => {
                          const b = Math.max(0, toNum(e.target.value));
                          setDraft((prev) =>
                            prev && prev.kind === 'oil'
                              ? {
                                  ...prev,
                                  bottles: b,
                                  totalAmount: round2(b * prev.pricePerBottle),
                                }
                              : prev
                          );
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                        {t.pricePerBottle}
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={draft.pricePerBottle || ''}
                        onChange={(e) => {
                          const p = Math.max(0, toNum(e.target.value));
                          setDraft((prev) =>
                            prev && prev.kind === 'oil'
                              ? {
                                  ...prev,
                                  pricePerBottle: p,
                                  totalAmount: round2(prev.bottles * p),
                                }
                              : prev
                          );
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {draft.kind === 'dutyOil' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      {t.openingReading}
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={draft.openingReading ?? ''}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev && prev.kind === 'dutyOil'
                            ? { ...prev, openingReading: e.target.value }
                            : prev
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      {t.closingReading}
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={draft.closingReading ?? ''}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev && prev.kind === 'dutyOil'
                            ? { ...prev, closingReading: e.target.value }
                            : prev
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                    />
                  </div>
                </div>
              )}

              {draft.kind === 'water' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      {t.quantity}
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={draft.bottles || ''}
                      onChange={(e) => {
                        const b = Math.max(0, toNum(e.target.value));
                        setDraft((prev) =>
                          prev && prev.kind === 'water'
                            ? {
                                ...prev,
                                bottles: b,
                                totalAmount: round2(b * prev.pricePerBottle),
                              }
                            : prev
                        );
                      }}
                      className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      {t.pricePerBottle}
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={draft.pricePerBottle || ''}
                      onChange={(e) => {
                        const p = Math.max(0, toNum(e.target.value));
                        setDraft((prev) =>
                          prev && prev.kind === 'water'
                            ? {
                                ...prev,
                                pricePerBottle: p,
                                totalAmount: round2(prev.bottles * p),
                              }
                            : prev
                        );
                      }}
                      className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                    />
                  </div>
                </div>
              )}

              {draft.kind === 'expense' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      {t.category}
                    </span>
                    <input
                      type="text"
                      value={draft.category}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev && prev.kind === 'expense'
                            ? { ...prev, category: e.target.value }
                            : prev
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-xs font-extrabold text-[#2A0E0E]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      {t.amount} (₹)
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={draft.amount || ''}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev && prev.kind === 'expense'
                            ? { ...prev, amount: Math.max(0, toNum(e.target.value)) }
                            : prev
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                    />
                  </div>
                </div>
              )}

              {draft.kind === 'dutyPayment' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      {t.navDutyPayment}
                    </span>
                    <select
                      value={draft.recipientId}
                      onChange={(e) => {
                        const found = state.savedRecipients.find(
                          (r) => r.id === e.target.value
                        );
                        if (!found) return;
                        setDraft((prev) =>
                          prev && prev.kind === 'dutyPayment'
                            ? {
                                ...prev,
                                recipientId: found.id,
                                recipientName: found.name,
                              }
                            : prev
                        );
                      }}
                      className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-xs font-extrabold text-[#2A0E0E]"
                    >
                      {state.savedRecipients.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      {t.amount} (₹)
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={draft.amount || ''}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev && prev.kind === 'dutyPayment'
                            ? { ...prev, amount: Math.max(0, toNum(e.target.value)) }
                            : prev
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
                    />
                  </div>
                </div>
              )}

              {draft.kind === 'paytm' && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      Night
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={draft.nightPaytm ?? ''}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev && prev.kind === 'paytm'
                            ? { ...prev, nightPaytm: e.target.value }
                            : prev
                        )
                      }
                      className="w-full px-2 py-2 rounded-xl bg-white border border-[#E6E0D6] text-xs font-black tabular-nums text-[#2A0E0E]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      Yesterday
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={draft.yesterdayPaytm ?? ''}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev && prev.kind === 'paytm'
                            ? { ...prev, yesterdayPaytm: e.target.value }
                            : prev
                        )
                      }
                      className="w-full px-2 py-2 rounded-xl bg-white border border-[#E6E0D6] text-xs font-black tabular-nums text-[#2A0E0E]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                      Extra
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={draft.extraPaytm ?? ''}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev && prev.kind === 'paytm'
                            ? { ...prev, extraPaytm: e.target.value }
                            : prev
                        )
                      }
                      className="w-full px-2 py-2 rounded-xl bg-white border border-[#E6E0D6] text-xs font-black tabular-nums text-[#2A0E0E]"
                    />
                  </div>
                </div>
              )}

              {draft.kind === 'outstanding' && (
                <div>
                  <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                    {t.amount} (₹)
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={draft.amount || ''}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev && prev.kind === 'outstanding'
                          ? { ...prev, amount: Math.max(0, toNum(e.target.value)) }
                          : prev
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E6E0D6] text-base font-black tabular-nums text-[#2A0E0E]"
                  />
                </div>
              )}

              {draft.kind === 'denomination' && (
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['n500', '₹500'],
                      ['n200', '₹200'],
                      ['n100', '₹100'],
                      ['n50', '₹50'],
                      ['n20', '₹20'],
                      ['n10', '₹10'],
                      ['coins', t.coins],
                    ] as [keyof Denominations, string][]
                  )
                    .filter(([k]) => draft.updates[k] !== undefined)
                    .map(([k, label]) => (
                      <div
                        key={k}
                        className="px-3 py-1.5 rounded-xl bg-white border border-[#E6E0D6] text-xs font-extrabold text-[#2A0E0E]"
                      >
                        <span className="text-[#560B0B] mr-1">{label}:</span>
                        <span>{draft.updates[k]}</span>
                      </div>
                    ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleConfirmSave}
                className="w-full py-3 px-4 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isTaSpeech ? 'உறுதி செய்து சேமி' : 'Confirm & Save Entry'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
