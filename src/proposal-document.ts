/**
 * proposal-document.ts — Documento de propuesta unificado (estilo "Cobre cálido").
 *
 * Un solo generador para los 7 surveys: convierte el markdown de cada repo en el
 * mismo documento (banda oscura con icono del sector, acentos cobre, tablas
 * suaves, pie confidencial) y abre el diálogo de impresión para "Guardar como PDF".
 *
 * Sin dependencias (ni React ni librerías de PDF). Todo el HTML se escapa antes
 * de interpretar el markdown, así que el contenido del cliente no puede inyectar
 * etiquetas ni scripts.
 */

export type ProposalSector =
  | "abogados"
  | "contadores"
  | "veterinarias"
  | "talleres"
  | "dental"
  | "cafes_restaurantes"
  | "salones_belleza";

export interface ProposalDocOptions {
  /** Título del documento (también nombre sugerido del PDF). */
  title: string;
  /** Contenido en markdown tal como lo generan los repos. */
  markdown: string;
  sector: ProposalSector;
  /** Nombre del cliente (aparece en la banda y en el pie). */
  clientName?: string;
  /** Texto bajo el título; por defecto el nombre del sector. */
  subtitle?: string;
  /** Fecha visible; por defecto hoy en es-CL. */
  date?: string;
  /** Nombre de la consultora en la banda y el pie. */
  brandName?: string;
}

const SECTOR_LABEL: Record<ProposalSector, string> = {
  abogados: "Estudios jurídicos",
  contadores: "Estudios contables",
  veterinarias: "Clínicas veterinarias",
  talleres: "Talleres mecánicos",
  dental: "Clínicas dentales",
  cafes_restaurantes: "Cafés y restaurantes",
  salones_belleza: "Salones de belleza",
};

/** Iconos de trazo simple (viewBox 24). */
const SECTOR_ICON: Record<ProposalSector, string> = {
  abogados:
    '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0L5 7zm14 0l-3 7a3 3 0 0 0 6 0l-3-7z"/>',
  contadores:
    '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
  veterinarias:
    '<circle cx="6" cy="10" r="2"/><circle cx="10" cy="5.5" r="2"/><circle cx="15" cy="5.5" r="2"/><circle cx="19" cy="10" r="2"/><path d="M12.5 11c-3 0-6 3.5-5 6.2.7 1.8 2.6 1.6 5 1.2 2.4.4 4.3.6 5-1.2 1-2.700-2-6.200-5-6.200z"/>',
  talleres:
    '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.700 6.300 21l6.300-6.300a4 4 0 0 0 5.100-5.400l-2.600 2.600-2.400-.6-.6-2.400z"/>',
  dental:
    '<path d="M7 3c-2.500 0-4 2-4 4.500 0 2.500 1.500 3.500 2 6S6 21 8 21s1.500-4 4-4 2 4 4 4 1.500-4.500 2-7 2-3.500 2-6C20 5 18.500 3 16 3c-2 0-2.500 1-4 1S9 3 7 3z"/>',
  cafes_restaurantes:
    '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8zM17 10h1.500a2.500 2.500 0 0 1 0 5H17M8 2v3M12 2v3"/>',
  salones_belleza:
    '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800L12 3zM19 16l.8 2.200L22 19l-2.200.8L19 22l-.8-2.200L16 19l2.200-.8L19 16z"/>',
};

/* ───────────────────────── Markdown → HTML ───────────────────────── */

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Formato en línea. Recibe texto YA escapado. */
function inline(s: string): string {
  return s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, "$1<em>$2</em>")
    .replace(/(^|[^_\w])_([^_\s][^_]*?)_(?!\w)/g, "$1<em>$2</em>");
}

const isTableSep = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const splitRow = (l: string) =>
  l
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

