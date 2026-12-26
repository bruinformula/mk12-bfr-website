/**
 * One solid block that slides between the choices in a group, so your eye can follow what changed. The words on it flip
 * color by blending, so they stay readable while it moves. The look is `.marker` in base.css.
 */
export function slider(group: HTMLElement, marker: HTMLElement) {
  let at: HTMLElement | null = null;
  const place = () => {
    marker.classList.toggle('is-shown', !!at);
    if (!at) return;
    const [a, b] = [group.getBoundingClientRect(), at.getBoundingClientRect()];
    marker.style.width = `${b.width}px`;
    marker.style.height = `${b.height}px`;
    marker.style.transform = `translate(${b.left - a.left + group.scrollLeft}px, ${b.top - a.top + group.scrollTop}px)`;
  };
  // The first placement is a jump, not a slide.
  document.fonts.ready.then(() => {
    place();
    requestAnimationFrame(() => requestAnimationFrame(() => marker.classList.add('is-ready')));
  });
  window.addEventListener('resize', place);
  return (to: HTMLElement | null) => {
    at = to;
    place();
  };
}
