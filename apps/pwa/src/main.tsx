import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App';
import { registerServiceWorker } from '@/core/push';
import './styles/theme.css';
import { fitAppToScreen } from '@/core/viewport';

void registerServiceWorker();
fitAppToScreen();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
