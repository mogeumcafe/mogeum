import { expect, test } from '@playwright/test';

test.describe('Première tranche verticale', () => {
  test('Aujourd\u2019hui : démo, puis Préparer → Enregistrer met tout à jour', async ({ page }) => {
    await page.goto('/?demo=1&ctx=ete&rm=1');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Bon après-midi/, { timeout: 30_000 });
    await expect(page.getByRole('img', { name: 'Lemur-nim' }).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/today-light.png' });

    const weekBefore = Number(await page.locator('.week-nums .big').innerText());

    await page.getByRole('button', { name: /^Préparer$/ }).first().click();
    const sheet = page.getByRole('dialog', { name: 'Préparer' });
    await expect(sheet).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/prepare-sheet.png' });
    await sheet.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(sheet.getByText('Enregistré')).toBeVisible();
    await expect(sheet).toBeHidden({ timeout: 5000 });

    await expect(page.locator('.week-nums .big')).toHaveText(String(weekBefore + 1), { timeout: 5000 });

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
