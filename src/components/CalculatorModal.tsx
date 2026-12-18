import React, { useCallback, useEffect, useState } from 'react';
import { Calculator, Delete, X } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import { getStrings } from '../utils/i18n';

interface CalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Operator = '+' | '-' | '×' | '÷';

function formatCalcNumber(num: number): string {
  if (!Number.isFinite(num)) return 'Error';
  const rounded = Math.round(num * 100000000) / 100000000;
  return String(rounded);
}

function applyOp(left: number, op: Operator, right: number): number {
  switch (op) {
    case '+':
      return left + right;
    case '-':
      return left - right;
    case '×':
      return left * right;
    case '÷':
      return right === 0 ? NaN : left / right;
  }
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { state } = useFuelHub();
  const t = getStrings(state.language);

  const [display, setDisplay] = useState('0');
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForNext, setWaitingForNext] = useState(false);
  const [expression, setExpression] = useState('');

  const handleClear = useCallback(() => {
    setDisplay('0');
    setPrevValue(null);
    setOperator(null);
    setWaitingForNext(false);
    setExpression('');
  }, []);

  const handleDigit = useCallback(
    (digit: string) => {
      if (display === 'Error') {
        setDisplay(digit === '00' ? '0' : digit);
        setWaitingForNext(false);
        return;
      }
      if (waitingForNext) {
        setDisplay(digit === '00' ? '0' : digit);
        setWaitingForNext(false);
        return;
      }
      if (display === '0') {
        setDisplay(digit === '00' ? '0' : digit);
      } else if (display.length < 14) {
        setDisplay(display + digit);
      }
    },
    [display, waitingForNext]
  );

  const handleDecimal = useCallback(() => {
    if (display === 'Error' || waitingForNext) {
      setDisplay('0.');
      setWaitingForNext(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  }, [display, waitingForNext]);

  const handleBackspace = useCallback(() => {
    if (display === 'Error' || waitingForNext) {
      setDisplay('0');
      setWaitingForNext(false);
      return;
    }
    if (display.length <= 1 || (display.length === 2 && display.startsWith('-'))) {
      setDisplay('0');
    } else {
      setDisplay(display.slice(0, -1));
    }
  }, [display, waitingForNext]);

  const handleOperator = useCallback(
    (nextOp: Operator) => {
      const current = parseFloat(display);
      if (!Number.isFinite(current)) {
        handleClear();
        return;
      }

      if (prevValue !== null && operator && !waitingForNext) {
        const result = applyOp(prevValue, operator, current);
        const formatted = formatCalcNumber(result);
        setDisplay(formatted);
        if (formatted === 'Error') {
          setPrevValue(null);
          setOperator(null);
          setExpression('');
          setWaitingForNext(true);
          return;
        }
        setPrevValue(result);
        setExpression(`${formatCalcNumber(result)} ${nextOp}`);
      } else {
        setPrevValue(current);
        setExpression(`${formatCalcNumber(current)} ${nextOp}`);
      }
      setOperator(nextOp);
      setWaitingForNext(true);
    },
    [display, handleClear, operator, prevValue, waitingForNext]
  );

  const handlePercent = useCallback(() => {
    const current = parseFloat(display);
    if (!Number.isFinite(current)) return;

    if (prevValue !== null && (operator === '+' || operator === '-')) {
      const pctVal = (prevValue * current) / 100;
      setDisplay(formatCalcNumber(pctVal));
      setWaitingForNext(false);
      return;
    }

    const pctVal = current / 100;
    setDisplay(formatCalcNumber(pctVal));
    setWaitingForNext(false);
  }, [display, operator, prevValue]);

  const handleEquals = useCallback(() => {
    if (prevValue === null || !operator) return;
    const current = parseFloat(display);
    if (!Number.isFinite(current)) return;

    const result = applyOp(prevValue, operator, current);
    const formatted = formatCalcNumber(result);
    setExpression(
      `${formatCalcNumber(prevValue)} ${operator} ${formatCalcNumber(current)} =`
    );
    setDisplay(formatted);
    setPrevValue(null);
    setOperator(null);
    setWaitingForNext(true);
  }, [display, operator, prevValue]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleDecimal();
      } else if (e.key === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleOperator('-');
      } else if (e.key === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (e.key === '%') {
        e.preventDefault();
        handlePercent();
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOpen,
    onClose,
    handleDigit,
    handleDecimal,
    handleOperator,
    handlePercent,
    handleEquals,
    handleBackspace,
  ]);

  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.calculator}
        className="relative z-10 w-full sm:max-w-xs bg-white rounded-t-3xl sm:rounded-[20px] shadow-2xl border border-[#E6E0D6] overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3.5 bg-[#560B0B] text-[#EAD2AC] flex items-center justify-between border-b border-[#3B0606]">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#EAD2AC]" />
            <span className="text-sm font-black tracking-wide uppercase">
              {t.calculator}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calculator"
            className="p-1.5 rounded-xl text-[#EAD2AC] hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Screen */}
        <div className="p-4 bg-[#3B0606] text-right space-y-1">
          <div className="min-h-[18px] text-xs font-bold text-[#A3A8A2] tabular-nums truncate">
            {expression || '\u00A0'}
          </div>
          <div className="text-3xl font-black text-[#EAD2AC] tabular-nums tracking-tight truncate">
            {display}
          </div>
        </div>

        {/* Keypad */}
        <div className="p-3.5 grid grid-cols-4 gap-2 bg-[#F9F7F4]">
          <button
            type="button"
            onClick={handleClear}
            className="py-3.5 rounded-[14px] bg-[#EAD2AC] hover:brightness-95 text-[#560B0B] font-black text-base cursor-pointer active:scale-95 transition-transform"
          >
            C
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className="py-3.5 rounded-[14px] bg-[#F4F1EC] hover:bg-[#EAD2AC]/40 border border-[#E6E0D6] text-[#2A0E0E] font-extrabold text-base flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
          >
            <Delete className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handlePercent}
            className="py-3.5 rounded-[14px] bg-[#F4F1EC] hover:bg-[#EAD2AC]/40 border border-[#E6E0D6] text-[#560B0B] font-black text-base cursor-pointer active:scale-95 transition-transform"
          >
            %
          </button>
          <button
            type="button"
            onClick={() => handleOperator('÷')}
            className={`py-3.5 rounded-[14px] font-black text-lg cursor-pointer active:scale-95 transition-transform ${
              operator === '÷' && waitingForNext
                ? 'bg-[#EAD2AC] text-[#560B0B] ring-2 ring-[#560B0B]'
                : 'bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC]'
            }`}
          >
            ÷
          </button>

          {['7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="py-3.5 rounded-[14px] bg-white hover:bg-[#F4F1EC] border border-[#E6E0D6] text-[#2A0E0E] font-black text-lg tabular-nums cursor-pointer active:scale-95 transition-transform"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator('×')}
            className={`py-3.5 rounded-[14px] font-black text-lg cursor-pointer active:scale-95 transition-transform ${
              operator === '×' && waitingForNext
                ? 'bg-[#EAD2AC] text-[#560B0B] ring-2 ring-[#560B0B]'
                : 'bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC]'
            }`}
          >
            ×
          </button>

          {['4', '5', '6'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="py-3.5 rounded-[14px] bg-white hover:bg-[#F4F1EC] border border-[#E6E0D6] text-[#2A0E0E] font-black text-lg tabular-nums cursor-pointer active:scale-95 transition-transform"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator('-')}
            className={`py-3.5 rounded-[14px] font-black text-lg cursor-pointer active:scale-95 transition-transform ${
              operator === '-' && waitingForNext
                ? 'bg-[#EAD2AC] text-[#560B0B] ring-2 ring-[#560B0B]'
                : 'bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC]'
            }`}
          >
            −
          </button>

          {['1', '2', '3'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="py-3.5 rounded-[14px] bg-white hover:bg-[#F4F1EC] border border-[#E6E0D6] text-[#2A0E0E] font-black text-lg tabular-nums cursor-pointer active:scale-95 transition-transform"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator('+')}
            className={`py-3.5 rounded-[14px] font-black text-lg cursor-pointer active:scale-95 transition-transform ${
              operator === '+' && waitingForNext
                ? 'bg-[#EAD2AC] text-[#560B0B] ring-2 ring-[#560B0B]'
                : 'bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC]'
            }`}
          >
            +
          </button>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="py-3.5 rounded-[14px] bg-white hover:bg-[#F4F1EC] border border-[#E6E0D6] text-[#2A0E0E] font-black text-lg tabular-nums cursor-pointer active:scale-95 transition-transform"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => handleDigit('00')}
            className="py-3.5 rounded-[14px] bg-white hover:bg-[#F4F1EC] border border-[#E6E0D6] text-[#2A0E0E] font-black text-base tabular-nums cursor-pointer active:scale-95 transition-transform"
          >
            00
          </button>
          <button
            type="button"
            onClick={handleDecimal}
            className="py-3.5 rounded-[14px] bg-white hover:bg-[#F4F1EC] border border-[#E6E0D6] text-[#2A0E0E] font-black text-xl cursor-pointer active:scale-95 transition-transform"
          >
            .
          </button>
          <button
            type="button"
            onClick={handleEquals}
            className="py-3.5 rounded-[14px] bg-[#EAD2AC] hover:brightness-95 text-[#560B0B] font-black text-xl shadow-sm cursor-pointer active:scale-95 transition-transform"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
};
