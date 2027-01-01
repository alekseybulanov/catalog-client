export function debounce(fn: (...args: any[]) => any, delay: number) {
  let timeoutId: number | null = null;
  return function(this: any, ...args: any[]) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = window.setTimeout(() => {
      fn.apply(this, args);
    }, delay);
  };
}
