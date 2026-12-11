let cached: boolean | undefined;

/**
 * True when WebGL is missing or drawn on the CPU (SwiftShader, llvmpipe — headless browsers,
 * machines without a usable GPU). Decorative scenes should stay off there: they would take the
 * main thread from the page they decorate.
 */
export function softwareGL(): boolean {
  if (cached !== undefined) return cached;
  if (typeof document === "undefined") return true;
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    if (!gl) return (cached = true);
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return (cached = /swiftshader|llvmpipe|software|basic render/i.test(renderer));
  } catch {
    return (cached = true);
  }
}
