import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import { NATIVE } from './platform/env';
import { initPwa } from './pwa';
import './app/styles.css';

// the .exe is offline by nature; the service worker is for the web only
if (!NATIVE) initPwa();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
