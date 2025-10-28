# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:


## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Firebase integration (notes)

Quick setup:

1. Copy `.env.local.example` to `.env.local` and fill VITE_FIREBASE_* variables.
2. Install deps and run dev server:

```powershell
npm install
npm run dev --prefix "d:\Insti\Proyecto\Proecto 1 web\inventory-web"
```

Debug helpers included:

Files added by the integration:

---

# Notas específicas del proyecto "La Ferreria" (adiciones recientes)

Este repo contiene la versión usada en producción del panel de inventario para La Ferreria. Cambios recientes relevantes:

- Acceso por invitación: el acceso está controlado por la colección Firestore `allowed_users`. Solo los usuarios invitados por el admin pueden usar la app; los demás son redirigidos a `/not-registered`.
- Las invitaciones se marcan como `consumed` cuando el invitado inicia sesión; el admin puede ver y eliminar invitaciones.
- Hay una excepción para el administrador/desarrollador `gerard.alpo17@gmail.com`. Para producción se recomienda mover esa excepción a una variable de entorno.

## Cómo crear el repositorio remoto y subir (push)

1. Crear el repositorio remoto en GitHub (web o `gh`).
2. En tu máquina, desde `inventory-web`:

```bash
git branch -M main
git remote add origin https://github.com/<OWNER>/<REPO>.git
git push -u origin main
```

Si prefieres que lo haga yo automáticamente, instala y autentica la CLI `gh` en tu máquina (no compartas tokens en el chat). Con `gh` puedo ejecutar `gh repo create` y pushear.

## Seguridad

No se han incluido archivos de credenciales en el repo. `config/credentials/` y `service-account*.json` están en `.gitignore`. Confirma que no hay secretos en los commits antes de publicar en un remoto público.

---

Si quieres, hago el push remoto por ti: dime si ya tienes `gh` instalado y autenticado o pasa la URL del repo remoto y la añado como `origin` desde aquí.

