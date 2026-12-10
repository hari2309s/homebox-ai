"use client";

// The app mark: the 3D house diorama (rendered once by apps/web/scripts/generate-pwa-assets.mjs's
// source renders, served from /icons/house-{day,night}.png) on a sunset tile, or a night tile in dark
// mode. It bobs gently while the lit room breathes; still when the user prefers reduced motion.
const CSS = `
@keyframes hb-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3%)}}
@keyframes hb-glow{0%,100%{opacity:.25}50%{opacity:.7}}
@keyframes hb-sky{0%,100%{background-position:0% 0%}50%{background-position:100% 100%}}
.hb-tile{background:linear-gradient(160deg,#f6c48f 0%,#d9826a 55%,#6b5a8c 100%);background-size:160% 160%;animation:hb-sky 12s ease-in-out infinite}
.hb-night{display:none}
:root[data-theme="dark"] .hb-tile{background:linear-gradient(165deg,#1d2a3f 0%,#33405e 100%);background-size:160% 160%}
:root[data-theme="dark"] .hb-day{display:none}
:root[data-theme="dark"] .hb-night{display:block}
@media (prefers-color-scheme: dark){
:root:not([data-theme="light"]) .hb-tile{background:linear-gradient(165deg,#1d2a3f 0%,#33405e 100%);background-size:160% 160%}
:root:not([data-theme="light"]) .hb-day{display:none}
:root:not([data-theme="light"]) .hb-night{display:block}}
.hb-house{animation:hb-bob 4.5s ease-in-out infinite}
.hb-lamp{animation:hb-glow 3.2s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.hb-tile,.hb-house,.hb-lamp{animation:none}}`;

interface AnimatedHomeboxIconProps {
  size?: number;
  /** Kept for API compatibility. */
  attentive?: boolean;
  className?: string;
}

export function AnimatedHomeboxIcon({ size = 96, className }: AnimatedHomeboxIconProps) {
  const img = { position: "absolute", left: "4%", top: "2%", width: "92%", height: "auto" } as const;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div
        aria-hidden
        className={`hb-tile ${className ?? ""}`}
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.22,
          position: "relative",
          overflow: "hidden",
          flexShrink: 0,
          boxShadow: "4px 6px 14px -6px rgba(31,38,34,.4)",
        }}
      >
        <div className="hb-house" style={{ position: "absolute", inset: 0 }}>
          <img className="hb-day" src="/icons/house-day.png" alt="" draggable={false} style={img} />
          <img className="hb-night" src="/icons/house-night.png" alt="" draggable={false} style={img} />
          {/* Warm light breathing in the cut-away room. */}
          <div
            className="hb-lamp"
            style={{
              position: "absolute",
              left: "38%",
              top: "28%",
              width: "36%",
              height: "36%",
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(255,200,110,.9) 0%, rgba(255,180,80,0) 70%)",
              mixBlendMode: "screen",
            }}
          />
        </div>
      </div>
    </>
  );
}
