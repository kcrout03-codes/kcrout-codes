{
  const S = window.SITE || {};
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => /^(https?:|mailto:|#|\/|\.)/i.test(String(u || "")) ? u : "#";
  const $ = s => document.querySelector(s);

  // Name, year and socials wherever the page asks for them
  document.querySelectorAll("[data-name]").forEach(el => (el.textContent = S.name || ""));
  document.querySelectorAll("[data-year]").forEach(el => (el.textContent = new Date().getFullYear()));
  document.querySelectorAll("[data-socials]").forEach(el => {
    el.innerHTML = (S.socials || []).map(s => `<li><a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("");
  });

  // Abstract thumbnail art: four layouts, tinted by each card's colour
  const thumb = (color, i) => {
    const c = esc(color || "#2a4bff");
    const v = i % 4;
    const shapes = [
      `<circle cx="78%" cy="30%" r="70" fill="#fff" opacity=".22"/><rect x="8%" y="44%" width="46%" height="16" rx="8" fill="#fff" opacity=".85"/><rect x="8%" y="62%" width="30%" height="12" rx="6" fill="#fff" opacity=".5"/>`,
      `<rect x="10%" y="20%" width="36%" height="62%" rx="12" fill="#fff" opacity=".9"/><rect x="52%" y="20%" width="38%" height="28%" rx="12" fill="#fff" opacity=".45"/><rect x="52%" y="54%" width="38%" height="28%" rx="12" fill="#fff" opacity=".25"/>`,
      `<path d="M0 120 C 80 60, 160 160, 400 70 L400 200 L0 200Z" fill="#fff" opacity=".25"/><path d="M0 150 C 120 100, 220 180, 400 120 L400 200 L0 200Z" fill="#fff" opacity=".35"/><circle cx="20%" cy="30%" r="18" fill="#ffd84d"/>`,
      `<g fill="#fff">${Array.from({ length: 6 }, (_, k) => `<rect x="${8 + k * 15}%" y="${70 - (k * 37 % 50)}%" width="9%" height="${(k * 37 % 50) + 12}%" rx="5" opacity="${0.35 + k * 0.1}"/>`).join("")}</g>`
    ][v];
    return `<div class="thumb" style="background:${c}"><svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${shapes}</svg></div>`;
  };

  const projectCard = (p, i) => `
    <article class="card">
      ${thumb(p.color, i)}
      <div class="body">
        <div class="meta">${(p.tags || []).map(t => `<span class="chip">${esc(t)}</span>`).join("")}<span>${esc(p.year)}</span></div>
        <h3>${esc(p.title)}</h3>
        <p class="muted">${esc(p.summary)}</p>
        <a class="go" href="${esc(safeUrl(p.link))}" target="_blank" rel="noopener">${esc(p.linkLabel || "View project")} →</a>
      </div>
    </article>`;

  const templateCard = (t, i) => `
    <article class="card">
      ${thumb(t.color, i + 1)}
      <div class="body">
        <div class="meta"><span class="chip">${esc(t.format)}</span><span class="price">${esc(t.price)}</span></div>
        <h3>${esc(t.title)}</h3>
        <p class="muted">${esc(t.summary)}</p>
        <a class="go" href="${esc(safeUrl(t.link))}" target="_blank" rel="noopener">${/free/i.test(t.price) ? "Get it free" : "Get the template"} →</a>
      </div>
    </article>`;

  // A filterable, searchable grid. keyOf returns the filter categories for an item.
  const mountGrid = (root, items, render, keyOf) => {
    const grid = root.querySelector(".grid");
    const filters = root.querySelector(".filters");
    const search = root.querySelector(".search");
    const limit = +root.dataset.limit || 0;
    let active = "All";
    if (filters) {
      const cats = ["All", ...new Set(items.flatMap(keyOf))];
      filters.innerHTML = cats.map(c => `<button type="button" aria-pressed="${c === active}">${esc(c)}</button>`).join("");
      filters.addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b) return;
        active = b.textContent;
        filters.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
        draw();
      });
    }
    const draw = () => {
      const q = (search?.value || "").trim().toLowerCase();
      let list = items.filter(it => (active === "All" || keyOf(it).includes(active)) &&
        (!q || [it.title, it.summary, ...keyOf(it)].join(" ").toLowerCase().includes(q)));
      if (limit) list = list.slice(0, limit);
      grid.innerHTML = list.length ? list.map(render).join("") : `<div class="empty">Nothing matches that yet. Try another filter.</div>`;
    };
    search?.addEventListener("input", draw);
    draw();
  };

  const pRoot = $("#projects");
  if (pRoot) mountGrid(pRoot, window.PROJECTS || [], projectCard, p => p.tags || []);
  const tRoot = $("#templates");
  if (tRoot) mountGrid(tRoot, window.TEMPLATES || [], templateCard, t => [t.format]);

  // Contact page
  const form = $("#contact-form");
  if (form) {
    document.querySelectorAll("[data-email]").forEach(el => (el.textContent = S.email || ""));
    const copy = $("#copy-email");
    copy?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(S.email); copy.textContent = "Copied"; }
      catch { copy.textContent = "Select and copy"; }
      setTimeout(() => (copy.textContent = "Copy"), 2000);
    });

    // Remember an unsent draft in this browser
    const KEY = "contact-draft";
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "{}");
      for (const [k, v] of Object.entries(d)) if (form.elements[k]) form.elements[k].value = v;
    } catch {}
    form.addEventListener("input", () => {
      try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(new FormData(form)))); } catch {}
    });

    const status = $("#form-status");
    const say = (msg, cls) => { status.textContent = msg; status.className = "status " + (cls || ""); };
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (form.elements._gotcha?.value) return; // spam trap
      const data = Object.fromEntries(new FormData(form));
      delete data._gotcha;
      if (S.formEndpoint) {
        say("Sending…");
        try {
          const r = await fetch(S.formEndpoint, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error();
          say("Thanks! Your message is on its way. I'll get back to you soon.", "ok");
          form.reset();
          try { localStorage.removeItem(KEY); } catch {}
        } catch {
          say(`Sorry, that didn't send. Please email me directly at ${S.email}.`, "err");
        }
      } else {
        const body = `Hi ${S.name},\n\n${data.message}\n\n${data.name}\n${data.email}`;
        location.href = `mailto:${S.email}?subject=${encodeURIComponent(`[${data.topic}] Message from ${data.name}`)}&body=${encodeURIComponent(body)}`;
        say(`Your email app should open with the message ready to send. If it doesn't, email me at ${S.email}.`);
      }
    });
  }
}
