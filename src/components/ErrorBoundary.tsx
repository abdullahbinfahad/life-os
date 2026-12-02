import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, Home } from 'lucide-react';
import { translate as tr } from '../lib/locales';
import { isChunkLoadError, reloadForNewVersion } from '../lib/chunkRecovery';

type Props = { children: ReactNode; resetKey?: string; scope?: 'app' | 'page' | 'quiet' };
type State = { error: Error | null };

/**
 * Catches a crash in one part of the app so the screen is never left blank.
 * - scope "page": shows a small card in place of the page; the menu keeps working.
 * - scope "app": a full-screen card with Reload.
 * - scope "quiet": renders nothing (for background helpers like alerts).
 * A missing page file after an update reloads once to get the new version.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State { return { error }; }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Life OS] A screen failed to render', error, info.componentStack);
    if (isChunkLoadError(error) && navigator.onLine !== false) reloadForNewVersion();
  }

  componentDidUpdate(previous: Props) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.scope === 'quiet') return null;
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const full = this.props.scope === 'app';
    return <div className={full ? 'grid min-h-[100dvh] place-items-center p-6' : 'grid place-items-center px-2 py-10'} role="alert">
      <div className="card w-full max-w-sm p-6 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-500/15 text-indigo-400"><RefreshCw size={22} /></div>
        <h2 className="mt-3 text-lg font-semibold">{tr(offline ? 'You are offline' : 'This page did not load')}</h2>
        <p className="mt-1 text-sm muted">{tr(offline ? 'Reconnect to the internet, then reload. Your data is safe on this device.' : 'Reload to get the latest version of Life OS. Your data is safe.')}</p>
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}><RefreshCw size={15} />{tr('Reload')}</button>
          {!full && <button type="button" className="btn-ghost" onClick={() => { window.location.hash = '#/'; this.setState({ error: null }); }}><Home size={15} />{tr('Home')}</button>}
        </div>
      </div>
    </div>;
  }
}
