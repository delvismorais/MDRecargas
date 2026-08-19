import { useEffect } from "react";
import { useLocation } from "wouter";

/**
 * Camada decorativa leve: acompanha o cursor em dispositivos com mouse e
 * fica desativada no painel administrativo e em dispositivos touch.
 */
export default function SiteMotionLayer() {
  const [location] = useLocation();
  const isAdmin = location.startsWith("/admin");
  const isHome = location === "/";

  useEffect(() => {
    if (isAdmin || isHome || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    const updateCursor = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        document.documentElement.style.setProperty("--md-cursor-x", `${event.clientX}px`);
        document.documentElement.style.setProperty("--md-cursor-y", `${event.clientY}px`);
      });
    };
    const setPressed = () => document.documentElement.classList.add("md-cursor-pressed");
    const unsetPressed = () => document.documentElement.classList.remove("md-cursor-pressed");

    document.documentElement.classList.add("md-cursor-enabled");
    window.addEventListener("pointermove", updateCursor, { passive: true });
    window.addEventListener("pointerdown", setPressed, { passive: true });
    window.addEventListener("pointerup", unsetPressed, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      document.documentElement.classList.remove("md-cursor-enabled", "md-cursor-pressed");
      window.removeEventListener("pointermove", updateCursor);
      window.removeEventListener("pointerdown", setPressed);
      window.removeEventListener("pointerup", unsetPressed);
    };
  }, [isAdmin, isHome]);

  if (isAdmin || isHome) return null;

  return (
    <>
      <span className="md-cursor-dot" aria-hidden="true" />
      <span className="md-cursor-ring" aria-hidden="true" />
    </>
  );
}
