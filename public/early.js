// Runs before the first paint. It is a file because the site allows no inline script.
(() => {
  const html = document.documentElement;
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };

  // Links from before the site had real addresses look like /#/lesson/rag. Nothing of the wrong page may show.
  const old = /^#(\/[\w/-]*)$/.exec(location.hash)?.[1].replace(/^\/+/, "/");
  if (old && old !== location.pathname) {
    html.style.visibility = "hidden";
    location.replace(old);
    return;
  }

  const theme = read("plainly.theme");
  if (theme === "dark" || theme === "light") html.dataset.theme = theme;
  if (read("plainly.menu") === "small") html.dataset.menu = "small";
  if (/Mac|iPhone|iPad/.test(navigator.userAgent)) html.dataset.mac = "";

  // The page was written for a new reader. For anyone else, the parts that depend on progress wait for the app.
  const saved = read("plainly.v1"), [, kind, id] = location.pathname.split("/");
  if (saved || (kind === "drills" && read(`plainly.draft.${id}`))) {
    const lesson = kind === "lesson" && id;
    let lessons;
    try { lessons = JSON.parse(saved)?.lessons; } catch {}
    if (!lesson || lessons?.[lesson]) html.dataset.saved = "";
    // Without the app nothing would ever show these parts.
    addEventListener("error", (e) => { if (e.target instanceof HTMLScriptElement) delete html.dataset.saved; }, true);
  }

  // The buttons of the written page do nothing yet. The app repeats the last press when it is there (src/lib/take-over.ts).
  addEventListener("click", (e) => {
    const button = e.target.closest?.("[data-written] button"), name = (b) => b.getAttribute("aria-label") ?? b.textContent;
    if (button) html.dataset.pressed = `${[...document.querySelectorAll("[data-written] button")].filter((b) => name(b) === name(button)).indexOf(button)} ${name(button)}`;
  }, true);

  // The app scrolls to this word, or to the projects. The written page starts there, or it would jump. After a reload or Back, the browser knows the place.
  if ((kind === "words" ? id : kind === "build" && !id) && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
    const look = () => {
      const mark = document.querySelector("[data-arrive]");
      if (mark) mark.scrollIntoView({ block: "center" });
      else if (document.readyState === "loading") requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }

  // Only on a fast connection. On a slow one the font would hold up the styles, and the page would show later.
  const font = document.currentScript?.dataset.font;
  if (font && (navigator.connection?.downlink ?? 9) >= 5) document.head.append(Object.assign(document.createElement("link"), { rel: "preload", as: "font", type: "font/woff2", crossOrigin: "", href: font }));
})();
