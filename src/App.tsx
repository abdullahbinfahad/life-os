import { translate as tr } from './lib/locales';
import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { APP_NAME, LoadingLogo } from './components/Brand';
import Layout from './components/Layout';
import { syncNow, useAuth } from './lib/auth';
import { cloudEnabled } from './lib/supabase';
import { useStore } from './lib/store';
import { preloadAppLanguage, type AppLanguage } from './lib/locales';
import { routeImporters } from './lib/routeModules';
import { withRetry } from './lib/chunkRecovery';
import ErrorBoundary from './components/ErrorBoundary';

const AuthPage = lazy(withRetry(() => import('./pages/Auth')));
const SetNewPassword = lazy(() => withRetry(() => import('./pages/Auth'))().then((module) => ({ default: module.SetNewPassword })));
const Albums = lazy(routeImporters['/albums']);
const AdminConsole = lazy(routeImporters['/admin']);
const Calendar = lazy(routeImporters['/calendar']);
const Goals = lazy(routeImporters['/goals']);
const Habits = lazy(routeImporters['/habits']);
const Insights = lazy(routeImporters['/insights']);
const Journal = lazy(routeImporters['/journal']);
const Library = lazy(routeImporters['/library']);
const Overview = lazy(routeImporters['/']);
const Projects = lazy(routeImporters['/projects']);
const Productivity = lazy(routeImporters['/productivity']);
const Notifications = lazy(routeImporters['/notifications']);
const PublicJournal = lazy(withRetry(() => import('./pages/PublicJournal')));
const PublicJournalIndex = lazy(routeImporters['/public']);
const PublicProduct = lazy(withRetry(() => import('./pages/PublicProduct')));
const Settings = lazy(routeImporters['/settings']);
const Trash = lazy(routeImporters['/trash']);
const Today = lazy(routeImporters['/today']);
const Developer = lazy(routeImporters['/developer']);
const StudyStudio = lazy(routeImporters['/study']);
const Contacts = lazy(routeImporters['/contacts']);
const Schedule = lazy(routeImporters['/schedule']);
const History = lazy(routeImporters['/history']);
const Ask = lazy(routeImporters['/ask']);
const AskPublic = lazy(withRetry(() => import('./pages/AskPublic')));
const Tetris = lazy(withRetry(() => import('./pages/Tetris')));

function LoadingStage({ message, fullscreen = false }: { message: string; fullscreen?: boolean }) {
  return <div className={`loading-stage ${fullscreen ? 'loading-stage-full' : 'loading-stage-route'}`} role="status" aria-live="polite">
    <div className="loading-card"><LoadingLogo size={fullscreen ? 68 : 54} />
      <div className="loading-copy"><span className="loading-brand">{APP_NAME}</span><p>{message}</p></div>
      <span className="loading-progress" aria-hidden="true"><i /></span>
    </div>
  </div>;
}

function RouteFallback() {
  return <LoadingStage message="Opening your page…" fullscreen />;
}

function PrivateRoutes() {
  const { ready, session, guest, recovery, sync, syncError, cloudHydrated } = useAuth();
  if (cloudEnabled) {
    if (!ready) return <LoadingStage message="Restoring your secure session…" fullscreen />;
    if (recovery && session) return <Suspense fallback={<RouteFallback />}><SetNewPassword /></Suspense>;
    if (!session && !guest) return <Suspense fallback={<RouteFallback />}><AuthPage /></Suspense>;
    if (session && !cloudHydrated) {
      if (sync !== 'error') return <LoadingStage message={tr('Loading your secure workspace…')} fullscreen />;
      return <main className="loading-stage loading-stage-full"><section className="loading-card w-full max-w-lg p-6 text-center"><LoadingLogo size={54} /><h1 className="mt-4 text-lg font-semibold">{tr('Your account data has not finished loading')}</h1><p className="mt-2 break-words text-sm muted">{syncError || tr('The secure cloud read failed. Your device has not uploaded over your account.')}</p><p className="mt-2 text-xs muted">{tr('Your private workspace stays hidden until its account data is safely loaded.')}</p><button type="button" className="btn-primary mt-4" onClick={() => void syncNow()}>{tr('Retry secure load')}</button></section></main>;
    }
  }
  return <Suspense fallback={<RouteFallback />}><Layout>
    <Routes>
    <Route path="/" element={<Overview />} />
    <Route path="/today" element={<Today />} />
    <Route path="/library" element={<Library />} />
    <Route path="/goals" element={<Goals />} />
    <Route path="/projects" element={<Projects />} />
    <Route path="/productivity" element={<Productivity />} />
    <Route path="/notifications" element={<Notifications />} />
    <Route path="/calendar" element={<Calendar />} />
    <Route path="/habits" element={<Habits />} />
    <Route path="/insights" element={<Insights />} />
    <Route path="/journal" element={<Journal />} />
    <Route path="/albums" element={<Albums />} />
    <Route path="/settings" element={<Settings />} />
    <Route path="/trash" element={<Trash />} />
    <Route path="/admin" element={<AdminConsole />} />
    <Route path="/study/*" element={<StudyStudio />} />
    <Route path="/contacts" element={<Contacts />} />
    <Route path="/schedule" element={<Schedule />} />
    <Route path="/history" element={<History />} />
    <Route path="/tetris" element={<Tetris />} />
    <Route path="/ask" element={<Ask />} />
    <Route path="/developer" element={<Developer />} />
    <Route path="*" element={<Overview />} />
  </Routes></Layout></Suspense>;
}

