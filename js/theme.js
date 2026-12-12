// Apply the same theme on both pages before the first paint.
(() => {
  const key = "homepage-theme";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  let saved;
  try {
    saved = localStorage.getItem(key);
  } catch {}
  const followSystem = () => {
    root.dataset.theme = system.matches ? "dark" : "light";
  };
  if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  else followSystem();

  system.addEventListener("change", () => {
    if (!saved) followSystem();
  });

  function toggle() {
    saved = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = saved;
    try {
      localStorage.setItem(key, saved);
    } catch {}
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("themeToggle").addEventListener("click", toggle);
  });
  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.target.matches("input, textarea, [contenteditable]")) return;
    if (event.key.toLowerCase() === "t") toggle();
  });
})();
