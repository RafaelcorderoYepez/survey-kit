/**
 * survey-kit — componentes compartidos de todos los surveys.
 * FUENTE ÚNICA: survey-theme-sync/kit/survey-kit.tsx (se copia a src/components/survey-kit.tsx).
 * No editar en cada repo: cambiar aquí y volver a ejecutar scripts/sync.py.
 */
import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Check, CheckCircle2 } from "lucide-react";
import { cn } from "./lib/cn";

/* ───────────── Cabecera con logo ───────────── */
export function SurveyHeader({
  icon,
  title,
  subtitle,
  right,
  sticky = false,
  className,
}: {
  icon: ReactNode; // p.ej. <Stethoscope className="size-5" />
  title: string;
  subtitle?: string;
  right?: ReactNode;
  sticky?: boolean;
  className?: string;
}) {
  return (
    <header className={cn("no-print bg-ink text-ink-foreground", sticky && "sticky top-0 z-30", className)}>
      <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-7 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
            {icon}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-2xl sm:text-3xl">{title}</h1>
            {subtitle ? <p className="truncate text-sm text-ink-foreground/70">{subtitle}</p> : null}
          </div>
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
    </header>
  );
}

/** Clases para botones/enlaces sobre la cabecera oscura (p.ej. <Button asChild variant="outline" className={headerButtonClass}>). */
export const headerButtonClass = "border-ink-foreground/25 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground";

/** Botón fantasma para usar sobre la cabecera oscura. */
export function HeaderButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <GhostButton
      {...props}
      className={cn("border-ink-foreground/25 bg-transparent text-ink-foreground hover:bg-ink-foreground/10", className)}
    />
  );
}

/* ───────────── Stepper + progreso ───────────── */
export function SurveyStepper({
  steps,
  current,
  enabled,
  onSelect,
  position,
  total,
}: {
  steps: string[];
  current: number; // índice 0-based del paso actual dentro de `steps`
  enabled?: boolean[]; // pasos habilitados (por defecto todos)
  onSelect?: (index: number) => void;
  position?: number; // posición 0-based entre los pasos visibles (si algunos se omiten)
  total?: number; // cantidad de pasos visibles
}) {
  const pos = position ?? current;
  const count = total ?? steps.length;
  const progress = ((pos + 1) / count) * 100;
  return (
    <div className="w-full">
      <div className="mb-4 flex w-full items-center justify-between gap-1 text-sm sm:gap-2">
        {steps.map((label, i) => {
          const active = i === current;
          const on = enabled ? enabled[i] !== false : true;
          return (
            <button
              key={label}
              type="button"
              disabled={!on || !onSelect}
              onClick={() => on && onSelect?.(i)}
              className={cn(
                "flex min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-1 py-1.5 transition sm:justify-start sm:px-2",
                !on && "opacity-40",
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition",
                  active ? "bg-primary text-primary-foreground shadow-soft" : "bg-muted text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <span className={cn("hidden truncate sm:inline", active ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
        <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Paso {pos + 1} de {count} · {steps[current]}
      </p>
    </div>
  );
}

/* ───────────── Encabezado de la encuesta ───────────── */
const WORDS = ["cero", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];

/** "Seis pasos para levantar su presencia digital … de su {negocio} en Santiago." */
export function heroSubtitle(steps: number, business: string) {
  const w = WORDS[steps] ?? String(steps);
  const cap = w.charAt(0).toUpperCase() + w.slice(1);
  return `${cap} pasos para levantar su presencia digital y los cuellos de botella operativos de su ${business} en Santiago.`;
}

/** Título y bajada que se muestran sobre el stepper en todos los pasos. */
export function SurveyHero({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="text-center">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">{subtitle}</p>
    </div>
  );
}

/* ───────────── Secciones ───────────── */
export function Section({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold">{title}</h2>
        {desc ? <p className="mt-1 text-sm text-muted-foreground">{desc}</p> : null}
      </div>
      {children}
    </div>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{title}</p>
      <div className="grid gap-2 sm:grid-cols-2">{children}</div>
    </div>
  );
}

/* ───────────── Campos ───────────── */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-foreground">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

const fieldClass =
  "w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/30";

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(fieldClass, className)} />;
}

export function TextArea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(fieldClass, className)} />;
}

/* ───────────── Opciones ───────────── */
export function CheckCard({
  checked,
  onToggle,
  label,
  description,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition",
        checked ? "border-primary bg-primary/8 shadow-soft" : "border-border bg-card hover:border-primary/40 hover:bg-muted/40",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition",
          checked ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background",
        )}
      >
        {checked ? <Check className="size-3.5" /> : null}
      </span>
      <span>
        <span className="block text-sm font-semibold text-foreground">{label}</span>
        {description ? <span className="block text-xs text-muted-foreground">{description}</span> : null}
      </span>
    </button>
  );
}

