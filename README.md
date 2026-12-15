# survey-kit

Tema, componentes, sincronización de leads y documento de propuesta compartidos por los surveys de consultoría (estilo "Cobre cálido", tomado de veterinarias).

| Import | Qué trae |
|---|---|
| `survey-kit/theme.css` | Tokens, utilidades (`surface-card`, `gradient-hero`, `.doc-preview`…) y tipografías |
| `survey-kit/ui/button` · `input` · `textarea` · `select` | shadcn restilizado |
| `survey-kit/kit` | `SurveyHeader`, `SurveyStepper`, `Field`, `TextInput`, `CheckCard`, `PrimaryButton`… |
| `survey-kit/proposal` | `printProposal({ title, markdown, sector, clientName })` |
| `survey-kit/auth` | `ConsultantGate`, `ConsultantLogin`, `useConsultantSession`, `signOutConsultant`: acceso único del consultor (Supabase, rol admin) |
| `survey-kit/lead-sync` | `submitLead(...)` hacia la tabla común `leads` de Supabase |

`db/` contiene las migraciones SQL y sus pruebas (ver `db/README.md`).

## Instalar en un survey

```bash
bun add github:RafaelcorderoYepez/survey-kit      # o fija una versión: ...survey-kit#v0.1.0
```

`src/styles.css` de la app:

```css
@import "tailwindcss" source(none);
@source "../src";
/* Obligatorio: Tailwind v4 no escanea node_modules. Sin esta línea se pierden las clases del kit. */
@source "../node_modules/survey-kit/src";
@import "tw-animate-css";
@import "survey-kit/theme.css";
```

Los imports existentes (`@/components/ui/button`, `@/components/survey-kit`…) pueden quedar como archivos de una línea que reexportan:

```ts
// src/components/ui/button.tsx
export * from "survey-kit/ui/button";
```

Peer dependencies que la app ya debe tener: `react`, `lucide-react`, `@radix-ui/react-slot`, `@radix-ui/react-select` y, para `lead-sync`, `@supabase/supabase-js`.

## Actualizar

1. Cambia el código en este repo y súbelo (idealmente con tag: `git tag v0.2.0 && git push --tags`).
2. En cada survey: `bun update survey-kit` (o cambia el tag) y sube el cambio.
