import React, { Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Activity, Command, LayoutDashboard, Users, Zap, Layers3, Radio, Settings, RefreshCw, Search, ArrowRight, Database, LogOut, Shield } from 'lucide-react';
import { SignalProvider, useSignal } from './context/SignalContext';
import { AuthPage, AuthUser } from './components/AuthPage';
import { VeltrixLanding } from './components/VeltrixLanding';

const loadWorkspaceScreens = () => import('./components/WorkspaceScreens');
const DashboardView = React.lazy(() => loadWorkspaceScreens().then(module => ({ default: module.DashboardView })));
const CompetitorsView = React.lazy(() => loadWorkspaceScreens().then(module => ({ default: module.CompetitorsView })));
const SignalsView = React.lazy(() => loadWorkspaceScreens().then(module => ({ default: module.SignalsView })));
const BattleCardsView = React.lazy(() => loadWorkspaceScreens().then(module => ({ default: module.BattleCardsView })));
const LiveFeedView = React.lazy(() => loadWorkspaceScreens().then(module => ({ default: module.LiveFeedView })));
const SettingsView = React.lazy(() => loadWorkspaceScreens().then(module => ({ default: module.SettingsView })));
const AdminDashboard = React.lazy(() => import('./components/AdminDashboard').then(module => ({ default: module.AdminDashboard })));
const TeamDashboard = React.lazy(() => import('./components/AdminDashboard').then(module => ({ default: module.TeamDashboard })));

type TabId = 'dashboard' | 'competitors' | 'signals' | 'battlecards' | 'livefeed' | 'settings' | 'admin' | 'team';
const tabs: { id: TabId; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Overview', shortLabel: 'Overview', icon: <LayoutDashboard size={15} /> },
  { id: 'competitors', label: 'Competitors', shortLabel: 'Competitors', icon: <Users size={15} /> },
  { id: 'signals', label: 'Buying signals', shortLabel: 'Signals', icon: <Zap size={15} /> },
  { id: 'battlecards', label: 'Battlecards', shortLabel: 'Battlecards', icon: <Layers3 size={15} /> },
  { id: 'livefeed', label: 'Research activity', shortLabel: 'Activity', icon: <Radio size={15} /> },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: <Settings size={15} /> }
];
const titles: Record<TabId, string> = {
  dashboard: 'Overview', competitors: 'Competitor intelligence', signals: 'Buying signals',
  battlecards: 'Sales battlecards', livefeed: 'Research activity', settings: 'Workspace settings',
  admin: 'Platform administration', team: 'Team management'
};

