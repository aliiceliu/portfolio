/*
 * Guestbook on the Play page (styles in assets/css/guestbook.css).
 * Play now has one flat `.pa-gb-mount[data-gb-flat]` sheet at the bottom of the page. The notes below
 * are for the old photo album, where the guestbook was the last page (or pages) of the album. The album component renders empty
 * `.pa-gb-mount` pages plus a "guestbook ✦" bookmark tab, and listens for three window events:
 *   guestbook:pages  (detail: page count)   how many guestbook pages to show
 *   album:guestbook  (detail: page index)   flip to that guestbook page
 *   album:start                             flip back to the first album page
 * This script fills the pages with stamps and runs the "Make a stamp" pop-up. Visitors build a stamp
 * (an icon, a paper color, a name and where they're from); each browser can add one and remove it.
 *
 * Storage: Supabase (table + functions in supabase/guestbook.sql), called over its REST API. The URL and
 * the anon key are public by design; the database only lets visitors read visible stamps and go through
 * add_stamp() / remove_stamp(), which check every field. add_stamp() returns a private key that this
 * browser keeps in localStorage so it can remove its own stamp later.
 */
(() => {
  if (!/\/play(\.html)?$/.test(location.pathname) && !document.querySelector(".pa-root, .pa-gb-mount")) return;

  // Stamps per guestbook page: beside the title on desktop (4 × 2), under it on phones (2 × 2).
  const isPhone = () => Boolean(document.querySelector(".pa-root.m"));
  const MAX_STAMPS = 240; // newest first; plenty for a portfolio guestbook
  // The Play page shows one flat sheet (`data-gb-flat`): every stamp on a single page, no empty slots.
  const isFlat = () => Boolean(document.querySelector(".pa-gb-mount[data-gb-flat]"));
  const perPage = () => (isFlat() ? MAX_STAMPS + 1 : isPhone() ? 4 : 8);
  const NAME_MAX = 24;
  const FROM_MAX = 32;

  // ---------- Art: die-cut stickers in the album's style (flat colors, white outline) ----------
  const W = 'stroke="#fff" stroke-width="5" paint-order="stroke" stroke-linejoin="round"';
  const ICONS = {
    cat: { label: "Cat", svg: `<path d="M12 30 10 9l15 9q7-2 14 0l15-9-2 21q4 9-1 17-6 10-20 10T12 47q-5-8 0-17z" fill="#c9ced6" ${W}/><path d="M16 15l6 5M48 15l-6 5" stroke="#f4a3b3" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="24" cy="33" rx="2.4" ry="3.2" fill="#3b3a40"/><ellipse cx="40" cy="33" rx="2.4" ry="3.2" fill="#3b3a40"/><path d="M30 39h4l-2 2.6z" fill="#f4a3b3"/><path d="M32 41.6q-3 4-6 2M32 41.6q3 4 6 2" stroke="#3b3a40" stroke-width="1.8" fill="none" stroke-linecap="round"/>` },
    boba: { label: "Boba", svg: `<path d="M17 18h30l-4 38H21z" fill="#f1dfc0" ${W}/><rect x="14" y="14" width="36" height="7" rx="3.5" fill="#fff" stroke="#e8e3d6" stroke-width="1"/><path d="M36 14l7-11" stroke="#ef8a8a" stroke-width="4" stroke-linecap="round"/><g fill="#4b3b34"><circle cx="26" cy="49" r="3.2"/><circle cx="34" cy="50" r="3.2"/><circle cx="42" cy="49" r="3"/><circle cx="30" cy="43" r="3"/><circle cx="38" cy="44" r="3"/></g>` },
    yarn: { label: "Yarn", svg: `<circle cx="30" cy="34" r="20" fill="#f4829a" ${W}/><path d="M14 28c9 5 22 5 32-1M11 37c11 6 26 6 37-1M17 47c8 4 18 4 26 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".75"/><path d="M48 46c6 3 7 9 12 8" stroke="#f4829a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M40 6l14 20M54 6 40 26" stroke="#cfd3d8" stroke-width="3.2" stroke-linecap="round"/>` },
    coffee: { label: "Coffee", svg: `<path d="M12 24h34v16q0 14-17 14T12 40z" fill="#fff4e4" ${W}/><path d="M46 28h4q7 0 7 7t-7 7h-5" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M46 28h4q7 0 7 7t-7 7h-5" stroke="#e3c9a4" stroke-width="3.4" fill="none" stroke-linecap="round"/><ellipse cx="29" cy="25" rx="15" ry="3.4" fill="#8a5a3c"/><path d="M23 18c-3-4 3-6 0-10M33 18c-3-4 3-6 0-10" stroke="#9aa3ad" stroke-width="2.4" fill="none" stroke-linecap="round"/>` },
    plant: { label: "Plant", svg: `<path d="M18 38h28l-4 20H22z" fill="#e9856b" ${W}/><path d="M32 38V20" stroke="#5f9b6b" stroke-width="3" stroke-linecap="round"/><path d="M32 26C20 26 14 18 14 10c10 0 18 6 18 16z" fill="#7cc08a" ${W}/><path d="M32 22c0-10 7-16 18-16 0 10-7 16-18 16z" fill="#93cf9f" ${W}/>` },
    camera: { label: "Camera", svg: `<rect x="6" y="19" width="52" height="34" rx="7" fill="#8fb8de" ${W}/><path d="M22 19l4-8h12l4 8z" fill="#6f9ac4" stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round"/><circle cx="32" cy="36" r="11" fill="#fff"/><circle cx="32" cy="36" r="7" fill="#35506e"/><circle cx="48" cy="26" r="2.2" fill="#fff"/>` },
    plane: { label: "Plane", svg: `<path d="M8 36 54 14q6-2 4 4L36 58l-6-16z" fill="#f7f7f2" ${W}/><path d="M30 42 58 16" stroke="#9fb6cf" stroke-width="2.4" stroke-linecap="round"/><path d="M8 36l22 6" stroke="#9fb6cf" stroke-width="2.4" stroke-linecap="round"/>` },
    flower: { label: "Flower", svg: `<g fill="#f6b7c8" ${W}><circle cx="32" cy="15" r="10"/><circle cx="48" cy="27" r="10"/><circle cx="42" cy="46" r="10"/><circle cx="22" cy="46" r="10"/><circle cx="16" cy="27" r="10"/></g><g fill="#f6b7c8"><circle cx="32" cy="15" r="10"/><circle cx="48" cy="27" r="10"/><circle cx="42" cy="46" r="10"/><circle cx="22" cy="46" r="10"/><circle cx="16" cy="27" r="10"/></g><circle cx="32" cy="32" r="8" fill="#fbd35a"/>` },
    sun: { label: "Sun", svg: `<g stroke="#f7b267" stroke-width="3.4" stroke-linecap="round"><path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M52 12l-6 6M18 46l-6 6"/></g><circle cx="32" cy="32" r="15" fill="#fbd35a" ${W}/><circle cx="27" cy="30" r="1.8" fill="#6b4a1e"/><circle cx="37" cy="30" r="1.8" fill="#6b4a1e"/><path d="M27 36q5 4 10 0" stroke="#6b4a1e" stroke-width="2" fill="none" stroke-linecap="round"/>` },
    heart: { label: "Heart", svg: `<path d="M32 56C9 40 7 23 17 14c6-5 13-2 15 5 2-7 9-10 15-5 10 9 8 26-15 42z" fill="#ef8a8a" ${W}/><path d="M19 22c1-4 5-6 8-4" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>` },
    star: { label: "Star", svg: `<polygon points="32,5 40,24 60,25 44,38 49,58 32,46 15,58 20,38 4,25 24,24" fill="#f7b267" ${W}/>` },
    ramen: { label: "Ramen", svg: `<path d="M8 30h48c0 16-10 26-24 26S8 46 8 30z" fill="#e9856b" ${W}/><rect x="6" y="26" width="52" height="6" rx="3" fill="#f6b79f" stroke="#fff" stroke-width="3" paint-order="stroke"/><path d="M22 20c-3-4 3-6 0-10M32 20c-3-4 3-6 0-12M42 20c-3-4 3-6 0-10" stroke="#9aa3ad" stroke-width="2.6" fill="none" stroke-linecap="round"/>` },
  };
  const PAPERS = {
    butter: { label: "Butter", color: "#fbe38a" },
    blush: { label: "Blush", color: "#f6c3bd" },
    mint: { label: "Mint", color: "#cde7d3" },
    sky: { label: "Sky", color: "#cfe2f7" },
    lilac: { label: "Lilac", color: "#e1d5f7" },
    sand: { label: "Sand", color: "#efe0c8" },
  };
  const iconSvg = (id) => `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${(ICONS[id] || ICONS.star).svg}</svg>`;

  // ---------- Friendly-text check: names and places only, so a short list plus "no links" ----------
  const BLOCKED = ["fuck", "shit", "bitch", "cunt", "dick", "cock", "pussy", "asshole", "bastard", "slut", "whore", "nigg", "fag", "retard", "rape", "nazi", "porn", "sex"];
  function isFriendly(text) {
    const flat = text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "")
      .replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/\$/g, "s");
    if (/https?:|www\.|\.(com|net|org|io|xyz|ru)\b/i.test(text)) return false;
    return !BLOCKED.some((w) => flat.includes(w));
  }
  const clean = (s, max) => s.replace(/\s+/g, " ").trim().slice(0, max);

  // ---------- Storage (Supabase) ----------
  const SUPABASE_URL = "https://jigaabwtdtncsrovmknd.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppZ2FhYnd0ZHRuY3Nyb3Zta25kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI3NzU4NjgsImV4cCI6MjEwODM1MTg2OH0.gMmGKm7y9R1w3fc_KmFhujW5V8Xx2nKVZd_eboZpZxg";
  const MINE = "guestbook-mine-v2";
  const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" };
  const fromRow = (r) => ({ id: r.id, no: r.no, name: r.name, from: r.place, icon: r.icon, paper: r.paper, at: Date.parse(r.created_at) });
  async function api(path, options = {}) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...options, headers: { ...headers, ...options.headers } });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`);
    return { body, res };
  }
  const COLUMNS = "id,no,name,place,icon,paper,created_at";
  const store = {
    async list(offset, limit) {
      const { body, res } = await api(`guestbook_stamps?select=${COLUMNS}&order=created_at.desc&offset=${offset}&limit=${limit}`, { headers: { Prefer: "count=exact" } });
      const total = Number((res.headers.get("content-range") || "").split("/")[1]) || body.length;
      return { items: body.map(fromRow), total };
    },
    async exists(id) {
      const { body } = await api(`guestbook_stamps?select=id&id=eq.${encodeURIComponent(id)}`);
      return body.length > 0;
    },
    async add({ name, from, icon, paper }) {
      const { body } = await api("rpc/add_stamp", { method: "POST", body: JSON.stringify({ p_name: name, p_place: from, p_icon: icon, p_paper: paper }) });
      const row = body[0];
      return { entry: fromRow(row), key: row.key };
    },
    async remove(id, key) {
      const { body } = await api("rpc/remove_stamp", { method: "POST", body: JSON.stringify({ p_id: id, p_key: key }) });
      return body === true;
    },
  };
  // Messages for the reasons add_stamp() can refuse a stamp.
  const ADD_ERRORS = {
    not_friendly: "Let's keep it friendly. Try a different name or place?",
    too_soon: "Looks like you just stamped! Try again in a few minutes.",
    busy: "The guestbook is extra busy right now. Please try again a bit later.",
  };
  const mine = () => read(MINE, null); // { id, key }

  // ---------- Markup ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fmtDate = (t) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const paperColor = (id) => (PAPERS[id] || PAPERS.butter).color;
  const describe = (s) => `${s.name || "a visitor"}${s.from ? ` from ${s.from}` : ""}, stamp number ${s.no}, ${s.at ? fmtDate(s.at) : "today"}`;
  // One stamp: a perforated edge around a colored art panel, the name and place under it. The number and
  // date show on hover or keyboard focus.
  const stampHtml = (s, { yours = false, tag = "li", preview = false } = {}) => `
    <${tag} class="gb-stamp${yours ? " gb-stamp--yours" : ""}" data-id="${esc(s.id)}" style="--paper:${paperColor(s.paper)};--tilt:${((s.no * 37) % 7) - 3}deg"${preview ? ' aria-hidden="true"' : ` tabindex="0" aria-label="${esc(describe(s))}"`}>
      <div class="gb-paper">
        <div class="gb-art">${iconSvg(s.icon)}</div>
        <p class="gb-name">${esc(s.name || "a visitor")}</p>
        <p class="gb-from">${s.from ? esc(s.from) : "&nbsp;"}</p>
      </div>
      <span class="gb-when" aria-hidden="true">No. ${String(s.no).padStart(3, "0")} · ${s.at ? fmtDate(s.at) : "today"}</span>
      ${yours ? '<span class="gb-yours" aria-hidden="true">yours ✦</span>' : ""}
    </${tag}>`;
  // A postmark in the page corner, to set the guestbook pages apart from the photo pages.
  const POSTMARK = `<svg class="gb-postmark" viewBox="0 0 120 64" aria-hidden="true" focusable="false">
    <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" stroke-width="1"/>
    <path id="gb-pm-arc" d="M11 32a21 21 0 0 1 42 0" fill="none"/>
    <text font-size="7.5" letter-spacing="1.6" fill="currentColor"><textPath href="#gb-pm-arc" startOffset="50%" text-anchor="middle">GUESTBOOK</textPath></text>
    <text x="32" y="40" font-size="10" text-anchor="middle" fill="currentColor">✦</text>
    <path d="M64 22c8-4 14 4 22 0s14 4 22 0M64 32c8-4 14 4 22 0s14 4 22 0M64 42c8-4 14 4 22 0s14 4 22 0" fill="none" stroke="currentColor" stroke-width="1.4"/>
  </svg>`;

  // ---------- State ----------
  let stamps = [];
  let total = 0;
  let status = "loading"; // loading | ready | error
  let lastLayout = "";
  let justAdded = null;

  const soFar = () => (total === 0 ? "no stamps yet" : total === 1 ? "1 stamp" : `${total} stamps`);
  // Until this browser has stamped, the first spot on guestbook page 1 is "make your stamp here".
  const entries = () => (mine() ? stamps : [{ invite: true }, ...stamps]);
  const pageCount = () => Math.max(1, Math.ceil(entries().length / perPage()));

  async function refresh() {
    try {
      const { items, total: t } = await store.list(0, MAX_STAMPS);
      stamps = items;
      total = t;
      status = "ready";
    } catch {
      status = "error";
    }
    render();
  }

  // ---------- Render every guestbook page the album has mounted ----------
  function render() {
    const mounts = [...document.querySelectorAll(".pa-gb-mount")];
    lastLayout = `${mounts.length}|${perPage()}`;
    // Tell the album how many guestbook pages it needs (again whenever its count doesn't match, e.g. if
    // the album wasn't listening yet the first time).
    const pages = pageCount();
    if (status === "ready" && mounts.length && mounts.length !== pages) {
      window.dispatchEvent(new CustomEvent("guestbook:pages", { detail: pages }));
    }
    const m = mine();
    const size = perPage();
    const all = entries();
    mounts.forEach((mount) => {
      const k = Number(mount.dataset.gbPage) || 0;
      const items = all.slice(k * size, k * size + size);
      const cells = items.map((s) => s.invite
        ? '<li class="gb-slot gb-slot--invite"><button type="button" class="gb-slot-invite">make your<br>stamp here ✦</button></li>'
        : stampHtml(s, { yours: Boolean(m && m.id === s.id) })).join("");
      const empty = isFlat() ? "" : '<li class="gb-slot" aria-hidden="true"></li>'.repeat(size - items.length);
      const message = status === "error" ? "the guestbook couldn't load right now" : status === "loading" ? "loading stamps…" : soFar();
      mount.innerHTML = `
        <div class="pa-title gb-title">
          <p>visitors${k > 0 ? ` · page ${k + 1}` : ""}</p>
          <h2>guestbook</h2>
          <small aria-live="polite">${message}</small>
          ${m && k === 0 ? '<div class="gb-title-actions"><span class="gb-in">you\'re in the guestbook ✦</span><button type="button" class="gb-link gb-remove">Remove my stamp</button></div>' : ""}
        </div>
        ${POSTMARK}
        <ul class="gb-grid" aria-label="Stamps${pageCount() > 1 ? `, page ${k + 1} of ${pageCount()}` : ""}">${cells}${empty}</ul>`;
      fitPerforation(mount);
    });
    if (justAdded) {
      const el = document.querySelector(`.pa-gb-mount .gb-stamp[data-id="${CSS.escape(justAdded)}"]`);
      if (el) { el.classList.add("gb-stamp--new"); justAdded = null; }
    }
  }

  // Space the perforations so they fit each (fluid) stamp exactly on both sides.
  function fitPerforation(mount) {
    const cell = mount.querySelector(".gb-stamp .gb-paper, .gb-slot");
    if (!cell) return;
    const { width, height } = cell.getBoundingClientRect();
    if (!width || !height) return;
    mount.style.setProperty("--gb-step-x", `${width / Math.max(1, Math.round(width / 11))}px`);
    mount.style.setProperty("--gb-step-y", `${height / Math.max(1, Math.round(height / 11))}px`);
  }

  // ---------- The "Make a stamp" pop-up ----------
  let dialog = null;
  function buildDialog() {
    dialog = document.createElement("dialog");
    dialog.className = "gb-dialog";
    dialog.setAttribute("aria-labelledby", "gb-dialog-title");
    dialog.innerHTML = `
      <form class="gb-maker" method="dialog" novalidate>
        <button type="button" class="gb-close" aria-label="Close">×</button>
        <div class="gb-preview" aria-hidden="true"></div>
        <div class="gb-fields">
          <h2 id="gb-dialog-title">Make your stamp</h2>
          <fieldset class="gb-set">
            <legend>Pick a stamp</legend>
            <div class="gb-icons">${Object.entries(ICONS).map(([id, { label }], i) => `
              <label class="gb-icon"><input type="radio" name="icon" value="${id}"${i === 0 ? " checked" : ""}><span title="${label}">${iconSvg(id)}<span class="gb-sr">${label}</span></span></label>`).join("")}
            </div>
          </fieldset>
          <fieldset class="gb-set">
            <legend>Paper color</legend>
            <div class="gb-papers">${Object.entries(PAPERS).map(([id, { label, color }], i) => `
              <label class="gb-paper-opt"><input type="radio" name="paper" value="${id}"${i === 0 ? " checked" : ""}><span style="--c:${color}" title="${label}"><span class="gb-sr">${label}</span></span></label>`).join("")}
            </div>
          </fieldset>
          <div class="gb-row">
            <label class="gb-field"><span>Name <em>(optional)</em></span><input name="name" maxlength="${NAME_MAX}" autocomplete="nickname" placeholder="a visitor"></label>
            <label class="gb-field"><span>Where you're from <em>(optional)</em></span><input name="from" maxlength="${FROM_MAX}" autocomplete="off" placeholder="e.g. Brooklyn, NY"></label>
          </div>
          <p class="gb-error" role="alert" hidden></p>
          <div class="gb-actions">
            <button type="submit" class="gb-btn">Stamp it!</button>
            <button type="button" class="gb-link gb-cancel">Never mind</button>
          </div>
        </div>
      </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector("form"), preview = dialog.querySelector(".gb-preview"), err = dialog.querySelector(".gb-error");
    const values = () => {
      const f = new FormData(form);
      return { icon: f.get("icon"), paper: f.get("paper"), name: clean(f.get("name") || "", NAME_MAX), from: clean(f.get("from") || "", FROM_MAX) };
    };
    const renderPreview = () => {
      preview.innerHTML = stampHtml({ id: "preview", no: total + 1, ...values(), at: Date.now() }, { tag: "div", preview: true });
    };
    dialog.renderPreview = renderPreview;
    form.addEventListener("input", renderPreview);
    form.addEventListener("change", renderPreview);
    const close = () => dialog.close();
    dialog.querySelector(".gb-close").addEventListener("click", close);
    dialog.querySelector(".gb-cancel").addEventListener("click", close);
    // Click on the dimmed backdrop closes it too.
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (mine()) return close();
      const v = values();
      err.hidden = true;
      if (![v.name, v.from].every(isFriendly)) {
        err.textContent = ADD_ERRORS.not_friendly;
        err.hidden = false;
        return;
      }
      const submit = form.querySelector("[type=submit]");
      submit.disabled = true;
      try {
        const { entry, key } = await store.add(v);
        write(MINE, { id: entry.id, key });
        form.reset();
        close();
        justAdded = entry.id;
        await refresh();
        window.dispatchEvent(new CustomEvent("album:guestbook", { detail: 0 }));
        document.querySelector(".pa-root, .pa-gb-mount")?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        window.miamMascot?.say?.("You're in the guestbook! ✦");
      } catch (error) {
        err.textContent = ADD_ERRORS[error.message] || "Something went wrong. Please try again.";
        err.hidden = false;
      } finally {
        submit.disabled = false;
      }
    });
  }
  function openMaker() {
    if (mine()) return;
    if (!dialog) buildDialog();
    dialog.querySelector(".gb-error").hidden = true;
    dialog.renderPreview();
    dialog.showModal();
  }

  // ---------- Clicks on the guestbook pages ----------
  document.addEventListener("click", async (e) => {
    if (e.target.closest(".pa-gb-mount .gb-slot-invite")) { openMaker(); return; }
    const btn = e.target.closest(".pa-gb-mount .gb-remove");
    if (!btn) return;
    if (btn.dataset.confirm !== "1") { btn.dataset.confirm = "1"; btn.textContent = "Tap again to remove"; return; }
    const m = mine();
    btn.disabled = true;
    try {
      await store.remove(m.id, m.key);
    } catch {
      btn.disabled = false;
      delete btn.dataset.confirm;
      btn.textContent = "Couldn't remove it. Try again?";
      return;
    }
    try { localStorage.removeItem(MINE); } catch {}
    await refresh();
  });
  document.addEventListener("focusout", (e) => {
    const btn = e.target.closest?.(".pa-gb-mount .gb-remove");
    if (btn && btn.dataset.confirm) { delete btn.dataset.confirm; btn.textContent = "Remove my stamp"; }
  });

  // ---------- Keep the pages filled as the album mounts, adds pages, or switches phone/desktop ----------
  function check() {
    const mounts = document.querySelectorAll(".pa-gb-mount");
    if (!mounts.length) return;
    const layout = `${mounts.length}|${perPage()}`;
    if (layout !== lastLayout || [...mounts].some((el) => !el.firstElementChild)) render();
  }
  new MutationObserver(check).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", () => { check(); document.querySelectorAll(".pa-gb-mount").forEach(fitPerforation); });

  // If this browser's stamp was removed on the database side, let it stamp again.
  const m = mine();
  if (m) store.exists(m.id).then((ok) => { if (!ok) { try { localStorage.removeItem(MINE); } catch {} render(); } }).catch(() => {});
  refresh();
})();
