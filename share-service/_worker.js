/* Ingleslegal share service: share.ingleslegal.com
   Runs on Cloudflare Pages (advanced mode: this file is the whole app).

   GET  /r/{reportId}      The candidate's personal result page. Its link preview (LinkedIn, WhatsApp...)
                           shows their own score card.
   GET  /c/{reportId}.jpg  The score card image (1200x627) for that preview.
   POST /api/card          The exam page uploads the card it drew and the report details, right when the result
                           appears, so the page is ready in a second or two (no wait on Apps Script).

   Reports and cards are kept in the KV namespace bound as CARDS. Reports issued before this fast path are
   read from the exams Apps Script (?share=ID). Nothing here is secret. */

const APPS_SCRIPT = "https://script.google.com/macros/s/AKfycbyLtcitp5MB6QoNl0jVXOCI7TPHot9Lj-wYJNosfrQZpnI5pmH2ECoX2Ytv5pVQt1f-/exec";
const EXAMS_BASE = "https://ingleslegal-hub.github.io/ingleslegal-exam/";
const EXAMS_PAGE = "https://www.ingleslegal.com/exams";
const LOGO = EXAMS_BASE + "vocabulary/logo.png";
const FALLBACK_IMG = EXAMS_BASE + "share-images/exams.png";
const ID_RE = /^IL-[A-Z0-9]{1,5}-[A-Z2-9]{8}$/;
const ALLOWED_ORIGINS = ["https://ingleslegal-hub.github.io", "https://www.ingleslegal.com", "https://ingleslegal.com"];
const MAX_IMG_BYTES = 450 * 1024;
const DATA_TTL = 300; // seconds a report is cached at the edge

const T = {
  en: {
    eyebrow: "Verified legal English proficiency", passed: "Passed", verified: "Verified report",
    score: "Score", passMark: "Pass mark", correct: "correct", areas: "Score by area", reportId: "Report ID",
    someone: "A legal professional",
    title: (n, p) => (n ? n + " scored " : "Scored ") + p + " · Verified Legal English Proficiency",
    titleNoName: (p, e) => p + " on the " + e + " · Verified Legal English Proficiency",
    desc: (e, pm) => "Passed the " + e + " at Ingleslegal (pass mark " + pm + "%). Can you beat this score? Take the free exam.",
    challenge: "Can you beat this score?", challengeSub: "The exam is free and online. You get your score by area by email.",
    take: "Take the free exam", allExams: "See all exams",
    invite: "Invite a colleague", inviteSub: "Know someone working on their legal English? Send them this challenge.",
    linkedin: "Share on LinkedIn", whatsapp: "WhatsApp", email: "Email",
    inviteText: (n, p, e, u) => (n ? n + " scored " : "I scored ") + p + " on the " + e + " at Ingleslegal. Can you beat it? " + u,
    mailSubject: "Can you beat this legal English score?",
    verify: "Check this report on the Ingleslegal verify page",
    disclaimer: "Ingleslegal exams are unsupervised online benchmarks of legal English, not an official credential.",
    notFound: "We couldn't find this report", notFoundSub: "The link may be incomplete. You can still take the free legal English exams.",
    dateLocale: "en-US"
  },
  es: {
    eyebrow: "Dominio verificado de inglés jurídico", passed: "Aprobado", verified: "Informe verificado",
    score: "Puntaje", passMark: "Nota mínima", correct: "correctas", areas: "Puntaje por área", reportId: "ID del informe",
    someone: "Un profesional del derecho",
    title: (n, p) => (n ? n + " obtuvo " : "Obtuvo ") + p + " · Dominio verificado de inglés jurídico",
    titleNoName: (p, e) => p + " en el " + e + " · Dominio verificado de inglés jurídico",
    desc: (e, pm) => "Aprobó el " + e + " de Ingleslegal (nota mínima " + pm + "%). ¿Puede superar este puntaje? Presente el examen gratis.",
    challenge: "¿Puede superar este puntaje?", challengeSub: "El examen es gratuito y en línea. Recibe su puntaje por área por correo electrónico.",
    take: "Presentar el examen gratis", allExams: "Ver todos los exámenes",
    invite: "Invite a un colega", inviteSub: "¿Conoce a alguien que esté mejorando su inglés jurídico? Envíele este reto.",
    linkedin: "Compartir en LinkedIn", whatsapp: "WhatsApp", email: "Correo",
    inviteText: (n, p, e, u) => (n ? n + " obtuvo " : "Obtuve ") + p + " en el " + e + " de Ingleslegal. ¿Puede superarlo? " + u,
    mailSubject: "¿Puede superar este puntaje de inglés jurídico?",
    verify: "Verificar este informe en la página de verificación de Ingleslegal",
    disclaimer: "Los exámenes de Ingleslegal son evaluaciones en línea no supervisadas, no una credencial oficial.",
    notFound: "No encontramos este informe", notFoundSub: "Puede que el enlace esté incompleto. Igual puede presentar los exámenes gratuitos de inglés jurídico.",
    dateLocale: "es-CO"
  }
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    try {
      if (path === "/api/card") {
        if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(request) });
        if (request.method === "POST") return await uploadCard(request, env, ctx);
        return text("Method not allowed", 405);
      }
      let m = path.match(/^\/r\/([A-Za-z0-9-]+)$/);
      if (m) return await reportPage(m[1].toUpperCase(), url, env, ctx);
      m = path.match(/^\/c\/([A-Za-z0-9-]+)\.(?:jpg|png)$/);
      if (m) return await cardImage(m[1].toUpperCase(), env);
      if (path === "/" ) return Response.redirect(EXAMS_PAGE, 302);
      if (path === "/robots.txt") return text("User-agent: *\nDisallow: /api/\n");
      return text("Not found", 404);
    } catch (err) {
      return text("Something went wrong. Please try again.", 500);
    }
  }
};

