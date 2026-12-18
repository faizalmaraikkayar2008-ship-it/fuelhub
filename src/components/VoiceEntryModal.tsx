import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Mic,
  MicOff,
  Sparkles,
  X,
} from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { ActiveTab, FuelType } from '../types/fuelHub';
import { formatCurrency2, round2, toNum } from '../utils/calculations';
import { getStrings } from '../utils/i18n';
import {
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

interface VoiceEntryModalProps {
  isOpen: boolean;
  preferredContext?: VoicePreferredContext;
  onClose: () => void;
  onSavedNavigate?: (tab: ActiveTab) => void;
}

export const VoiceEntryModal: React.FC<VoiceEntryModalProps> = ({
  isOpen,
  preferredContext = 'auto',
  onClose,
  onSavedNavigate,
}) => {
  const {
    state,
    addAccountEntry,
    addExpense,
    addDutyPayment,
    addOutstanding,
  } = useFuelHub();
  const t = getStrings(state.language);

  const [speechLang, setSpeechLang] = useState<'ta-IN' | 'en-IN'>(() =>
    state.language === 'ta' ? 'ta-IN' : 'en-IN'
  );
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  // Editable draft of the parsed command so the worker can tweak before 1-tap save
  const [draft, setDraft] = useState<ParsedVoiceCommand | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const hasSpeechApi = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  useEffect(() => {
    if (isOpen) {
      setSpeechLang(state.language === 'ta' ? 'ta-IN' : 'en-IN');
      setErrorMsg('');
      setSavedNotice('');
    } else {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, [isOpen, state.language]);

  useEffect(() => {
    const parsed = parseVoiceCommand(transcript, state, preferredContext);
    setDraft(parsed);
  }, [transcript, state, preferredContext]);

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already-stopped instances
    }
    setIsListening(false);
  };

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

    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore
    }

    setErrorMsg('');
    setSavedNotice('');

    const recognition = new Ctor();
    recognition.lang = speechLang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript + ' ';
      }
      setTranscript(combined.trim());
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setErrorMsg(
          speechLang === 'ta-IN'
            ? 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. அமைப்புகளில் அனுமதிக்கவும்.'
            : 'Microphone permission denied. Please allow mic access in browser settings.'
        );
      } else if (event.error === 'no-speech') {
        setErrorMsg(
          speechLang === 'ta-IN'
            ? 'குரல் எதுவும் கேட்கவில்லை. மீண்டும் மைக்கை அழுத்திப் பேசவும்.'
            : 'No speech detected. Tap the mic and speak clearly.'
        );
      } else if (event.error !== 'aborted') {
        setErrorMsg(
          speechLang === 'ta-IN'
            ? `குரல் பிழை: ${event.error}`
            : `Speech recognition error: ${event.error}`
        );
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleConfirmSave = () => {
    if (!draft) return;
    stopListening();

    if (draft.kind === 'account') {
      if (draft.litres <= 0 && draft.amount <= 0) return;
      const finalAmount =
        draft.amount > 0
          ? round2(draft.amount)
          : round2(draft.litres * draft.pricePerLitre);
      if (finalAmount <= 0) {
        setErrorMsg(
          speechLang === 'ta-IN'
            ? 'தொகை ₹0 ஆக உள்ளது. லிட்டர் அல்லது விலை/லிட்டரை உள்ளிடவும்.'
            : 'Amount is ₹0. Please enter Fuel Price or Litres before saving.'
        );
        return;
      }
      addAccountEntry({
        lorryId: draft.lorryId,
        lorryName: draft.lorryName,
        vehicleNumber: draft.vehicleNumber,
        fuelType: draft.fuelType,
        pumpLabel: draft.pumpLabel,
        litres: draft.litres > 0 ? String(draft.litres) : '',
        amount: finalAmount,
      });
      setSavedNotice(`${draft.lorryName} • ${formatCurrency2(finalAmount)}`);
      onSavedNavigate?.('accounts');
    } else if (draft.kind === 'expense') {
      if (draft.amount <= 0) return;
      addExpense(draft.category, draft.amount);
      setSavedNotice(`${draft.category} • ${formatCurrency2(draft.amount)}`);
      onSavedNavigate?.('expenses');
    } else if (draft.kind === 'dutyPayment') {
      if (draft.amount <= 0) return;
      addDutyPayment({
        recipientId: draft.recipientId,
        recipientName: draft.recipientName,
        amount: draft.amount,
      });
      setSavedNotice(`${draft.recipientName} • ${formatCurrency2(draft.amount)}`);
      onSavedNavigate?.('dutyPayment');
    } else if (draft.kind === 'outstanding') {
      if (draft.amount <= 0) return;
      addOutstanding(draft.amount);
      setSavedNotice(`${t.navOutstanding} • ${formatCurrency2(draft.amount)}`);
      onSavedNavigate?.('outstanding');
    }

    setTranscript('');
    setTimeout(() => {
      setSavedNotice('');
      onClose();
    }, 950);
  };

  if (!isOpen) return null;

  const isTaSpeech = speechLang === 'ta-IN';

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
                {t.voiceEntryDesc}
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
          {/* Language Toggle: தமிழ் (ta-IN) | English (en-IN) */}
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

          {/* Interactive Mic Trigger */}
          <div className="flex flex-col items-center justify-center py-2 space-y-2.5">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                isListening
                  ? 'bg-[#DC2626] text-white ring-4 ring-red-200 animate-pulse'
                  : 'bg-gradient-to-br from-[#560B0B] to-[#3B0606] text-[#EAD2AC] hover:scale-105 ring-4 ring-[#EAD2AC]/50'
              }`}
              aria-label={isListening ? 'Stop listening' : 'Start listening'}
            >
              {isListening ? (
                <MicOff className="w-8 h-8" />
              ) : (
                <Mic className="w-8 h-8" />
              )}
            </button>
            <span className="text-xs font-extrabold text-[#560B0B]">
              {isListening
                ? isTaSpeech
                  ? 'கேட்கிறது... பேசுங்கள் (நிறுத்த தட்டவும்)'
                  : 'Listening... Speak now (tap to stop)'
                : hasSpeechApi
                ? isTaSpeech
                  ? 'பேச மைக்கைத் தட்டவும்'
                  : 'Tap Mic to speak'
                : isTaSpeech
                ? 'மைக் ஆதரவு இல்லை — கீழே தட்டச்சு செய்யவும்'
                : 'Mic unavailable — type command below'}
            </span>
          </div>

          {/* Live Transcript Preview + Quick Editable Input */}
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
                  ? 'உதாரணம்: "ப்ளூ பேர்ட் 50 லிட்டர் டீசல்" • "டீ 100 ரூபாய்" • "அவுட்ஸ்டாண்டிங் 2000"'
                  : 'e.g. "Blue Bird 50 litres diesel" • "Tea 100 rupees" • "Owner GPay 5000"'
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
            <div className="px-3.5 py-3 rounded-[12px] bg-[#560B0B] text-[#EAD2AC] text-xs font-extrabold flex items-center gap-2 shadow-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Saved: {savedNotice}</span>
            </div>
          )}

          {/* Parsed Live Preview Card before Saving */}
          {draft && (
            <div className="rounded-[16px] bg-[#F9F7F4] border border-[#E6E0D6] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#560B0B]">
                  <Sparkles className="w-3.5 h-3.5" />
                  {draft.kind === 'account'
                    ? t.navAccounts
                    : draft.kind === 'expense'
                    ? t.navExpenses
                    : draft.kind === 'dutyPayment'
                    ? t.navDutyPayment
                    : t.navOutstanding}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAD2AC] text-[#560B0B]">
                  {isTaSpeech ? 'சரிபார்த்து சேமிக்கவும்' : 'Verify & Confirm'}
                </span>
              </div>

              {draft.kind === 'account' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#7A6B6B] mb-0.5">
                        {t.accountsSubtitle.split(' ')[0]}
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
                          const rate = toNum(state.fuelPrices[nextFuel]);
                          const label =
                            nextFuel === 'petrol'
                              ? 'Petrol Pump 1'
                              : nextFuel === 'diesel'
                              ? 'Diesel Pump 1'
                              : 'Power Petrol Pump 1';
                          setDraft((prev) => {
                            if (!prev || prev.kind !== 'account') return prev;
                            const nextPrice = rate > 0 ? rate : prev.pricePerLitre;
                            return {
                              ...prev,
                              fuelType: nextFuel,
                              pumpLabel: label,
                              pricePerLitre: nextPrice,
                              amount: round2(prev.litres * nextPrice),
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
                        step="any"
                        value={draft.pricePerLitre || ''}
                        onChange={(e) => {
                          const p = Math.max(0, toNum(e.target.value));
                          setDraft((prev) =>
                            prev && prev.kind === 'account'
                              ? {
                                  ...prev,
                                  pricePerLitre: p,
                                  amount: round2(prev.litres * p),
                                }
                              : prev
                          );
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E6E0D6] text-sm font-black tabular-nums text-[#2A0E0E]"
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

          {/* Voice Tips */}
          {!draft && (
            <div className="rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6] p-3 text-[11px] text-[#7A6B6B] space-y-1">
              <div className="font-extrabold text-[#2A0E0E] uppercase tracking-wider text-[10px]">
                {isTaSpeech ? 'உதாரணக் கட்டளைகள்' : 'Sample Voice Commands'}
              </div>
              <div>
                •{' '}
                {isTaSpeech
                  ? '"ப்ளூ பேர்ட் 50 லிட்டர் டீசல்"'
                  : '"Blue Bird 50 litres diesel"'}
              </div>
              <div>
                • {isTaSpeech ? '"டீ 100 ரூபாய்"' : '"Tea 100 rupees"'}
              </div>
              <div>
                •{' '}
                {isTaSpeech
                  ? '"ஓனர் ஜிபே 5000" / "அவுட்ஸ்டாண்டிங் 2000"'
                  : '"Owner GPay 5000" / "Outstanding 2000"'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
