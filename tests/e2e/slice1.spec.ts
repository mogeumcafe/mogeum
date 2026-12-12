import { expect, test } from '@playwright/test';
import { writeFileSync } from 'node:fs';

/** Maison : Assistant → première suggestion → « Juste noter » (la feuille Préparer classique). */
async function openPrepare(page: import('@playwright/test').Page, timeout = 10_000) {
  await page.getByRole('button', { name: 'Assistant' }).first().click({ timeout });
  const a = page.getByRole('dialog', { name: 'Assistant' });
  await a.locator('.asst-sec').filter({ hasText: 'Envie du moment' }).getByRole('button').first().click();
  await a.getByRole('button', { name: /Juste noter/ }).click();
  await a.getByRole('button', { name: /Régler les détails/ }).click();
}

test.describe('Première tranche verticale', () => {
  test('Aujourd\u2019hui : démo, puis Préparer → Enregistrer met tout à jour', async ({ page }) => {
    await page.goto('/?demo=1&ctx=ete&rm=1');
    await expect(page.locator('.hero-date')).toContainText(/Bon après-midi/, { timeout: 30_000 });
    await expect(page.getByRole('img', { name: 'Lemur-nim' }).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/today-light.png' });

    const weekBefore = Number(await page.locator('.week-link b').innerText().then((t) => t.split(' ')[0]));

    await openPrepare(page);
    const sheet = page.getByRole('dialog', { name: 'Préparer' });
    await expect(sheet).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/prepare-sheet.png' });
    await sheet.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(sheet.getByText('Enregistré')).toBeVisible();
    await expect(sheet).toBeHidden({ timeout: 5000 });

    await expect(page.locator('.week-link b')).toContainText(`${weekBefore + 1} boisson`, { timeout: 5000 });

    await page.goto('/#journal');
    await expect(page.getByRole('heading', { name: 'Carnet' })).toBeVisible();
    await expect(page.locator('.entry-row').first()).toContainText('Latte glacé vanille');
    await page.screenshot({ path: 'test-results/journal.png' });
  });

  test('Tendances : un jour du graphique ouvre les préparations réelles', async ({ page }) => {
    await page.goto('/?demo=1&rm=1#trends');
    await expect(page.getByRole('heading', { name: 'Tendances' })).toBeVisible({ timeout: 30_000 });
    const bars = page.locator('.bar');
    await expect(bars).toHaveCount(7);
    await bars.nth(0).click();
    await expect(page.locator('.sel-card .sel-title')).toContainText(/lundi/i);
    await page.screenshot({ path: 'test-results/trends.png', fullPage: false });
    await page.getByRole('button', { name: /Latte/ }).first().click();
    await expect(page.locator('.sel-card')).toContainText(/Lattes/);
  });

  test('thème sombre : les textes restent lisibles, au démarrage et au basculement', async ({ page }) => {
    const color = (sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).color);
    await page.goto('/?empty=1&theme=dark&rm=1');
    await expect(page.locator('h1.hero-greet')).toHaveText('Bienvenue', { timeout: 30_000 });
    expect(await color('h1.hero-greet')).toBe('rgb(245, 245, 247)');
    expect(await color('.logo-bar svg')).toBe('rgb(245, 245, 247)');
    // bascule en clair puis en sombre depuis les réglages
    await page.getByRole('button', { name: 'Réglages' }).click();
    await page.getByRole('button', { name: 'Clair', exact: true }).click();
    await expect.poll(() => color('h1.hero-greet'), { timeout: 5000 }).toBe('rgb(28, 26, 36)');
    await page.getByRole('button', { name: 'Sombre', exact: true }).click();
    await expect.poll(() => color('h1.hero-greet'), { timeout: 5000 }).toBe('rgb(245, 245, 247)');
    await expect.poll(() => color('.logo-bar svg'), { timeout: 5000 }).toBe('rgb(245, 245, 247)');
  });

  test('état vide, thème sombre et moins de transparence', async ({ page }) => {
    await page.goto('/?empty=1&theme=dark&rm=1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bienvenue');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.screenshot({ path: 'test-results/empty-dark.png' });
    await page.getByRole('button', { name: 'Réglages' }).click();
    await page.getByRole('switch', { name: 'Moins de transparence' }).click();
    await expect(page.locator('html')).toHaveClass(/solid/);
  });
});

test('sauvegarde : exporter, vider, puis réimporter le carnet', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/?demo=1&rm=1');
  await expect(page.locator('h1.hero-greet')).toBeVisible({ timeout: 30_000 });
  await page.goto('/?rm=1#journal');
  const countText = async () => (await page.locator('.page-head .muted').first().innerText()).replace(/\D+/g, '');
  await expect.poll(countText, { timeout: 15_000 }).not.toBe('0');
  const before = await countText();

  await page.goto('/?rm=1');
  await page.getByRole('button', { name: 'Réglages' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter' }).click()]);
  const path = await download.path();
  expect(download.suggestedFilename()).toMatch(/^mogeum-\d{4}-\d{2}-\d{2}\.json$/);

  await page.getByRole('button', { name: 'Carnet vide' }).click();
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'Terminé' }).click();
  await page.goto('/#journal');
  await expect.poll(countText, { timeout: 15_000 }).toBe('0');

  await page.goto('/');
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.locator('input[type=file]').setInputFiles(path!);
  await expect(page.getByRole('status')).toContainText('Sauvegarde restaurée', { timeout: 40_000 });
  await page.getByRole('button', { name: 'Terminé' }).click();
  await page.goto('/#journal');
  await expect.poll(countText, { timeout: 15_000 }).toBe(before);
});