/* ---------- data ----------
   Reports shared from the exam pages since the fast path live in KV under "r:{id}" as one JSON value:
   { th: SHA-256 of the report's secret token, report: {...}, img: base64 card, type, v }.
   Older reports (registered only in Apps Script) are read from ?share=ID, with their card under "card:{id}". */

async function sha256Hex(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function shortName(n) {
  const p = String(n || "").trim().split(/\s+/).filter(Boolean);
  return p.length < 2 ? (p[0] || "") : p[0] + " " + p[p.length - 1].charAt(0).toUpperCase() + ".";
}
function displayName(r) {
  return r.nameStyle === "full" ? String(r.name || "").trim() : r.nameStyle === "none" ? "" : shortName(r.name);
}
function str(v, max) { return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max); }
function num(v, lo, hi) { const n = Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; }

// Keeps only the fields the page needs, with sane sizes and ranges.
function cleanReport(id, r) {
  r = r || {};
  const total = Math.round(num(r.total, 1, 500)), correct = Math.round(num(r.correct, 0, total));
  return {
    id, name: str(r.name, 80), nameStyle: ["full", "short", "none"].includes(r.nameStyle) ? r.nameStyle : "short",
    exam: str(r.exam, 140), level: str(r.level, 100), kind: str(r.kind, 20),
    percent: Math.round(num(r.percent, 0, 100) * 10) / 10, correct, total, passMark: 75,
    skills: (Array.isArray(r.skills) ? r.skills : []).slice(0, 12)
      .map(k => ({ n: str(k && k.n, 80), p: Math.round(num(k && k.p, 0, 100) * 10) / 10 })).filter(k => k.n),
    url: /^https:\/\/[^\s"<>]+$/.test(String(r.url || "")) ? String(r.url).slice(0, 300) : "",
    lang: r.lang === "es" ? "es" : "en",
    issuedAt: isNaN(Date.parse(r.issuedAt)) ? new Date().toISOString() : new Date(r.issuedAt).toISOString()
  };
}

async function getStored(id, env) {
  if (!env.CARDS || !ID_RE.test(id)) return null;
  return env.CARDS.get("r:" + id, { type: "json" });
}

async function getLegacyReport(id, ctx) {
  const cache = caches.default, key = new Request("https://share-cache.ingleslegal.internal/report/" + id);
  const hit = await cache.match(key);
  if (hit) return hit.json();
  const res = await fetch(APPS_SCRIPT + "?share=" + encodeURIComponent(id), { redirect: "follow" });
  if (!res.ok) throw new Error("apps script " + res.status);
  const data = await res.json();
  if (data && data.found) {
    ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=" + DATA_TTL }
    })));
  }
  return data;
}

/* ---------- POST /api/card ----------
   { id, token, img: "data:image/jpeg;base64,...", report: {...} }
   The first upload for a report claims it with its token; later uploads (a new name choice) must bring the same token.
   Report IDs are random and the candidate's browser uploads within a second of the result, so nobody else can claim one. */

