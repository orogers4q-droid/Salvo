// Visitor counting with GoatCounter (no cookies, no IP storage). Load before js/vendor/goatcounter-count.js.
// The home page is one page with # routes (#story-ID, #read-ID-N, ...), so there each route counts as a page view.
// Only plain route names are sent: anything else in the hash (like a sign-in token) is never counted.
// GoatCounter also sends the ?query part of the address. If it holds anything but campaign tags (ref, utm_*),
// such as a sign-in code or error from an email link, the first count waits until the site has cleaned the
// address; if it never does, that one view isn't counted.
(function () {
  const ROUTE = /^#[a-z]+(-[0-9a-f-]+)?$/i;
  const onApp = () => location.pathname === "/" || location.pathname === "/index.html";
  // Searches, tags and author pages count as just "#search", "#tag" and "#author": what people look for is never sent.
  const LOOKUP = /^#(search|tag|author)[=-]/;
  const route = () => (onApp() && LOOKUP.test(location.hash) ? "#" + location.hash.match(LOOKUP)[1] : onApp() && ROUTE.test(location.hash) && location.hash !== "#home" ? location.hash : "");
  const cleanQuery = () => [...new URLSearchParams(location.search).keys()].every((k) => k === "ref" || /^utm_/.test(k));
  let last = null;
  window.goatcounter = {
    path: function (p) { const r = route(); last = r ? "/" + r : p; return last; },
  };
  if (!cleanQuery()) {
    window.goatcounter.no_onload = true;
    let tries = 0;
    const wait = setInterval(function () {
      if (++tries > 40) return clearInterval(wait);                     // ~20 seconds, then give up on this view
      if (!cleanQuery() || !window.goatcounter.count) return;
      clearInterval(wait);
      window.goatcounter.count();
    }, 500);
  }
  if (onApp()) window.addEventListener("hashchange", function () {
    const next = route() ? "/" + route() : "/";
    if (next === last || !window.goatcounter.count || !cleanQuery()) return;
    window.goatcounter.count();
  });
})();