test('matériel : cocher un outil, régler la mouture, marquer un entretien fait', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#gear');
  await expect(page.getByRole('heading', { name: 'Mon matériel' })).toBeVisible({ timeout: 40_000 });
  const chemex = page.getByRole('button', { name: /Chemex/ });
  await expect(chemex).toHaveAttribute('aria-pressed', 'false');
  await chemex.click();
  await expect(chemex).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /Bambino Plus/ })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByRole('button', { name: 'Augmenter Espresso' }).click();
  await expect(page.locator('.step-row', { hasText: 'Espresso' }).locator('.step-val')).toHaveText('10');

  await page.getByRole('button', { name: 'Entretien' }).click();
  const row = page.locator('.watch-row', { hasText: 'Nettoyage des meules' });
  await expect(row).toContainText(/En retard/);
  await row.getByRole('button', { name: 'Fait' }).click();
  await expect(row).toContainText(/Fait aujourd’hui/);

  await page.reload();
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await expect(page.locator('.step-row', { hasText: 'Espresso' }).locator('.step-val')).toHaveText('10');
});

test('Stock : grille, onglet thés, fiche depuis la carte', async ({ page }) => {
    await page.goto('/?demo=1&rm=1#stock');
    await expect(page.locator('.stock-card').first()).toBeVisible({ timeout: 40_000 });
    await page.getByRole('button', { name: 'Thés' }).click();
    await expect(page.locator('.stock-card:not(.add-card)').first()).toBeVisible();
    await page.locator('.stock-card:not(.add-card)').first().click();
    await expect(page.locator('.fiche.on')).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: 'test-results/stock-fiche.png' });
    await page.locator('.back-btn').click();
    await expect(page.locator('.fiche.on')).toHaveCount(0);
});

test('Extraction : chrono en mode focus puis enregistrement du temps', async ({ page }) => {
  await page.goto('/?demo=1&rm=1&ctx=ete');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 40_000 });
  await openPrepare(page);
  const sheet = page.getByRole('dialog', { name: 'Préparer' });
  await sheet.getByRole('button', { name: 'Expert' }).click();
  await sheet.getByRole('button', { name: 'Chrono' }).click();
  const focus = page.getByRole('dialog', { name: 'Extraction' });
  await expect(focus).toBeVisible();
  await expect(focus.getByRole('img', { name: 'Lemur-nim' })).toHaveCount(0);
  await focus.getByRole('button', { name: 'Démarrer' }).click();
  await page.waitForTimeout(1500);
  await focus.getByRole('button', { name: 'Arrêter' }).click();
  await page.screenshot({ path: 'test-results/extraction.png' });
  await focus.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(focus).toBeHidden({ timeout: 8000 });
});

test('Thé : protocole gongfu, infusions puis enregistrement', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#tea');
  await expect(page.getByRole('heading', { name: 'Tieguanyin' })).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: /Expert/ }).click();
  await expect(page.getByText('Infusion 1 sur 6')).toBeVisible();
  await page.getByRole('button', { name: 'Lancer' }).click();
  await page.getByRole('button', { name: 'Passer' }).click();
  await expect(page.getByText('Infusion 2 sur 6')).toBeVisible();
  await page.screenshot({ path: 'test-results/tea.png' });
  for (let i = 0; i < 5; i++) { await page.getByRole('button', { name: 'Lancer' }).click(); await page.getByRole('button', { name: 'Passer' }).click(); }
  await page.getByRole('button', { name: 'Enregistrer au carnet' }).click();
  await expect(page.getByText('Le stock de Tieguanyin est à jour')).toBeVisible();
});

test('Recettes : filtre selon le matériel', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#recettes');
  await expect(page.getByRole('heading', { name: 'Comment on fait ?', exact: true })).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.entry-name', { hasText: 'Chemex' })).toBeVisible();
  await page.getByRole('switch', { name: /Seulement ce que je peux faire/ }).click();
  await expect(page.locator('.entry-name', { hasText: 'Chemex' })).toHaveCount(0);
  await expect(page.locator('.entry-name', { hasText: 'Espresso' })).toBeVisible();
  await page.locator('.entry-name', { hasText: 'Kalita Wave' }).click();
  await expect(page.getByText('Rince le filtre.')).toBeVisible();
  await page.screenshot({ path: 'test-results/recipes.png' });
});