async function uploadCard(request, env, ctx) {
  const h = cors(request);
  if (!env.CARDS) return json({ ok: false, error: "storage not configured" }, 500, h);
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > MAX_IMG_BYTES * 1.5) return json({ ok: false, error: "too large" }, 413, h);
  let body;
  try { body = JSON.parse(await request.text()); } catch (e) { return json({ ok: false, error: "bad json" }, 400, h); }
  const id = String(body.id || "").toUpperCase(), token = String(body.token || "");
  if (!ID_RE.test(id) || !/^[a-f0-9]{24,64}$/.test(token)) return json({ ok: false, error: "bad id" }, 400, h);
  const m = String(body.img || "").match(/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return json({ ok: false, error: "bad image" }, 400, h);
  const head = atob(m[2].slice(0, 8));
  const isJpeg = head.charCodeAt(0) === 0xFF && head.charCodeAt(1) === 0xD8, isPng = head.charCodeAt(0) === 0x89 && head.charCodeAt(1) === 0x50;
  if (m[2].length * 0.75 > MAX_IMG_BYTES || !(isJpeg || isPng)) return json({ ok: false, error: "bad image" }, 400, h);
  // Exam pages cached from before the fast path send no report: check them with Apps Script as before.
  if (!body.report) {
    const res = await fetch(APPS_SCRIPT + "?share=" + encodeURIComponent(id) + "&token=" + encodeURIComponent(token), { redirect: "follow" });
    const check = res.ok ? await res.json() : {};
    if (!check.found || !check.tokenOk) return json({ ok: false, error: "not allowed" }, 403, h);
    const bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
    await env.CARDS.put("card:" + id, bytes, { metadata: { type: isJpeg ? "image/jpeg" : "image/png", v: Date.now() } });
    await caches.default.delete(new Request("https://share-cache.ingleslegal.internal/report/" + id));
    return json({ ok: true, url: new URL(request.url).origin + "/r/" + id }, 200, h);
  }
  const report = cleanReport(id, body.report);
  if (report.percent < report.passMark) return json({ ok: false, error: "only passed reports are shared" }, 400, h);
  const th = await sha256Hex(token);
  const prev = await env.CARDS.get("r:" + id, { type: "json" });
  if (prev && prev.th !== th) return json({ ok: false, error: "not allowed" }, 403, h);
  // Keep the first issue date: a later name change does not re-date the report.
  if (prev && prev.report && prev.report.issuedAt) report.issuedAt = prev.report.issuedAt;
  await env.CARDS.put("r:" + id, JSON.stringify({ th, report, img: m[2], type: isJpeg ? "image/jpeg" : "image/png", v: Date.now() }));
  return json({ ok: true, url: new URL(request.url).origin + "/r/" + id }, 200, h);
}

/* ---------- GET /c/{id}.jpg ---------- */

async function cardImage(id, env) {
  const cacheHdr = { "Cache-Control": "public, max-age=300" };
  const stored = await getStored(id, env);
  if (stored && stored.img) {
    const bytes = Uint8Array.from(atob(stored.img), c => c.charCodeAt(0));
    return new Response(bytes, { headers: Object.assign({ "Content-Type": stored.type || "image/jpeg" }, cacheHdr) });
  }
  if (ID_RE.test(id) && env.CARDS) {
    const { value, metadata } = await env.CARDS.getWithMetadata("card:" + id, { type: "arrayBuffer" });
    if (value) return new Response(value, { headers: Object.assign({ "Content-Type": (metadata && metadata.type) || "image/jpeg" }, cacheHdr) });
  }
  const fb = await fetch(FALLBACK_IMG);
  return new Response(fb.body, { status: fb.ok ? 200 : 404, headers: Object.assign({ "Content-Type": "image/png" }, cacheHdr) });
}

/* ---------- GET /r/{id} ---------- */

async function reportPage(id, url, env, ctx) {
  if (!ID_RE.test(id)) return html(notFoundPage(T.en), 404);
  const stored = await getStored(id, env);
  if (stored && stored.report) {
    const r = stored.report;
    const d = Object.assign({}, r, { found: true, name: displayName(r) });
    return html(resultPage(d, T[r.lang === "es" ? "es" : "en"], url.origin, stored.v || 1));
  }
  const d = await getLegacyReport(id, ctx);
  if (!d || !d.found) return html(notFoundPage(T.en), 404);
  let ver = 0;
  if (env.CARDS) {
    const meta = await env.CARDS.getWithMetadata("card:" + id, { type: "stream" });
    if (meta.value) { ver = (meta.metadata && meta.metadata.v) || 1; meta.value.cancel(); }
  }
  return html(resultPage(d, T[d.lang === "es" ? "es" : "en"], url.origin, ver));
}

