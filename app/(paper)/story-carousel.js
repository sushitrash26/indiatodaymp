"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

export default function StoryCarousel({ count, children }) {
  const track = useRef(null);
  const region = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  function goTo(position) {
    const rail = track.current;
    const target = (position + count) % count;
    rail.scrollTo({ left: target * rail.clientWidth });
  }

  useEffect(() => {
    if (paused || count < 2) return;
    const timer = setInterval(() => {
      if (
        document.hidden ||
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        region.current.matches(":hover, :focus-within")
      )
        return;
      const rail = track.current;
      const next = (Math.round(rail.scrollLeft / rail.clientWidth) + 1) % count;
      rail.scrollTo({ left: next * rail.clientWidth });
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, count]);

  return (
    <div
      ref={region}
      className="story-carousel"
      role="region"
      aria-label="मुख्य खबरें"
    >
      <div
        ref={track}
        className="story-rail"
        onScroll={(e) => {
          const rail = e.currentTarget;
          setIndex(
            Math.min(
              count - 1,
              Math.max(0, Math.round(rail.scrollLeft / rail.clientWidth)),
            ),
          );
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          const target =
            (index + (e.key === "ArrowRight" ? 1 : -1) + count) % count;
          railFocus(target);
        }}
      >
        {children}
      </div>
      {count > 1 && (
        <div className="carousel-controls">
          <span className="carousel-count">
            {String(index + 1).padStart(2, "0")} /{" "}
            {String(count).padStart(2, "0")}
          </span>
          <div className="carousel-dots">
            {Array.from({ length: count }, (_, i) => (
              <button
                type="button"
                key={i}
                aria-label={"खबर " + (i + 1) + " देखें"}
                aria-current={index === i ? "true" : undefined}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
          <button
            className="carousel-play"
            type="button"
            aria-label={paused ? "स्लाइड चलाएँ" : "स्लाइड रोकें"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <button
            type="button"
            aria-label="पिछली खबर"
            onClick={() => goTo(index - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="अगली खबर"
            onClick={() => goTo(index + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );

  function railFocus(target) {
    track.current.children[target].focus({ preventScroll: true });
    goTo(target);
  }
}
