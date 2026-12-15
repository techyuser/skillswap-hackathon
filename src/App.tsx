import { Suspense, lazy, useState, useEffect, useRef } from 'react';
import type { ActiveTab, SkillOffer } from './types';
import { store } from './services/store';
import { SidebarLayout, rollStorage, ROLL_STORAGE_KEY, DEFAULT_ROLL_NUMBER } from './components/SidebarLayout';
import { useNow } from './hooks/useNow';
import { DashboardView } from './components/DashboardView';
import { SplashOverlay } from './components/SplashOverlay';
import { Heart } from 'lucide-react';

const MarketplaceView = lazy(() =>
  import('./components/MarketplaceView').then(m => ({ default: m.MarketplaceView }))
);
const OfferDetailModal = lazy(() =>
  import('./components/OfferDetailModal').then(m => ({ default: m.OfferDetailModal }))
);
const WalletView = lazy(() =>
  import('./components/WalletView').then(m => ({ default: m.WalletView }))
);
const SessionsView = lazy(() =>
  import('./components/SessionsView').then(m => ({ default: m.SessionsView }))
);
const MentorDeskView = lazy(() =>
  import('./components/MentorDeskView').then(m => ({ default: m.MentorDeskView }))
);

interface ToastState {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [state, setState] = useState(store.getState());
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [rollNumber, setRollNumber] = useState<string>(() => rollStorage.get());
  const toastTimer = useRef<number | null>(null);
  const now = useNow();

  useEffect(() => {
    const onRollChange = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      setRollNumber(typeof detail === 'string' && detail ? detail : rollStorage.get());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === ROLL_STORAGE_KEY) setRollNumber(e.newValue ?? DEFAULT_ROLL_NUMBER);
    };
    window.addEventListener('skillswap:roll-changed', onRollChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('skillswap:roll-changed', onRollChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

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
  const mentorOffersCount = state.bookings.filter(
    b => b.mentorId === currentMember.id && b.status === 'Booked' && now >= new Date(b.startTime).getTime()
  ).length;

  return (
    <>
      <SplashOverlay rollNumber={rollNumber} />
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
    >
      <div className="min-h-full flex flex-col">
        <div key={activeTab} className="flex-1 view-enter">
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
            />
          )}

          <Suspense
            fallback={
              <div className="glass-panel rounded-3xl p-8 text-center text-sm text-muted-t">
                Loading view…
              </div>
            }
          >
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
          </Suspense>
        </div>

        <footer className="mt-12 pt-6 border-t border-token flex flex-col sm:flex-row items-center justify-between gap-3 pb-4">
          <p className="text-xs text-muted-t">
            Built with <Heart className="w-3 h-3 inline-block text-rose-500 mx-0.5 -mt-0.5" /> for the 2026 Developer Hackathon
          </p>
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-muted-t">
            Roll Number: {rollNumber}
          </p>
        </footer>
      </div>

      {/* Modal (demo guide moved to sidebar status bar) */}

      {/* Detail Modal */}
      {selectedOffer && (
        <Suspense fallback={null}>
          <OfferDetailModal
            offer={selectedOffer}
            currentMember={currentMember}
            onClose={() => setSelectedOffer(null)}
            onSuccess={() => {
              setSelectedOffer(null);
              setActiveTab('sessions');
            }}
          />
        </Suspense>
      )}
    </SidebarLayout>
    </>
  );
}

export default App;
