/** True when the system asks for reduced motion: the preview then holds a single still frame. */
export const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
