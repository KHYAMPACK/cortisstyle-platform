"use client";

import { useEffect, useRef } from "react";

/**
 * Fades `.soft-reveal` children of the returned ref up as they scroll into view.
 * Content is only hidden once this runs (`data-soft-reveal-ready`), so it is never
 * invisible without the script.
 */
export function useSoftReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>(".soft-reveal"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    // Anything already on screen appears at once; the rest as it scrolls in.
    for (const target of targets) {
      if (target.getBoundingClientRect().top < window.innerHeight) target.classList.add("is-in");
      else observer.observe(target);
    }
    root.setAttribute("data-soft-reveal-ready", "");
    return () => observer.disconnect();
  }, []);
  return ref;
}
