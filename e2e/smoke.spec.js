import { test, expect } from '@playwright/test';

async function resetDemo(page) {
  await page.goto('/');
  await page.evaluate(() => {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('drp:'))
      .forEach((k) => localStorage.removeItem(k));
  });
  await page.addInitScript(() => {
    window.print = () => {
      window.__printed = (window.__printed || 0) + 1;
    };
  });
  await page.goto('/');
}

async function loginAs(page, name) {
  await page.getByRole('button', { name: new RegExp(name, 'i') }).first().click();
  await page.locator('#login-password').fill('demo1234');
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test('login admin abre tablero', async ({ page }) => {
  await expect(page.getByRole('heading', { name: /Seleccion/ })).toBeVisible();
  await loginAs(page, 'ADMIN');
  await expect(page).toHaveURL(/\/admin/);
  await expect(page.getByRole('heading', { name: 'Tablero de Despacho' })).toBeVisible();
});

test('login tecnico abre agenda', async ({ page }) => {
  await loginAs(page, 'David');
  await expect(page).toHaveURL(/\/tecnico/);
  await expect(page.getByRole('heading', { name: /Hola, David/ })).toBeVisible();
});

test('facturacion: marcar remito como facturado e imprimir', async ({ page }) => {
  await loginAs(page, 'ADMIN');
  await page.getByRole('link', { name: /Facturaci/ }).click();
  await expect(page.getByRole('heading', { name: /Control de Facturaci/ })).toBeVisible();

  const pendingRows = page.locator('.billing-row');
  const before = await pendingRows.count();
  expect(before).toBeGreaterThan(0);

  const firstRow = pendingRows.first();
  await firstRow.getByRole('button', { name: /Imprimir remito/ }).click();
  await expect(page.getByText('REMITO DE SERVICIO')).toBeVisible();
  await expect(page.getByRole('button', { name: /Imprimir \/ Guardar PDF/ })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByText('REMITO DE SERVICIO')).toHaveCount(0);

  await firstRow.locator('input[type="number"]').fill('15000');
  await firstRow.getByRole('button', { name: /Marcar como facturado/ }).click();
  await expect(pendingRows).toHaveCount(before - 1);
  await expect(page.getByRole('button', { name: /Imprimir remito/ }).first()).toBeVisible();
});

test('presupuestos: generar e imprimir presupuesto', async ({ page }) => {
  await loginAs(page, 'ADMIN');
  await page.getByRole('link', { name: 'Presupuestos' }).click();
  await expect(page.getByRole('heading', { name: /Gesti/ })).toBeVisible();

  await page.locator('.quote-item-card').first().click();
  await expect(page.getByRole('heading', { name: 'Configurar Presupuesto' })).toBeVisible();

  await page.getByRole('button', { name: 'Cambio de Pulsador' }).click();
  await page.getByRole('button', { name: 'Generar presupuesto' }).click();

  await expect(page.getByText('PRESUPUESTO', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Imprimir \/ Guardar PDF/ })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar' }).click();

  await expect(page.getByText('Presupuestos emitidos')).toBeVisible();
  await expect(page.getByRole('button', { name: /Imprimir presupuesto/ }).first()).toBeVisible();
});

test('mantenimiento: registrar revision semestral', async ({ page }) => {
  await loginAs(page, 'ADMIN');
  await page.getByRole('link', { name: 'Mantenimiento' }).click();
  await expect(page.getByRole('heading', { name: /Mantenimiento y Seguridad/ })).toBeVisible();

  await page.getByRole('button', { name: /Revisiones de Seguridad/ }).click();

  page.once('dialog', (dialog) => dialog.accept());
  const registerBtn = page.getByRole('button', { name: /Iniciar Revisi|Registrar Revisi/ }).first();
  await expect(registerBtn).toBeVisible();
  await registerBtn.click();

  await expect(page.getByText('Certificado de Revisión')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByRole('button', { name: /Ver Certificado Digital/ }).first()).toBeVisible();
});
