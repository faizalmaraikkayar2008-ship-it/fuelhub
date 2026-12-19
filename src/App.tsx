import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { CalculatorModal } from './components/CalculatorModal';
import { GlobalFloatingVoiceBar } from './components/GlobalFloatingVoiceBar';
import { Header } from './components/Header';
import { PumpSettingsModal } from './components/PumpSettingsModal';
import { ShiftHistoryModal } from './components/ShiftHistoryModal';
import { SideMenuDrawer } from './components/SideMenuDrawer';
import { StartShiftScreen } from './components/StartShiftScreen';
import { UndoSafetyToast } from './components/UndoSafetyToast';
import { VoiceEntryModal } from './components/VoiceEntryModal';
import { AccountsTab } from './components/tabs/AccountsTab';
import { DemoTab } from './components/tabs/DemoTab';
import { DenominationTab } from './components/tabs/DenominationTab';
import { DutyPaymentTab } from './components/tabs/DutyPaymentTab';
import { ExpensesTab } from './components/tabs/ExpensesTab';
import { FuelPriceTab } from './components/tabs/FuelPriceTab';
import { HomeTab } from './components/tabs/HomeTab';
import { OilTab } from './components/tabs/OilTab';
import { OutstandingTab } from './components/tabs/OutstandingTab';
import { PaytmTab } from './components/tabs/PaytmTab';
import { SettleTab } from './components/tabs/SettleTab';
import { SettingsTab } from './components/tabs/SettingsTab';
import { WaterTab } from './components/tabs/WaterTab';
import { FuelHubProvider, useFuelHub } from './context/FuelHubContext';
import type { ActiveTab } from './types/fuelHub';
import type { VoicePreferredContext } from './utils/voiceParser';

const FuelHubShell: React.FC = () => {
  const { state } = useFuelHub();
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPumpSettingsOpen, setIsPumpSettingsOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [voiceModal, setVoiceModal] = useState<{
    isOpen: boolean;
    context: VoicePreferredContext;
  }>({ isOpen: false, context: 'auto' });
  const [voiceSavedToast, setVoiceSavedToast] = useState<string | null>(null);

  // When a shift is completed and returns to Start Shift screen, reset default tab to home
  useEffect(() => {
    if (!state.isShiftActive) {
      setActiveTab('home');
    }
  }, [state.isShiftActive]);

  // Scroll to top when switching tabs
  useEffect(() => {
    try {
      window.scrollTo(0, 0);
    } catch {
      // Ignore on unsupported environments
    }
  }, [activeTab]);

  if (!state.isShiftActive) {
    return <StartShiftScreen />;
  }

  return (
    <div className="min-h-dvh bg-[#F9F7F4] text-[#2A0E0E] flex flex-col">
      <Header
        onOpenMenu={() => setIsMenuOpen(true)}
        onOpenFuelPrice={() => setActiveTab('fuelPrice')}
        onOpenPumpSettings={() => setIsPumpSettingsOpen(true)}
        onOpenSettings={() => setActiveTab('settings')}
        onOpenVoiceEntry={() => {
          const ctxMap: Partial<Record<ActiveTab, VoicePreferredContext>> = {
            home: 'home',
            accounts: 'accounts',
            oil: 'oil',
            water: 'water',
            dutyPayment: 'dutyPayment',
            paytm: 'paytm',
            outstanding: 'outstanding',
            expenses: 'expenses',
            denomination: 'denomination',
          };
          setVoiceModal({
            isOpen: true,
            context: ctxMap[activeTab] || 'auto',
          });
        }}
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 pt-4 pb-24">
        {activeTab === 'home' && (
          <HomeTab
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'home' })
            }
          />
        )}
        {activeTab === 'fuelPrice' && <FuelPriceTab />}
        {activeTab === 'accounts' && (
          <AccountsTab
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'accounts' })
            }
          />
        )}
        {activeTab === 'oil' && (
          <OilTab
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'oil' })
            }
          />
        )}
        {activeTab === 'water' && (
          <WaterTab
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'water' })
            }
          />
        )}
        {activeTab === 'dutyPayment' && (
          <DutyPaymentTab
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'dutyPayment' })
            }
          />
        )}
        {activeTab === 'paytm' && (
          <PaytmTab
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'paytm' })
            }
          />
        )}
        {activeTab === 'outstanding' && (
          <OutstandingTab
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'outstanding' })
            }
          />
        )}
        {activeTab === 'expenses' && (
          <ExpensesTab
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'expenses' })
            }
          />
        )}
        {activeTab === 'denomination' && (
          <DenominationTab
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'denomination' })
            }
          />
        )}
        {activeTab === 'settings' && <SettingsTab />}
        {activeTab === 'demo' && (
          <DemoTab
            onNavigateTab={setActiveTab}
            onOpenVoiceEntry={() =>
              setVoiceModal({ isOpen: true, context: 'auto' })
            }
          />
        )}
        {activeTab === 'settle' && (
          <SettleTab
            suppressPrint={isHistoryOpen}
            onOpenHistory={() => setIsHistoryOpen(true)}
            onNavigateTab={setActiveTab}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <SideMenuDrawer
        isOpen={isMenuOpen}
        activeTab={activeTab}
        onClose={() => setIsMenuOpen(false)}
        onSelectTab={setActiveTab}
        onOpenCalculator={() => setIsCalculatorOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
      />

      <ShiftHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />

      <PumpSettingsModal
        isOpen={isPumpSettingsOpen}
        onClose={() => setIsPumpSettingsOpen(false)}
      />

      <CalculatorModal
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
      />

      <GlobalFloatingVoiceBar
        onSavedToast={(msg) => {
          setVoiceSavedToast(msg);
          window.setTimeout(() => {
            setVoiceSavedToast((curr) => (curr === msg ? null : curr));
          }, 3500);
        }}
      />

      <VoiceEntryModal
        isOpen={voiceModal.isOpen}
        preferredContext={voiceModal.context}
        onClose={() => setVoiceModal((prev) => ({ ...prev, isOpen: false }))}
        onSavedNavigate={setActiveTab}
        onSavedToast={(msg) => {
          setVoiceSavedToast(msg);
          window.setTimeout(() => {
            setVoiceSavedToast((curr) => (curr === msg ? null : curr));
          }, 3500);
        }}
      />

      {voiceSavedToast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-[76px] inset-x-0 z-[65] px-4 pointer-events-none"
        >
          <div className="max-w-md mx-auto rounded-[16px] bg-[#16A34A] text-white px-4 py-3 shadow-xl flex items-center gap-2.5 text-xs sm:text-sm font-extrabold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{voiceSavedToast}</span>
          </div>
        </div>
      )}

      <UndoSafetyToast />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <FuelHubProvider>
      <FuelHubShell />
    </FuelHubProvider>
  );
};

export default App;
