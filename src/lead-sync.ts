/**
 * lead-sync — envía cada survey completado a la tabla común `leads` de Supabase.
 * FUENTE ÚNICA: survey-theme-sync/db/client/lead-sync.ts (se copia a src/lib/lead-sync.ts).
 *
 * - Usa solo la clave pública (publishable/anon); la seguridad la dan las reglas RLS de 001_leads.sql:
 *   el cliente solo puede INSERTAR, nunca leer.
 * - No pierde datos: guarda el lead en una cola local antes de enviarlo y reintenta
 *   (siguiente envío, recarga de página o vuelta de la conexión). El `id` se genera en el navegador,
 *   así un reintento nunca duplica el lead.
 * - Si faltan las variables VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY no hace nada (modo local).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Sector =
  | "abogados"
  | "contadores"
  | "veterinarias"
  | "dental"
  | "talleres"
  | "cafes_restaurantes"
  | "salones_belleza";

export type LeadPayload = {
  sector: Sector;
  source: string; // nombre del repo/app
  contact_name: string;
  company_name?: string | undefined;
  email: string;
  phone?: string | undefined;
  wants_website?: boolean | undefined;
  wants_automation?: boolean | undefined;
  answers: object; // el survey completo
};

type QueuedLead = LeadPayload & { id: string };

const QUEUE_KEY = "pending_leads_v1";
let client: SupabaseClient | null | undefined;

function getClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const url = env["VITE_SUPABASE_URL"];
  const key = env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? env["VITE_SUPABASE_ANON_KEY"];
  client = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return client;
}

function readQueue(): QueuedLead[] {
  try {
    return JSON.parse(window.localStorage.getItem(QUEUE_KEY) ?? "[]") as QueuedLead[];
  } catch {
    return [];
  }
}

function writeQueue(q: QueuedLead[]) {
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
  } catch {
    /* sin espacio o modo privado: se intenta igualmente el envío directo */
  }
}

let flushing = false;

/** Envía los leads pendientes. Seguro de llamar muchas veces. */
export async function flushPendingLeads(): Promise<void> {
  const db = getClient();
  if (!db || typeof window === "undefined" || flushing) return;
  flushing = true;
  try {
    for (const lead of readQueue()) {
      const { error } = await db.from("leads").insert(lead);
      // 23505 = ya existe (reintento): cuenta como enviado.
      if (!error || error.code === "23505") {
        writeQueue(readQueue().filter((l) => l.id !== lead.id));
      } else if (error.code && error.code.startsWith("23")) {
        // Violación de reglas (datos inválidos): reintentar no sirve; se descarta para no bloquear la cola.
        console.error("[lead-sync] lead rechazado:", error.message);
        writeQueue(readQueue().filter((l) => l.id !== lead.id));
      } else {
        break; // error de red/servidor: se reintenta más tarde
      }
    }
  } finally {
    flushing = false;
  }
}

/** Registra el lead (cola local) e intenta enviarlo. Nunca lanza errores hacia la UI. */
export function submitLead(payload: LeadPayload): void {
  if (typeof window === "undefined" || !getClient()) return;
  const lead: QueuedLead = { ...payload, id: crypto.randomUUID() };
  writeQueue([...readQueue(), lead]);
  void flushPendingLeads().catch((e) => console.error("[lead-sync]", e));
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => void flushPendingLeads());
  void flushPendingLeads();
}
