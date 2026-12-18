"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function NavigationProgress() {
  const pathname = usePathname();
  const previousPathnameRef = useRef(pathname);
  const [visible, setVisible] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const pendingRef = useRef(false);
  const showTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clearTimers = () => {
      if (showTimerRef.current) clearTimeout(showTimerRef.current);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    };
    const handleClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      clearTimers();
      setFinishing(false);
      pendingRef.current = true;
      showTimerRef.current = setTimeout(() => setVisible(true), 120);
      clearTimerRef.current = setTimeout(() => {
        pendingRef.current = false;
        setVisible(false);
        setFinishing(false);
      }, 15000);
    };
    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("click", handleClick);
      clearTimers();
    };
  }, []);

  useEffect(() => {
    if (pathname === previousPathnameRef.current) return;
    previousPathnameRef.current = pathname;
    if (!pendingRef.current) return;
    pendingRef.current = false;
    if (showTimerRef.current) clearTimeout(showTimerRef.current);
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    if (!visible) return;
    finishTimerRef.current = setTimeout(() => {
      setFinishing(true);
      finishTimerRef.current = setTimeout(() => {
        setVisible(false);
        setFinishing(false);
      }, 180);
    }, 0);
  }, [pathname, visible]);

  return <div aria-hidden="true" className={`tm-navigation-progress${visible ? " is-visible" : ""}${finishing ? " is-complete" : ""}`} />;
}
