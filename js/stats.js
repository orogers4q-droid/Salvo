// Visitor counting with GoatCounter (no cookies, no IP storage). Load before js/vendor/goatcounter-count.js.
// The home page is one page with # routes (#story-ID, #read-ID-N, ...), so there each route counts as a page view.
// Only plain route names are sent: anything else in the hash (like a sign-in token) is never counted.
(function () {
  const ROUTE = /^#[a-z]+(-[0-9a-f-]+)?$/i;
  const onApp = () => location.pathname === "/" || location.pathname === "/index.html";
  const route = () => (onApp() && ROUTE.test(location.hash) && location.hash !== "#home" ? location.hash : "");
  let last = null;
  window.goatcounter = {
    path: function (p) { const r = route(); last = r ? "/" + r : p; return last; },
  };
  if (onApp()) window.addEventListener("hashchange", function () {
    const next = route() ? "/" + route() : "/";
    if (next === last || !window.goatcounter.count) return;
    window.goatcounter.count();
  });
})();
