# Ramas archivadas — 28 de diciembre de 2026

El repositorio quedó con una sola rama de trabajo: `main`. Todo lo que estaba
repartido en otras ramas ya está dentro de `main`, y esas ramas se borraron de
GitHub para que no haya dudas sobre dónde vive el código.

## Qué quedó

| Rama | Para qué |
|---|---|
| `main` | El código publicado. Todo trabajo nuevo sale de aquí y vuelve aquí. |
| `codex/team-transition-2026-11-17` | Archivo. Guarda evidencias viejas de auditorías, capturas, el archivo de diseño `.pen` y las guías de repaso. No tiene código de la app y no se fusiona. |

## Ramas borradas

Ninguna traía algo que `main` no tenga. Se anota el último commit de cada una
por si alguna vez hiciera falta volver a verla.

| Rama | Último commit | Fecha | Cómo entró a `main` |
|---|---|---|---|
| `avanced` | `d38c70b15f87117ba328a97d0815236b7853f6f2` | 2026-03-15 | Solo dos commits de sincronización, sin cambios propios |
| `frontend` | `b615d946434da4c5c2c460d6227a0f7fe4215ae7` | 2026-08-11 | Fusionada directo |
| `codex/render-qa` | `22048b38bf73a4475bfc5a430a3e8205a8f3d0c2` | 2026-10-27 | Fusionada directo |
| `codex/soporte-interno` | `cb32159820f441cb8014e8afd9a471b4c59ee84a` | 2026-11-02 | PR 1 |
| `codex/pulido-final-frontend` | `8f3ea7272775764875fe5eacf6a65035f1bdb9eb` | 2026-11-03 | PR 2 |
| `codex/oracion-blog-editorial` | `79b68a4be9b7e4d7011a7eb3ff778d13887530de` | 2026-11-03 | PR 3 |
| `codex/validacion-roles-comprobantes` | `17b7c32b4af8807430303fbabec4f65e306a13c4` | 2026-11-03 | PR 4 |
| `auditoria-entrega-final` | `fd1828cad1e9d69cfbfbdf259b3c11e472f88b69` | 2026-12-15 | PR 6 |
| `mejoras-visuales` | `59f1fa3e6698ebabc64cd9a26449cd19c8f442d6` | 2026-12-18 | PR 7 |
| `produccion-lista` | `ef8369211518590e218498760f65dd53c602fbc3` | 2026-12-20 | PR 8 |
| `cristal-variantes` | `05ae7f19669b6a6c1cbe0cf44810274b9985d313` | 2026-12-22 | PR 9 |
| `panel-defectos-cotejo` | `612c9bc53e812b0f8e3e4d5321f0d0f2bc6b85fd` | 2026-12-27 | PR 10, 11 y 12 |
| `panel-respuestas-al-dia` | `e37cccbb796c991bc3b89c0996e52accc8a2a160` | 2026-12-27 | PR 14 (antes PR 13) |
| `correos-diseno-sitio` | El commit de fusión del PR 14 | 2026-12-28 | PR 14 |

## Cómo recuperar una rama borrada

Con el commit de la tabla:

```bash
git push origin <commit>:refs/heads/<nombre-de-la-rama>
```

Las que entraron por un PR también se pueden restaurar desde la página de ese
PR en GitHub, con el botón "Restore branch".

## Cómo trabajar de aquí en adelante

1. Partir siempre de `main` al día.
2. Un cambio, una rama corta, un PR. `main` exige que pasen Backend y Frontend.
3. Al fusionar el PR, borrar su rama.
