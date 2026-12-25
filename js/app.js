// Salvo front end: hash routes (#home, #story-ID, #read-ID-N, #library, #write, #import, #import-ID, #contest, #signin, #adfree, #privacy, #terms, #mybooks, #search=WORDS, #tag=TAG, #author-ID).
(function () {
  // --- Short-fiction contest. Edit the dates and prizes here; the contest page and banner follow. ---
  const CONTEST = {
    name: "Salvo Winter Short Fiction Contest",
    opens: "2026-12-05", closes: "2027-01-31", results: "2027-02-14", // YYYY-MM-DD
    maxWords: 7500,
    prizes: ["$100", "$50", "$25"],
  };
  const CONTEST_TAG = window.SALVO_CONTEST_TAG || "Contest entry";
  const AI_TAG = window.SALVO_AI_TAG || "AI-assisted";
  const ADULT_TAG = "Adult content";
  const dayStr = (d) => new Date(d + "T12:00:00").toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  const contestState = () => { const now = Date.now(); if (now < +new Date(CONTEST.opens + "T00:00:00")) return "soon"; if (now <= +new Date(CONTEST.closes + "T23:59:59")) return "open"; return "closed"; };

  // Public-domain classics: the owner marks a story as a classic with the original author's name.
  // Classics get their own shelf and stay out of the member lists, so new authors are never buried.
  async function withClassics(list) {
    const map = DB.classics ? await DB.classics().catch(() => ({})) : {};
    list.forEach((st) => { if (st && map[st.id]) { st.classic = map[st.id]; st.author = map[st.id]; } });
    return map;
  }

  const TAGS = ["Military sci-fi", "Dark fantasy", "Space marines", "Naval", "Mech", "Drop troops", "LitRPG", "Fantasy war", "Alt history", "Hard sci-fi"];
  const PALS = [["#1d2a44", "#e4572e", "#9aa7b8"], ["#3a2a1c", "#d9a441", "#c9b79a"], ["#0f2b2e", "#5fb3a1", "#a8c3bd"], ["#2b2240", "#e46f9a", "#b7a8d1"], ["#33361e", "#c8d35a", "#c2c4a0"]];
  const DB = window.DB;
  const $ = (id) => document.getElementById(id);
  const app = $("app");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ago = (m) => (m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago");
  const k = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(n));
  const H1 = (t) => `<h1 class="page">${esc(t)}</h1>`;
  let listMode = "latest", inboxView = "open", lastPage = "", lastNote = "", size = 18, me = null, follows = [], token = 0, toastT = null;
  try { size = +localStorage.getItem("salvo.size") || 18; } catch (e) {}

  const toast = (t) => { const e = $("toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("show"), Math.max(2400, t.length * 60)); };
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 7; };

  function cover(st) {
    if (st.coverUrl) return `<img class="cover" src="${esc(st.coverUrl)}" alt="Cover of ${esc(st.title)}" loading="lazy" decoding="async">`;
    const p = PALS[hash(st.id) % PALS.length];
    let s = hash(st.id + st.title);
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    let stars = "";
    for (let i = 0; i < 34; i++) stars += `<circle cx="${(r() * 300).toFixed(1)}" cy="${(r() * 230).toFixed(1)}" r="${(r() * 1.4 + 0.3).toFixed(2)}" fill="#fff" opacity="${(r() * 0.6 + 0.3).toFixed(2)}"/>`;
    let ships = "";
    const n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const x = 40 + r() * 220, y = 50 + r() * 150, sc = 0.5 + r() * 0.9;
      ships += `<use href="#sh${st.id}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${sc.toFixed(2)}) rotate(${(20 + r() * 14).toFixed(0)})"/><line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 30 * sc).toFixed(0)}" y2="${(y - 55 * sc).toFixed(0)}" stroke="${p[1]}" stroke-width="${(2 * sc).toFixed(1)}" opacity=".55"/>`;
    }
    const g = "g" + st.id;
    return `<svg class="cover" viewBox="0 0 300 400" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Cover art for ${esc(st.title)}"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[2]}"/></linearGradient><radialGradient id="${g}p" cx=".35" cy=".2" r=".9"><stop offset="0" stop-color="${p[2]}"/><stop offset="1" stop-color="${p[0]}"/></radialGradient><path id="sh${st.id}" d="M0-14 L6 6 L0 3 L-6 6Z" fill="${p[1]}" stroke="#000" stroke-opacity=".35"/></defs><rect width="300" height="400" fill="url(#${g})"/>${stars}<circle cx="150" cy="560" r="290" fill="url(#${g}p)"/><path d="M-140 560a290 290 0 0 1 580 0" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><path d="M0 340 L60 318 L110 332 L170 305 L230 326 L300 312 L300 400 L0 400Z" fill="#000" opacity=".35"/>${ships}<rect y="372" width="300" height="28" fill="#000" opacity=".25"/><text x="14" y="391" fill="#fff" font-family="Barlow,sans-serif" font-size="13" font-weight="700">${esc((st.tags[0] || "Serial").toUpperCase())}</text></svg>`;
  }
  const TAG_LOOK = { [AI_TAG]: [" ai", "The author used an AI tool to write or rewrite part of this story"], [ADULT_TAG]: [" adult", "This story contains sexual content between adults"] };
  const tagHtml = (st) => `<div class="tags">${st.tags.map((t) => { const l = TAG_LOOK[t]; return `<span class="tag${l ? l[0] : ""}"${l ? ` title="${l[1]}"` : ""}>${esc(t)}</span>`; }).join("")}</div>`;
  const tagLink = (t) => "#tag=" + encodeURIComponent(t);
  // Same tags, as links to every story with that tag (cards are links already, so only the story page uses this).
  const tagLinks = (st) => tagHtml(st).replace(/<span class="tag/g, '<a class="tag').replace(/<\/span>/g, "</a>").replace(/<a class="tag/g, ((i) => () => `<a href="${esc(tagLink(st.tags[i++]))}" class="tag`)(0));
  const item = (st) => `<a class="item" href="#story-${st.id}">${cover(st)}<div><h3>${esc(st.title)}</h3><div class="meta">${esc(st.author)} · ${st.chapterCount} ch · updated ${ago(st.ago)}${st.rating != null && st.ratingCount ? " · ★ " + (+st.rating).toFixed(1) : ""}</div>${tagHtml(st)}</div></a>`;
  const ad = () => `<div class="ad"><strong>Advertisement</strong>Ad space · <a href="#adfree">Remove ads</a></div>`;
  const signInFirst = (what) => `<section class="band"><div class="wrap signin">${H1("Sign in to " + what)}<p>It's free. We'll email you a link, no password needed.</p><a class="btn" href="#signin">Sign in</a></div></section>`;

  const INTRO = `<section class="intro band"><div class="wrap"><div><h1 class="introh">Military sci-fi and fantasy serials, free to read online</h1><p><b>Salvo is a home for serialized military fantasy and sci-fi novels.</b> Space marines, naval fleets, mechs, sieges and wars of magic, posted chapter by chapter. Read free, follow the stories you like, or publish your own.</p></div><div class="row"><a class="btn small" href="/military-sci-fi/">Military sci-fi shelf</a><a class="btn small" href="#write">Start writing</a><a class="btn small" href="/royal-road-alternative/">Coming from Royal Road?</a></div></div></section>`;
  const storyWords = (st) => (st.chapters || []).reduce((a, c) => a + (c.words || 0), 0);
  const contestBanner = () => contestState() === "closed" ? "" : `<section class="band contestbar"><div class="wrap"><p><b>${esc(CONTEST.name)}:</b> military sci-fi and fantasy short stories up to ${CONTEST.maxWords.toLocaleString()} words. Prizes ${CONTEST.prizes.join(", ")}, plus the home-page spotlight. ${contestState() === "open" ? "Entries close " + dayStr(CONTEST.closes) + "." : "Opens " + dayStr(CONTEST.opens) + "."}</p><a class="btn small" href="#contest">Contest rules</a></div></section>`;
  const classicCard = (st) => `<a class="item" href="#story-${st.id}">${cover(st)}<div><h3>${esc(st.title)}</h3><div class="meta">${esc(st.author)} · ${st.chapterCount} ch · <span class="pill classic">Classic</span></div>${tagHtml(st)}</div></a>`;
  const stars = (r, n) => (r == null ? "" : `<span class="stars" aria-label="Rated ${(+r).toFixed(1)} out of 5">★ ${(+r).toFixed(1)}${n != null ? ` <span class="meta">(${k(n)})</span>` : ""}</span>`);
  // Readers see a follower count only once it reaches this; the author and the owner always see it.
  const MIN_FOLLOWERS = 50;
  const followerCount = (s) => (s.followers >= MIN_FOLLOWERS || s.mine || (me && me.admin) ? k(s.followers) + (s.followers === 1 ? " follower · " : " followers · ") : "");
  // Top rated: a story needs 3 ratings to rank above those with fewer. Then the average is pulled towards 3.5 as if five more
  // readers had given that, so many good ratings beat a few perfect ones. The stars shown are still the real average.
  const fair = (s) => ((s.rating || 0) * s.ratingCount + 3.5 * 5) / (s.ratingCount + 5);
  const LISTS = [
    ["latest", "Latest updates", (a, b) => b.lastAt - a.lastAt],
    ["rated", "Top rated", (a, b) => (b.ratingCount >= 3) - (a.ratingCount >= 3) || fair(b) - fair(a) || b.ratingCount - a.ratingCount],
    ["trending", "Trending", (a, b) => b.trend - a.trend || b.followers - a.followers],
    ["newest", "Newest stories", (a, b) => b.createdAt - a.createdAt],
  ];

  async function home() {
    const disc = DB.discover ? await DB.discover().catch(() => null) : null;
    // A story is listed only once a reader can open at least one chapter. DB.discover already does this; the filter covers the fallback.
    const everything = (disc || (await DB.listStories())).filter((s) => s.chapterCount > 0);
    await withClassics(everything);
    const classics = everything.filter((s) => s.classic);
    const stories = everything.filter((s) => !s.classic);
    if (!stories.length && !classics.length) return INTRO + contestBanner() + `<section class="hero band"><div class="wrap"><div><div class="kicker">Opening soon</div><h2 class="heroh">Military sci-fi and fantasy, one chapter at a time</h2><p>Be one of the first authors on Salvo.</p><a class="btn" href="#write">Post the first story</a></div></div></section>`;
    const pool = stories.length ? stories : classics;
    const fid = DB.featuredId ? await DB.featuredId().catch(() => null) : null;
    // Top spot: the owner's pick if readers can open it, otherwise the top trending story. Adult content only leads if picked.
    const picked = everything.find((s) => s.id === fid);
    const safe = pool.filter((s) => !s.tags.includes(ADULT_TAG));
    const f = picked || [...(safe.length ? safe : classics.length ? classics : pool)].sort((a, b) => (b.trend || 0) - (a.trend || 0) || b.followers - a.followers)[0];
    const adminLine = !(me && me.admin && DB.setFeatured) ? "" : `<p class="meta hero-meta mt">Only you see this: ${picked ? "you picked this story." : (fid ? "your pick isn't public right now, so " : "") + "Salvo chose this one, the top trending story. To pick one yourself, open it and press Feature on home page."}</p>${fid ? '<button class="btn ghost small2" id="unfeature">Let Salvo choose</button>' : ""}`;
    const lists = disc ? LISTS.filter(([key]) => key !== "rated" || stories.some((s) => s.ratingCount)) : [LISTS[0]];
    const cur = lists.find(([key]) => key === listMode) || lists[0];
    let list = [...stories];
    if (disc) { if (cur[0] === "rated") list = list.filter((s) => s.ratingCount); list = list.sort(cur[2]); }
    const top = [...stories].sort((a, b) => b.followers - a.followers).slice(0, 5);
    let cont = "";
    if (me && DB.myProgress) {
      const prog = await DB.myProgress().catch(() => ({}));
      const rows = Object.entries(prog).map(([id, p]) => ({ s: stories.find((x) => x.id === id), ...p })).filter((r) => r.s).sort((a, b) => b.at - a.at).slice(0, 3);
      if (rows.length) cont = `<div class="panel"><h2>Continue reading</h2>${rows.map((r) => { const nx = Math.min(r.n + 1, r.s.chapterCount || r.n); return `<a class="rank" href="#read-${r.s.id}-${nx}"><span></span><span>${esc(r.s.title)}</span><span class="meta num">Ch ${nx}</span></a>`; }).join("")}</div>`;
    }
    const shelf = classics.length ? `<section class="band classics"><div class="wrap"><h2>Salvo Classics</h2><p class="meta">Golden-age military science fiction, now in the public domain, serialized here a chapter at a time.</p><div class="list">${classics.map(classicCard).join("")}</div></div></section>` : "";
    return INTRO + contestBanner() + `<section class="hero band"><div class="wrap"><div><div class="kicker">${f.classic ? "Featured classic" : "Featured serial"}</div><h2 class="heroh">${esc(f.title)}</h2><p>${esc(f.blurb)}</p><div class="meta hero-meta">${esc(f.author)} · ${followerCount(f)}${plural(f.chapterCount, "chapter", "chapters")}${f.rating != null ? " · ★ " + (+f.rating).toFixed(1) : ""}</div><div class="row"><a class="btn" href="#read-${f.id}-1">Start reading</a><a class="btn ghost" href="#story-${f.id}">Chapters</a></div>${adminLine}</div>${cover(f)}</div></section>
    <section class="band"><div class="wrap">
    ${lists.length > 1 ? `<div class="tabs" role="tablist" aria-label="Story lists">${lists.map(([key, label]) => `<button role="tab" aria-selected="${key === cur[0]}" class="tab ${key === cur[0] ? "on" : ""}" data-list="${key}">${label}</button>`).join("")}</div>` : ""}
    ${tagChips("")}
    <div class="cols"><div><h2>${cur[1]}</h2><div class="list">${list.map(item).join("") || `<p class="note">${cur[0] === "rated" ? "No rated stories yet." : `No stories here yet. <a href="#write">Be the first to post one.</a>`}</p>`}</div>${stories.some((s) => s.sample) ? '<p class="note">Sample stories written to show the layout.</p>' : ""}</div>
    <aside class="side">${cont}${me && me.admin ? `<div class="panel"><h2>Most followed</h2><p class="meta">Only you see this.</p>${top.map((s, i) => `<a class="rank" href="#story-${s.id}"><b>${i + 1}</b><span>${esc(s.title)}</span><span class="meta num">${k(s.followers)}</span></a>`).join("")}</div>` : ""}${ad()}<div class="panel"><h2>Write for Salvo</h2><p class="tight">Post your military sci-fi or fantasy serial, chapter by chapter.</p><a class="btn" href="#write">Start a story</a></div>${contestState() !== "closed" ? `<div class="panel"><h2>Short fiction contest</h2><p class="tight">Up to ${CONTEST.maxWords.toLocaleString()} words. Prizes ${CONTEST.prizes.join(", ")}.</p><a class="btn ghost" href="#contest">See the rules</a></div>` : ""}</aside></div></div></section>` + shelf;
  }

  // ---- Search, tags and authors. The address holds the search (#search=, #tag=, #author-), so results can be shared and Back works. ----
  const tagChips = (cur) => `<nav class="chips" aria-label="Filter by tag"><a class="chip ${cur ? "" : "on"}" href="#home">All</a>${[...TAGS, ...(cur && !TAGS.includes(cur) ? [cur] : [])].map((t) => `<a class="chip ${cur === t ? "on" : ""}" ${cur === t ? 'aria-current="page"' : ""} href="${esc(tagLink(t))}">${esc(t)}</a>`).join("")}</nav>`;
  const result = (st) => `<a class="item" href="#story-${st.id}">${cover(st)}<div><h3>${esc(st.title)}</h3><div class="meta">${esc(st.author)} · ${st.chapterCount} ch${st.rating != null && st.ratingCount ? " · ★ " + (+st.rating).toFixed(1) : ""}${st.classic ? ' · <span class="pill classic">Classic</span>' : ""}</div><p class="tight">${esc(st.blurb)}</p>${tagHtml(st)}</div></a>`;
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

  async function searchPage(q) {
    q = q.replace(/\s+/g, " ").trim().slice(0, 80);
    if (!q) return `<section class="band"><div class="wrap">${H1("Search")}<p>Type part of a story's title or an author's name in the search box above.</p></div></section>`;
    const has = (t) => t.toLowerCase().includes(q.toLowerCase());
    // Classics are posted by the owner but credited to their original author, so that's the name to match.
    const credits = DB.classics ? await DB.classics().catch(() => ({})) : {};
    const all = await DB.catalog({ q, ids: Object.keys(credits).filter((id) => has(credits[id])) });
    await withClassics(all);
    const list = all.filter((s) => has(s.title) || has(s.author));
    const authors = new Map();
    list.filter((s) => !s.classic && has(s.author)).forEach((s) => { const a = authors.get(s.authorId) || { id: s.authorId, name: s.author, n: 0 }; a.n++; authors.set(s.authorId, a); });
    if (!list.length) return `<section class="band"><div class="wrap">${H1("Search")}<p>Nothing found for <b>${esc(q)}</b>. Try fewer letters, or <a href="#home">browse all stories</a>.</p></div></section>`;
    return `<section class="band"><div class="wrap">${H1("Search")}<p class="meta">Results for <b>${esc(q)}</b></p>
    ${authors.size ? `<h2>Authors</h2><div class="narrow authors">${[...authors.values()].map((a) => `<a class="chap" href="#author-${esc(a.id)}"><span>${esc(a.name)}</span><span class="meta num">${plural(a.n, "story", "stories")}</span></a>`).join("")}</div>` : ""}
    <h2 class="mt">Stories</h2><div class="list">${list.map(result).join("")}</div></div></section>`;
  }

  async function tagPage(tag) {
    let list = await DB.catalog({ tag });
    await withClassics(list);
    const lists = LISTS.filter(([key]) => list.some((s) => s.createdAt) ? key !== "rated" || list.some((s) => s.ratingCount) : key === LISTS[0][0]);
    const cur = lists.find(([key]) => key === listMode) || lists[0];
    if (lists.length > 1) { if (cur[0] === "rated") list = list.filter((s) => s.ratingCount); list.sort(cur[2]); }
    return `<section class="band"><div class="wrap">${H1(tag)}
    ${lists.length > 1 ? `<div class="tabs" role="tablist" aria-label="Story lists">${lists.map(([key, label]) => `<button role="tab" aria-selected="${key === cur[0]}" class="tab ${key === cur[0] ? "on" : ""}" data-list="${key}">${label}</button>`).join("")}</div>` : ""}
    ${tagChips(tag)}<div class="list">${list.map(result).join("") || `<p class="note">No stories with this tag yet. <a href="#home">Browse all stories</a>.</p>`}</div></div></section>`;
  }

  async function authorPage(id) {
    const list = await DB.catalog({ author: id });
    await withClassics(list);
    const own = list.filter((s) => !s.classic);
    if (!own.length) return `<section class="band"><div class="wrap">${H1("Author")}<p>This author has no stories to read right now. <a href="#home">Browse all stories</a>.</p></div></section>`;
    return `<section class="band"><div class="wrap">${H1(own[0].author)}<p class="meta">${plural(own.length, "story", "stories")} on Salvo</p><div class="list">${own.map(result).join("")}</div></div></section>`;
  }

  const starPicker = (mine) => `<div class="picker" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${mine === n}" aria-label="${n} star${n > 1 ? "s" : ""}" class="star ${n <= mine ? "on" : ""}" data-rate="${n}">★</button>`).join("")}${mine ? `<button type="button" class="linkbtn" data-rate="0">Clear</button>` : ""}</div>`;
  const fmtWhen = (iso) => new Date(iso).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  async function story(id) {
    const st = await DB.getStory(id);
    if (!st) return notFound();
    await withClassics([st]);
    const x = DB.storyExtras ? await DB.storyExtras(id, st.mine).catch(() => null) : null;
    const isFeat = me && me.admin && DB.featuredId ? (await DB.featuredId().catch(() => null)) === id : false;
    const fol = follows.includes(id);
    let last = 0; try { last = +localStorage.getItem("salvo.read." + id) || 0; } catch (e) {}
    const sched = (x && x.scheduled) || {};
    const pub = st.chapters.filter((c) => !sched[c.n]);
    const next = Math.min(last + 1, pub.length) || 1;
    const ratingLine = x && x.on ? (x.ratingCount ? ` · ${stars(x.rating, x.ratingCount)}` : " · not rated yet") : "";
    const support = x && x.supportUrl ? `<a class="btn support" href="${esc(x.supportUrl)}" target="_blank" rel="noopener nofollow">Support the author</a>` : "";
    const rateBox = x && x.on && !st.mine ? (me ? `<div class="ratebox"><span class="meta">Your rating</span>${starPicker(x.myStars)}</div>` : `<p class="meta"><a href="#signin">Sign in</a> to rate this story.</p>`) : "";
    const supportForm = x && x.on && st.mine ? `<details class="panel mt"><summary><b>Support link</b> <span class="meta">${x.supportUrl ? "set" : "optional"}</span></summary><form id="supform" class="mt"><label>Patreon, Ko-fi, Buy Me a Coffee, PayPal.me, GitHub Sponsors or SubscribeStar<input id="supurl" type="url" inputmode="url" maxlength="290" placeholder="https://ko-fi.com/yourname" value="${esc(x.supportUrl)}" data-id="${st.id}"></label><p class="note">Shows a "Support the author" button on your story. Salvo takes no cut.</p><button class="btn" type="submit">Save link</button></form></details>` : "";
    let reviews = "";
    if (x && x.on) {
      const mineR = x.myReview;
      const form = me && !st.mine ? `<details class="panel" ${mineR ? "" : ""}><summary><b>${mineR ? "Edit your review" : "Write a review"}</b></summary><form id="revform" class="mt" data-id="${st.id}"><label>Title <span class="meta">(optional)</span><input id="revtitle" maxlength="120" value="${esc(mineR ? mineR.title : "")}"></label><label>Review<textarea id="revbody" required minlength="20" maxlength="10000">${esc(mineR ? mineR.body : "")}</textarea></label><p class="note">At least 20 characters. Your star rating shows with your review.</p><div class="row"><button class="btn" type="submit">${mineR ? "Update review" : "Post review"}</button>${mineR ? `<button class="btn ghost" type="button" id="revdel">Delete</button>` : ""}</div></form></details>` : !me ? `<p class="meta"><a href="#signin">Sign in</a> to write a review.</p>` : "";
      reviews = `<h2 class="mt">Reviews (${x.reviews.length})</h2>${form}${x.reviews.map((r) => `<article class="review"><div class="meta"><b>${esc(r.name)}</b>${r.stars ? " · " + "★".repeat(r.stars) + "☆".repeat(5 - r.stars) : ""} · ${esc(new Date(r.at).toLocaleDateString())}${r.edited ? " · edited" : ""}</div>${r.title ? `<h3>${esc(r.title)}</h3>` : ""}<p>${esc(r.body).replace(/\n/g, "<br>")}</p></article>`).join("") || '<p class="note">No reviews yet.</p>'}`;
    }
    return `<section class="band"><div class="wrap sgrid">${cover(st)}<div><h1 class="page">${esc(st.title)}</h1>${st.mine && !pub.length ? `<p>${NOTYET}</p>${notYetNote(Object.values(sched))}` : ""}<div class="meta">by ${st.authorId && !st.classic ? `<a href="#author-${esc(st.authorId)}">${esc(st.author)}</a>` : esc(st.author)} · ${followerCount(st)}${storyWords(st).toLocaleString()} words · updated ${ago(st.ago)}${ratingLine}</div>${st.classic ? `<p class="note classicnote"><span class="pill classic">Classic</span> A public-domain work by ${esc(st.classic)}, posted by Salvo for new readers to enjoy.</p>` : ""}${tagLinks(st)}<p class="blurb">${esc(st.blurb)}</p>
    ${rateBox}
    <div class="row gap">${pub.length ? `<a class="btn" href="#read-${st.id}-${next}">${last ? "Continue, chapter " + next : "Read chapter 1"}</a>` : ""}<button class="btn ghost" id="follow">${fol ? "Following" : "Follow"}</button>${support}${me && me.admin && DB.setFeatured ? (isFeat ? `<span class="pill feat">Featured on home page</span><button class="btn ghost" id="unfeature">Let Salvo choose</button>` : `<button class="btn ghost" id="feature" data-id="${st.id}">Feature on home page</button>`) : ""}${me && me.admin && DB.setClassic ? (st.classic ? `<button class="btn ghost" id="unclassic" data-id="${st.id}">Remove from Classics</button>` : `<button class="btn ghost" id="mkclassic" data-id="${st.id}">Mark as classic</button>`) : ""}${st.mine && !st.classic && st.chapters.length && DB.setContestEntry && contestState() === "open" ? (st.tags.includes(CONTEST_TAG) ? `<button class="btn ghost" id="contestout" data-id="${st.id}">Withdraw from contest</button>` : st.tags.includes(AI_TAG) ? `<button class="btn ghost" disabled title="AI-assisted stories can't be entered in the contest">Not eligible for the contest (AI-assisted)</button>` : storyWords(st) > CONTEST.maxWords ? `<button class="btn ghost" disabled title="The contest limit is ${CONTEST.maxWords.toLocaleString()} words">Too long for the contest</button>` : `<button class="btn ghost" id="contestin" data-id="${st.id}">Enter the contest</button>`) : ""}${st.mine && !st.classic && DB.setTag ? `<button class="btn ghost" id="aitoggle" data-id="${st.id}" data-on="${st.tags.includes(AI_TAG) ? "1" : ""}">${st.tags.includes(AI_TAG) ? "Remove AI-assisted label" : "Mark as AI-assisted"}</button>` : ""}${st.mine && !st.classic && DB.setTag ? `<button class="btn ghost" id="adulttoggle" data-id="${st.id}" data-on="${st.tags.includes(ADULT_TAG) ? "1" : ""}">${st.tags.includes(ADULT_TAG) ? "Remove Adult content label" : "Mark as Adult content"}</button>` : ""}${st.mine && DB.deleteStory ? `<button class="btn ghost danger" id="delstory" data-id="${st.id}">Delete story</button>` : ""}${st.mine ? `<a class="btn ghost" href="#write">Post a chapter</a><a class="btn ghost" href="#import-${st.id}">Import chapters</a><label class="btn ghost filebtn">${st.coverUrl ? "Change cover" : "Add a cover"}<input type="file" id="coverfile" accept="image/*" data-id="${st.id}"></label>` : `<button class="btn ghost" data-report="story" data-id="${st.id}">Report</button>`}</div>
    ${st.mine && st.chapters.some((c) => c.views != null) ? `<p class="meta">Views are visible to you only. Total: ${k(st.chapters.reduce((a, c) => a + (c.views || 0), 0))} · <a href="#mybooks">All your books</a></p>` : ""}
    ${supportForm}
    <h2>Chapters</h2>${st.chapters.map((c) => `<a class="chap ${sched[c.n] ? "sched" : ""}" href="#read-${st.id}-${c.n}"><span>${c.n}. ${esc(c.title)}${sched[c.n] ? ` <span class="pill">Scheduled · ${esc(fmtWhen(sched[c.n]))}</span>` : c.n <= last ? ' <span class="meta">· read</span>' : ""}</span><span class="meta num">${c.views != null && !sched[c.n] ? k(c.views) + " views · " : ""}${Math.max(1, Math.round(c.words / 230))} min</span></a>`).join("") || '<p class="note">No chapters yet.</p>'}
    ${reviews}<p class="meta mt">Reading or writing on Royal Road too? <a href="/royal-road-alternative/">See how Salvo compares</a>.</p><div class="mt">${ad()}</div></div></div></section>`;
  }

  async function updates() {
    if (!me) return signInFirst("see updates");
    const list = DB.updates ? await DB.updates() : [];
    const html = `<section class="band"><div class="wrap narrow">${H1("Updates")}<p class="meta">New chapters in the stories you follow.</p>${list.map((u) => `<a class="chap ${u.isNew ? "newup" : ""}" href="#read-${u.storyId}-${u.n}"><span>${u.isNew ? '<span class="pill new">New</span> ' : ""}<b>${esc(u.story)}</b> · ${u.n}. ${esc(u.title)}</span><span class="meta num">${ago(Math.max(0, Math.round((Date.now() - new Date(u.at)) / 60000)))}</span></a>`).join("") || `<p class="note">Nothing yet. Follow stories and their new chapters will show up here.</p>`}</div></section>`;
    if (DB.markUpdatesSeen && list.some((u) => u.isNew)) DB.markUpdatesSeen().then(() => { $("navupd").textContent = "Updates"; }).catch(() => {});
    return html;
  }

  async function read(id, n) {
    const [st, c] = await Promise.all([DB.getStory(id), DB.getChapter(id, n)]);
    if (!st || !c) return notFound();
    await withClassics([st]);
    try { localStorage.setItem("salvo.read." + id, Math.max(n, +localStorage.getItem("salvo.read." + id) || 0)); } catch (e) {}
    const cm = await DB.comments(c.id);
    if (me && !st.mine && DB.saveProgress) DB.saveProgress(st.id, n).catch(() => {});
    if (!st.mine) { let seen = false; try { seen = !!localStorage.getItem("salvo.viewed." + c.id); localStorage.setItem("salvo.viewed." + c.id, "1"); } catch (e) {} if (!seen) DB.recordView(c.id).catch(() => {}); }
    const paras = c.body.split(/\n\s*\n+/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`);
    const mid = Math.ceil(paras.length / 2);
    return `<section class="band"><article class="reader" data-ch="${esc(c.id)}"><a class="meta" href="#story-${st.id}">${esc(st.title)} · ${esc(st.author)}</a><h1>${n}. ${esc(c.title)}</h1>
    <div class="tools"><button class="btn ghost" id="smaller" aria-label="Smaller text">A−</button><button class="btn ghost" id="bigger" aria-label="Bigger text">A+</button><span class="meta">Text size ${size}px</span></div>
    <div class="prose" style="font-size:${size}px">${paras.slice(0, mid).join("")}<div class="inad">${ad()}</div>${paras.slice(mid).join("")}</div>
    ${c.note ? `<aside class="anote"><h2>Author's note</h2>${c.note.split(/\n\s*\n+/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}<p class="meta">${esc(st.author)}</p></aside>` : ""}
    <div class="pager">${n > 1 ? `<a class="btn ghost" href="#read-${st.id}-${n - 1}">Previous</a>` : "<span></span>"}${n < c.count ? `<a class="btn" href="#read-${st.id}-${n + 1}">Next chapter</a>` : `<a class="btn ghost" href="#story-${st.id}">You're caught up</a>`}</div>
    <h2>Comments (${cm.length})</h2>${me ? `<form id="cform"><label for="ctext">Add a comment</label><textarea id="ctext" class="short" required maxlength="5000"></textarea><div class="row gap"><button class="btn" type="submit">Post comment</button><button class="btn ghost" type="button" data-report="chapter" data-id="${esc(c.id)}">Report chapter</button></div></form>` : `<p><a href="#signin">Sign in</a> to comment.</p>`}
    ${cm.map((x) => `<div class="cmt"><b>${esc(x.name)}</b> <span class="meta">${esc(new Date(x.at).toLocaleDateString())}</span><div>${esc(x.body)}</div>${x.id && !x.mine ? `<button class="linkbtn" type="button" data-report="comment" data-id="${esc(x.id)}">Report</button>` : ""}</div>`).join("") || '<p class="note">No comments yet.</p>'}</article></section>`;
  }

  async function library() {
    if (!me) return signInFirst("keep a library");
    const all = await DB.listStories();
    const f = all.filter((s) => follows.includes(s.id));
    const prog = DB.myProgress ? await DB.myProgress().catch(() => ({})) : {};
    const row = (s) => { const p = prog[s.id]; if (!p) return item(s); const nx = Math.min(p.n + 1, s.chapterCount || p.n);
      return `<div class="libitem">${item(s)}<a class="btn small2 cont" href="#read-${s.id}-${nx}">${p.n >= s.chapterCount ? "Caught up · reread ch " + nx : "Continue · ch " + nx}</a></div>`; };
    return `<section class="band"><div class="wrap">${H1("Your library")}<div class="list narrow">${f.map(row).join("") || '<p class="note">You are not following any stories yet. Tap Follow on a story to keep it here.</p>'}</div></div></section>`;
  }

  // For the author's own pages: a story readers can't find yet, because no chapter is out.
  const NOTYET = ' <span class="pill">Not public yet</span>';
  const notYetNote = (whens) => `<p class="note">Only you can see this in your lists. Readers will find it ${whens.length ? "when its first chapter goes live, " + esc(fmtWhen(whens.sort((a, b) => new Date(a) - new Date(b))[0])) : "once its first chapter is published"}.</p>`;

  // My books: every story the signed-in author owns, with its numbers in one place. Only the author sees this.
  async function mybooks() {
    if (!me) return signInFirst("see your books");
    const list = await DB.myBooks();
    await withClassics(list);
    const num = (n) => (+n || 0).toLocaleString(), sum = (st, f) => st.chapters.reduce((a, c) => a + c[f], 0);
    const cell = (n, l) => `<div><dt>${l}</dt><dd class="num">${n}</dd></div>`;
    const waiting = (st) => !st.hidden && !st.chapters.some((c) => !c.when && !c.hidden);
    const book = (st) => `<article class="panel book ${waiting(st) ? "waiting" : ""}"><a class="bookcover" href="#story-${st.id}" tabindex="-1" aria-hidden="true">${cover(st)}</a><div>
      <h2><a href="#story-${st.id}">${esc(st.title)}</a>${st.classic ? ' <span class="pill classic">Classic</span>' : ""}${st.hidden ? ' <span class="pill">Taken down</span>' : ""}${waiting(st) ? NOTYET : ""}</h2>${waiting(st) ? notYetNote(st.chapters.filter((c) => c.when && !c.hidden).map((c) => c.when)) : ""}
      <dl class="booknums">${cell(num(st.chapters.length), "Chapters")}${cell(num(sum(st, "views")), "Views")}${cell(num(st.followers), "Followers")}${cell(st.rating == null ? "None yet" : `★ ${st.rating.toFixed(1)} <span class="meta">(${num(st.ratingCount)})</span>`, "Rating")}${cell(num(st.reviews), "Reviews")}${cell(num(sum(st, "comments")), "Comments")}</dl></div>
      ${st.chapters.length ? `<details ${list.length === 1 ? "open" : ""}><summary><b>Chapter by chapter</b></summary><table class="booktable"><thead><tr><th scope="col">Chapter</th><th scope="col">Views</th><th scope="col">Comments</th></tr></thead><tbody>${st.chapters.map((c) => `<tr><th scope="row"><a href="#read-${st.id}-${c.n}">${c.n}. ${esc(c.title)}</a>${c.when ? ` <span class="pill">Scheduled · ${esc(fmtWhen(c.when))}</span>` : ""}${c.hidden ? ' <span class="pill">Taken down</span>' : ""}</th><td class="num">${num(c.views)}</td><td class="num">${num(c.comments)}</td></tr>`).join("")}</tbody></table></details>` : `<p class="note">No chapters yet. <a href="#write">Post the first one</a>.</p>`}</article>`;
    return `<section class="band"><div class="wrap">${H1("My books")}<p class="meta">Your stories and their numbers. Only you can see this page. Your own visits while signed in don't count as views.</p>${list.map(book).join("") || `<p>You haven't posted a story yet.</p><a class="btn" href="#write">Start a story</a>`}</div></section>`;
  }

  async function write(short) {
    if (!me) return signInFirst(short ? "short" : "write");
    if (!me.pen) return `<section class="band"><div class="wrap signin">${H1("Choose a pen name")}<form id="pform"><label>Pen name<input id="pen" required minlength="2" maxlength="40"></label><p class="note">Readers see this on your stories and comments.</p><button class="btn" type="submit">Save</button></form></div></section>`;
    const mine = await DB.myStories();
    return `<section class="band"><div class="wrap">${H1("Author dashboard")}<p class="meta">Writing as ${esc(me.pen)} · <a href="#signin">Change pen name</a></p><p class="note rights"><b>You keep all rights to your work.</b> Salvo only gets permission to show it here, and you can take it down whenever you like.</p><div class="two">
    <form id="sform"><h2>New story</h2><div class="chips" role="radiogroup" aria-label="What are you posting?"><label class="chip ${short ? "" : "on"}"><input type="radio" name="smode" value="serial" ${short ? "" : "checked"}> A serial (chapters)</label><label class="chip ${short ? "on" : ""}"><input type="radio" name="smode" value="short" ${short ? "checked" : ""}> A short story (one piece)</label></div><label>Title<input id="stitle" required maxlength="80"></label><label>Blurb <span class="meta" id="sblurbn">0 / 400</span><textarea id="sblurb" class="short" required maxlength="400"></textarea></label><label>Cover image <span class="meta">(optional, you can add or change it later)</span><input type="file" id="scover" accept="image/*"></label><fieldset id="tagset"><legend>Tags <span class="meta">(pick at least one)</span></legend><p class="note err" id="tagerr" hidden>Pick at least one tag so readers can find your story.</p><div class="checks">${TAGS.map((t, i) => `<label><input type="checkbox" value="${esc(t)}" id="tg${i}"> ${esc(t)}</label>`).join("")}</div></fieldset><label class="tick"><input type="checkbox" id="sai"> <b>AI-assisted</b> <span class="meta">Tick this if an AI tool wrote or rewrote any of the story's text (more than spelling and grammar fixes). It adds an "AI-assisted" label. See the <a href="#terms" target="_blank">Terms</a>.</span></label><label class="tick"><input type="checkbox" id="sadult"> <b>Adult content</b> <span class="meta">Tick this if the story contains sexual content (between adults only). It adds an "Adult content" label.</span></label><div id="shortbits" ${short ? "" : "hidden"}><label>Story text <span class="meta" id="sbodyn">0 words</span><textarea id="sbody" class="tall" maxlength="100000" placeholder="Paste or type your whole story here. Leave a blank line between paragraphs."></textarea></label>
      ${contestState() === "open" ? `<label class="tick"><input type="checkbox" id="scontest" checked> Enter it in the ${esc(CONTEST.name)} <span class="meta">(up to ${CONTEST.maxWords.toLocaleString()} words)</span></label><p class="note" id="saiwarn" hidden>AI-assisted stories can't be entered in the contest, so this is switched off.</p>` : ""}</div>
    <button class="btn" type="submit" id="sgo">${short ? "Publish story" : "Create story"}</button></form>
    <form id="chform"><h2>Post a chapter</h2>${mine.length ? `<p class="note"><b>Already written it?</b> <a href="#import">Import a whole book</a> from a Word file or pasted text, and Salvo splits it into chapters for you.</p><label>Story<select id="cstory">${mine.map((s) => `<option value="${s.id}">${esc(s.title)}</option>`).join("")}</select></label><label>Chapter title<input id="ctitle" required maxlength="100"></label><label>Chapter text<textarea id="cbody" class="tall" required maxlength="100000"></textarea></label><label>Publish at <span class="meta">(optional, leave empty to publish now)</span><input id="cwhen" type="datetime-local"></label><p class="note">Leave a blank line between paragraphs.</p><label>Author's note <span class="meta">(optional, shown after the chapter)</span><textarea id="cnote" class="short" maxlength="5000" placeholder="Thanks for reading! Next chapter Friday."></textarea></label><button class="btn" type="submit">Publish chapter</button>
    <h2 class="mt">Your stories</h2><p><a href="#mybooks">See views, ratings and comments for all your books</a></p>${mine.map((s) => `<a class="chap ${s.isPublic === false ? "sched" : ""}" href="#story-${s.id}"><span>${esc(s.title)}${s.isPublic === false ? NOTYET : ""}</span><span class="meta num">${s.chapterCount} ch${s.words != null ? " · " + s.words.toLocaleString() + " words" : ""} · ${k(s.followers)} followers${s.views != null ? " · " + k(s.views) + " views" : ""}</span></a>`).join("")}` : '<p class="note">Create a story first, then post chapters to it here.</p>'}</form></div></div></section>`;
  }

  let contestJustEntered = null;
  async function contest() {
    const state = contestState();
    const all = await DB.catalog({ tag: CONTEST_TAG });
    await withClassics(all);
    const entries = all.filter((s) => !s.classic);
    // How to enter, always shown: most entrants arrive cold from a contest listing.
    const howto = `<div class="panel"><h2>How to enter</h2><ol class="steps">
      <li>${me ? "You're signed in as <b>" + esc(me.pen || "a writer") + "</b>." : `<a href="#signin">Create a free account</a> (just your email, no password).`}</li>
      <li><a href="#short"><b>Post your short story</b></a>: give it a title, a short blurb and a tag, paste the whole story in one box, and leave <i>Enter it in the contest</i> ticked. That's it.</li>
      <li>Already posted it? Enter it below. You can withdraw any time from your story's page.</li></ol></div>`;
    let enter = "";
    if (state === "open") {
      if (!me) enter = `<div class="panel"><h2>Enter a story</h2><p>Sign in to enter. New here? Signing in creates your free account.</p><a class="btn" href="#signin">Sign in to enter</a></div>`;
      else {
        const own = await DB.myStories();
        await withClassics(own);
        const just = contestJustEntered && own.find((s) => s.id === contestJustEntered && s.tags.includes(CONTEST_TAG));
        const mine = own.filter((s) => !s.classic && !s.tags.includes(CONTEST_TAG) && !s.tags.includes(AI_TAG) && s.chapterCount > 0);
        const aiOwn = own.some((s) => !s.classic && !s.tags.includes(CONTEST_TAG) && s.tags.includes(AI_TAG));
        const over = (s) => s.words != null && s.words > CONTEST.maxWords;
        const firstOk = mine.find((s) => !over(s));
        const done = just ? `<div class="panel okpanel"><h2>✓ You're entered</h2><p><b>${esc(just.title)}</b> is in the ${esc(CONTEST.name)}. Good luck! It's ${just.isPublic === false ? "not public yet, so it joins the Entries list once its first chapter is published. You can" : "listed under Entries below, and you can"} withdraw it from <a href="#story-${just.id}">its page</a>.</p></div>` : "";
        enter = done + (mine.length
          ? `<form id="contestform" class="panel"><h2>Enter ${just ? "another" : "a"} story</h2><label>Your story<select id="contestpick">${mine.map((s) => `<option value="${s.id}" ${over(s) ? "disabled" : ""} ${s === firstOk ? "selected" : ""}>${esc(s.title)} (${s.words != null ? s.words.toLocaleString() + " words" : s.chapterCount + " ch"}${over(s) ? ", over the limit" : ""})</option>`).join("")}</select></label>
            ${mine.some(over) ? `<p class="warn">Stories over ${CONTEST.maxWords.toLocaleString()} words can't be entered. Trim it, or post a shorter piece as a new story.</p>` : ""}
            <p class="note">Post the whole story first, up to ${CONTEST.maxWords.toLocaleString()} words.${aiOwn ? " Stories labelled AI-assisted aren't listed: they can't be entered." : ""}</p><button class="btn" type="submit" ${firstOk ? "" : "disabled"}>Enter this story</button></form>`
          : just ? "" : `<div class="panel"><h2>Enter a story</h2><p class="note">You don't have a posted story to enter yet. Follow steps 2 and 3 above.</p><a class="btn" href="#short">Post a short story</a></div>`);
      }
    }
    const when = state === "soon" ? `Opens ${dayStr(CONTEST.opens)}` : state === "open" ? `Open now · entries close ${dayStr(CONTEST.closes)}` : `Closed · winners announced ${dayStr(CONTEST.results)}`;
    contestJustEntered = null;
    return `<section class="band"><div class="wrap narrow">${H1(CONTEST.name)}<p class="kicker">${esc(when)}</p>
    <p class="lede">Write a short story of military sci-fi or military fantasy: a last stand, a boarding action, a siege, a war of magic. Up to ${CONTEST.maxWords.toLocaleString()} words. The best three win cash, and every entry gets read.</p>
    <div class="panel"><h2>Prizes</h2><ul>${CONTEST.prizes.map((p, i) => `<li><b>${["First", "Second", "Third"][i] || "Prize"}:</b> ${esc(p)} and a spot on Salvo's home page</li>`).join("")}<li><b>Winning stories are published on Salvo</b> and featured on the home page.</li><li>With the winners' permission, the top stories also go into a free Salvo anthology.</li></ul></div>
    <div class="panel"><h2>Rules</h2><ul>
      <li><b>Who can enter:</b> anyone 13 or older with a Salvo account, wherever PayPal can pay them. The contest is void where prohibited or restricted by law.</li>
      <li><b>Who can't win:</b> Salvo's owner, anyone who helps run Salvo, and their immediate families and households. A story of theirs may appear under Entries as a showcase, but it isn't eligible for a prize.</li>
      <li>One original, complete story per author, written by you. No AI-generated text.</li>
      <li>Military sci-fi or military fantasy, up to ${CONTEST.maxWords.toLocaleString()} words, posted on Salvo between ${dayStr(CONTEST.opens)} and ${dayStr(CONTEST.closes)}. It can be posted elsewhere too.</li>
      <li><b>You keep all rights.</b> Entering only lets Salvo show your story here. The anthology only includes a story if its author gives separate written permission after the results; entering doesn't count as permission.</li>
      <li><b>Judging:</b> free to enter. Salvo's owner judges every eligible entry for story, craft and how well it fits the genre. The judge's decisions are final.</li>
      <li><b>Ties:</b> the story with the higher average reader rating places higher. If they're still tied, the two prizes are added together and split equally.</li>
      <li><b>Too few entries:</b> if there are fewer eligible entries than prizes, only that many prizes are awarded. Salvo may also extend the closing date once, by up to 30 days, announced on this page.</li>
      <li><b>Prizes:</b> winners are announced ${dayStr(CONTEST.results)}. Cash prizes are paid by PayPal. If a winner is under 18, they keep the title and the home-page spot, and the cash goes to their parent or legal guardian's PayPal with that adult's permission.</li>
      <li><b>Taxes</b> on a prize are the winner's responsibility.</li>
      <li>Salvo may disqualify an entry that breaks these rules or the <a href="#terms">Terms of Service</a>.</li>
    </ul></div>
    ${state !== "closed" ? howto : ""}
    ${enter}
    <h2 class="mt">Entries (${entries.length})</h2><div class="list">${entries.map(item).join("") || `<p class="note">No entries yet. Yours could be the first.</p>`}</div></div></section>`;
  }

  // Bulk import lives in js/import.js; this just hands it what it needs.
  let impCtx = null;
  async function importPage(storyId) {
    if (!me) return signInFirst("import chapters");
    if (!me.pen) return write();
    const mine = await DB.myStories();
    impCtx = { DB, mine, toast, storyId, refresh: async () => { impCtx.mine = await DB.myStories(); } };
    return window.SalvoImport.page(impCtx);
  }

  function diagBox() {
    const d = DB.diag && DB.diag();
    if (!d) return "";
    const rows = [["Site version", d.version], ["Page opened", d.opened], ["Address had (query)", d.queryKeys], ["Address had (hash)", d.hashKeys],
      ["Browser storage", d.storage], ["Sign-in key before link", d.verifierBefore], ["Sign-in key now", d.verifierNow],
      ["Link exchange", d.exchange], ["Session", d.session], ["Saved in browser", d.saved], ["Error from Supabase", d.linkError]];
    const text = rows.map(([a, b]) => a + ": " + b).join("\n") + "\n\nRecent sign-in log:\n" + (d.log || []).join("\n");
    return `<details class="panel mt" ${d.queryKeys !== "none" || d.hashKeys !== "none" ? "open" : ""}><summary><b>Sign-in check</b> <span class="meta">for troubleshooting</span></summary>
      <div class="mt">${rows.map(([a, b]) => `<div class="rank"><span></span><span>${esc(a)}</span><span class="num">${esc(b)}</span></div>`).join("")}</div>
      <h3 class="mt">Recent sign-in log</h3><ol class="log">${(d.log || []).map((l) => `<li>${esc(l)}</li>`).join("") || "<li>Nothing yet</li>"}</ol>
      <button class="btn ghost mt" type="button" id="copydiag" data-t="${esc(text)}">Copy these details</button></details>`;
  }

  async function signin() {
    if (me) return `<section class="band"><div class="wrap signin">${H1("Your account")}<p class="meta">Signed in as ${esc(me.email)}</p>
    <form id="penedit"><label>Pen name<input id="penname" required minlength="2" maxlength="40" value="${esc(me.pen)}"></label><p class="note">Shown on your stories and comments. Changing it updates them everywhere.</p><button class="btn" type="submit">Save pen name</button></form>
    <button class="btn ghost mt" id="signout">Sign out</button>${diagBox()}</div></section>`;
    let saved = ""; try { saved = localStorage.getItem("salvo.email") || ""; } catch (e) {}
    return `<section class="band"><div class="wrap signin">${H1("Sign in or join")}${lastNote ? `<p class="warn">${esc(lastNote)}</p>` : ""}
    <form id="iform"><label>Email<input id="email" type="email" required autocomplete="email" value="${esc(saved)}"></label><button class="btn" type="submit">Email me a sign-in link</button><p class="note">No password. New here? The same link creates your account: the email may say <b>"Confirm your email"</b>, and tapping that link signs you in too. Open it in this same browser.</p></form>
    <form id="codeform" class="mt"><label>Got a code in the email instead?<input id="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" maxlength="10" required placeholder="6-digit code"></label><button class="btn ghost" type="submit">Sign in with code</button></form>
    ${diagBox()}</div></section>`;
  }

  async function adfree() {
    return `<section class="band"><div class="wrap narrow">${H1("Read without ads")}<p class="blurb">One small purchase will remove every ad on Salvo, on the website and in the app. Until then, ads help keep the site free.</p><div class="panel"><h2>Coming soon</h2><p class="note tight">Ad-free will launch with the Android app, using Google Play billing there and card payments on the website.</p></div></div></section>`;
  }

  async function privacy() {
    return `<section class="band"><div class="wrap narrow">${H1("Privacy Policy")}<p class="meta">Last updated: December 22, 2026</p>
    <p class="blurb">Salvo is a small, independent site for reading and publishing serial fiction, run by Oliver Rogers. This page explains, in plain language, what information the site keeps, why, and what you can do about it. Questions: email <b>salvoserials@gmail.com</b>.</p>
    <h2>What we collect</h2>
    <p><b>Your account.</b> When you sign up, we store your email address and the date you joined. Salvo signs you in with an emailed link — there is no password. We also record when you last signed in, so the site can show basic account activity to the site owner.</p>
    <p><b>Your profile.</b> The pen name you choose. Pen names are public — they appear next to anything you publish or post.</p>
    <p><b>What you do on the site</b> (only while signed in): stories and chapters you write and publish; comments, ratings, and reviews you post; stories you follow; your reading progress, so the site can remember where you left off; reports you file about content, and suggestions you send (including any contact detail you choose to include with a suggestion).</p>
    <p><b>Chapter view counts.</b> When a chapter is read, the site adds one to that chapter's total view count and to its story's count for that day, which helps decide what's trending. The counts are anonymous — we do not record who read which chapter.</p>
    <p><b>Spam limits.</b> To stop spam, the site keeps a short-lived note of when your account posted and what kind of post it was (a comment, say), but not what it said. Notes more than a day old are cleared as people post.</p>
    <p><b>Visitor counts.</b> To see how many people visit and which pages they read, Salvo uses <b>GoatCounter</b>, a privacy-friendly visitor counter. It records the page, the site you came from, your browser and system name, screen width, language, and your country (worked out from your IP address). It does not store your IP address, sets no cookies, saves nothing in your browser, and does not track you across other sites. Counts are kept as totals, not as a record of what any one person read.</p>
    <p><b>Your browser's local storage.</b> The site saves small things on your own device: your reading position, your text-size setting, the email address you last signed in with (so you don't have to retype it), and your sign-in session. None of this is sent to us beyond what the site needs to work.</p>
    <h2>What we don't do</h2>
    <p>We do <b>not</b> sell your information. Ever. We run <b>no</b> advertising trackers, and the only analytics is the GoatCounter visitor count described above. Nobody is following you around the web on our behalf. We do not build profiles of readers for advertisers or anyone else.</p>
    <h2>Who handles the data</h2>
    <p>Salvo runs on services that process data on our behalf: <b>Supabase</b> hosts the account database and sign-in system; <b>GitHub Pages</b> hosts the website itself; <b>Resend</b> sends the sign-in emails; <b>GoatCounter</b> counts visits. These providers only handle the data needed to do their job for the site. Salvo's fonts and code libraries, including GoatCounter's counting script, are served from Salvo itself; the only outside connections a page makes are to Supabase and to GoatCounter's counter.</p>
    <h2>Why we keep it</h2>
    <p>Only to run Salvo: sign you in, show your library and reading progress, display what you publish, moderate the site, and answer your messages. That is the whole list.</p>
    <h2>Your choices</h2>
    <p><b>Delete your account.</b> Email salvoserials@gmail.com and ask. Your account, profile, reading progress, follows, comments, ratings, and reviews will be removed. Stories and chapters you published are deleted too.</p>
    <p><b>Change your pen name</b> any time in your account settings.</p>
    <p>You can clear the site's local-storage items any time through your browser settings; the site will simply treat you as a fresh visitor.</p>
    <h2>Children</h2>
    <p>Salvo is not intended for children under 13, and accounts are for readers and writers 13 and older.</p>
    <h2>Changes to this policy</h2>
    <p>If this policy changes, the new version will be posted on this page with a fresh date at the top. If a change is significant, we will note it on the site.</p>
    </div></section>`;
  }
  async function terms() {
    return `<section class="band"><div class="wrap narrow">${H1("Terms of Service")}<p class="meta">Last updated: December 22, 2026</p>
    <p>Salvo is a small, independent site for reading and publishing serial fiction, run by Oliver Rogers. By using Salvo you agree to these terms. They're written in plain language; if anything is unclear, email <a href="mailto:salvoserials@gmail.com">salvoserials@gmail.com</a>.</p>
    <h2>Who can use Salvo</h2>
    <p>Anyone can read Salvo without an account. To post, comment, rate, review or follow stories you need an account, and you must be <b>13 or older</b>. If you're under 18, you need a parent or guardian's permission. If we learn that an account belongs to someone under 13, we'll close it and remove everything it posted.</p>
    <h2>Your account</h2>
    <p>One account per person. You sign in with a link sent to your email, so keep your email account secure: anyone who can read your email can sign in as you. You're responsible for what's posted from your account. Your pen name must not impersonate another person.</p>
    <h2>Your work</h2>
    <p><b>You keep all rights to everything you post.</b> By posting a story, chapter, comment, review or cover on Salvo, you give Salvo permission to store it, show it on Salvo (the website and any Salvo app), and show its title, cover, blurb and short excerpts to promote it on Salvo. This permission is free, non-exclusive and worldwide, and it ends when you take your work down, apart from backup copies that are deleted in the normal course. Salvo will never sell your work, and will never put it in an anthology, book or anything outside Salvo without your separate written permission.</p>
    <p>You promise that you have the right to post what you post: that it's your own work, or that it's in the public domain, or that you have the rights holder's permission.</p>
    <h2>AI-assisted stories</h2>
    <p>Stories written with help from AI tools are welcome on Salvo, as long as they're labelled. If an AI tool wrote or rewrote any of a story's text, beyond spelling and grammar fixes, tick <b>AI-assisted</b> when you create the story, or press <b>Mark as AI-assisted</b> on its page. The story then shows an "AI-assisted" label. If a story should carry the label and doesn't, we may add it or remove the story. Some features have their own rules; for example, the <a href="#contest">short-fiction contest</a> doesn't accept AI-generated text.</p>
    <h2>Adult content</h2>
    <p>Stories with sexual content between adults are allowed on Salvo, as long as they're labelled. Tick <b>Adult content</b> when you create the story, or press <b>Mark as Adult content</b> on its page, and the story shows an "Adult content" label. If a story should carry the label and doesn't, we may add it or remove the story. Sexual content involving anyone under 18 is never allowed, as set out below.</p>
    <h2>What isn't allowed</h2>
    <p>Salvo is a home for war fiction, so violence and dark themes in stories are expected. What isn't allowed anywhere on Salvo:</p>
    <ul>
      <li>anything illegal, or that infringes someone else's copyright or other rights;</li>
      <li>sexual content involving minors (anyone under 18), of any kind, including in fiction;</li>
      <li>sexual content in a story that isn't labelled Adult content;</li>
      <li>threats, harassment or bullying of real people, including other members;</li>
      <li>content that attacks real people or groups for their race, ethnicity, religion, nationality, sex, sexual orientation, gender identity or disability;</li>
      <li>posting anyone's private information, such as their real name, address or contact details, without their permission;</li>
      <li>spam, advertising that isn't your own work, or faking ratings, reviews, follows or views (including with extra accounts);</li>
      <li>impersonating another person or author;</li>
      <li>links or files meant to harm people's devices or steal their information.</li>
    </ul>
    <h2>Taking things down</h2>
    <p>If you're signed in, you can report a story, chapter or comment with its <b>Report</b> button. Without an account, or for anything else, email <a href="mailto:salvoserials@gmail.com">salvoserials@gmail.com</a>. We may remove anything that breaks these terms, add a missing AI-assisted or Adult content label, and suspend or close accounts that break them, with or without notice. We aren't obliged to check everything posted, and we don't review it before it goes up.</p>
    <h2>Copyright complaints</h2>
    <p>If you believe something on Salvo infringes your copyright, email <a href="mailto:salvoserials@gmail.com">salvoserials@gmail.com</a> with: your name and contact details; the work you believe was copied; the Salvo link where it appears; a statement that you believe in good faith the use isn't authorised by you, your agent or the law; a statement, under penalty of perjury, that your notice is accurate and that you are the copyright owner or authorised to act for them; and your physical or electronic signature. If your work was removed and you believe that was a mistake, you can send a counter-notice to the same address. We close the accounts of people who repeatedly infringe.</p>
    <h2>Leaving Salvo</h2>
    <p>You can take down your own stories at any time. You can also ask us to delete your account: when we do, <b>your stories and chapters are deleted with it</b>, along with everything else described under "Your choices" in the <a href="#privacy">Privacy Policy</a>. Keep your own copy of your work first.</p>
    <h2>The contest</h2>
    <p>The short-fiction contest has its own rules, on the <a href="#contest">contest page</a>. Those rules apply alongside these terms.</p>
    <h2>No guarantees</h2>
    <p>Salvo is provided as it is, free, and may change, pause or shut down. Stories, comments and reviews are the views of the members who post them, not of Salvo, and Salvo isn't responsible for them. As far as the law allows, Salvo and the people who run it aren't liable for any loss or damage from using the site or from what members post. Keep your own copy of anything you write.</p>
    <h2>Governing law</h2>
    <p>These terms are governed by the laws of the State of Tennessee, USA, without regard to its conflict-of-law rules. Any dispute about Salvo or these terms will be handled by the state or federal courts located in Tennessee, unless the law where you live gives you the right to bring it somewhere else.</p>
    <h2>Changes to these terms</h2>
    <p>If these terms change, the new version will be posted on this page with a fresh date at the top. If a change is significant, we will note it on the site. Using Salvo after a change means you accept the new terms.</p>
    </div></section>`;
  }

  async function stats() {
    if (!me || !me.admin) return notFound();
    const x = await DB.stats();
    let users = null;
    try { users = await DB.users(); } catch { users = null; }
    const fmtDay = (t) => (t ? new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "never");
    const usersPanel = `<div class="panel mt"><h2>Users</h2>${users == null ? `<p class="note">User list isn't switched on yet (the database update hasn't been run).</p>` : users.length ? users.map((u) => `<div class="rank"><span></span><span><b>${esc(u.pen_name || "No pen name")}</b> <span class="meta">${esc(u.email || "")}</span><div class="meta">joined ${fmtDay(u.joined)} \u00b7 last active ${fmtDay(u.last_active)}</div></span><span class="num">${k(u.stories)} stories \u00b7 ${k(u.follows)} follows \u00b7 ${k(u.comments)} comments</span></div>`).join("") : `<p class="note">No accounts yet.</p>`}</div>`;
    const readers = Math.max(0, x.accounts - x.authors);
    const max = Math.max(1, ...x.daily.map((d) => d.n));
    const tile = (n, l, sub) => `<div class="stat"><div class="big num">${k(n)}</div><div><b>${l}</b>${sub ? `<div class="meta">${sub}</div>` : ""}</div></div>`;
    return `<section class="band"><div class="wrap">${H1("Site stats")}<p class="meta">Only you can see this page.${x.demo ? " Demo numbers until the database is connected." : ""}</p>
    <div class="stats">${tile(x.accounts, "Accounts", `${k(x.new_7d)} new this week`)}${tile(readers, "Readers", "accounts with no stories")}${tile(x.authors, "Authors", "accounts with at least one story")}${tile(x.active_7d, "Active this week", "signed in within 7 days")}${x.views != null ? tile(x.views, "Chapter views", "all stories, all time") : ""}</div>
    <div class="two mt"><div class="panel"><h2>New accounts, last 14 days</h2><div class="bars">${x.daily.map((d) => `<div class="bar"><span class="meta num">${new Date(d.day + "T12:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span><span class="track"><span style="width:${(d.n / max) * 100}%"></span></span><span class="num">${d.n}</span></div>`).join("")}</div></div>
    <div class="panel"><h2>Activity</h2>${[["Stories", x.stories], ["Chapters", x.chapters], ["Comments", x.comments], ["Follows", x.follows], ["Open reports", x.open_reports]].map(([l, n]) => `<div class="rank"><span></span><span>${l}</span><span class="num">${k(n)}</span></div>`).join("")}<button class="btn ghost mt" id="refresh">Refresh</button></div></div>${usersPanel}</div></section>`;
  }

  async function suggest() {
    return `<section class="band"><div class="wrap narrow">${H1("Suggestion box")}<p class="blurb">Ideas, bugs, a tag we're missing, a feature you want? Tell us. Every suggestion goes straight to the site owner.</p>
    <form id="sugform" class="panel"><label>Your suggestion<textarea id="sugbody" required minlength="3" maxlength="3000"></textarea></label>
    <label>How to reach you <span class="meta">(optional, only the owner sees this)</span><input id="sugcontact" maxlength="200" placeholder="Email or pen name" value="${esc(me ? me.pen || "" : "")}"></label>
    <button class="btn" type="submit">Send suggestion</button></form></div></section>`;
  }

  async function inbox() {
    if (!me || !me.admin) return notFound();
    const all = await DB.inbox();
    const show = all.filter((x) => (inboxView === "archived" ? x.status === "archived" : x.status !== "archived"));
    const nNew = all.filter((x) => x.status === "new").length;
    return `<section class="band"><div class="wrap narrow">${H1("Inbox")}<p class="meta">Suggestions from readers and authors. Only you can see this page. ${nNew} new.</p>
    <div class="chips"><button class="chip ${inboxView !== "archived" ? "on" : ""}" data-iv="open">Open</button><button class="chip ${inboxView === "archived" ? "on" : ""}" data-iv="archived">Archived</button></div>
    ${show.map((x) => `<article class="sugg ${x.status === "new" ? "new" : ""}"><div class="meta">${x.status === "new" ? "<b>New</b> · " : ""}${esc(x.from)}${x.contact ? " · " + esc(x.contact) : ""} · ${esc(new Date(x.at).toLocaleString())}${x.page ? " · from " + esc(x.page) : ""}</div><p>${esc(x.body).replace(/\n/g, "<br>")}</p>
      <div class="row">${x.status === "new" ? `<button class="btn ghost small2" data-sg="${x.id}" data-st="read">Mark read</button>` : ""}${x.email ? `<a class="btn small2" href="mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent("Re: your note to Salvo")}&body=${encodeURIComponent("\n\n\n---\nYou wrote on " + new Date(x.at).toLocaleString() + ":\n" + x.body)}">Reply by email</a>` : `<span class="meta">No email to reply to</span>`}${x.status !== "archived" ? `<button class="btn ghost small2" data-sg="${x.id}" data-st="archived">Archive</button>` : `<button class="btn ghost small2" data-sg="${x.id}" data-st="read">Move back</button>`}</div></article>`).join("") || '<p class="note">Nothing here yet.</p>'}</div></section>`;
  }

  const notFound = () => `<section class="band"><div class="wrap">${H1("Not found")}<p>That story or chapter doesn't exist, or was taken down. <a href="#home">Back to browsing</a></p></div></section>`;

  function modal(h) { $("mbox").innerHTML = h; $("modal").classList.add("open"); const b = $("mbox").querySelector("select,button"); if (b) b.focus(); }
  const close = () => $("modal").classList.remove("open");
  $("modal").addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.closest("[data-close]")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  async function render() {
    const t = ++token;
    const h = (location.hash || "#home").slice(1);
    let v = "home", m, job;
    const said = (t) => { try { return decodeURIComponent(t); } catch (e) { return t; } };
    $("q").value = h.startsWith("search=") ? said(h.slice(7)) : "";
    if ((m = h.match(/^read-(.+)-(\d+)$/))) { job = read(m[1], +m[2]); v = ""; }
    else if ((m = h.match(/^story-(.+)$/))) { job = story(m[1]); v = ""; }
    else if (/^import(-.+)?$/.test(h)) { v = "write"; job = importPage(h.slice(7) || null); }
    else if (h.startsWith("search=")) { v = ""; job = searchPage(said(h.slice(7))); }
    else if (h.startsWith("tag=") && h.length > 4) job = tagPage(said(h.slice(4)));
    else if ((m = h.match(/^author-([0-9a-f-]+)$/i))) { v = ""; job = authorPage(m[1]); }
    else if (h === "contest") { v = "contest"; job = contest(); }
    else if (h === "short") { v = "write"; job = write(true); }
    else if (["library", "write", "signin", "adfree", "privacy", "terms", "stats", "suggest", "inbox", "updates", "mybooks"].includes(h)) { v = h; job = { mybooks, library, write, signin, adfree, privacy, terms, stats, suggest, inbox, updates }[h](); }
    else job = home();
    document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("on", a.dataset.v === v));
    $("navsign").textContent = me ? "Account" : "Sign in";
    $("navbooks").hidden = !me;
    $("navstats").hidden = !(me && me.admin);
    $("navinbox").hidden = !(me && me.admin);
    $("navupd").hidden = !me;
    if (me && DB.unreadUpdates && h !== "updates") DB.unreadUpdates().then((n) => { $("navupd").textContent = n ? "Updates (" + n + ")" : "Updates"; }).catch(() => {});
    if (me && me.admin && DB.unread) DB.unread().then((n) => { $("navinbox").textContent = n ? "Inbox (" + n + ")" : "Inbox"; }).catch(() => {});
    app.setAttribute("aria-busy", "true");
    const slow = setTimeout(() => { if (t === token) app.innerHTML = '<p class="loading">Loading…</p>'; }, 250);
    let html;
    try { html = await job; } catch (e) { console.error(e); html = `<section class="band"><div class="wrap">${H1("Something went wrong")}<p>${esc(e.message)}</p><a class="btn" href="#home">Back to browsing</a></div></section>`; }
    clearTimeout(slow);
    if (t !== token) return;
    app.innerHTML = html;
    app.removeAttribute("aria-busy");
    bind(m);
  }

  const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { toast(e.message); } finally { btn.disabled = false; } };

  function bind(m) {
    if ($("impbody") && impCtx) window.SalvoImport.mount(impCtx);
    app.querySelectorAll("[data-report]").forEach((b) => (b.onclick = () => {
      if (!me) { location.hash = "#signin"; return; }
      modal(`<h2>Report this ${b.dataset.report}</h2><label>Reason<select id="rr"><option>Copied from another author</option><option>Spam or advertising</option><option>Harassment or hate</option><option>Sexual content involving minors</option><option>Other</option></select></label><label>Details (optional)<textarea id="rd" class="short" maxlength="2000"></textarea></label><div class="row gap"><button class="btn" id="rsend">Send report</button><button class="btn ghost" data-close>Cancel</button></div>`);
      $("rsend").onclick = (e) => busy(e.target, async () => { await DB.report(b.dataset.report, b.dataset.id, $("rr").value, $("rd").value.trim()); close(); toast("Report sent to moderators"); });
    }));
    const fb = $("follow");
    if (fb && m) fb.onclick = () => { if (!me) { location.hash = "#signin"; return; } busy(fb, async () => { const on = await DB.toggleFollow(m[1]); follows = await DB.myFollows(); toast(on ? "Added to your library" : "Removed from your library"); render(); }); };
    const mkc = $("mkclassic");
    if (mkc) mkc.onclick = () => {
      modal(`<h2>Mark as classic</h2><p class="note">Only for public-domain works. It moves to the Salvo Classics shelf, credited to the original author.</p><label>Original author<input id="clauthor" maxlength="80" placeholder="H. Beam Piper"></label><div class="row gap"><button class="btn" id="clsave">Mark as classic</button><button class="btn ghost" data-close>Cancel</button></div>`);
      $("clauthor").focus();
      $("clsave").onclick = (e) => { const name = $("clauthor").value.trim(); if (!name) { toast("Add the original author's name"); return; } busy(e.target, async () => { await DB.setClassic(mkc.dataset.id, name); close(); toast("Moved to Salvo Classics"); render(); }); };
    };
    const unc = $("unclassic");
    if (unc) unc.onclick = () => busy(unc, async () => { await DB.setClassic(unc.dataset.id, null); toast("Removed from Classics"); render(); });
    const del = $("delstory");
    if (del) del.onclick = () => {
      const title = document.querySelector(".sgrid h1, h1.page") ? document.querySelector(".sgrid h1, h1.page").textContent : "this story";
      modal(`<h2>Delete this story?</h2><p><b>${esc(title)}</b> and all its chapters, comments, ratings, reviews and follows will be removed for good. This can't be undone.</p><div class="row gap"><button class="btn danger" id="delyes">Delete forever</button><button class="btn ghost" data-close>Keep it</button></div>`);
      $("delyes").onclick = (e) => busy(e.target, async () => { await DB.deleteStory(del.dataset.id); close(); toast("Story deleted"); location.hash = "#write"; });
    };
    const ait = $("aitoggle");
    if (ait) ait.onclick = () => busy(ait, async () => { const on = !ait.dataset.on, entered = on && !!$("contestout");
      if (entered && !confirm("AI-assisted stories can't be in the contest. Label it AI-assisted and withdraw it from the contest?")) return;
      await DB.setTag(ait.dataset.id, AI_TAG, on); if (entered) await DB.setContestEntry(ait.dataset.id, false);
      toast(on ? (entered ? "Labelled AI-assisted and withdrawn from the contest" : "Labelled AI-assisted") : "AI-assisted label removed"); render(); });
    const adt = $("adulttoggle");
    if (adt) adt.onclick = () => busy(adt, async () => { const on = !adt.dataset.on; await DB.setTag(adt.dataset.id, ADULT_TAG, on); toast(on ? "Labelled Adult content" : "Adult content label removed"); render(); });
    const cin = $("contestin"), cout = $("contestout");
    if (cin) cin.onclick = () => busy(cin, async () => { await DB.setContestEntry(cin.dataset.id, true); toast("Entered in the contest. Good luck!"); render(); });
    if (cout) cout.onclick = () => busy(cout, async () => { await DB.setContestEntry(cout.dataset.id, false); toast("Withdrawn from the contest"); render(); });
    const cform = $("contestform");
    if (cform) cform.onsubmit = (e) => { e.preventDefault(); const id = $("contestpick").value; busy(cform.querySelector("button"), async () => { await DB.setContestEntry(id, true); contestJustEntered = id; toast("Entered in the contest. Good luck!"); render(); window.scrollTo(0, 0); }); };
    const sm = $("smaller");
    if (sm) {
      const set = (d) => { size = Math.max(15, Math.min(24, size + d)); try { localStorage.setItem("salvo.size", size); } catch (e) {} app.querySelector(".prose").style.fontSize = size + "px"; app.querySelector(".tools .meta").textContent = "Text size " + size + "px"; };
      sm.onclick = () => set(-1); $("bigger").onclick = () => set(1);
    }
    const cf = $("cform");
    if (cf) cf.onsubmit = (e) => { e.preventDefault(); const t = $("ctext").value.trim(); if (!t) return; busy(cf.querySelector("button"), async () => { await DB.addComment(app.querySelector(".reader").dataset.ch, t); toast("Comment posted"); render(); }); };
    const pf = $("pform");
    if (pf) pf.onsubmit = (e) => { e.preventDefault(); busy(pf.querySelector("button"), async () => { try { await DB.setPen($("pen").value.trim()); } catch (err) { throw new Error(/duplicate|unique/i.test(err.message) ? "That pen name is taken. Try another." : err.message); } me = await DB.user(); render(); }); };
    const sf = $("sform");
    if (sf){ const bl = $("sblurb"), bn = $("sblurbn"), upd = () => { bn.textContent = bl.value.length + " / 400"; };
      bl.addEventListener("input", upd);
      bl.addEventListener("paste", (e) => { const t = (e.clipboardData || window.clipboardData)?.getData("text") || ""; const room = 400 - (bl.value.length - (bl.selectionEnd - bl.selectionStart));
        if (t.length > room) toast("Blurbs can be up to 400 characters. Yours was " + (t.length + bl.value.length - (bl.selectionEnd - bl.selectionStart)) + ", so it was cut short. Trim it, then check the end."); setTimeout(upd, 0); });
      for (const [i] of TAGS.entries()) $("tg" + i).addEventListener("change", () => { $("tagerr").hidden = true; $("tagset").classList.remove("need"); });
      const words = (t) => t.split(/\s+/).filter(Boolean).length;
      const isShort = () => sf.querySelector('input[name="smode"]:checked').value === "short";
      sf.querySelectorAll('input[name="smode"]').forEach((r) => r.addEventListener("change", () => {
        sf.querySelectorAll(".chips .chip").forEach((c) => c.classList.toggle("on", c.querySelector("input").checked));
        $("shortbits").hidden = !isShort(); $("sgo").textContent = isShort() ? "Publish story" : "Create story"; }));
      const sb = $("sbody"); sb.addEventListener("input", () => { const n = words(sb.value), over = n > CONTEST.maxWords;
        $("sbodyn").textContent = n.toLocaleString() + " words" + (over && $("scontest") ? " · over the contest's " + CONTEST.maxWords.toLocaleString() : "");
        syncContest(); });
      function syncContest() { const c = $("scontest"); if (!c) return; const over = words(sb.value) > CONTEST.maxWords, ai = $("sai").checked;
        c.disabled = over || ai; if (c.disabled) c.checked = false;
        $("saiwarn").hidden = !ai; }
      $("sai").addEventListener("change", syncContest); }
    if (sf) sf.onsubmit = (e) => { e.preventDefault(); const tags = TAGS.filter((t, i) => $("tg" + i).checked); if (!tags.length) { toast("Pick at least one tag"); const ts = $("tagset"); $("tagerr").hidden = false; ts.classList.add("need"); ts.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      if ($("sai").checked) tags.push(AI_TAG);
      if ($("sadult").checked) tags.push(ADULT_TAG);
      const short = sf.querySelector('input[name="smode"]:checked').value === "short", body = $("sbody").value.trim();
      if (short && !body){ toast("Paste your story into the Story text box"); $("sbody").focus(); return; }
      busy($("sgo"), async () => { const title = $("stitle").value.trim(), id = await DB.createStory({ title, blurb: $("sblurb").value.trim(), tags });
        const f = $("scover").files[0];
        if (f) { try { await DB.setCover(id, f); } catch (err) { toast("Story created, but the cover didn't upload: " + err.message); } }
        if (!short){ toast("Story created. Now post chapter 1."); render(); return; }
        await DB.addChapter(id, title, body, "", null);                              // a short story is a story with one chapter
        let entered = false; if ($("scontest") && $("scontest").checked && !$("scontest").disabled){ try { await DB.setContestEntry(id, true); entered = true; } catch (err) { toast("Published, but it couldn't be entered in the contest: " + err.message); } }
        if (entered) toast("Published and entered in the contest. Good luck!"); else toast("Your story is published.");
        location.hash = "#story-" + id; }); };
    const chf = $("chform");
    if (chf && $("cstory")) chf.onsubmit = (e) => { e.preventDefault(); const id = $("cstory").value;
      busy(chf.querySelector("button"), async () => { const wv = $("cwhen").value; const when = wv ? new Date(wv) : null;
        if (when && isNaN(when)) throw new Error("That publish time isn't valid.");
        const future = when && when > new Date(Date.now() + 60000);
        const n = await DB.addChapter(id, $("ctitle").value.trim(), $("cbody").value.trim(), $("cnote").value.trim(), future ? when.toISOString() : null);
        if (future) { toast("Chapter " + n + " scheduled for " + fmtWhen(when.toISOString())); location.hash = "#story-" + id; }
        else { toast("Chapter " + n + " published"); location.hash = "#read-" + id + "-" + n; } }); };
    const inf = $("iform");
    if (inf) inf.onsubmit = (e) => { e.preventDefault(); busy(inf.querySelector("button"), async () => { toast(await DB.signIn($("email").value.trim())); }); };
    const rf = $("refresh");
    if (rf) rf.onclick = () => render();
    app.querySelectorAll("[data-list]").forEach((b) => (b.onclick = () => { listMode = b.dataset.list; render(); }));
    app.querySelectorAll("[data-rate]").forEach((b) => (b.onclick = () => { if (!m) return;
      busy(b, async () => { const v = +b.dataset.rate; await DB.rate(m[1], v); toast(v ? "Rated " + v + " star" + (v > 1 ? "s" : "") : "Rating cleared"); render(); }); }));
    const rvf = $("revform");
    if (rvf) rvf.onsubmit = (e) => { e.preventDefault(); busy(rvf.querySelector("button"), async () => { await DB.saveReview(rvf.dataset.id, $("revtitle").value.trim(), $("revbody").value.trim()); toast("Review saved"); render(); }); };
    const rvd = $("revdel");
    if (rvd) rvd.onclick = () => busy(rvd, async () => { await DB.deleteReview(rvf.dataset.id); toast("Review deleted"); render(); });
    const spf = $("supform");
    if (spf) spf.onsubmit = (e) => { e.preventDefault(); const i = $("supurl"); busy(spf.querySelector("button"), async () => { await DB.setSupport(i.dataset.id, i.value.trim()); toast(i.value.trim() ? "Support link saved" : "Support link removed"); render(); }); };
    const fe = $("feature");
    if (fe) fe.onclick = () => busy(fe, async () => { await DB.setFeatured(fe.dataset.id); toast("This story now leads the home page"); render(); });
    const uf = $("unfeature");
    if (uf) uf.onclick = () => busy(uf, async () => { await DB.setFeatured(null); toast("Salvo now features the top trending story"); render(); });
    const cvf = $("coverfile");
    if (cvf) cvf.onchange = () => { const f = cvf.files[0]; if (!f) return; const lab = cvf.closest("label"); lab.classList.add("busy"); lab.firstChild.textContent = "Uploading…";
      DB.setCover(cvf.dataset.id, f).then(() => { toast("Cover updated"); render(); }, (err) => { toast(err.message); render(); }); };
    const sgf = $("sugform");
    if (sgf) sgf.onsubmit = (e) => { e.preventDefault(); busy(sgf.querySelector("button"), async () => { await DB.sendSuggestion($("sugbody").value.trim(), $("sugcontact").value.trim(), lastPage); $("sugbody").value = ""; toast("Thanks! Your suggestion was sent."); }); };
    app.querySelectorAll("[data-iv]").forEach((b) => (b.onclick = () => { inboxView = b.dataset.iv; render(); }));
    app.querySelectorAll("[data-sg]").forEach((b) => (b.onclick = () => busy(b, async () => { await DB.setSuggestion(b.dataset.sg, b.dataset.st); render(); })));
    const pe = $("penedit");
    if (pe) pe.onsubmit = (e) => { e.preventDefault(); const v = $("penname").value.trim(); if (v === me.pen) { toast("That's already your pen name"); return; }
      busy(pe.querySelector("button"), async () => {
        try { await DB.setPen(v); } catch (err) { throw new Error(/duplicate|unique/i.test(err.message) ? "That pen name is taken. Try another." : err.message); }
        me = await DB.user(); toast("Pen name saved: " + me.pen); render(); }); };
    const cd = $("copydiag");
    if (cd) cd.onclick = async () => { try { await navigator.clipboard.writeText(cd.dataset.t); toast("Copied. Paste it to Claude."); } catch (e) { toast("Couldn't copy. Take a screenshot instead."); } };
    const cof = $("codeform");
    if (cof) cof.onsubmit = (e) => { e.preventDefault(); const em = $("email").value.trim(); if (!em) { toast("Enter your email above first"); return; }
      busy(cof.querySelector("button"), async () => { me = await DB.verifyCode(em, $("otp").value.trim()); follows = await DB.myFollows(); lastNote = ""; toast(me ? "You're signed in." : "That code didn't work"); location.hash = me && !me.pen ? "#write" : "#home"; render(); }); };
    const so = $("signout");
    if (so) so.onclick = () => busy(so, async () => { await DB.signOut(); me = null; follows = []; location.hash = "#home"; render(); });
  }

  // Announcement bar: text comes from site_settings ("announcement"), so it can change without a code change.
  // Dismissing hides that exact message in this browser; an edited message shows again.
  const hashText = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16); };
  async function announce() {
    const box = $("announce"); if (!box || !DB.announcement) return;
    let raw = ""; try { raw = await DB.announcement(); } catch (e) { return; }
    if (!raw) { box.hidden = true; return; }
    const id = hashText(raw);
    try { if (localStorage.getItem("salvo.announce.dismissed") === id) return; } catch (e) {}
    let title = "", body = raw;
    if (raw[0] === "{") { try { const j = JSON.parse(raw); title = String(j.title || ""); body = String(j.body || ""); } catch (e) {} }
    const paras = body.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`);
    if (!title && !paras.length) return;
    box.innerHTML = `<div class="wrap"><div class="atext">${title ? `<p class="atitle">${esc(title)}</p>` : ""}${paras[0] || ""}${paras.length > 1 ? `<details><summary>Read more</summary>${paras.slice(1).join("")}</details>` : ""}</div><button type="button" class="aclose" aria-label="Dismiss announcement">×</button></div>`;
    box.hidden = false;
    box.querySelector(".aclose").onclick = () => { try { localStorage.setItem("salvo.announce.dismissed", id); } catch (e) {} box.hidden = true; };
  }
  announce();

  // The landing pages' search box is a plain form that arrives here as /?q=words.
  { const q = new URLSearchParams(location.search).get("q"); if (q != null) history.replaceState(null, "", location.pathname + "#search=" + encodeURIComponent(q)); }
  $("search").addEventListener("submit", (e) => { e.preventDefault(); location.hash = "#search=" + encodeURIComponent($("q").value.trim()); });

  window.addEventListener("hashchange", (e) => { try { const from = new URL(e.oldURL).hash.slice(1); if (from && from !== "suggest") lastPage = from; } catch (err) {} render(); window.scrollTo(0, 0); });
  DB.onAuth(async (u) => { me = u && u.id ? u : null; follows = await DB.myFollows().catch(() => []); render(); });
  (async () => {
    try { me = await DB.user(); follows = await DB.myFollows(); } catch (e) { console.error(e); }
    if (!DB.live) $("mode").textContent = "Demo mode: posts are saved in this browser only.";
    const note = DB.takeNote && DB.takeNote();
    if (note && !me) lastNote = note;
    render();
    if (note) toast(note);
  })();
})();
