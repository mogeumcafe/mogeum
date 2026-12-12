import { expect, test } from '@playwright/test';

/** Aucun écran ne doit lever d'erreur, et l'assistant se lance par ses trois portes sans rien choisir au préalable. */
test('Fumée : tous les écrans sans erreur, assistant lançable par chaque porte', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon|net::|tile\.openstreetmap/.test(m.text())) errors.push(`console: ${m.text()}`); });
  await page.goto('/?demo=1&rm=1#today');
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 40_000 });
  for (const r of ['recettes', 'journal', 'trends', 'places', 'stock', 'gear', 'tea', 'fetes', 'custom', 'wardrobe', 'shortcuts', 'import', 'wrapped', 'today']) {
    await page.evaluate((h) => { location.hash = '#' + h; }, r);
    await page.waitForTimeout(500);
  }
  for (const [door, go] of [['Juste noter', 'Enregistrer'], ['M’accompagner', 'Lancer'], ['Mode libre', 'Ouvrir']] as const) {
    await page.evaluate(() => { location.hash = '#today'; });
    await page.getByRole('button', { name: 'Assistant' }).first().click();
    const a = page.getByRole('dialog', { name: 'Assistant' });
    await expect(a).toBeVisible();
    await a.getByRole('button', { name: new RegExp(door.slice(0, 6)) }).first().click();
    const goBtn = a.locator('.asst-go');
    await expect(goBtn).toBeEnabled();
    await expect(goBtn).toContainText(go);
    await goBtn.click();
    await page.waitForTimeout(600);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { document.querySelectorAll('.asst-back, [aria-label="Retour à l’accueil"]').forEach((b) => (b as HTMLElement).click()); });
    await page.goto('/?demo=1&rm=1#today');
  }
  expect(errors).toEqual([]);
});
