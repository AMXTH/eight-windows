import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './hw/hw.css';
import './shell/app.css';
import { App } from './shell/App';
import { useSettings, applyTheme } from './core/settings';

applyTheme(useSettings.getState().theme);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(useSettings.getState().theme));
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