test('Mes fêtes : catalogue, nouvelle fête, désactivation, persistance', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#fetes');
  await expect(page.getByRole('heading', { name: 'Mes fêtes' })).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: '+ Thanksgiving' }).click();
  await expect(page.locator('.linkbtn', { hasText: 'Thanksgiving' })).toContainText('4e jeudi de novembre');
  await page.getByRole('button', { name: 'Ajouter une fête' }).click();
  await page.getByPlaceholder(/Anniversaire de Léa/).fill('Pot de départ');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('.linkbtn', { hasText: 'Pot de départ' })).toBeVisible();
  await page.getByRole('switch', { name: 'Noël' }).click();
  await page.screenshot({ path: 'test-results/fetes.png', fullPage: false });
  await page.goto('/?rm=1#fetes');
  await expect(page.locator('.linkbtn', { hasText: 'Pot de départ' })).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole('switch', { name: 'Noël' })).not.toBeChecked();
});

test('Studio : carte de partage depuis une entrée, Lemur-nim et logo en option', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#journal');
  await expect(page.locator('.entry-row').first()).toBeVisible({ timeout: 40_000 });
  await page.locator('.entry-row').first().click();
  await page.getByRole('button', { name: 'Partager' }).click();
  await expect(page.getByRole('heading', { name: 'Studio' })).toBeVisible({ timeout: 15_000 });
  const canvas = page.getByLabel('Aperçu de la carte');
  await expect(canvas).toBeVisible();
  await page.getByRole('button', { name: 'Tags verre' }).click();
  await page.getByRole('switch', { name: 'Lemur-nim' }).click();
  await page.getByRole('switch', { name: 'Logo MOGEUM' }).click();
  await page.waitForTimeout(800);
  const dims = await canvas.evaluate((c: HTMLCanvasElement) => [c.width, c.height]);
  expect(dims).toEqual([1080, 1350]);
  await page.getByRole('button', { name: 'Story' }).click();
  await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.height)).toBe(1920);
  await page.getByRole('button', { name: 'Portrait' }).click();
  await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.height)).toBe(1350);
  await page.waitForTimeout(500);
  const url = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
  (await import('node:fs')).writeFileSync('test-results/studio-card.png', Buffer.from(url.split(',')[1], 'base64'));
});

test('Adresses : une boisson prise à l’extérieur crée une adresse avec son prix', async ({ page }) => {
  await page.goto('/?empty=1&rm=1');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 40_000 });
  await openPrepare(page);
  const sheet = page.getByRole('dialog', { name: 'Préparer' });
  await sheet.getByRole('button', { name: 'Extérieur' }).click();
  await sheet.getByLabel('Adresse').fill('Café Test');
  await sheet.getByLabel('Prix').fill('4,5');
  await sheet.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(sheet).toBeHidden({ timeout: 8000 });
  await page.goto('/#places');
  await page.locator('.pl-row', { hasText: 'Café Test' }).click();
  await expect(page.getByText('4,50 €')).toBeVisible();
});

test('Mes boissons : icône perso, utilisée dans Préparer puis affichée dans le carnet', async ({ page }) => {
  await page.goto('/?empty=1&rm=1#custom');
  await expect(page.getByRole('heading', { name: 'Mes boissons' })).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: /Ajouter une boisson ou une pâtisserie/ }).click();
  await page.getByPlaceholder(/Latte sakura/).fill('Latte sakura');
  await page.getByRole('button', { name: 'Icône 🧋' }).click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('.entry-name', { hasText: 'Latte sakura' })).toBeVisible();
  await page.goto('/?rm=1#today');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 40_000 });
  await openPrepare(page);
  const sheet = page.getByRole('dialog', { name: 'Préparer' });
  await sheet.getByRole('button', { name: 'Latte sakura' }).click();
  await sheet.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(sheet).toBeHidden({ timeout: 8000 });
  await page.goto('/?rm=1#journal');
  await expect(page.locator('.entry-row', { hasText: 'Latte sakura' }).getByRole('img', { name: 'Latte sakura' })).toHaveText('🧋');
});

test('Lemur-nim guette selon la présence choisie, jamais sur Tendances', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#journal');
  await expect(page.locator('.entry-row').first()).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.peek')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/journal-peek.png' });
  await page.goto('/?rm=1#gear');
  await expect(page.getByRole('heading', { name: 'Mon matériel' })).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.peek')).toHaveCount(1);
  await page.goto('/?rm=1#today');
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByRole('button', { name: 'Sobre' }).click();
  await page.getByRole('button', { name: 'Terminé' }).click();
  await page.waitForTimeout(400);
  await page.goto('/?rm=1#gear');
  await expect(page.locator('.peek')).toHaveCount(0, { timeout: 40_000 });
  await page.goto('/?rm=1#today');
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByRole('button', { name: 'Farceur' }).click();
  await page.getByRole('button', { name: 'Terminé' }).click();
  await page.waitForTimeout(400);
  await page.goto('/?rm=1#gear');
  await expect(page.locator('.peek')).toHaveCount(1, { timeout: 40_000 });
  await page.goto('/?rm=1#trends');
  await expect(page.locator('.screen')).toBeVisible();
  await expect(page.locator('.peek')).toHaveCount(0);
});

test('Tendances : comparaison de shots avec valeurs réelles', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#trends');
  await expect(page.getByRole('heading', { name: 'Comparer des shots' })).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.shot-table tbody tr').first()).toBeVisible();
  await expect(page.locator('.shot-table')).toContainText(/1 : \d/);
});