/** Opción de selección (una o varias) como píldora. */
export function PillOption({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
        active ? "border-primary bg-primary text-primary-foreground shadow-soft" : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/40",
      )}
    >
      {label}
    </button>
  );
}

export function ToggleRow({
  icon,
  title,
  subtitle,
  checked,
  onChange,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-4 rounded-xl border p-4 transition-colors duration-200",
        checked ? "border-primary bg-secondary/70" : "border-border bg-card",
      )}
    >
      <span
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-xl transition-colors",
          checked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-base font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        className={cn("relative mt-1 h-6 w-11 shrink-0 rounded-full transition", checked ? "bg-primary" : "bg-muted-foreground/30")}
      >
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-card shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </button>
    </div>
  );
}

/** Rejilla de opciones: 1, 2 o 3 columnas desde pantallas ≥ sm. */
export function OptionGrid({ cols = 2, children }: { cols?: 1 | 2 | 3; children: ReactNode }) {
  const c = cols === 3 ? "sm:grid-cols-3" : cols === 2 ? "sm:grid-cols-2" : "";
  return <div className={cn("grid gap-2", c)}>{children}</div>;
}

/** Elección corta (p. ej. Sí / No). */
export function ChoiceButton({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-lg border px-4 py-2 text-sm font-semibold transition",
        active ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-muted-foreground",
      )}
    >
      {label}
    </button>
  );
}

/** Elección única en tarjeta de texto (p. ej. tono de marca). */
export function ChoiceCard({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-xl border px-3 py-3 text-sm font-semibold transition",
        active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/40",
      )}
    >
      {label}
    </button>
  );
}

/**
 * Selector estándar de la familia de encuestas (aspecto de veterinarias):
 *  - Sí / No → botones compactos.
 *  - Elección única corta (p. ej. tono o paleta) → tarjetas de texto en 3 columnas.
 *  - Resto → tarjetas con casilla a la izquierda: 3 por fila si son cortas, 2 si son medianas, 1 si son largas.
 */
/** Paletas sugeridas, comunes a todas las encuestas (la última opción del selector es una combinación personalizada). */
export const PALETTE_PRESETS = [
  "Azul marino / Oro",
  "Gris pizarra / Azul corporativo",
  "Verde bosque / Beige",
  "Negro / Blanco editorial",
] as const;
export const PALETTE_CUSTOM_LABEL = "Combinación personalizada";

export const OTHER_PREFIX = "Otros:";

/** ¿Es la entrada "Otros" (con o sin texto)? */
export const isOtherEntry = (v: string) => v === "Otros" || v.startsWith(OTHER_PREFIX);
/** Texto libre de una entrada "Otros: texto" (vacío si no lo hay). */
export const otherText = (v: string) => (v.startsWith(OTHER_PREFIX) ? v.slice(OTHER_PREFIX.length).trim() : "");
/** Separa una lista en opciones regulares y entradas "Otros". */
export const splitOthers = (list: readonly string[]) => ({
  regular: list.filter((v) => !isOtherEntry(v)),
  others: list.filter(isOtherEntry).map(otherText),
});
/** Precio unitario por defecto de un ítem "Otros" (CLP, editable por el consultor). */
export const OTHER_DEFAULT_PRICE = 500_000;

