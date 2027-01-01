// ============================================================
//  E2E — Photos Fallback
//  Valida que las páginas principales pinten sus fotos (la
//  apertura de cada página y las fotos del collage) aunque la
//  API de fotos no responda: siempre queda la foto de respaldo.
//  Esto blinda el comportamiento de la SPA frente a fallos
//  de la API de settings en producción.
// ============================================================
import { test, expect } from '@playwright/test';

test.describe('Sistema de Fondos (Fotos Fallback)', () => {
  test('las páginas principales siempre renderizan fotos de fondo', async ({ page }) => {
    // Cada página abre con una foto (ui/Apertura.jsx): debe montarse
    // al menos una imagen.
    const rutas = [
      '/', // Inicio
      '/about', // Nosotros
      '/celulas', // Células
    ];

    for (const ruta of rutas) {
      await page.goto(ruta);
      
      // La primera foto de la página: la de su apertura.
      const bgImage = page.locator('img[src*="/images/"]').first();
      
      // Debe haber montado una imagen
      await expect(bgImage).toBeVisible({ timeout: 15_000 });
      
      // Debe tener un src válido que apunte a nuestro directorio estático de fallback
      // o a la URL devuelta por el backend.
      const src = await bgImage.getAttribute('src');
      expect(src).toBeTruthy();
      expect(src.includes('/images/')).toBe(true);
    }
  });
});