test('Carnet : noter et annoter une boisson ; accent personnalisé', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#journal');
  await expect(page.locator('.entry-row').first()).toBeVisible({ timeout: 40_000 });
  await page.locator('.entry-row').first().click();
  await page.getByRole('button', { name: '2 sur 5' }).click();
  await expect(page.getByRole('button', { name: '2 sur 5' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByPlaceholder(/Une note/).fill('Très équilibré');
  await page.getByPlaceholder(/Une note/).blur();
  await page.waitForTimeout(3000); // écritures IndexedDB lentes dans WebKit
  await page.goto('/?rm=1#journal');
  await page.locator('.entry-row').first().click();
  await expect(page.getByPlaceholder(/Une note/)).toHaveValue('Très équilibré', { timeout: 40_000 });
  await expect(page.getByRole('button', { name: '2 sur 5' })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/?rm=1#today');
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Couleur d’accent').fill('#3d9bff');
  await expect.poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--ac'))).toBe('#3d9bff');
});

test('Hors ligne : après une première visite, l’app se recharge sans réseau', async ({ page, context }) => {
  await page.goto('/?demo=1&rm=1');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 40_000 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.goto('/?rm=1#journal');
  await expect(page.getByRole('heading', { name: 'Carnet' })).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.entry-row').first()).toBeVisible();
});

test('Dehors : l’accueil propose Noter vite et ouvre Préparer en extérieur', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#today');
  await expect(page.getByRole('button', { name: 'Dehors', exact: true })).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Dehors', exact: true }).click();
  await page.getByRole('button', { name: 'Noter vite' }).click();
  await expect(page.getByPlaceholder(/Adresse/)).toBeVisible();
});

test('Mes recettes : créer une recette avec étapes en parallèle et chrono optionnel', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#recettes');
  await page.getByRole('button', { name: 'Créer ma recette' }).click({ timeout: 40_000 });
  await page.getByLabel('Nom de la recette').fill('Latte maison');
  await page.getByLabel('Étape 1', { exact: true }).fill('Moudre le café');
  await page.getByRole('button', { name: '+ Étape' }).click();
  await page.getByLabel('Étape 2', { exact: true }).fill('Faire mousser le lait');
  await page.getByRole('switch', { name: /Étape 2 en même temps/ }).click();
  await page.getByLabel('Chrono étape 2').fill('30');
  await page.getByRole('button', { name: 'Enregistrer la recette' }).click();
  await page.locator('.entry-name', { hasText: 'Latte maison' }).click();
  await expect(page.getByText('En même temps')).toBeVisible();
  await expect(page.getByRole('button', { name: /Chrono 30 s/ })).toBeVisible();
});

test('V60 Hoffmann : plein écran, versement à faire et source', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#recettes');
  await page.locator('.entry-name', { hasText: 'V60 Hoffmann' }).click({ timeout: 40_000 });
  await page.locator('.entry').filter({ hasText: 'V60 Hoffmann' }).getByRole('button', { name: 'Lancer avec l’assistant' }).click();
  await expect(page.getByText('+ 60 g')).toBeVisible();
  await expect(page.getByText(/Source : James Hoffmann/).last()).toBeVisible();
  await page.getByRole('button', { name: 'Démarrer' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
});

test('Préparer : brouillon repris et champ perso', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#today');
  await openPrepare(page, 40_000);
  await page.waitForTimeout(800);
  await page.getByLabel('Nom de la boisson').fill('Latte du brouillon');
  await page.getByRole('button', { name: 'Annuler' }).click();
  await openPrepare(page);
  await expect(page.getByText('Brouillon repris')).toBeVisible();
  await expect(page.getByLabel('Nom de la boisson')).toHaveValue('Latte du brouillon');
  await page.getByLabel('Nouveau champ').fill('Ambiance');
  await page.getByRole('button', { name: 'Ajouter' }).click();
  await expect(page.getByText('Ambiance', { exact: true })).toBeVisible();
});

test('Stock : comparer un paquet puis le mettre en wishlist', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#stock');
  await page.getByRole('button', { name: 'Comparer un paquet' }).click({ timeout: 40_000 });
  await page.getByLabel('Nom du paquet').fill('Kenya AA');
  await page.getByLabel('Prix du paquet').fill('15');
  await page.getByLabel('Poids du paquet').fill('250');
  await expect(page.getByText(/60,00 € \/ kg/)).toBeVisible();
  await page.getByRole('button', { name: 'Wishlist' }).click();
  await expect(page.locator('.entry-name', { hasText: 'Kenya AA' })).toBeVisible();
});

test('Scanner un paquet : lecture locale (OCR) puis champs modifiables', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/?demo=1&rm=1#stock');
  await page.getByRole('button', { name: 'Comparer un paquet' }).click({ timeout: 40_000 });
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 420;
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 420); x.fillStyle = '#000';
    x.font = 'bold 80px Arial'; x.fillText('ETHIOPIE GUJI', 40, 120);
    x.font = '70px Arial'; x.fillText('250 g', 40, 240); x.fillText('14,90 €', 40, 340);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('input[type=file][aria-label="Photo du paquet"]').setInputFiles({ name: 'paquet.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect(page.getByText('Lecture locale terminée')).toBeVisible({ timeout: 150_000 });
  await expect(page.getByLabel('Poids du paquet')).toHaveValue('250');
  await expect(page.getByLabel('Prix du paquet')).toHaveValue('14,9');
});

