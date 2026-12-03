// Page-side helpers for the recorded simulator: 1080p layout, a visible cursor with click highlight,
// a step label, and a smooth "camera" (CSS zoom, so text stays crisp) for the regions that matter.
// All of this is injected by the recorder; nothing here changes the simulator's own source.
// SIM_CSS is the only app-specific part: rewrite it for your app's layout. The overlay's own styles live in
// installOverlay, so editing SIM_CSS can never remove the cursor, ticker, label or camera setup.
export const SIM_CSS = `
.sim{min-height:0;height:1080px}
.bar{height:58px;padding:0 24px;gap:.9rem}
.bar .label{font-size:1.3rem}
.bar .badge{font-size:.9rem}
.bar button{font-size:1rem;padding:.4rem .85rem}
.clock{font-size:1rem}
.stage{padding:36px 70px 0;gap:40px;justify-content:center;flex-wrap:nowrap;align-items:flex-start}
.echo{width:1280px;height:auto}
.echo-inner{width:1280px;height:680px;transform:none;grid-template-columns:44% 1fr}
.transcript{font-size:1.55rem;line-height:1.45}
.device-title{font-size:1.05rem}
.say input,.say button{font-size:1.1rem}
.phone{width:430px}
.inbox{height:680px}
.inbox-title{font-size:1.25rem}.inbox-sub{font-size:1.08rem}
.inbox-actions button{font-size:1.1rem}
.inbox .empty{font-size:1.2rem}
.drawer{position:fixed;left:0;right:0;top:540px;bottom:78px;z-index:20;border-top:2px solid var(--accent);padding:14px 40px;overflow:hidden;background:#0b1117}
.drawer-title{font-size:1.15rem;margin-bottom:.6rem}
.drawer table{font-size:.98rem}
.drawer td,.drawer th{white-space:nowrap}
.drawer-body{grid-template-columns:48% 1fr}
.wire-detail{font-size:1.08rem;padding:.7rem 1rem}
.wire-detail pre{max-height:none}
html.dim .transcript,html.dim .phone,html.dim .say,html.dim .bar,html.dim .device-title{opacity:.07;transition:opacity .5s}
`;

/** Runs in the page: prefer overlayEveryPage(ctx, ...) below, which re-installs it after every navigation.
 *  `ticker` is the honesty label at the left of the last-request strip; say what is real and what is simulated.
 *  `wire` is the app's request-log URL the strip polls (omit it if the app has none: no strip, no 404s).
 *  `css` is app-specific layout (SIM_CSS), applied with the overlay so it also survives navigation.
 *  `labelTop` moves the step label (px from the top) off the app's own header or alerts. */
