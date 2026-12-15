/**
 * consultant-auth.tsx — Acceso único del consultor (Supabase Auth + rol admin).
 *
 * Reemplaza los logins locales (contraseñas escritas en el código). Todos los
 * surveys usan el mismo usuario de Supabase que el panel central:
 *   - inicia sesión con correo y contraseña (la sesión queda en este navegador);
 *   - entra solo si el usuario tiene rol 'admin' en public.user_roles.
 *
 * Sin VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY el acceso queda cerrado
 * (no hay contraseña de respaldo). Usa solo la clave publicable; la seguridad real
 * está en las políticas RLS de la base (ver db/migrations).
 */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { ReactNode } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Field, GhostButton, PrimaryButton, TextInput } from "./kit";

export type ConsultantStatus = "loading" | "unconfigured" | "anon" | "forbidden" | "admin";

let client: SupabaseClient | null | undefined;

function getClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const url = env["VITE_SUPABASE_URL"];
  const key = env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? env["VITE_SUPABASE_ANON_KEY"];
  client =
    url && key
      ? createClient(url, key, {
          // Clave propia: no choca con otros clientes de Supabase de la misma app.
          auth: { persistSession: true, autoRefreshToken: true, storageKey: "survey-consultant-auth" },
        })
      : null;
  return client;
}

async function resolveStatus(): Promise<ConsultantStatus> {
  const db = getClient();
  if (!db) return "unconfigured";
  const { data } = await db.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return "anon";
  const { data: roles, error } = await db.from("user_roles").select("role").eq("user_id", uid);
  if (error) return "forbidden";
  return (roles ?? []).some((r: { role: string }) => r.role === "admin") ? "admin" : "forbidden";
}

export async function signOutConsultant(): Promise<void> {
  await getClient()?.auth.signOut();
}

export interface ConsultantSession {
  status: ConsultantStatus;
  /** Devuelve un mensaje de error, o null si el acceso fue correcto. */
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

export function useConsultantSession(): ConsultantSession {
  const [status, setStatus] = useState<ConsultantStatus>("loading");

  useEffect(() => {
    let alive = true;
    const db = getClient();
    if (!db) {
      setStatus("unconfigured");
      return;
    }
    const refresh = () => {
      void resolveStatus().then((s) => {
        if (alive) setStatus(s);
      });
    };
    refresh();
    // setTimeout: Supabase no recomienda llamar a su API dentro del callback.
    const { data: sub } = db.auth.onAuthStateChange(() => {
      window.setTimeout(refresh, 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const db = getClient();
    if (!db) return "El acceso de consultor no está configurado.";
    const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return "Credenciales inválidas.";
    const s = await resolveStatus();
    if (s !== "admin") {
      await db.auth.signOut();
      return "Este usuario no tiene permisos de consultor.";
    }
    setStatus("admin");
    return null;
  }, []);

  const signOut = useCallback(async () => {
    await signOutConsultant();
    setStatus("anon");
  }, []);

  return { status, signIn, signOut };
}

export function ConsultantLogin({
  session,
  onBack,
  backLabel = "Volver al sitio",
}: {
  session: ConsultantSession;
  onBack?: () => void;
  backLabel?: string;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const err = await session.signIn(email, password);
    if (err) setError(err);
    setBusy(false);
  };

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-10">
      <div className="surface-elegant w-full max-w-sm p-8">
        <h1 className="font-display text-2xl font-semibold">Acceso Consultor</h1>

        {session.status === "unconfigured" ? (
          <p className="mt-3 text-sm text-muted-foreground">
            El acceso no está configurado: faltan las variables <code>VITE_SUPABASE_URL</code> y{" "}
            <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.
          </p>
        ) : session.status === "forbidden" ? (
          <div className="mt-3 space-y-4">
            <p className="text-sm text-muted-foreground">Este usuario no tiene permisos de consultor.</p>
            <GhostButton type="button" onClick={() => void session.signOut()}>
              Cerrar sesión
            </GhostButton>
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">Ingrese con su cuenta de consultor.</p>
            <form className="mt-6 space-y-4" onSubmit={submit}>
              <Field label="Correo">
                <TextInput
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="Contraseña">
                <TextInput
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              {error ? (
                <p role="alert" className="text-xs text-destructive">
                  {error}
                </p>
              ) : null}
              <PrimaryButton type="submit" className="w-full" disabled={busy}>
                {busy ? "Ingresando…" : "Ingresar"}
              </PrimaryButton>
            </form>
          </>
        )}

        <div className="mt-4 text-center">
          {onBack ? (
            <button type="button" onClick={onBack} className="text-xs text-muted-foreground underline">
              {backLabel}
            </button>
          ) : (
            <a href="/" className="text-xs text-muted-foreground underline">
              {backLabel}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/** Muestra `children` solo a un administrador autenticado; si no, el formulario de acceso. */
export function ConsultantGate({ children, onExit }: { children: ReactNode; onExit?: () => void }) {
  const session = useConsultantSession();
  if (session.status === "loading") {
    return <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted-foreground">Verificando acceso…</div>;
  }
  if (session.status === "admin") return <>{children}</>;
  return <ConsultantLogin session={session} {...(onExit ? { onBack: onExit } : {})} />;
}