test('Adresses préférées et fond de carte en ligne (désactivé par défaut)', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#places');
  await page.getByRole('button', { name: 'Ajouter un lieu' }).click({ timeout: 40_000 });
  await page.getByLabel('Nom du lieu').fill('Tanat');
  await page.getByLabel('Ville').fill('Paris');
  await page.getByRole('button', { name: 'Enregistrer le lieu', exact: true }).click();
  await expect(page.locator('.entry-name', { hasText: 'Tanat' })).toBeVisible();
  await expect(page.getByText('Désactivé : carte dessinée sur l’appareil')).toBeVisible();
  await page.getByRole('switch', { name: 'Fond de carte en ligne' }).click();
  await expect(page.getByText(/Actif : la zone affichée est envoyée/)).toBeVisible();
});

test('Guide animé : motif de latte art pendant la préparation', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#today');
  await openPrepare(page, 40_000);
  await page.getByRole('button', { name: 'Rosetta' }).click();
  await page.getByRole('button', { name: 'Guide animé du motif' }).click();
  const g = page.getByRole('dialog', { name: 'Guide Rosetta' });
  await expect(g).toBeVisible();
  await expect(g.locator('svg.gesture').first()).toBeVisible();
  for (let i = 0; i < 5; i++) await g.getByRole('button', { name: 'Suivant' }).click();
  await expect(g.getByText(/Astuce rosetta/)).toBeVisible();
  await g.getByRole('button', { name: 'Terminé' }).click();
  await expect(g).toHaveCount(0);
});

test('Guide animé : geste du pour over depuis le V60 Hoffmann', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#recettes');
  await page.locator('.entry-name', { hasText: 'V60 Hoffmann' }).click({ timeout: 40_000 });
  await page.locator('.entry').filter({ hasText: 'V60 Hoffmann' }).getByRole('button', { name: 'Lancer avec l’assistant' }).click();
  await page.getByRole('dialog', { name: 'V60 Hoffmann' }).getByRole('button', { name: 'Guide du geste' }).click();
  await expect(page.getByRole('dialog', { name: 'Guide Versement en spirale' })).toBeVisible();
});

test('Cold brew : lancer un minuteur de 14 h, visible sur l\u2019accueil', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#recettes');
  await page.locator('.entry-name', { hasText: 'Cold brew' }).click({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Lancer 14 h' }).click();
  await page.evaluate(() => { location.hash = '#today'; });
  await expect(page.getByText(/Encore 1[34] h/)).toBeVisible({ timeout: 40_000 });
});

test('Garde-robe : thème France appliqué à Lemur-nim', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#wardrobe');
  await page.getByRole('button', { name: 'France', exact: true }).click({ timeout: 40_000 });
  await expect(page.getByText(/Un petit crème et un croissant/)).toBeVisible();
  await page.getByRole('button', { name: 'Casque', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Casque', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('Débordements : aucun écran ne dépasse la largeur d\u2019un iPhone, champs à 16 px minimum', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/?demo=1&rm=1#today');
  await expect(page.locator('h1.hero-greet')).toBeVisible({ timeout: 40_000 });
  const routes = ['today', 'journal', 'recettes', 'trends', 'places', 'stock', 'gear', 'tea', 'fetes', 'custom', 'wardrobe', 'studio'];
  const bad: string[] = [];
  for (const r of routes) {
    await page.evaluate((h) => { location.hash = '#' + h; }, r);
    await page.waitForTimeout(700);
    const res = await page.evaluate(() => {
      const w = document.documentElement.clientWidth; const out: string[] = [];
      document.querySelectorAll('.screen *').forEach((el) => {
        const e = el as HTMLElement; if (e.closest('.hscroll, .sr-only, .scrim, svg *, [aria-hidden="true"]')) return;
        const b = e.getBoundingClientRect(); if (b.width && (b.right > w + 1 || b.left < -1)) out.push(e.tagName.toLowerCase() + '.' + (e.className?.toString?.().split(' ')[0] ?? '') + ' ' + Math.round(b.left) + '→' + Math.round(b.right));
      });
      const small = [...document.querySelectorAll('.screen input, .screen select, .screen textarea')].filter((i) => parseFloat(getComputedStyle(i).fontSize) < 16).length;
      return { scroll: document.documentElement.scrollWidth - w, out: out.slice(0, 4), small };
    });
    if (res.scroll > 0 || res.out.length || res.small) bad.push(r + ' : ' + JSON.stringify(res));
  }
  expect(bad, bad.join('\n')).toEqual([]);
});

test('Lien direct #noter (app Raccourcis) : ouvre Préparer en extérieur', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#noter');
  await expect(page.getByPlaceholder(/Adresse/)).toBeVisible({ timeout: 40_000 });
  expect(page.url()).toContain('#today');
});

