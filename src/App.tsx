import { useState, useEffect, useRef } from 'react';
import type { ActiveTab, SkillOffer } from './types';
import { store } from './services/store';
import { SidebarLayout } from './components/SidebarLayout';
import { MarketplaceView } from './components/MarketplaceView';
import { OfferDetailModal } from './components/OfferDetailModal';
import { WalletView } from './components/WalletView';
import { SessionsView } from './components/SessionsView';
import { MentorDeskView } from './components/MentorDeskView';
import { DashboardView } from './components/DashboardView';
import { DemoTourModal } from './components/DemoTourModal';
import { Heart } from 'lucide-react';

interface ToastState {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [state, setState] = useState(store.getState());
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      setState(store.getState());
    });
    return () => { unsubscribe(); };
  }, []);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: `${Date.now()}-${Math.random()}`, message, type });
    toastTimer.current = window.setTimeout(() => setToast(null), 4800);
  };

  const currentMember = store.getCurrentMember();

  // Live sidebar badges from real state (match reference logic)
  const offersCount = state.offers.length;
  const activeSessionsCount = state.bookings.filter(b => b.learnerId === currentMember.id && b.status === 'Booked').length;
  // Mentor badge = sessions ready to complete (same rule as reference chrome)
  const now = Date.now();
  const mentorOffersCount = state.bookings.filter(
    b => b.mentorId === currentMember.id && b.status === 'Booked' && now >= new Date(b.startTime).getTime()
  ).length;

  return (
    <SidebarLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      currentMember={currentMember}
      allMembers={state.members}
      onRefresh={() => setState({ ...store.getState() })}
      offersCount={offersCount}
      walletBalance={currentMember.credits}
      activeSessionsCount={activeSessionsCount}
      mentorOffersCount={mentorOffersCount}
      toast={toast}
      onClearToast={() => setToast(null)}
      onOpenDemo={() => setDemoOpen(true)}
    >
      <div className="min-h-full flex flex-col">
        <div className="flex-1">
          {activeTab === 'dashboard' && (
            <DashboardView
              currentMember={currentMember}
              offers={state.offers}
              allMembers={state.members}
              bookings={state.bookings}
              transactions={state.transactions}
              setActiveTab={setActiveTab}
              onSelectOffer={(offer) => setSelectedOffer(offer)}
              showToast={showToast}
              onOpenDemo={() => setDemoOpen(true)}
            />
          )}

          {activeTab === 'marketplace' && (
            <MarketplaceView
              offers={state.offers}
              currentMember={currentMember}
              onSelectOffer={(offer) => setSelectedOffer(offer)}
            />
          )}

          {activeTab === 'wallet' && (
            <WalletView
              currentMember={currentMember}
              transactions={state.transactions}
              showToast={showToast}
            />
          )}

          {activeTab === 'sessions' && (
            <SessionsView
              currentMember={currentMember}
              bookings={state.bookings}
              onRefresh={() => setState({ ...store.getState() })}
              showToast={showToast}
            />
          )}

          {activeTab === 'mentor' && (
            <MentorDeskView
              currentMember={currentMember}
              offers={state.offers}
              bookings={state.bookings}
              onRefresh={() => setState({ ...store.getState() })}
              showToast={showToast}
            />
          )}
        </div>

        <footer className="mt-12 pt-6 border-t border-token flex flex-col sm:flex-row items-center justify-between gap-3 pb-4">
          <p className="text-xs text-muted-t">
            Built with <Heart className="w-3 h-3 inline-block text-rose-500 mx-0.5 -mt-0.5" /> for the 2026 Developer Hackathon
          </p>
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-muted-t">
            Roll Number: HACK-2026-SKILLSWAP-09
          </p>
        </footer>
      </div>

      {/* Problem-statement demo guide */}
      {demoOpen && (
        <DemoTourModal
          onClose={() => setDemoOpen(false)}
          onNavigate={(tab) => setActiveTab(tab)}
          onSwitchMember={(id) => { store.setCurrentMember(id); setState({ ...store.getState() }); }}
          showToast={showToast}
        />
      )}

      {/* Detail Modal */}
      {selectedOffer && (
        <OfferDetailModal
          offer={selectedOffer}
          currentMember={currentMember}
          onClose={() => setSelectedOffer(null)}
          onSuccess={() => {
            setSelectedOffer(null);
            setActiveTab('sessions');
          }}
        />
      )}
    </SidebarLayout>
  );
}

export default App;