export function OptionPicker({
  options,
  value,
  onChange,
  multiple = false,
  cols,
  other = true,
  otherPlaceholder = "Especifique otros…",
  custom,
  customPlaceholder = "Describa su preferencia…",
}: {
  options: readonly string[];
  value: string | string[];
  onChange: (next: any) => void;
  multiple?: boolean;
  cols?: 1 | 2 | 3 | undefined;
  /** Multi-selección: agrega la opción "Otros" con caja de texto (se guarda como "Otros: texto"). */
  other?: boolean;
  otherPlaceholder?: string;
  /** Elección única: agrega una última tarjeta con este texto y una caja para escribir una opción propia (se guarda el texto escrito). */
  custom?: string;
  customPlaceholder?: string;
}) {
  const [customOn, setCustomOn] = useState(() => typeof value === "string" && value !== "" && !options.includes(value));
  const isOn = (o: string) => (multiple ? (value as string[]).includes(o) : value === o);
  const pick = (o: string) => {
    if (!multiple) return onChange(o);
    const arr = value as string[];
    onChange(arr.includes(o) ? arr.filter((a) => a !== o) : [...arr, o]);
  };
  const max = Math.max(...options.map((o) => o.length));
  if (!multiple && options.length === 2 && max <= 3) {
    return (
      <div className="flex gap-2">
        {options.map((o) => (
          <ChoiceButton key={o} label={o} active={isOn(o)} onClick={() => pick(o)} />
        ))}
      </div>
    );
  }
  if (!multiple && custom && max <= 32) {
    const text = typeof value === "string" ? value : "";
    const customActive = customOn || (text !== "" && !options.includes(text));
    return (
      <div className="space-y-2">
        <OptionGrid cols={3}>
          {options.map((o) => (
            <ChoiceCard
              key={o}
              label={o}
              active={!customActive && isOn(o)}
              onClick={() => {
                setCustomOn(false);
                pick(o);
              }}
            />
          ))}
          <ChoiceCard
            label={custom}
            active={customActive}
            onClick={() => {
              setCustomOn(true);
              if (options.includes(text)) onChange("");
            }}
          />
        </OptionGrid>
        {customActive ? (
          <TextInput value={options.includes(text) ? "" : text} placeholder={customPlaceholder} onChange={(e) => onChange(e.target.value)} />
        ) : null}
      </div>
    );
  }
  if (!multiple && max <= 32) {
    return (
      <OptionGrid cols={3}>
        {options.map((o) => (
          <ChoiceCard key={o} label={o} active={isOn(o)} onClick={() => pick(o)} />
        ))}
      </OptionGrid>
    );
  }
  const auto: 1 | 2 | 3 = max <= 28 ? 3 : 2;
  const list = multiple ? (value as string[]) : [];
  const otherEntry = list.find((v) => v === "Otros" || v.startsWith(OTHER_PREFIX));
  const otherOn = otherEntry !== undefined;
  // Sin recortar: si no, no se pueden escribir espacios al final mientras se tipea.
  const otherText = otherEntry && otherEntry.startsWith(OTHER_PREFIX) ? otherEntry.slice(OTHER_PREFIX.length).replace(/^ /, "") : "";
  const withoutOther = list.filter((v) => v !== otherEntry);
  return (
    <div className="space-y-2">
      <OptionGrid cols={cols ?? auto}>
        {options.map((o) => (
          <CheckCard key={o} label={o} checked={isOn(o)} onToggle={() => pick(o)} />
        ))}
        {multiple && other ? (
          <CheckCard
            label="Otros"
            checked={otherOn}
            onToggle={() => onChange(otherOn ? withoutOther : [...withoutOther, OTHER_PREFIX])}
          />
        ) : null}
      </OptionGrid>
      {multiple && other && otherOn ? (
        <textarea
          rows={2}
          value={otherText}
          placeholder={otherPlaceholder}
          onChange={(e) => onChange([...withoutOther, `${OTHER_PREFIX} ${e.target.value}`])}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      ) : null}
    </div>
  );
}

/* ───────────── Botones ───────────── */
export function PrimaryButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-soft transition hover:opacity-90 disabled:opacity-50",
        className,
      )}
    />
  );
}

export function GhostButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg border border-input bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted disabled:opacity-50",
        className,
      )}
    />
  );
}

/* ───────────── Éxito ───────────── */
export function SuccessCard({
  title = "Diagnóstico recibido",
  children,
  action,
}: {
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="surface-elegant mx-auto w-full max-w-md p-8 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success/15 text-success">
        <CheckCircle2 className="size-8" />
      </div>
      <h2 className="mt-4 font-display text-2xl font-semibold">{title}</h2>
      <div className="mt-2 text-sm text-muted-foreground">{children}</div>
      {action ? <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}
