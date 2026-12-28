/**
 * Waits for a moment when the browser has nothing better to do, so work the visitor isn't waiting for never lands in the
 * middle of a scroll. On a page that is never quiet it goes ahead after `patience` milliseconds.
 */
export const quiet = (patience = 1000) => new Promise<void>((done) => {
  if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: patience });
  else setTimeout(done, 100);
});

/** Goes through a long list a little at a time, stopping for the visitor in between. */
export async function inPieces<T>(list: Iterable<T>, work: (item: T) => void) {
  let began = performance.now();
  for (const item of list) {
    if (performance.now() - began > 10) {
      await quiet(200);
      began = performance.now();
    }
    work(item);
  }
}