export function installOverlay({ ticker = "", wire = "", css = "", labelTop = 66 } = {}) {
  if (document.getElementById("__cursor")) return; // already installed on this document
  const style = document.createElement("style");
  // the page may scroll (window.scrollTo / __scrollTo); only the viewer's scrollbar is hidden
  style.textContent = css + `
html{overflow:hidden}
body{width:1920px;min-height:1080px;transform-origin:0 0;position:relative}
html.dim #__ticker{opacity:0}
#__ticker{position:fixed;left:70px;right:70px;bottom:146px;height:54px;z-index:99990;display:flex;align-items:center;gap:22px;padding:0 20px;border:1.5px solid #2a3a4a;border-radius:10px;background:#0f1620;font:500 20px "Cascadia Mono",Consolas,monospace;color:#9aa7b4;transition:opacity .4s;white-space:nowrap;overflow:hidden}
#__ticker b{color:#37cdbe;font:700 17px 'Segoe UI',system-ui,sans-serif;letter-spacing:.06em}
#__ticker .sep{color:#34404c}
#__ticker .v{color:#e8edf2}
#__cursor{position:fixed;left:0;top:0;width:64px;height:64px;z-index:99999;pointer-events:none;transition:transform .45s cubic-bezier(.45,.05,.25,1);filter:drop-shadow(0 4px 6px rgba(0,0,0,.45))}
#__cursor svg{transform-origin:8px 5px;transition:transform .12s ease-out}
#__cursor.tap svg{transform:scale(.82)}
.__ring{position:fixed;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:4px solid #37cdbe;z-index:99998;pointer-events:none;animation:__ring .6s ease-out forwards}
@keyframes __ring{to{transform:scale(3.6);opacity:0}}
#__label{position:fixed;left:70px;top:${labelTop}px;z-index:99990;font:600 22px 'Segoe UI',system-ui,sans-serif;color:#04201d;background:#37cdbe;padding:4px 14px;border-radius:999px;opacity:0;transition:opacity .25s}
#__ticker:empty{display:none}
`;
  document.head.appendChild(style);
  // edges a zoom may reveal take the page's own background (an unstyled page stays white, not black)
  const solid = (el) => { const c = getComputedStyle(el).backgroundColor; return c && c !== "transparent" && !/rgba\(.*,\s*0\)$/.test(c) ? c : ""; };
  document.documentElement.style.background = solid(document.body) || solid(document.documentElement) || "#fff";
  const cur = document.createElement("div");
  cur.id = "__cursor";
  const last = (() => { try { return JSON.parse(sessionStorage.getItem("__cursor")); } catch { return null; } })() ?? [1208, 765];
  cur.style.transform = `translate(${last[0] - 8}px, ${last[1] - 5}px)`; // where it was before a navigation
  // drawn about twice real size so it reads at video scale and leads the viewer's eye to each target
  cur.innerHTML = '<svg viewBox="0 0 24 24" width="64" height="64"><path d="M3 2l7 19 3-8 8-3z" fill="#fff" stroke="#0b0f14" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  document.documentElement.appendChild(cur);
  const label = document.createElement("div"); label.id = "__label"; document.documentElement.appendChild(label);
  const tick = document.createElement("div"); tick.id = "__ticker"; document.documentElement.appendChild(tick);
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  const poll = async () => {
    try {
      const w = await (await fetch(wire)).json(), e = w[w.length - 1];
      if (e) tick.innerHTML = `${ticker ? `<b>${esc(ticker)}</b><span class="sep">|</span>` : ""}last call <span class="v">${esc(e.request)} · ${esc(e.rpc)}${e.tool ? " · " + esc(e.tool) : ""}</span><span class="sep">|</span><span class="v">${e.status} · ${e.ms} ms</span><span class="sep">|</span>as <span class="v">${esc(e.as)} (${esc(e.via)})</span>`;
    } catch { /* server busy */ }
  };
  if (wire) { poll(); setInterval(poll, 500); }
  // keep the newest transcript line in view
  setInterval(() => { const t = document.querySelector(".transcript"); if (t) t.scrollTop = t.scrollHeight; }, 150);
  window.__cam = { s: 1, tx: 0, ty: 0 };
  let pos = last;
  window.__moveCursor = (x, y) => { // offset puts the arrow tip on (x, y)
    pos = [x, y];
    cur.style.transform = `translate(${x - 8}px, ${y - 5}px)`;
    try { sessionStorage.setItem("__cursor", JSON.stringify([x, y])); } catch { /* storage blocked */ }
  };
  window.__clickFx = (x, y) => {
    cur.classList.add("tap"); setTimeout(() => cur.classList.remove("tap"), 160);
    const r = document.createElement("div"); r.className = "__ring"; r.style.left = x + "px"; r.style.top = y + "px";
    document.documentElement.appendChild(r); setTimeout(() => r.remove(), 700);
  };
  window.__label = (t) => { label.style.opacity = "0"; if (t) setTimeout(() => { label.textContent = t; label.style.opacity = "1"; }, 250); };
  // move the camera; the cursor rides along so it stays on the same content
  const camera = (s, tx, ty, ms) => {
    const c = window.__cam;
    const nx = (pos[0] - c.tx) / c.s * s + tx, ny = (pos[1] - c.ty) / c.s * s + ty;
    window.__cam = { s, tx, ty };
    document.body.style.transition = cur.style.transition = `transform ${ms}ms cubic-bezier(.45,.05,.25,1)`;
    document.body.style.transform = s === 1 && !tx && !ty ? "none" : `translate(${tx}px, ${ty}px) scale(${s})`;
    window.__moveCursor(nx, ny);
    setTimeout(() => { cur.style.transition = ""; }, ms);
  };
  // camera: zoom to a fraction of an element's box (layout coordinates), leaving the caption band free.
  window.__focus = (sel, o = {}) => {
    const el = document.querySelector(sel); if (!el) return;
    const c = window.__cam, r = el.getBoundingClientRect(), sx = window.scrollX, sy = window.scrollY;
    const crop = o.crop ?? [0, 0, 1, 1];
    // body coordinates of the region (undo the current camera and the page scroll)
    const x = (r.left + sx - c.tx) / c.s + crop[0] * r.width / c.s, y = (r.top + sy - c.ty) / c.s + crop[1] * r.height / c.s;
    const w = (crop[2] - crop[0]) * r.width / c.s, h = (crop[3] - crop[1]) * r.height / c.s;
    const pad = o.pad ?? 30, usableH = o.usableH ?? 960;
    // past about 2x the viewer loses context; zoom once per beat and hold
    const s = Math.min(o.maxZoom ?? 2.0, 1920 / (w + 2 * pad), usableH / (h + 2 * pad));
    // clamp so the zoomed page always fills the frame (no empty strip at an edge)
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const docH = Math.max(document.documentElement.scrollHeight, 1080);
    const tx = clamp(-x * s + (1920 - w * s) / 2 + sx, 1920 - 1920 * s + sx, sx), ty = clamp(-y * s + (usableH - h * s) / 2 + sy, 1080 - docH * s + sy, sy);
    document.documentElement.classList.toggle("dim", Boolean(o.dim));
    camera(s, tx, ty, o.ms ?? 900);
  };
  window.__reset = (ms = 800) => {
    document.documentElement.classList.remove("dim");
    camera(1, 0, 0, ms);
  };
  const find = (sel, text) => {
    const els = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length); // visible ones only
    return text ? els.find((e) => e.textContent.trim().startsWith(text)) : els[0];
  };
  // smooth page scroll that brings an element to the middle of the frame (camera reset first)
  window.__scrollTo = (sel, text) => {
    const el = find(sel, text); if (!el) return false;
    window.__reset(400);
    setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 420); // after the camera is back at 1x
    return true;
  };
  // on-screen center of an element (accounts for the camera transform)
  window.__center = (sel, text) => {
    const el = find(sel, text);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
}

