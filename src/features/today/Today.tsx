import { homeMode } from '../../state';
import { HomeMaison } from './HomeMaison';
import { HomeDehors } from './HomeDehors';

/** Accueil : deux écrans distincts selon le mode (Maison : « je me fais quoi ? » ; Dehors : « je suis où, je goûte quoi ? »). */
export function Today() {
  return homeMode.value === 'out' ? <HomeDehors /> : <HomeMaison />;
}
