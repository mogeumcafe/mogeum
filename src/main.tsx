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
import { initI18n } from './i18n';

applyPrefs();
// On affiche l'app tout de suite : un écran d'attente couvre la création des données de démonstration.
// Pas de zoom au pincement ni au double toucher (ressenti app) : iOS ignore parfois user-scalable.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault());
// Le zoom au double toucher est coupé en CSS (touch-action: manipulation) : bloquer touchend ferait perdre des clics.

render(<App />, document.getElementById('app')!);
initI18n();
bootstrap().then(() => refreshWeather());
