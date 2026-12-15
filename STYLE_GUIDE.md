# Guía de estilo (tema Cobre cálido)

- Nunca usar colores de paleta fija (`slate-*`, `blue-*`, `bg-white`, hex). Usar solo tokens:
  `background/foreground`, `card`, `muted(-foreground)`, `primary`, `accent`, `border`, `input`, `ring`,
  `ink(-foreground)`, `copper`, `success`, `destructive`.
- Títulos `h1-h3` y `.font-display` usan Space Grotesk; el resto DM Sans (ya definido en el tema).
- Tarjetas: `surface-card` / `surface-elegant`. Cabeceras oscuras: `gradient-hero` o `bg-ink text-ink-foreground`.
- Vista previa de Markdown: contenedor `.doc-preview` (no estilos por componente).
- Para cambiar el tema: editar `theme/styles.css` y volver a ejecutar `scripts/sync.py`; no editar `styles.css` dentro de cada repo.
- Colores nuevos: agregar a `:root` y `.dark`, y registrar en `@theme inline` (formato oklch).

## Componentes
- Cabecera: siempre `SurveyHeader` (ícono por sector, título, subtítulo, acción a la derecha con `headerButtonClass`).
- Pasos: siempre `SurveyStepper` (incluye barra de progreso y "Paso X de N").
- Campos: `Field` + `TextInput`/`TextArea` o los `Input`/`Textarea`/`Select` de shadcn (se ven igual).
- Opciones: `CheckCard` (con descripción) o `PillOption` (etiquetas cortas). Interruptores: `ToggleRow`.
- Botones: `Button` de shadcn o `PrimaryButton`/`GhostButton`; no sobrescribir colores en cada uso.
- Cierre del survey: `SuccessCard`.