test('Débordements : même sur un petit iPhone (320 px), sombre', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/?demo=1&rm=1#today');
  await expect(page.locator('h1.hero-greet')).toBeVisible({ timeout: 40_000 });
  const routes = ['today', 'journal', 'recettes', 'trends', 'places', 'stock', 'gear', 'tea', 'fetes', 'custom', 'wardrobe', 'studio'];
  const bad: string[] = [];
  for (const r of routes) {
    await page.evaluate((h) => { location.hash = '#' + h; }, r);
    await page.waitForTimeout(700);
    const res = await page.evaluate(() => {
      const w = document.documentElement.clientWidth; const out: string[] = [];
      document.querySelectorAll('.screen *').forEach((el) => {
        const e = el as HTMLElement; if (e.closest('.hscroll, .sr-only, .scrim, svg *, [aria-hidden="true"]')) return;
        const b = e.getBoundingClientRect(); if (b.width && (b.right > w + 1 || b.left < -1)) out.push(e.tagName.toLowerCase() + '.' + (e.className?.toString?.().split(' ')[0] ?? '') + ' ' + Math.round(b.left) + '→' + Math.round(b.right));
      });
      const small = [...document.querySelectorAll('.screen input, .screen select, .screen textarea')].filter((i) => parseFloat(getComputedStyle(i).fontSize) < 16).length;
      return { scroll: document.documentElement.scrollWidth - w, out: out.slice(0, 4), small };
    });
    if (res.scroll > 0 || res.out.length || res.small) bad.push(r + ' : ' + JSON.stringify(res));
  }
  expect(bad, bad.join('\n')).toEqual([]);
});
test('Lien direct #noter avec paramètres : lieu et prix préremplis', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#noter?lieu=Tanat%20Victoria&prix=4,5');
  await expect(page.getByPlaceholder(/Adresse/)).toHaveValue('Tanat Victoria', { timeout: 40_000 });
  await expect(page.getByLabel('Prix', { exact: true })).toHaveValue('4,5');
});

test('Mini-widgets : #sachet prérempli, #minuteur lancé, écran Raccourcis', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#sachet?nom=Kenya%20AA&prix=15&poids=250');
  await expect(page.getByLabel('Nom du paquet')).toHaveValue('Kenya AA', { timeout: 40_000 });
  await expect(page.getByText(/60,00 € \/ kg/)).toBeVisible();
  await page.evaluate(() => { location.hash = '#minuteur?nom=Cold%20brew&h=14'; });
  await page.evaluate(() => { location.hash = '#today'; });
  await expect(page.getByText(/Encore 1[34] h/)).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => { location.hash = '#shortcuts'; });
  await expect(page.getByRole('heading', { name: 'Raccourcis' }).first()).toBeVisible();
  await expect(page.getByText('Enregistrer un sachet')).toBeVisible();
});

test('Adresses : coller un lien Plans ajoute le lieu avec sa position', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#places');
  await page.getByRole('button', { name: 'Ajouter un lieu' }).click({ timeout: 40_000 });
  await page.getByRole('radio', { name: 'Coller un lien' }).click();
  await page.getByLabel('Lien Plans ou Google Maps').fill('https://maps.apple.com/?ll=48.8647,2.3490&q=Buddy%20Buddy');
  await page.getByRole('button', { name: 'Lire' }).click();
  await expect(page.getByText('Lien lu : nom et position repris.')).toBeVisible();
  await page.getByRole('button', { name: 'Enregistrer le lieu', exact: true }).click();
  await expect(page.locator('.pl-row', { hasText: 'Buddy Buddy' })).toBeVisible();
});

test('Servir vite : un invité décompte le stock sans compter dans mes stats', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#today');
  await page.locator('.hscroll').getByRole('button', { name: 'Espresso', exact: true }).click({ timeout: 40_000 });
  await expect(page.getByText('Espresso servi (invité)')).toBeVisible();
  await page.evaluate(() => { location.hash = '#journal'; });
  await expect(page.locator('.entry-row', { hasText: 'Invité' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Classement' }).click();
  await expect(page.getByRole('button', { name: 'Sachets' })).toBeVisible();
});

test('Expérimental : pilule d’état et queue de Lemur-nim, désactivées par défaut', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#today');
  await expect(page.locator('h1.hero-greet')).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.status-pill')).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#minuteur?nom=Cold%20brew&h=14'; });
  await page.evaluate(() => { location.hash = '#today'; });
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByRole('switch', { name: 'Pilule d’état' }).click();
  await page.getByRole('switch', { name: 'Queue de Lemur-nim' }).click();
  await page.getByRole('button', { name: 'Terminé' }).click();
  await expect(page.locator('.status-pill')).toContainText('Cold brew', { timeout: 20_000 });
  await expect(page.locator('.hero-lemur.tail-on')).toHaveCount(1);
});

