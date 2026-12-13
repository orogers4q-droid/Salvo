// Live story list for the static landing pages (/military-sci-fi/, /read-fantasy-online/).
// The page text is plain HTML so search engines and AI search can read it; this only adds the current stories.
// Usage: <div id="shelf" data-tags="Military sci-fi,Space marines" data-classics="1"></div>
(function () {
  const el = document.getElementById("shelf");
  const cfg = window.SALVO_CONFIG || {};
  if (!el || !cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
  const want = (el.dataset.tags || "").split(",").map((t) => t.trim()).filter(Boolean);
  const showClassics = el.dataset.classics === "1";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = (path) => fetch(cfg.supabaseUrl + "/rest/v1/" + path, { headers: { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + cfg.supabaseAnonKey } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))));
  const cols = "id,title,blurb,tags,updated_at,profiles!stories_author_id_fkey(pen_name),chapters(count)";
  const card = (st) => `<a class="item" href="/#story-${esc(st.id)}"><div class="cover" style="background:var(--olive);border-radius:4px;aspect-ratio:3/4"></div><div><h3>${esc(st.title)}</h3><div class="meta">${esc(st.author)} · ${st.n} ch${st.classic ? ' · <span class="pill classic">Classic</span>' : ""}</div><p class="tight">${esc(st.blurb)}</p><div class="tags">${(st.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div></div></a>`;
  Promise.all([
    get("stories?select=" + encodeURIComponent(cols) + "&order=updated_at.desc&limit=100"),
    get("site_settings?select=value&key=eq.classics").catch(() => []),
  ]).then(([rows, set]) => {
    let classics = {};
    try { classics = JSON.parse((set[0] || {}).value || "{}") || {}; } catch (e) {}
    const list = rows.map((r) => ({ id: r.id, title: r.title, blurb: r.blurb, tags: r.tags || [], author: classics[r.id] || r.profiles?.pen_name || "Unknown", classic: !!classics[r.id], n: r.chapters?.[0]?.count || 0 }))
      .filter((s) => s.n > 0)
      .filter((s) => (s.classic ? showClassics : !want.length || s.tags.some((t) => want.includes(t))));
    list.sort((a, b) => a.classic - b.classic);
    el.innerHTML = list.length ? `<div class="list">${list.map(card).join("")}</div>` : `<p class="shelfnote">New serials are going up now. <a href="/#home">Browse everything on Salvo</a>.</p>`;
  }).catch(() => { el.innerHTML = `<p class="shelfnote"><a href="/#home">Browse the stories on Salvo</a>.</p>`; });
})();