function RouteContent() {
  const { pathname, search } = useLocation();
  const { session } = useAuth();
  useEffect(() => {
    const invite = new URLSearchParams(search).get('invite');
    if (invite) { try { sessionStorage.setItem('lifeos:pending-shared-invite', invite); } catch { /* continue in URL */ } }
  }, [search]);
  let pendingInvite = false;
  try { pendingInvite = Boolean(sessionStorage.getItem('lifeos:pending-shared-invite')); } catch { /* session storage unavailable */ }
  if (session && pendingInvite && pathname !== '/projects') return <Navigate to="/projects" replace />;
  const publicRoute = pathname === '/public' || pathname.startsWith('/public/');
  // A friend answering an "Ask about yourself" form: no account, no app chrome.
  if (pathname.startsWith('/ask/')) return <Suspense fallback={<RouteFallback />}><Routes><Route path="/ask/:id" element={<AskPublic />} /></Routes></Suspense>;
  return <Suspense fallback={<RouteFallback />}>{publicRoute ? <Layout><Routes>
    <Route path="/public" element={<PublicJournalIndex />} />
    <Route path="/public/journal" element={<PublicJournal />} />
    <Route path="/public/journal/:slug" element={<PublicJournal />} />
    <Route path="*" element={<PublicJournalIndex />} />
  </Routes></Layout> : <PrivateRoutes />}</Suspense>;
}

export default function App() {
  const theme = useStore((s) => s.settings.theme);
  const language = useStore((s) => s.settings.language ?? 'en');
  const [readyLanguage, setReadyLanguage] = useState<AppLanguage>('en');
  useEffect(() => {
    const root = document.documentElement;
    ['theme-paper', 'theme-monochrome', 'theme-sapphire', 'theme-forest'].forEach((name) => root.classList.remove(name));
    if (theme !== 'dark' && theme !== 'light') root.classList.add(`theme-${theme}`);
    root.classList.toggle('dark', theme === 'dark' || theme === 'monochrome' || theme === 'sapphire' || theme === 'forest');
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);
  useEffect(() => {
    let active = true;
    void preloadAppLanguage(language).then(() => { if (active) setReadyLanguage(language); }).catch(() => { if (active) setReadyLanguage('en'); });
    return () => { active = false; };
  }, [language]);

  if (language !== readyLanguage) return <LoadingStage message="Preparing your language…" fullscreen />;

  // HashRouter is used for the app as a whole. For a direct path-based public
  // link, GitHub Pages serves 404.html as the app shell and BrowserRouter
  // handles the original path (including the /life-os repository base).
  const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const direct = rawPath.match(/^(.*?)(\/(?:about(?:\/.*)?|public(?:\/.*)?|study(?:\/.*)?))$/);
  if (direct) {
    const routes = <Routes><Route path="/about" element={<PublicProduct />} /><Route path="/about/" element={<PublicProduct />} /><Route path="*" element={<RouteContent key={language} />} /></Routes>;
    return <ErrorBoundary scope="app"><BrowserRouter basename={direct[1] || undefined}>{routes}</BrowserRouter></ErrorBoundary>;
  }
  return <ErrorBoundary scope="app"><HashRouter><RouteContent key={language} /></HashRouter></ErrorBoundary>;
}
