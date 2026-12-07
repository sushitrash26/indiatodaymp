"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function PageMotion({ children, disabled = false }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const routeKey = pathname + (search ? "?" + search : "");
  const isStory = pathname.startsWith("/story/");

  const mainRef = useRef(null);
  const prevRouteRef = useRef(routeKey);
  const navTimerRef = useRef(null);
  const enterTimerRef = useRef(null);

  const [navState, setNavState] = useState("idle"); // "idle" | "loading" | "done"
  const [entering, setEntering] = useState(false);
  const [readPct, setReadPct] = useState(0);

  useEffect(() => {
    if (disabled) return;

    function onClickCapture(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = event.target.closest?.("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      let url;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (
        url.pathname.startsWith("/admin") ||
        url.pathname.startsWith("/api") ||
        url.pathname.startsWith("/media")
      ) {
        return;
      }
      const nextKey = url.pathname + url.search;
      const currentKey = window.location.pathname + window.location.search;
      if (nextKey === currentKey) return;

      clearTimeout(navTimerRef.current);
      setNavState("loading");
      navTimerRef.current = setTimeout(() => {
        setNavState("idle");
      }, 6000);
    }

    document.addEventListener("click", onClickCapture, true);
    return () => {
      clearTimeout(navTimerRef.current);
      document.removeEventListener("click", onClickCapture, true);
    };
  }, [disabled]);

  useLayoutEffect(() => {
    if (disabled) return;
    if (prevRouteRef.current === routeKey) return;
    prevRouteRef.current = routeKey;

    clearTimeout(navTimerRef.current);
    clearTimeout(enterTimerRef.current);

    setNavState("done");
    navTimerRef.current = setTimeout(() => {
      setNavState("idle");
    }, 260);

    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setEntering(false);
      requestAnimationFrame(() => {
        setEntering(true);
        enterTimerRef.current = setTimeout(() => setEntering(false), 340);
      });
    }
  }, [routeKey, disabled]);

  useEffect(() => {
    if (disabled || !isStory) {
      setReadPct(0);
      return;
    }

    let raf = 0;
    function measure() {
      raf = 0;
      const main = mainRef.current;
      if (!main) return;
      const top = main.offsetTop;
      const total = Math.max(1, main.offsetHeight - window.innerHeight * 0.65);
      const progress = Math.max(0, Math.min(100, ((window.scrollY - top) / total) * 100));
      setReadPct(progress);
    }

    function onScroll() {
      if (!raf) raf = requestAnimationFrame(measure);
    }

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [disabled, isStory, routeKey]);

  useEffect(
    () => () => {
      clearTimeout(navTimerRef.current);
      clearTimeout(enterTimerRef.current);
    },
    [],
  );

  return (
    <>
      {!disabled && navState !== "idle" && (
        <div className={"nav-progress " + navState} aria-hidden="true" />
      )}
      {!disabled && isStory && navState === "idle" && (
        <div
          className="read-progress"
          aria-hidden="true"
          style={{ transform: `scaleX(${readPct / 100})` }}
        />
      )}
      <main
        id="content"
        ref={mainRef}
        className={entering ? "page-enter" : undefined}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            clearTimeout(enterTimerRef.current);
            setEntering(false);
          }
        }}
      >
        {children}
      </main>
    </>
  );
}
