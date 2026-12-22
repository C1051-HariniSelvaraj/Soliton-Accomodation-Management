# React + Vite

## Local development role view

Set `VITE_APP_ROLE` to `admin`, `employee`, or `superadmin` in your local `.env` file. For
development superadmin mode, also set `VITE_SUPERADMIN_EMAIL` to the simulated user's email.
Superadmin sees Properties, Book a property, and Employee view links together. The Employee
view lists admin-posted properties with location, property-name, and check-in/check-out
availability filters.

The sidebar starts collapsed. Use the top-left menu button to open or close it.

Vite reads environment variables at startup, so restart the development server after changing
the role or email. These settings are honored only by Vite's development server; production
builds fall back to the least-privileged Employee view until real authentication is added.

The development email is only a local configuration flag for superadmin mode. It is not shown
in the UI or used to authenticate anyone. Both `VITE_` values are client-side UI configuration,
not access control. The backend must enforce roles once authentication exists.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
