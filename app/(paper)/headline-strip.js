"use client";

import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function HeadlineStrip({ headlines }) {
  const viewport = useRef(null);
  const group = useRef(null);
  const [paused, setPaused] = useState(false);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const measure = () => setOverflow(group.current.offsetWidth > viewport.current.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(viewport.current);
    observer.observe(group.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !overflow) return;
    const box = viewport.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    let last = 0;
    let position = box.scrollLeft;

    function advance(now) {
      if (box.matches(":hover, :focus-within") || document.hidden) {
        position = box.scrollLeft;
      } else if (last) {
        position = (position + Math.min(now - last, 64) * 0.042) % group.current.offsetWidth;
        box.scrollLeft = position;
      }
      last = now;
      frame = requestAnimationFrame(advance);
    }
    function syncMotion() {
      cancelAnimationFrame(frame);
      last = 0;
      position = box.scrollLeft;
      if (!motion.matches) frame = requestAnimationFrame(advance);
    }
    syncMotion();
    motion.addEventListener("change", syncMotion);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", syncMotion);
    };
  }, [paused, overflow]);

  function links(copy) {
    return headlines.map(({ slug, title }) => (
      <Link key={slug} href={'/story/' + slug} tabIndex={copy ? -1 : undefined}
        data-slot="headline-strip" data-target={slug}>{title}</Link>
    ));
  }

  return (
    <section className="headline-strip" aria-label="ताज़ा सुर्ख़ियाँ">
      <strong>ताज़ा सुर्ख़ियाँ</strong>
      <div className="headline-window" ref={viewport}>
        <div className="headline-run" ref={group}>{links(false)}</div>
        {overflow && <div className="headline-run headline-repeat" aria-hidden="true">{links(true)}</div>}
      </div>
      {overflow && <button type="button" aria-label={paused ? "सुर्ख़ियाँ चलाएँ" : "सुर्ख़ियाँ रोकें"}
        onClick={() => setPaused(!paused)}>{paused ? <Play size={14}/> : <Pause size={14}/>}</button>}
    </section>
  );
}
