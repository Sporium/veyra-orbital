/**
 * WebGL resilience helpers for the Earth scene (and anything else with a canvas).
 *
 *   useEffect(() => watchContextLoss(gl.domElement, { onLost: () => setFallback(true) }), [gl]);
 *
 * On `webglcontextlost` we call preventDefault() (otherwise the browser never tries to restore)
 * and tell the caller, which swaps in the static fallback image. If the context comes back,
 * `onRestored` lets the scene rebuild. Either way the page keeps working.
 */
export interface ContextLossHandlers {
  onLost: () => void;
  onRestored?: () => void;
}

export function watchContextLoss(
  canvas: HTMLCanvasElement,
  handlers: ContextLossHandlers,
): () => void {
  const lost = (e: Event) => {
    e.preventDefault();
    handlers.onLost();
  };
  const restored = () => handlers.onRestored?.();
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return () => {
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
  };
}

/** Cheap capability probe that does not keep a context alive. */
export function isWebGLAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') ?? c.getContext('webgl');
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
