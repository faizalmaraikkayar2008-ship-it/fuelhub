import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Mic, MicOff, Square, X } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import { formatCurrency2 } from '../utils/calculations';
import { getStrings } from '../utils/i18n';
import {
  executeParsedVoiceCommand,
  getSpeechRecognitionCtor,
  isCommandReadyForAutoSave,
  type SpeechRecognitionErrorEventLike,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionLike,
} from '../utils/voiceExecutor';
import {
  detectVoiceSubmitTrigger,
  parseVoiceCommand,
  type ParsedVoiceCommand,
  type VoiceActionType,
  type VoiceNavTarget,
} from '../utils/voiceParser';

interface GlobalFloatingVoiceBarProps {
  onSavedToast: (message: string) => void;
  onVoiceAction?: (action: VoiceActionType) => void;
  onVoiceNavigate?: (target: VoiceNavTarget) => void;
}

export const GlobalFloatingVoiceBar: React.FC<GlobalFloatingVoiceBarProps> = ({
  onSavedToast,
  onVoiceAction,
  onVoiceNavigate,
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

  const [isBarOpen, setIsBarOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const userStoppedRef = useRef(true);
  const committedTranscriptRef = useRef('');
  const sessionTranscriptRef = useRef('');
  const autoSubmittedRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);

  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  const hasSpeechApi = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  const parsedDraft = useMemo(
    () => parseVoiceCommand(transcript, state, 'auto'),
    [transcript, state]
  );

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

  const closeBar = useCallback(() => {
    userStoppedRef.current = true;
    clearRestartTimer();
    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;
    setIsListening(false);
    setIsBarOpen(false);
    setTranscript('');
    setErrorMsg('');
    committedTranscriptRef.current = '';
    sessionTranscriptRef.current = '';
    autoSubmittedRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      userStoppedRef.current = true;
      clearRestartTimer();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore
      }
    };
  }, []);

  const saveCommand = useCallback(
    (entry: ParsedVoiceCommand): boolean => {
      if (entry.kind === 'action') {
        closeBar();
        onVoiceAction?.(entry.action);
        return true;
      }

      if (entry.kind === 'navigate') {
        closeBar();
        onVoiceNavigate?.(entry.target);
        return true;
      }

      const result = executeParsedVoiceCommand(entry, latestStateRef.current, t, {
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
      });

      if (!result.ok) {
        setErrorMsg(result.errorMessage);
        return false;
      }

      closeBar();
      onSavedToast(result.toastMessage);
      return true;
    },
    [
      addAccountEntry,
      addDutyPayment,
      addExpense,
      addOilSale,
      addOutstanding,
      addWaterSale,
      closeBar,
      onSavedToast,
      onVoiceAction,
      onVoiceNavigate,
      saveDenominations,
      t,
      togglePumpTesting,
      updateDutyOil,
      updatePaytm,
      updatePumpReading,
    ]
  );

  const launchRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = 'ta-IN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let sessionText = '';
      let hasFinalSegment = false;
      for (let i = 0; i < event.results.length; i++) {
        sessionText += event.results[i][0].transcript + ' ';
        if (i >= event.resultIndex && event.results[i].isFinal) {
          hasFinalSegment = true;
        }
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

      if (autoSubmittedRef.current) return;

      const candidate = parseVoiceCommand(combined, latestStateRef.current, 'auto');
      const hasTrigger = detectVoiceSubmitTrigger(combined);

      if (
        (candidate?.kind === 'action' || candidate?.kind === 'navigate') &&
        (hasFinalSegment || hasTrigger)
      ) {
        autoSubmittedRef.current = true;
        saveCommand(candidate);
        return;
      }

      if (hasTrigger) {
        if (candidate?.kind === 'unrecognized') {
          autoSubmittedRef.current = true;
          stopListening();
          setErrorMsg('Name not recognized — please try again');
          return;
        }
        if (candidate && isCommandReadyForAutoSave(candidate)) {
          autoSubmittedRef.current = true;
          const ok = saveCommand(candidate);
          if (!ok) {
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
          'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. அமைப்புகளில் அனுமதிக்கவும்.'
        );
      } else if (event.error === 'no-speech') {
        // Continuous mode: ignore brief silence gaps
      } else if (event.error !== 'aborted') {
        setErrorMsg(`குரல் பிழை: ${event.error}`);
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
            launchRecognition();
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
  }, [saveCommand, stopListening]);

  const startGlobalMic = () => {
    setIsBarOpen(true);
    setErrorMsg('');
    autoSubmittedRef.current = false;

    if (!hasSpeechApi) {
      setErrorMsg(
        'இந்த பிரவுசரில் குரல் பதிவு ஆதரவு இல்லை. கீழே தட்டச்சு செய்யலாம்.'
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
    committedTranscriptRef.current = '';
    sessionTranscriptRef.current = '';
    setTranscript('');
    launchRecognition();
  };

  const getSectionLabel = (kind: ParsedVoiceCommand['kind']) => {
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
      case 'action':
        return 'Action';
      case 'navigate':
        return 'Navigate';
      case 'unrecognized':
        return 'Unrecognized';
    }
  };

  const getPreviewSummary = (cmd: ParsedVoiceCommand): string => {
    switch (cmd.kind) {
      case 'pump': {
        const parts: string[] = [`${cmd.fuelType.toUpperCase()} Pump ${cmd.pumpNumber}`];
        if (cmd.openingMeter) parts.push(`Open: ${cmd.openingMeter}`);
        if (cmd.closingMeter) parts.push(`Close: ${cmd.closingMeter}`);
        if (cmd.testingDeduction) parts.push('-5L');
        return parts.join(' • ');
      }
      case 'account':
        return `${cmd.lorryName} • ${cmd.litres > 0 ? `${cmd.litres} L` : ''} ${
          cmd.amount > 0 ? `(${formatCurrency2(cmd.amount)})` : ''
        }`.trim();
      case 'oil':
        return `${cmd.oilName} × ${cmd.bottles} = ${formatCurrency2(cmd.totalAmount)}`;
      case 'dutyOil':
        return `Duty Oil${cmd.openingReading ? ` Open: ${cmd.openingReading}` : ''}${
          cmd.closingReading ? ` Close: ${cmd.closingReading}` : ''
        }`;
      case 'water':
        return `Water × ${cmd.bottles} = ${formatCurrency2(cmd.totalAmount)}`;
      case 'dutyPayment':
        return `${cmd.recipientName} • ${formatCurrency2(cmd.amount)}`;
      case 'paytm':
        return [
          cmd.nightPaytm ? `Night: ${cmd.nightPaytm}` : '',
          cmd.yesterdayPaytm ? `Yesterday: ${cmd.yesterdayPaytm}` : '',
          cmd.extraPaytm ? `Extra: ${cmd.extraPaytm}` : '',
        ]
          .filter(Boolean)
          .join(' • ');
      case 'outstanding':
        return `Outstanding: ${formatCurrency2(cmd.amount)}`;
      case 'expense':
        return `${cmd.category} • ${formatCurrency2(cmd.amount)}`;
      case 'denomination':
        return `Denomination (${Object.keys(cmd.updates).length} items)`;
      case 'action':
        return `Run Action: ${cmd.label}`;
      case 'navigate':
        return `Go to: ${cmd.target.label}`;
      case 'unrecognized':
        return 'Name not recognized — please try again';
    }
  };

  if (!isBarOpen) {
    return (
      <button
        type="button"
        onClick={startGlobalMic}
        aria-label="Global Tamil Voice Entry"
        title="தமிழ் குரல் பதிவு (🎤)"
        className="no-print fixed bottom-[80px] right-4 z-40 w-13 h-13 rounded-full bg-[#560B0B] hover:bg-[#3B0606] active:scale-95 text-[#EAD2AC] border-2 border-[#EAD2AC] shadow-[0_6px_20px_rgba(86,11,11,0.38)] flex items-center justify-center transition-all cursor-pointer"
      >
        <Mic className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div
      role="region"
      aria-label="Live Tamil Voice Bar"
      className="no-print fixed bottom-[76px] inset-x-0 z-40 px-3"
    >
      <div className="max-w-xl mx-auto bg-white rounded-[16px] border-2 border-[#560B0B] shadow-[0_12px_32px_rgba(86,11,11,0.28)] overflow-hidden">
        {/* Compact Header Strip */}
        <div className="px-3.5 py-2 bg-[#560B0B] text-[#EAD2AC] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isListening ? 'bg-[#EF4444] animate-ping' : 'bg-[#EAD2AC]/60'
              }`}
            />
            <span className="text-xs font-extrabold truncate">
              {isListening ? 'தமிழ் குரல் பதிவு (ta-IN)...' : 'குரல் பதிவு நிறுத்தப்பட்டது'}
            </span>
            {parsedDraft && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#EAD2AC] text-[#560B0B] shrink-0">
                {getSectionLabel(parsedDraft.kind)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isListening ? (
              <button
                type="button"
                onClick={stopListening}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-[11px] font-extrabold cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startGlobalMic}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAD2AC] text-[#560B0B] text-[11px] font-extrabold cursor-pointer"
              >
                <Mic className="w-3 h-3" />
                <span>Mic</span>
              </button>
            )}
            <button
              type="button"
              onClick={closeBar}
              aria-label="Close Voice Bar"
              className="p-1 rounded-lg text-[#EAD2AC] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Transcript + Auto-Routed Preview Body */}
        <div className="p-3 space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={isListening ? stopListening : startGlobalMic}
              aria-label={isListening ? 'Pause Mic' : 'Resume Mic'}
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer ${
                isListening
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#F4F1EC] text-[#560B0B] border border-[#E6E0D6]'
              }`}
            >
              {isListening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
            <input
              type="text"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder='எ.கா: "அக்கவுண்ட் ப்ளூ பேர்ட் 63 லிட்டர் என்ட்ரி" • "செலவு டீ 100 ஓகே"'
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#F4F1EC] border border-[#E6E0D6] text-xs font-bold text-[#2A0E0E] placeholder:font-normal placeholder:text-[#7A6B6B] focus:outline-none focus:bg-white focus:border-[#560B0B]"
            />
          </div>

          {errorMsg && (
            <div className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-[11px] font-bold text-[#DC2626]">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            {parsedDraft && parsedDraft.kind !== 'unrecognized' ? (
              <>
                <span className="text-[11px] font-extrabold text-[#560B0B] truncate">
                  {getPreviewSummary(parsedDraft)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    autoSubmittedRef.current = true;
                    saveCommand(parsedDraft);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] text-[11px] font-extrabold shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>சேமி</span>
                </button>
              </>
            ) : parsedDraft?.kind === 'unrecognized' ? (
              <span className="text-[11px] font-bold text-[#DC2626]">
                Name not recognized — please try again
              </span>
            ) : (
              <span className="text-[10px] font-semibold text-[#7A6B6B]">
                சேமிக்க: &ldquo;என்ட்ரி&rdquo;, &ldquo;சேவ்&rdquo; அல்லது &ldquo;ஓகே&rdquo; எனக் கூறவும்
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