function ConsoleLayout({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const { refreshing, status, lastUpdatedAt, refreshData, apiHealthy } = useSignal();
  const [currentTab, setCurrentTab] = useState<TabId>('dashboard');
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');

  // Start each workspace tab at the top of the document.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentTab]);

  useEffect(() => {
    // Each workspace tab starts at the top; the document is the single scroll container.
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [currentTab]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(value => !value);
      }
      if (event.key === 'Escape') setCommandOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const workspaceTabs = [
    ...tabs,
    ...(user.systemRole === 'super_admin' ? [{ id: 'admin' as TabId, label: 'Administration', shortLabel: 'Admin', icon: <Shield size={15} /> }] : []),
    ...(user.organizationRole === 'owner' || user.organizationRole === 'admin' ? [{ id: 'team' as TabId, label: 'Team management', shortLabel: 'Team', icon: <Users size={15} /> }] : [])
  ];
  const filteredTabs = workspaceTabs.filter(tab => tab.label.toLowerCase().includes(commandQuery.toLowerCase()));
  const renderPage = () => {
    switch (currentTab) {
      case 'competitors': return <CompetitorsView />;
      case 'signals': return <SignalsView />;
      case 'battlecards': return <BattleCardsView />;
      case 'livefeed': return <LiveFeedView />;
      case 'settings': return <SettingsView user={user} />;
      case 'admin': return user.systemRole === 'super_admin' ? <AdminDashboard /> : <DashboardView onNavTab={setCurrentTab} />;
      case 'team': return user.organizationRole === 'owner' || user.organizationRole === 'admin' ? <TeamDashboard /> : <DashboardView onNavTab={setCurrentTab} />;
      default: return <DashboardView onNavTab={setCurrentTab} />;
    }
  };
  const initials = user.fullName.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || 'VX';

  return (
    <div className="workspace-shell">
      <div className="vx-workspace-atmosphere" aria-hidden="true">
        <div className="vx-atmosphere-typography">
          <span>V E L T R I X · SIGNAL · INTELLIGENCE</span>
          <span>0 1 · DATA · INSIGHT · 0 1 · MARKET</span>
          <span>STRATEGY · SIGNALS · DISCOVERY · VELOCITY</span>
        </div>
        <div className="vx-atmosphere-mandala"><i /><b /></div>
        <div className="vx-atmosphere-orbit">
          <div className="vx-orbit-core" />
          <span className="vx-orbit-ring vx-orbit-ring-one" />
          <span className="vx-orbit-ring vx-orbit-ring-two" />
          <span className="vx-orbit-ring vx-orbit-ring-three" />
          <span className="vx-orbit-satellite vx-orbit-satellite-one" />
          <span className="vx-orbit-satellite vx-orbit-satellite-two" />
          <span className="vx-orbit-satellite vx-orbit-satellite-three" />
        </div>
      </div>
      <div className="vx-workspace-ambient" aria-hidden="true" />
      <header className="vx-workspace-nav">
        <a className="vx-brand" href="#" onClick={event => { event.preventDefault(); setCurrentTab('dashboard'); }} aria-label="VELTRIX workspace">
          <span className="vx-brand-mark"><Activity size={19} strokeWidth={2.2} /></span><span>VELTRIX</span>
          <small>WORKSPACE</small>
        </a>
        <nav className="vx-workspace-tabs" aria-label="Workspace navigation">
          {workspaceTabs.map(tab => <button key={tab.id} className={currentTab === tab.id ? 'active' : ''} onClick={() => setCurrentTab(tab.id)}>
            {tab.icon}<span>{tab.shortLabel}</span>
            {currentTab === tab.id ? <i className="vx-tab-indicator" /> : null}
          </button>)}
        </nav>
        <div className="vx-workspace-user">
          <span className="vx-user-avatar">{initials}</span>
          <span className="vx-user-name">{user.fullName || user.email}</span>
          <button className="vx-signout" onClick={onLogout} title="Sign out" aria-label="Sign out"><LogOut size={15} /></button>
        </div>
      </header>

      <main className="workspace-main">
        <header className="workspace-topbar">
          <div className="topbar-title">
            <div className="topbar-breadcrumb"><span>VELTRIX</span><span>/</span><strong>{titles[currentTab]}</strong></div>
            <div className="topbar-subtitle">Your market intelligence workspace</div>
          </div>
          <div className="topbar-actions">
            <button className="command-trigger" onClick={() => setCommandOpen(true)} aria-label="Open command menu">
              <Search size={15} /><span>Search or jump to…</span><kbd><Command size={11} /> K</kbd>
            </button>
            <span className={'connection-pill ' + (apiHealthy ? 'connection-ok' : 'connection-warn')}><span className="connection-dot" />{apiHealthy ? 'Systems online' : 'Checking systems'}</span>
            <span className="preview-pill"><Database size={12} />Workspace</span>
            <button className="icon-button" onClick={() => void refreshData()} disabled={refreshing} aria-label="Refresh workspace data" title="Refresh workspace data"><RefreshCw size={16} className={refreshing ? 'spin' : ''} /></button>
          </div>
        </header>
        <div className="workspace-content">
          <div className="vx-workspace-section-marker" />
          {!apiHealthy ? <div className="inline-warning">Workspace API is unavailable. Refresh to retry; previously loaded records remain visible.</div> : null}
          <div key={currentTab} className="vx-tab-content">
            <Suspense fallback={<div className="surface-panel workspace-loading"><span className="loading-orbit" /><strong>Preparing your workspace</strong><p>Loading market intelligence…</p></div>}>{renderPage()}</Suspense>
          </div>
          <div className="workspace-footer">
            <span><Activity size={12} /> VELTRIX <span className="footer-divider">/</span> {user.email}</span>
            <span>{lastUpdatedAt ? 'Last synced ' + new Date(lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Syncing workspace'}</span>
          </div>
        </div>
      </main>

      <AnimatePresence>
        {commandOpen ? (
          <motion.div className="command-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => { if (event.target === event.currentTarget) setCommandOpen(false); }}>
            <motion.div className="command-dialog" initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.16 }}>
              <div className="command-input-row"><Search size={17} /><input autoFocus value={commandQuery} onChange={event => setCommandQuery(event.target.value)} placeholder="Search workspace or jump to…" /><kbd>ESC</kbd></div>
              <div className="command-caption">NAVIGATION</div>
              {filteredTabs.map(tab => <button key={tab.id} className="command-item" onClick={() => { setCurrentTab(tab.id); setCommandOpen(false); setCommandQuery(''); }}><span className="command-icon">{tab.icon}</span><span>{tab.label}</span><ArrowRight size={14} className="command-arrow" /></button>)}
              <div className="command-divider" />
              <button className="command-item" onClick={() => { void refreshData(); setCommandOpen(false); }}><span className="command-icon"><RefreshCw size={16} /></span><span>Refresh workspace data</span><ArrowRight size={14} className="command-arrow" /></button>
              <div className="command-help">Keyboard shortcut <kbd>⌘ K</kbd> or <kbd>Ctrl K</kbd></div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

type ViewMode = 'loading' | 'landing' | 'login' | 'console';

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('loading');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let active = true;
    const handleHashChange = async () => {
      const hash = window.location.hash;
      if (new URLSearchParams(window.location.search).has('reset')) {
        setViewMode('login');
        return;
      }
      if (hash === '#console') {
        setViewMode('loading');
        try {
          const response = await fetch('/api/auth/session', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
          const payload = await response.json();
          if (!active) return;
          if (payload.authenticated && payload.user) {
            setAuthUser(payload.user as AuthUser);
            setViewMode('console');
          } else {
            setAuthUser(null);
            setViewMode('login');
            window.history.replaceState(null, '', window.location.pathname + window.location.search + '#login');
          }
        } catch {
          if (active) setViewMode('login');
        }
      } else if (hash === '#login') {
        setViewMode('login');
      } else {
        setViewMode('landing');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    void handleHashChange();
    return () => { active = false; window.removeEventListener('hashchange', handleHashChange); };
  }, []);

  const openLogin = () => {
    setViewMode('login');
    window.location.hash = 'login';
  };
  const backToLanding = () => {
    setViewMode('landing');
    window.location.hash = '';
  };
  const authenticated = (user: AuthUser) => {
    setAuthUser(user);
    setViewMode('console');
    window.location.hash = 'console';
  };
  const logout = async () => {
    try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }); } catch { /* The local view still exits safely. */ }
    setAuthUser(null);
    setViewMode('landing');
    window.location.hash = '';
  };

  const currentView = viewMode === 'loading'
    ? <div className="vx-loading"><span className="vx-loading-mark"><Activity size={21} strokeWidth={2.1} /></span><span>VELTRIX</span><i /></div>
    : viewMode === 'login'
      ? <AuthPage onAuthenticated={authenticated} onBack={backToLanding} />
      : viewMode === 'console' && authUser
        ? <SignalProvider><ConsoleLayout user={authUser} onLogout={logout} /></SignalProvider>
        : <VeltrixLanding onLogin={openLogin} />;

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={viewMode} className="vx-app-view" initial={{opacity:0,y:13,filter:"blur(5px)"}} animate={{opacity:1,y:0,filter:"blur(0px)"}} exit={{opacity:0,y:-9,filter:"blur(4px)"}} transition={{duration:.42,ease:[.22,1,.36,1]}}>
          {currentView}
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  );
}
