/**
 * Coarse GPU tier from the WebGL renderer string. 0 = software or unusable (Earth falls back to
 * the static image and the motion level drops to calm), 1 = ok, 2 = unknown or strong.
 * Detection is cheap but creates a context, so call it once, on idle, never during the boot.
 */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|microsoft basic render|mesa offscreen/i;

export function classifyRenderer(renderer: string | null): 0 | 1 | 2 {
  if (renderer === null) return 0;
  if (SOFTWARE.test(renderer)) return 0;
  return /apple|nvidia|radeon rx|geforce|arc/i.test(renderer) ? 2 : 1;
}

let cached: 0 | 1 | 2 | undefined;

export function detectGpuTier(): 0 | 1 | 2 {
  if (cached !== undefined) return cached;
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ??
      canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return (cached = 0);
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return (cached = renderer ? classifyRenderer(renderer) : 1);
  } catch {
    return (cached = 0);
  }
}
