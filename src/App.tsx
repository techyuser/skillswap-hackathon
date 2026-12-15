import { useState, useEffect } from 'react';
import type { ActiveTab, SkillOffer } from './types';
import { store } from './services/store';
import { Navbar } from './components/Navbar';
import { MarketplaceView } from './components/MarketplaceView';
import { OfferDetailModal } from './components/OfferDetailModal';
import { WalletView } from './components/WalletView';
import { SessionsView } from './components/SessionsView';
import { MentorDeskView } from './components/MentorDeskView';
import { DashboardView } from './components/DashboardView';
import { Sparkles, Heart } from 'lucide-react';

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [state, setState] = useState(store.getState());
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);

  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      setState(store.getState());
    });
    return () => { unsubscribe(); };
  }, []);

  const currentMember = store.getCurrentMember();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">

      {/* Background Grid & Ambient Glows */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.08)_0%,transparent_50%)]" />
        <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_80%_80%,rgba(34,211,238,0.05)_0%,transparent_50%)]" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150" />
      </div>

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentMember={currentMember}
        allMembers={state.members}
        onRefresh={() => setState({ ...store.getState() })}
      />

      <main className="flex-1 relative z-10">
        {activeTab === 'dashboard' && (
          <DashboardView
            currentMember={currentMember}
            offers={state.offers}
            bookings={state.bookings}
            transactions={state.transactions}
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
          />
        )}

        {activeTab === 'sessions' && (
          <SessionsView
            currentMember={currentMember}
            bookings={state.bookings}
            onRefresh={() => setState({ ...store.getState() })}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            currentMember={currentMember}
            offers={state.offers}
            bookings={state.bookings}
            onRefresh={() => setState({ ...store.getState() })}
          />
        )}
      </main>

      <footer className="relative z-10 border-t border-slate-900 bg-slate-950/80 backdrop-blur-md py-10 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-indigo-400" />
              </div>
              <span className="text-lg font-black text-white">SkillSwap</span>
            </div>

            <div className="flex flex-col items-center md:items-end gap-2 text-center md:text-right">
              <p className="text-xs text-slate-500 font-medium">
                Built with <Heart className="w-3 h-3 inline-block text-red-500 mx-0.5" /> for the 2026 Developer Hackathon
              </p>
              <div className="flex items-center gap-3">
                <span className="text-[10px] uppercase tracking-[0.2em] font-black text-slate-600">
                  Roll Number: HACK-2026-SKILLSWAP-09
                </span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Detail Modal */}
      {selectedOffer && (
        <OfferDetailModal
          offer={selectedOffer}
          currentMember={currentMember}
          onClose={() => setSelectedOffer(null)}
          onSuccess={() => setActiveTab('sessions')}
        />
      )}
    </div>
  );
}

export default App;
