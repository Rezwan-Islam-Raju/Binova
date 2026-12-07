# Binova Front-End Design System

React, TypeScript, Vite, and Tailwind CSS starter configured with the Binova
dark/light theme tokens from the reference design.

## Development

```sh
npm install
npm run dev
```

`src/index.css` contains the color and typography variables. Set
`data-theme="light"` on the root HTML element for the light palette; dark is the
default. Tailwind's `dark:` variants follow the root theme selector.

Reusable Binova-branded components are exported from `src/components/ui`.
They include buttons, form controls, cards, dialogs, toasts, skeleton loaders,
data tables, and pagination controls. The brand mark is exported from
`src/components/brand-logo`.

The design-system showcase is available at `/` (or `/showcase`), with both
theme palettes displayed together. Navigation also includes `/dashboard`,
`/login`, `/register`, and `/reset-password`; the auth previews also include
`/register-verify` and `/forgot-password`. Authentication forms are visual
previews and do not send credentials or verification codes.
