"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Defer expensive chart hydration until its reserved plot area approaches view.
 * The placeholder keeps layout dimensions stable while the browser loads Recharts.
 */
export function useNearViewport<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (!("IntersectionObserver" in window)) {
      const frame = globalThis.setTimeout(() => {
        setIsNearViewport(true);
      }, 0);
      return () => globalThis.clearTimeout(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, isNearViewport };
}