/** Node-side: install the overlay on every page of the context (before page.goto), so the cursor, camera, labels
 *  and app CSS survive full-page navigations, sign-in redirects and reloads. */
export async function overlayEveryPage(ctx, opts = {}) {
  await ctx.addInitScript({ content: `(() => { const go = () => (${installOverlay})(${JSON.stringify(opts)});
    document.readyState === "loading" ? addEventListener("DOMContentLoaded", go) : go(); })();` });
}

/** Node-side: smooth-scroll the page until the element is in the middle of the frame. */
export async function scrollTo(page, sel, { text } = {}) {
  await page.waitForFunction(([s, t]) => window.__scrollTo?.(s, t), [sel, text ?? null], { timeout: 15000 });
  await page.waitForTimeout(1300); // camera reset, then the smooth scroll, before anything else moves
}

/** Node-side: wait until the element is rendered, scroll to it if it is off screen, glide the cursor to it,
 *  click it with a highlight ring, optionally type. Waits on the element itself, never on a fixed sleep. */
export async function clickEl(page, sel, { text, type, timeout = 15000 } = {}) {
  const where = () => page.evaluate(([s, t]) => window.__center(s, t), [sel, text ?? null]);
  await page.waitForFunction(([s, t]) => window.__center?.(s, t), [sel, text ?? null], { timeout })
    .catch(() => { throw new Error(`clickEl: ${sel} ${text ?? ""} not found within ${timeout} ms`); });
  let pt = await where();
  if (pt.y < 0 || pt.y > 980 || pt.x < 0 || pt.x > 1920) { await scrollTo(page, sel, { text }); pt = await where(); } // keep it above the caption band
  // glide, then measure again: if the layout shifted during the glide, glide again so the click lands on target
  for (let i = 0; i < 3; i++) {
    await page.evaluate(([x, y]) => window.__moveCursor(x, y), [pt.x, pt.y]);
    await new Promise((r) => setTimeout(r, i ? 300 : 480));
    const now = await where();
    if (!now) throw new Error(`clickEl: ${sel} ${text ?? ""} disappeared before the click`);
    if (Math.hypot(now.x - pt.x, now.y - pt.y) < 4) break;
    pt = now;
  }
  await page.mouse.move(pt.x, pt.y);
  await page.evaluate(([x, y]) => window.__clickFx(x, y), [pt.x, pt.y]);
  await page.mouse.down(); await page.mouse.up();
  if (type) await page.keyboard.type(type, { delay: 24 });
}

/** Node-side: glide to a <select>, show the click, choose an option (value or label). Same 15 s wait as clickEl. */
export async function selectEl(page, sel, value, { timeout = 15000 } = {}) {
  await clickEl(page, sel, { timeout });
  await page.keyboard.press("Escape"); // close the native list the click opened; selectOption sets the value
  await page.locator(sel).first().selectOption(value, { timeout });
}