function pct(p) { return (Math.round(Number(p) * 10) / 10) + "%"; }
function fmtDate(iso, t) {
  try { return new Date(iso).toLocaleDateString(t.dateLocale, { year: "numeric", month: "long", day: "numeric", timeZone: "America/Bogota" }); }
  catch (e) { return ""; }
}

function resultPage(d, t, origin, ver) {
  const page = origin + "/r/" + d.id;
  const img = ver ? origin + "/c/" + d.id + ".jpg?v=" + ver : FALLBACK_IMG;
  const name = String(d.name || "").trim();
  const score = pct(d.percent);
  const take = /^https:\/\//.test(d.url || "") ? d.url : EXAMS_PAGE;
  const title = name ? t.title(name, score) : t.titleNoName(score, d.exam);
  const desc = t.desc(d.exam, d.passMark || 75);
  const invite = t.inviteText(name, score, d.exam, page);
  const skills = (d.skills || []).slice().sort((a, b) => b.p - a.p).slice(0, 8);
  const p = Math.max(0, Math.min(100, Number(d.percent) || 0));
  const R = 70, C = 2 * Math.PI * R;
  return `<!doctype html><html lang="${t === T.es ? "es" : "en"}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${esc(page)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Ingleslegal">
<meta property="og:url" content="${esc(page)}"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="627">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">
<link rel="icon" href="${EXAMS_BASE}vocabulary/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700&family=Spectral:wght@400;500&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<main class="wrap">
  <header class="hero">
    <img class="logo" src="${LOGO}" alt="Ingleslegal">
    <div class="hero-grid">
      <div class="who">
        <div class="eyebrow">${esc(t.eyebrow)}</div>
        <h1>${esc(name || t.someone)}</h1>
        <div class="exam">${esc(d.exam)}</div>
        ${d.level ? `<div class="level">${esc(d.level)}</div>` : ""}
        <div class="badges"><span class="pill">${esc(t.passed)}</span><span class="ver">✓ ${esc(t.verified)} · ${esc(fmtDate(d.issuedAt, t))}</span></div>
      </div>
      <div class="ring" role="img" aria-label="${esc(t.score + " " + score)}">
        <svg viewBox="0 0 180 180"><circle cx="90" cy="90" r="${R}" class="track"/><circle cx="90" cy="90" r="${R}" class="arc" stroke-dasharray="${(C * p / 100).toFixed(1)} ${C.toFixed(1)}"/></svg>
        <div class="ring-in"><div class="pct">${esc(score)}</div><div class="lbl">${esc(t.score)}</div></div>
      </div>
    </div>
    <div class="facts">${esc(t.passMark)} ${esc(String(d.passMark || 75))}% · ${esc(String(d.correct))}/${esc(String(d.total))} ${esc(t.correct)} · <span style="white-space:nowrap">${esc(t.reportId)} ${esc(d.id)}</span></div>
  </header>

  ${skills.length ? `<section class="box"><h2>${esc(t.areas)}</h2>${skills.map(s => `
    <div class="bar"><div class="bar-top"><span>${esc(s.n)}</span><b>${esc(pct(s.p))}</b></div>
    <div class="track-h"><div class="fill" style="width:${Math.max(2, Math.min(100, Number(s.p) || 0))}%"></div></div></div>`).join("")}</section>` : ""}

  <section class="box cta">
    <h2>${esc(t.challenge)}</h2>
    <p>${esc(t.challengeSub)}</p>
    <div class="row"><a class="btn gold" href="${esc(take)}">${esc(t.take)} →</a><a class="btn ghost" href="${EXAMS_PAGE}">${esc(t.allExams)}</a></div>
  </section>

  <section class="box">
    <h2>${esc(t.invite)}</h2>
    <p>${esc(t.inviteSub)}</p>
    <div class="row">
      <a class="btn ghost" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(page)}">${esc(t.linkedin)}</a>
      <a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(invite)}">${esc(t.whatsapp)}</a>
      <a class="btn ghost" href="mailto:?subject=${encodeURIComponent(t.mailSubject)}&amp;body=${encodeURIComponent(invite)}">${esc(t.email)}</a>
    </div>
  </section>

  <footer class="foot">
    <a href="${EXAMS_BASE}verify.html?id=${encodeURIComponent(d.id)}">${esc(t.verify)}</a>
    <p>${esc(t.disclaimer)}</p>
    <p><a href="https://www.ingleslegal.com">ingleslegal.com</a> · <a href="mailto:hello@ingleslegal.com">hello@ingleslegal.com</a></p>
  </footer>
</main></body></html>`;
}

