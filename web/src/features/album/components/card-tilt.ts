const maxTilt = 14;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function applyTilt(element: HTMLElement, clientX: number, clientY: number) {
  const rect = element.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  const still = prefersReducedMotion();
  element.style.setProperty('--rx', `${still ? 0 : (0.5 - y) * maxTilt * 2}deg`);
  element.style.setProperty('--ry', `${still ? 0 : (x - 0.5) * maxTilt * 2}deg`);
  element.style.setProperty('--mx', `${x * 100}%`);
  element.style.setProperty('--my', `${y * 100}%`);
  element.style.setProperty('--foil-x', `${30 + x * 40}%`);
  element.style.setProperty('--foil-y', `${30 + y * 40}%`);
  element.style.setProperty('--hover', '1');
  element.style.setProperty('--tilt-scale', still ? '1' : '1.03');
}

export function resetTilt(element: HTMLElement) {
  element.style.setProperty('--rx', '0deg');
  element.style.setProperty('--ry', '0deg');
  element.style.setProperty('--hover', '0');
  element.style.setProperty('--tilt-scale', '1');
}
