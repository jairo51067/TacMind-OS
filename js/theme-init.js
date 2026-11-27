// Se ejecuta antes de pintar la página para evitar parpadeos de tema.
(function () {
  var d = document.documentElement, mode = "auto", prefs = {};
  try {
    mode = localStorage.getItem("tacmind_theme_mode") || "auto";
    prefs = JSON.parse(localStorage.getItem("tacmind_reading_v2") || "{}") || {};
  } catch (e) {}
  var h = new Date().getHours();
  d.setAttribute("data-theme", mode === "auto" ? (h >= 6 && h < 19 ? "light" : "dark") : mode);
  if (prefs.size) d.style.setProperty("--read-size", Number(prefs.size) + "px");
  if (prefs.font === "serif") d.setAttribute("data-font", "serif");
})();