export function markdownToHtml(md: string): string {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${para.map((l) => inline(esc(l))).join("<br/>")}</p>`);
      para = [];
    }
  };

  while (i < lines.length) {
    const line = lines[i] ?? "";
    const t = line.trim();

    if (t === "") {
      flushPara();
      i++;
      continue;
    }

    // Bloque de código
    if (t.startsWith("```")) {
      flushPara();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) buf.push(lines[i++] ?? "");
      i++;
      out.push(`<pre>${esc(buf.join("\n"))}</pre>`);
      continue;
    }

    // Encabezados
    const h = /^(#{1,4})\s+(.*)$/.exec(t);
    if (h) {
      flushPara();
      const level = (h[1] ?? "#").length;
      out.push(`<h${level}>${inline(esc(h[2] ?? ""))}</h${level}>`);
      i++;
      continue;
    }

    // Regla horizontal
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) {
      flushPara();
      out.push("<hr/>");
      i++;
      continue;
    }

    // Tabla
    if (t.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1] ?? "")) {
      flushPara();
      const head = splitRow(t);
      const seps = splitRow(lines[i + 1] ?? "");
      const align = seps.map((c) =>
        c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "right" : "left",
      );
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").includes("|") && (lines[i] ?? "").trim() !== "") {
        rows.push(splitRow(lines[i] ?? ""));
        i++;
      }
      const cell = (tag: "th" | "td", c: string, k: number) =>
        `<${tag} style="text-align:${align[k] ?? "left"}">${inline(esc(c))}</${tag}>`;
      out.push(
        `<table${rows.length <= 8 ? ' class="keep"' : ""}><thead><tr>${head.map((c, k) => cell("th", c, k)).join("")}</tr></thead><tbody>${rows
          .map((r) => `<tr>${head.map((_, k) => cell("td", r[k] ?? "", k)).join("")}</tr>`)
          .join("")}</tbody></table>`,
      );
      continue;
    }

    // Cita
    if (t.startsWith(">")) {
      flushPara();
      const buf: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
        buf.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${buf.map((l) => inline(esc(l))).join("<br/>")}</blockquote>`);
      continue;
    }

    // Listas (con un nivel de anidación por sangría)
    if (/^\s*([-*•]|\d+[.)])\s+/.test(line)) {
      flushPara();
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items: { depth: number; text: string; check?: boolean | undefined }[] = [];
      while (i < lines.length && /^\s*([-*•]|\d+[.)])\s+/.test(lines[i] ?? "")) {
        const l = lines[i] ?? "";
        const m = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/.exec(l);
        let text = m?.[3] ?? "";
        let check: boolean | undefined;
        const c = /^\[( |x|X)\]\s+(.*)$/.exec(text);
        if (c) {
          check = (c[1] ?? " ").toLowerCase() === "x";
          text = c[2] ?? "";
        }
        items.push({ depth: (m?.[1] ?? "").length >= 2 ? 1 : 0, text, check });
        i++;
      }
      const tag = ordered ? "ol" : "ul";
      let html = `<${tag}>`;
      let open = false;
      items.forEach((it, idx) => {
        const box =
          it.check === undefined ? "" : `<span class="box${it.check ? " on" : ""}">${it.check ? "✓" : ""}</span>`;
        const content = `${box}${inline(esc(it.text))}`;
        const next = items[idx + 1];
        if (it.depth === 0) {
          if (open) {
            html += "</ul></li>";
            open = false;
          }
          html += `<li${it.check !== undefined ? ' class="check"' : ""}>${content}`;
          if (next && next.depth === 1) {
            html += "<ul>";
            open = true;
          } else html += "</li>";
        } else {
          html += `<li>${content}</li>`;
          if (!next || next.depth === 0) {
            html += "</ul></li>";
            open = false;
          }
        }
      });
      if (open) html += "</ul></li>";
      html += `</${tag}>`;
      out.push(html);
      continue;
    }

    para.push(t);
    i++;
  }
  flushPara();
  return out.join("\n");
}

/* ───────────────────────── Plantilla ───────────────────────── */

const FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap";

const CSS = `
:root{--copper:oklch(0.62 0.14 52);--copper-soft:oklch(0.93 0.035 70);--ink:oklch(0.24 0.025 258);--ink-fg:oklch(0.97 0.008 85);
--fg:oklch(0.24 0.02 260);--muted:oklch(0.955 0.008 80);--muted-fg:oklch(0.52 0.02 260);--border:oklch(0.9 0.012 80)}
*{box-sizing:border-box}
@page{size:A4;margin:16mm 14mm 18mm}
html,body{margin:0;padding:0}
body{font-family:"DM Sans",system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--fg);font-size:10.5pt;line-height:1.55;
-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#fff}
.band{background:var(--ink);color:var(--ink-fg);border-radius:12px;padding:18px 22px;display:flex;align-items:center;gap:16px}
.mark{flex:none;width:46px;height:46px;border-radius:12px;background:var(--copper);display:flex;align-items:center;justify-content:center}
.mark svg{width:26px;height:26px;stroke:#fff;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.band .brand{font-size:8.5pt;letter-spacing:.14em;text-transform:uppercase;opacity:.7}
.band h1{font-family:"Space Grotesk","DM Sans",sans-serif;font-size:19pt;line-height:1.2;margin:2px 0 0;font-weight:600;color:var(--ink-fg);border:0;padding:0}
.band .sub{font-size:9.5pt;opacity:.8;margin-top:2px}
.band .meta{margin-left:auto;text-align:right;font-size:9pt;opacity:.85;white-space:nowrap}
.rule{height:3px;border-radius:2px;margin:10px 0 18px;background:linear-gradient(90deg,var(--copper),var(--copper-soft),transparent)}
main{padding:0 2px}
main h1{font-family:"Space Grotesk","DM Sans",sans-serif;font-size:15pt;margin:0 0 8px;color:var(--ink)}
main h2{font-family:"Space Grotesk","DM Sans",sans-serif;font-size:13pt;color:var(--ink);margin:22px 0 8px;padding-bottom:5px;border-bottom:1.5px solid var(--copper-soft);break-after:avoid}
main h3{font-family:"Space Grotesk","DM Sans",sans-serif;font-size:11pt;color:var(--copper);margin:14px 0 4px;break-after:avoid}
main h4{font-size:10.5pt;margin:10px 0 3px;color:var(--ink);break-after:avoid}
p{margin:0 0 8px}
ul,ol{margin:0 0 10px;padding-left:20px}
li{margin:2px 0}
li::marker{color:var(--copper)}
li.check{list-style:none;margin-left:-18px}
.box{display:inline-block;width:11px;height:11px;border:1.3px solid var(--copper);border-radius:3px;margin-right:7px;vertical-align:-1px;font-size:8pt;line-height:9px;text-align:center;color:#fff}
.box.on{background:var(--copper)}
strong{color:var(--ink);font-weight:600}
code{background:var(--muted);padding:1px 5px;border-radius:4px;font-size:9pt}
pre{background:var(--muted);padding:10px 12px;border-radius:8px;font-size:8.5pt;white-space:pre-wrap;border:1px solid var(--border)}
blockquote{margin:8px 0 10px;padding:8px 12px;border-left:3px solid var(--copper);background:var(--copper-soft);border-radius:0 8px 8px 0}
hr{border:0;border-top:1px solid var(--border);margin:16px 0}
table{width:100%;border-collapse:separate;border-spacing:0;margin:8px 0 12px;font-size:9.5pt;border:1px solid var(--border);border-radius:10px;overflow:hidden}
table.keep{break-inside:avoid}
thead{display:table-header-group}
tr{break-inside:avoid}
th{background:var(--muted);color:var(--ink);font-weight:600;padding:7px 10px;border-bottom:1px solid var(--border);font-size:9pt}
td{padding:6px 10px;border-bottom:1px solid var(--border);vertical-align:top}
tbody tr:last-child td{border-bottom:0}
tbody tr:nth-child(even) td{background:oklch(0.985 0.005 85)}
.foot{margin-top:26px;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:space-between;gap:12px;font-size:8.5pt;color:var(--muted-fg)}
.foot b{color:var(--ink)}
@media screen{body{max-width:820px;margin:24px auto;padding:0 20px}}
`;

export function buildProposalHtml(opts: ProposalDocOptions): string {
  const date =
    opts.date ??
    new Date().toLocaleDateString("es-CL", { year: "numeric", month: "long", day: "numeric" });
  const brand = opts.brandName ?? "Consultoría tecnológica";
  const sub = opts.subtitle ?? SECTOR_LABEL[opts.sector];
  let md = opts.markdown;

  // El título ya está en la banda: se quita el primer "# ..." para no duplicarlo.
  md = md.replace(/^\s*#\s+.*\n+/, "");
  // El pie propio de algunos repos ("Documento confidencial…") lo reemplaza el pie común.
  md = md.replace(/\n-{3,}\s*\n\s*\*{0,2}Documento confidencial[\s\S]*$/i, "\n");

  const client = opts.clientName ? esc(opts.clientName) : "";
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"/>
<title>${esc(opts.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link rel="stylesheet" href="${FONTS_HREF}"/>
<style>${CSS}</style></head><body>
<header class="band">
  <div class="mark"><svg viewBox="0 0 24 24" aria-hidden="true">${SECTOR_ICON[opts.sector]}</svg></div>
  <div><div class="brand">${esc(brand)}</div><h1>${esc(opts.title)}</h1><div class="sub">${esc(sub)}${client ? ` · ${client}` : ""}</div></div>
  <div class="meta">${esc(date)}</div>
</header>
<div class="rule"></div>
<main>${markdownToHtml(md)}</main>
<footer class="foot"><span><b>Documento confidencial</b>${client ? ` — uso exclusivo de ${client}` : ""}</span><span>${esc(brand)} · ${esc(date)}</span></footer>
</body></html>`;
}

/* ───────────────────────── Impresión ───────────────────────── */

/**
 * Abre el diálogo de impresión con el documento ya maquetado.
 * Usa un iframe oculto (no un pop-up), así no lo bloquea el navegador.
 * Devuelve false si se ejecuta fuera del navegador.
 */
export function printProposal(opts: ProposalDocOptions): boolean {
  if (typeof document === "undefined") return false;

  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  frame.srcdoc = buildProposalHtml(opts);

  const prevTitle = document.title;
  const cleanup = () => {
    document.title = prevTitle;
    frame.remove();
  };

  frame.onload = () => {
    const win = frame.contentWindow;
    if (!win) return cleanup();
    const go = () => {
      document.title = opts.title; // el navegador lo propone como nombre del PDF
      win.addEventListener("afterprint", cleanup, { once: true });
      win.focus();
      win.print();
      window.setTimeout(cleanup, 120_000); // red de seguridad
    };
    // Esperar las tipografías (máx. 2 s) para que el PDF salga con el estilo correcto.
    const fonts = (win.document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    if (fonts?.ready) {
      Promise.race([fonts.ready, new Promise((r) => window.setTimeout(r, 2000))]).then(go, go);
    } else go();
  };
  document.body.appendChild(frame);
  return true;
}