test('Après un carnet vide, le bouton Données de démo disparaît (mode perso)', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/?demo=1&rm=1#today');
  await page.getByRole('button', { name: 'Réglages', exact: true }).click({ timeout: 40_000 });
  await expect(page.getByRole('button', { name: 'Données de démo' })).toBeVisible();
  await page.getByRole('button', { name: 'Carnet vide' }).click();
  await expect(page.getByRole('button', { name: 'Données de démo' })).toHaveCount(0);
  await expect(page.getByText(/Mode perso/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exporter' })).toBeVisible();
});

test('Rappel de sauvegarde : apparaît après 30 jours, Plus tard le repousse', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mogeum-backup-meta', JSON.stringify({ firstSeenAt: Date.now() - 40 * 86_400_000 })));
  await page.goto('/?demo=1&rm=1#today');
  await expect(page.getByText('Pense à sauvegarder')).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Plus tard' }).click();
  await expect(page.getByText('Pense à sauvegarder')).toHaveCount(0);
});

test('Importer : JSON d’adresses et SVG nettoyé comme accessoire', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#import');
  await page.getByLabel('Contenu à importer').fill('{"type":"favplaces","items":[{"name":"Joon","city":"Paris"}]}', { timeout: 40_000 });
  await page.getByRole('button', { name: 'Importer', exact: true }).click();
  await expect(page.getByText('1 adresse(s) importée(s).')).toBeVisible();
  await page.getByLabel('Contenu à importer').fill('<svg viewBox="0 0 10 10"><script>alert(1)</script><circle r="3"/></svg>');
  await expect(page.getByText(/Élément non autorisé/)).toBeVisible();
  await page.getByLabel('Contenu à importer').fill('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="3" fill="#f00"/></svg>');
  await expect(page.getByRole('heading', { name: 'Accessoire de Lemur-nim' })).toBeVisible();
  await page.getByRole('button', { name: 'Utiliser comme accessoire' }).click();
  await expect(page.getByText('Accessoire importé', { exact: true })).toBeVisible();
});

test('Captures : garde-robe avec accessoires (revue visuelle)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/?demo=1&rm=1#wardrobe');
  await expect(page.getByRole('button', { name: 'France', exact: true })).toBeVisible({ timeout: 40_000 });
  const shots: [string, string[]][] = [['fr', ['France']], ['jp', ['Japon']], ['it', ['Italie']], ['et', ['Éthiopie']], ['co', ['Colombie']], ['misc', ['Aucun', 'Casque', 'Lunettes rondes', 'Moustache', 'Nœud papillon', 'Tasse de café']]];
  for (const [name, clicks] of shots) {
    for (const c of clicks) { await page.getByRole('button', { name: c, exact: true }).first().click(); await page.waitForTimeout(350); }
    await page.locator('.card.pad').first().screenshot({ path: `test-results/lemur-${name}.png` });
  }
});

test('Préparer : renommer la boisson sans passer par une recette', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#today');
  await openPrepare(page, 40_000);
  const sheet = page.getByRole('dialog', { name: 'Préparer' });
  await page.waitForTimeout(800);
  await sheet.getByLabel('Nom de la boisson').fill('Latte du dimanche');
  await sheet.getByRole('button', { name: 'Enregistrer' }).click();
  await page.evaluate(() => { location.hash = '#journal'; });
  await expect(page.locator('.entry-name', { hasText: 'Latte du dimanche' }).first()).toBeVisible({ timeout: 20_000 });
});

test('Boisson libre : nom et type choisis, enregistrée avec le bon type', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#today');
  await openPrepare(page, 40_000);
  const sheet = page.getByRole('dialog', { name: 'Préparer' });
  await page.waitForTimeout(800);
  await sheet.getByLabel('Nom de la boisson').fill('Mon allongé');
  await sheet.getByRole('group', { name: 'Type de boisson' }).getByRole('button', { name: 'Filtre' }).click();
  await sheet.getByRole('button', { name: 'Enregistrer' }).click();
  await page.evaluate(() => { location.hash = '#journal'; });
  await page.getByRole('button', { name: 'Filtre', exact: true }).first().click({ timeout: 20_000 });
  await expect(page.locator('.entry-name', { hasText: 'Mon allongé' }).first()).toBeVisible();
});

test('Compagnon optionnel : enregistrer un V60 Hoffmann sans lancer le guide', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#recettes');
  await page.locator('.entry-name', { hasText: 'V60 Hoffmann' }).click({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Juste enregistrer V60 Hoffmann' }).click();
  await expect(page.getByText(/V60 Hoffmann enregistré dans le carnet/)).toBeVisible();
});

test('Thème de lieu : Paris (béret, tour Eiffel) et Bretagne (marinière), captures', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#wardrobe');
  await page.getByRole('button', { name: 'Paris', exact: true }).click({ timeout: 40_000 });
  await expect(page.getByText(/La tour Eiffel est en vue/)).toBeVisible();
  await page.waitForTimeout(400);
  await page.locator('.card.pad').first().screenshot({ path: 'test-results/lemur-geo-paris.png' });
  await page.getByRole('button', { name: 'Bretagne', exact: true }).click();
  await page.waitForTimeout(400);
  await page.locator('.card.pad').first().screenshot({ path: 'test-results/lemur-geo-bretagne.png' });
  await page.getByRole('button', { name: 'Londres', exact: true }).click();
  await page.waitForTimeout(400);
  await page.locator('.card.pad').first().screenshot({ path: 'test-results/lemur-geo-londres.png' });
  await page.getByRole('button', { name: 'New York', exact: true }).click();
  await page.waitForTimeout(400);
  await page.locator('.card.pad').first().screenshot({ path: 'test-results/lemur-geo-newyork.png' });
});