function notFoundPage(t) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ingleslegal · Free legal English exams</title><meta name="robots" content="noindex">
<meta property="og:title" content="Free legal English exams · Ingleslegal"><meta property="og:image" content="${FALLBACK_IMG}">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700&family=Spectral:wght@400;500&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body><main class="wrap"><header class="hero"><img class="logo" src="${LOGO}" alt="Ingleslegal">
<h1>${esc(t.notFound)}</h1><p class="exam">${esc(t.notFoundSub)}</p>
<div class="row"><a class="btn gold" href="${EXAMS_PAGE}">${esc(t.allExams)} →</a></div></header></main></body></html>`;
}

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#1E1226;color:#F1EBDE;font:16px/1.55 Archivo,Arial,sans-serif}
a{color:#C9A96E}
.wrap{max-width:760px;margin:0 auto;padding:20px 16px 40px}
.hero{background:#2A1A32;border:1px solid rgba(201,169,110,.45);border-radius:14px;padding:22px 26px 20px}
.logo{width:230px;max-width:60%;display:block;margin:-6px 0 14px -10px}
.hero-grid{display:flex;gap:24px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.who{flex:1;min-width:250px}
.eyebrow{color:#C9A96E;font-weight:600;font-size:13px;letter-spacing:3px;text-transform:uppercase}
h1{font:500 40px/1.15 Spectral,Georgia,serif;margin:8px 0 6px;color:#fff}
.exam{color:#CFC2D6;font-size:18px}
.level{color:#A898B4;font-size:15px;margin-top:2px}
.badges{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:14px}
.pill{background:#C9A96E;color:#2A1A32;font-weight:700;letter-spacing:2px;text-transform:uppercase;font-size:13px;padding:6px 14px;border-radius:20px}
.ver{color:#E0C99A;font-size:14px}
.ring{position:relative;width:180px;height:180px;flex:none;margin:0 auto}
.ring svg{width:180px;height:180px;transform:rotate(-90deg)}
.ring circle{fill:none;stroke-width:12}
.ring .track{stroke:#4A3657}.ring .arc{stroke:#C9A96E;stroke-linecap:round}
.ring-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.pct{font:500 44px/1 Spectral,Georgia,serif;color:#C9A96E}
.lbl{font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#CFC2D6;margin-top:4px}
.facts{margin-top:16px;padding-top:12px;border-top:1px solid #4A3657;color:#A898B4;font-size:13px}
.box{background:#2A1A32;border:1px solid #4A3657;border-radius:14px;padding:20px 26px;margin-top:16px}
.box h2{font:500 24px/1.2 Spectral,Georgia,serif;color:#C9A96E;margin:0 0 10px}
.box p{margin:0 0 14px;color:#CFC2D6}
.bar{margin:12px 0}.bar-top{display:flex;justify-content:space-between;gap:12px;font-size:15px}
.track-h{height:10px;border-radius:5px;background:#4A3657;margin-top:6px;overflow:hidden}.fill{height:100%;background:#C9A96E;border-radius:5px}
.cta{border:2px solid #C9A96E;background:linear-gradient(135deg,#2A1A32,#3A2644)}
.row{display:flex;gap:10px;flex-wrap:wrap}
.btn{display:inline-block;padding:12px 20px;border-radius:8px;font-weight:700;text-decoration:none;font-size:15px}
.btn.gold{background:#C9A96E;color:#2A1A32}.btn.ghost{border:2px solid #C9A96E;color:#C9A96E}
.foot{text-align:center;color:#A898B4;font-size:13px;margin-top:22px}.foot p{margin:6px 0}
@media (max-width:520px){h1{font-size:32px}.hero,.box{padding:18px}.btn{flex:1;text-align:center}}
`;

/* ---------- helpers ---------- */

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function cors(request) {
  const o = request.headers.get("Origin") || "";
  const h = { "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" };
  if (ALLOWED_ORIGINS.includes(o)) h["Access-Control-Allow-Origin"] = o;
  return h;
}
function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json" }, headers || {}) });
}
function text(s, status) { return new Response(s, { status: status || 200, headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
function html(s, status) {
  return new Response(s, { status: status || 200, headers: {
    "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=60", "X-Robots-Tag": "noindex"
  } });
}
