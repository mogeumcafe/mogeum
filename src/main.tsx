import { render } from 'preact';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/jua/latin-400.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';
import { App } from './app';
import { applyPrefs, bootstrap, refreshWeather } from './state';

applyPrefs();
// On affiche l'app tout de suite : un écran d'attente couvre la création des données de démonstration.
// Pas de zoom au pincement ni au double toucher (ressenti app) : iOS ignore parfois user-scalable.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault());
let lastTouch = 0;
document.addEventListener('touchend', (e) => { const n = Date.now(); if (n - lastTouch < 300 && !(e.target as HTMLElement).closest('input,textarea,select')) e.preventDefault(); lastTouch = n; }, { passive: false });

render(<App />, document.getElementById('app')!);
bootstrap().then(() => refreshWeather());
