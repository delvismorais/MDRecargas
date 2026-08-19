import { useEffect } from "react";
import { useLocation } from "wouter";

/**
 * Single-page apps do not perform a native document navigation, so the browser
 * may keep the scroll position from the previous route. Reset it after each
 * route change so products, articles and pages open from their beginning.
 */
export default function ScrollToTop() {
  const [location] = useLocation();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }

    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, [location]);

  return null;
}
