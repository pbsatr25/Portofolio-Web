// Runs fn once the intro has finished (Motion.tsx adds "intro-end" to <html> when the entrance timeline ends), or at
// once if it already has. Heavy work (building a 3D scene) started later cannot stutter the loader or the entrance.
// Returns a cancel function for effect cleanup.
export function afterIntro(fn: () => void) {
  const html = document.documentElement;
  if (html.classList.contains("intro-end")) {
    fn();
    return () => {};
  }
  const mo = new MutationObserver(() => {
    if (!html.classList.contains("intro-end")) return;
    mo.disconnect();
    fn();
  });
  mo.observe(html, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}
