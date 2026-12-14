import { test, expect } from '@playwright/test';

test.describe('BT Restaurant - Flujo E2E, RBAC y Responsive (Celular / Tablet / Desktop)', () => {
  test('redirige usuarios no autenticados a /login con headers de seguridad', async ({
    page,
  }) => {
    const response = await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole('heading', { name: /iniciar sesión/i })
    ).toBeVisible();

    expect(response?.headers()['x-frame-options']).toBe('DENY');
    expect(response?.headers()['x-content-type-options']).toBe('nosniff');
    expect(response?.headers()['content-security-policy']).toContain(
      "frame-ancestors 'none'"
    );
  });

  test('Administrador inicia sesión, visualiza fotos reales sin desbordamiento horizontal y accede a reportes', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.fill('#login-email', 'admin@btrestaurant.co');
    await page.fill('#login-password', 'BtRest2026!');
    await page.getByRole('button', { name: /ingresar a bt restaurant/i }).click();

    await expect(page).toHaveURL('/');
    await expect(
      page.getByRole('heading', { name: /punto de venta · bt restaurant/i })
    ).toBeVisible();

    // Verificar que las fotos reales del menú cargan correctamente
    const firstImg = page.locator('article img').first();
    await expect(firstImg).toBeVisible();
    await expect
      .poll(
        () =>
          firstImg.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0
          ),
        { timeout: 10_000 }
      )
      .toBe(true);

    // Verificar cero desbordamiento horizontal en móvil, tablet y computador
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);

    // Agregar un platillo al carrito
    await page.getByRole('button', { name: /agregar/i }).first().click();

    // Verificar acceso a Reportes COP
    await page.goto('/reportes');
    await expect(
      page.getByRole('heading', { name: /reportes financieros/i })
    ).toBeVisible();
    await expect(
      page.getByText(/bitácora de auditoría y seguridad/i)
    ).toBeVisible();
  });

  test('Mesero puede tomar pedidos pero no puede cobrar ni entrar a /reportes ni /usuarios', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.fill('#login-email', 'mesero@btrestaurant.co');
    await page.fill('#login-password', 'BtRest2026!');
    await page.getByRole('button', { name: /ingresar a bt restaurant/i }).click();

    await expect(page).toHaveURL('/');

    // El botón "Cobrar Ahora" NO debe estar visible para un Mesero
    await expect(
      page.getByRole('button', { name: /cobrar ahora/i })
    ).toHaveCount(0);

    // Intento de entrar a /reportes o /usuarios redirige a /
    await page.goto('/reportes');
    await expect(page).toHaveURL('/');

    await page.goto('/usuarios');
    await expect(page).toHaveURL('/');
  });
});