test('Mes thèmes : créer un thème perso, l’appliquer, le supprimer', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#wardrobe');
  await page.getByRole('button', { name: 'Nouveau thème de lieu' }).click({ timeout: 40_000 });
  await page.waitForTimeout(500);
  await page.getByLabel('Nom du thème').fill('Chez moi');
  await page.getByLabel('Phrase de Lemur-nim').fill('Le meilleur café, c’est ici.');
  await page.getByRole('button', { name: 'Toque', exact: true }).first().click();
  await page.getByRole('button', { name: 'Enregistrer le thème' }).click();
  await expect(page.getByRole('button', { name: 'Supprimer Chez moi' })).toBeVisible();
  await page.getByRole('button', { name: 'Supprimer Chez moi' }).click();
  await expect(page.getByRole('button', { name: 'Supprimer Chez moi' })).toHaveCount(0);
});

test('Anglais : l’interface se traduit, puis revient en français', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/?demo=1&rm=1#today');
  await page.getByRole('button', { name: 'Réglages', exact: true }).click({ timeout: 40_000 });
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('navigation', { name: 'Navigation' }).getByRole('button', { name: 'Assistant' })).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/en-today.png' });
  await page.getByRole('navigation', { name: 'Navigation' }).getByRole('button', { name: 'Assistant' }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'test-results/en-brew.png' });
  await page.keyboard.press('Escape');
  // Rapport des textes restés en français (diagnostic : écrit dans test-results/untranslated.txt)
  const routes = ['today', 'journal', 'recettes', 'trends', 'places', 'stock', 'gear', 'tea', 'fetes', 'custom', 'wardrobe', 'studio', 'shortcuts', 'import'];
  const lines: string[] = [];
  for (const r of routes) {
    await page.evaluate((h) => { location.hash = '#' + h; }, r);
    await page.waitForTimeout(900);
    const fr = await page.evaluate(() => {
      const out = new Set<string>(); const w = document.createTreeWalker(document.querySelector('.phone')!, NodeFilter.SHOW_TEXT);
      const re = /[àâçéèêëîïôûùüœ’]|\b(le|la|les|des|une?|du|de|ton|ta|tes|pour|avec|sans|dans|sur|est|ajoute|ouvre|choisis|tu|ce|cette|aucun|aucune|ici)\b/i;
      for (let n = w.nextNode(); n; n = w.nextNode()) { const t = (n.textContent ?? '').trim(); const p = n.parentElement; if (t.length > 2 && re.test(t) && p && p.offsetParent !== null && !p.closest('textarea,code,pre')) out.add(t.slice(0, 90)); }
      return [...out];
    });
    lines.push(`## ${r} (${fr.length})`, ...fr.map((s) => '- ' + s));
  }
  writeFileSync('test-results/untranslated.txt', lines.join('\n'));
  // retour au français
  await page.evaluate(() => { location.hash = '#today'; });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Français', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('button', { name: 'Terminé' })).toBeVisible();
});

test('Wrapped du mois : récap de vrais chiffres présenté par Lemur-nim', async ({ page }) => {
  await page.goto('/?demo=1&rm=1#wrapped');
  await expect(page.getByRole('heading', { name: 'Ton mois' })).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.wrapped-card').first()).toContainText('Boissons');
  await page.getByRole('button', { name: 'Copier le résumé' }).click();
  await expect(page.getByText('Résumé copié.')).toBeVisible();
});

test('Compagnon optionnel partout : cold brew, Mes recettes et thé s’enregistrent directement', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/?demo=1&rm=1#recettes');
  await page.locator('.entry-name', { hasText: 'Cold brew' }).click({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Juste enregistrer', exact: true }).click();
  await expect(page.getByText(/Cold brew enregistré dans le carnet/)).toBeVisible();
  await page.getByRole('button', { name: 'Créer ma recette' }).click();
  await page.waitForTimeout(500);
  await page.getByLabel('Nom de la recette').fill('Mon allongé du matin');
  await page.getByLabel('Étape 1', { exact: true }).fill('Tout faire à l’œil');
  await page.getByRole('group', { name: 'Type de la recette' }).getByRole('button', { name: 'Filtre' }).click();
  await page.getByRole('button', { name: 'Enregistrer la recette' }).click();
  await page.locator('.entry-name', { hasText: 'Mon allongé du matin' }).click();
  await page.getByRole('button', { name: 'Juste enregistrer', exact: true }).click();
  await expect(page.getByText(/Mon allongé du matin enregistré dans le carnet/)).toBeVisible();
  await page.evaluate(() => { location.hash = '#tea'; });
  await page.getByRole('button', { name: 'Enregistrer sans suivre' }).click({ timeout: 20_000 });
  await expect(page.getByText('Enregistré', { exact: true })).toBeVisible();
});
