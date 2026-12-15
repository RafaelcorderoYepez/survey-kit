/**
 * survey-kit — componentes compartidos de todos los surveys.
 * FUENTE ÚNICA: survey-theme-sync/kit/survey-kit.tsx (se copia a src/components/survey-kit.tsx).
 * No editar en cada repo: cambiar aquí y volver a ejecutar scripts/sync.py.
 */
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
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
    <div className={cn("flex items-start gap-4 rounded-xl border p-4 transition", checked ? "border-primary/50 bg-primary/6" : "border-border bg-card")}>
      <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/25 text-accent-foreground">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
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
