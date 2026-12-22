/**
 * Changes the look or the theme behind a moving edge: a circle, a sweep, a
 * print or a sunset, as each look decides in globals.css.
 */
export function reveal(event: React.MouseEvent, change: () => void) {
  const page = document as Document & { startViewTransition?: (update: () => void) => { ready: Promise<void> } };
  if (!page.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const box = event.currentTarget.getBoundingClientRect();
  const { style } = document.documentElement;
  style.setProperty("--from-x", `${box.left + box.width / 2}px`);
  style.setProperty("--from-y", `${box.top + box.height / 2}px`);
  // Cut short by a resize or another click: the change itself is done all the same.
  page.startViewTransition(change).ready.catch(() => {});
}
