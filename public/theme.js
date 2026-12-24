// Runs before the first paint, so a saved theme never flashes. It is a file because the site allows no inline script.
try {
  const saved = localStorage.getItem("plainly.theme");
  if (saved === "dark" || saved === "light") document.documentElement.dataset.theme = saved;
} catch {}
