import { useState } from 'preact/hooks';
import { PageHead } from '../../components/Controls';
import { SHORTCUTS } from '../../domain/deeplink';

const appUrl = () => `${location.origin}${import.meta.env.BASE_URL}`;

/** Mini-widgets : des liens directs à poser sur l'écran d'accueil via l'app Raccourcis. Tuto pas à pas inclus. */
export function Shortcuts() {
  const [copied, setCopied] = useState('');
  const copy = (id: string, path: string) => { void navigator.clipboard?.writeText(appUrl() + path); setCopied(id); setTimeout(() => setCopied(''), 1600); };
  return (
    <div class="screen scr shortcuts">
      <PageHead title="Raccourcis" sub="Mini-widgets sur ton écran d’accueil" back={{ href: '#today', label: 'Aujourd’hui' }} />
      <div class="card pad">
        <h2>Comment faire</h2>
        <ol class="recipe-steps">
          <li>Touche « Copier le lien » sous l’action voulue.</li>
          <li>Ouvre l’app <b>Raccourcis</b>, touche <b>+</b>, puis « Ajouter une action » et choisis <b>Ouvrir des URL</b>.</li>
          <li>Colle le lien dans le champ URL, puis nomme le raccourci (par exemple « Noter un café »).</li>
          <li>Touche le nom en haut, <b>Ajouter à l’écran d’accueil</b>, choisis une icône, <b>Ajouter</b>.</li>
          <li>Autres déclencheurs possibles : bouton Action de l’iPhone, « Toucher le dos », Siri (« Dis Siri, noter un café ») ou le centre de contrôle.</li>
        </ol>
        <p class="muted small">Ça marche sans réseau : le raccourci ouvre l’app déjà installée sur ton iPhone. Rien ne sort de l’appareil.</p>
      </div>
      {SHORTCUTS.map((s) => (
        <div class="card pad">
          <div class="row-between"><div><div class="hd h3">{s.title}</div><div class="muted small">{s.what}</div></div></div>
          <code class="muted small" style="display:block;margin:6px 0;word-break:break-all">{s.path}</code>
          <div class="detail-actions">
            <button class="btn btn-secondary small-btn" onClick={() => copy(s.id, s.path)}>{copied === s.id ? 'Lien copié' : 'Copier le lien'}</button>
            {s.example && <button class="btn btn-secondary small-btn" onClick={() => copy(s.id + 'x', s.example!)}>{copied === s.id + 'x' ? 'Exemple copié' : 'Copier un exemple rempli'}</button>}
          </div>
        </div>
      ))}
      <div class="card pad">
        <h2>Partager une adresse depuis Plans ou Maps</h2>
        <ol class="recipe-steps">
          <li>Crée un raccourci, puis touche <b>ⓘ</b> en haut et active <b>Afficher dans la feuille de partage</b>. Choisis les types liés aux lieux, aux adresses et aux URL (les intitulés varient selon la version d’iOS).</li>
          <li>Ajoute <b>Obtenir les détails de l’emplacement</b> (nom, latitude, longitude, ville).</li>
          <li>Ajoute <b>Ouvrir des URL</b> avec le lien de l’exemple « Ajouter une adresse », en remplaçant Joon, 48.865 et 2.349 par les détails obtenus.</li>
          <li>Dans Plans : bouton Partager, fais défiler la liste d’actions et touche ton raccourci (« Modifier les actions » permet de l’épingler en favori). Le lieu rejoint tes adresses préférées, avec sa position. S’il n’apparaît pas, vérifie les types acceptés à l’étape 1.</li>
        </ol>
        <p class="muted small">Sans raccourci : Partager › Copier, puis dans Adresses « Coller un lien Plans ou Google Maps ». Les liens courts (maps.app.goo.gl) ne se lisent pas hors ligne.</p>
      </div>
      <div class="card pad">
        <h2>Aller plus loin</h2>
        <p class="muted small" style="margin:4px 0 0">Dans Raccourcis, ajoute avant « Ouvrir des URL » une action « Demander une entrée » (nom du lieu, prix), puis insère la réponse dans le lien à la place de « Tanat%20Victoria » ou « 4,5 ». Ainsi, Siri te demande le lieu et le prix, et l’app s’ouvre déjà remplie.</p>
        <p class="muted small">Limite : un raccourci peut ouvrir l’app, mais pas lire ses données (stock, carnet). Pas de widget qui affiche tes chiffres sans une vraie app native.</p>
      </div>
    </div>
  );
}
