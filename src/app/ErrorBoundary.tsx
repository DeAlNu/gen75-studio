import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { tr } from '../i18n';

interface State {
  error: Error | null;
}

/** Keeps one rendering error from blanking the whole app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Rendering error:', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <div className="connect" role="alert" style={{ padding: 16 }}>
        <h1>{tr('Something went wrong on screen', 'Terjadi galat pada tampilan')}</h1>
        <p className="lead">
          {tr('The keyboard was not changed by this error. Reload the page to continue.', 'Keyboard tidak diubah oleh galat ini. Muat ulang halaman untuk melanjutkan.')}
        </p>
        <pre className="mono">{this.state.error.message}</pre>
        <button type="button" className="btn primary" onClick={() => window.location.reload()}>
          {tr('Reload', 'Muat ulang')}
        </button>
      </div>
    );
  }
}
