"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, Square, Volume2 } from "lucide-react";

const ORDINALS = [
  "पहली खबर",
  "दूसरी खबर",
  "तीसरी खबर",
  "चौथी खबर",
  "पाँचवीं खबर",
];

function pickHindiVoice(voices) {
  return (
    voices.find((v) => v.lang?.toLowerCase() === "hi-in") ||
    voices.find((v) => v.lang?.toLowerCase().startsWith("hi")) ||
    voices.find((v) => /hindi|हिन्दी/i.test(v.name || "")) ||
    null
  );
}

export default function TopAudioBriefing({ stories = [] }) {
  const [status, setStatus] = useState("idle"); // "idle" | "playing" | "paused"
  const [index, setIndex] = useState(0);
  const [rate, setRate] = useState(1);
  const [error, setError] = useState("");

  const sessionRef = useRef(0);
  const voiceRef = useRef(null);
  const storiesRef = useRef(stories);
  const rateRef = useRef(rate);

  storiesRef.current = stories;
  rateRef.current = rate;

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      voiceRef.current = pickHindiVoice(synth.getVoices());
    };
    loadVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      synth.removeEventListener?.("voiceschanged", loadVoices);
      sessionRef.current += 1;
      synth.cancel();
    };
  }, []);

  function stopPlayback() {
    sessionRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
    setIndex(0);
    setError("");
  }

  function speakItem(targetIndex, withIntro = false) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("इस ब्राउज़र में ऑडियो रीडर उपलब्ध नहीं है।");
      return;
    }
    const list = storiesRef.current;
    if (!list.length || targetIndex < 0 || targetIndex >= list.length) {
      stopPlayback();
      return;
    }

    const synth = window.speechSynthesis;
    const session = ++sessionRef.current;
    synth.cancel();

    const item = list[targetIndex];
    const intro = withIntro ? "आज की 5 प्रमुख खबरें। " : "";
    const prefix = ORDINALS[targetIndex] || `खबर ${targetIndex + 1}`;
    const body = item.summary ? `। ${item.summary}` : "।";
    const outro = targetIndex === list.length - 1 ? "। ये थीं आज की 5 प्रमुख खबरें।" : "";
    const text = `${intro}${prefix}: ${item.title}${body}${outro}`;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "hi-IN";
    utterance.rate = rateRef.current;
    if (voiceRef.current) utterance.voice = voiceRef.current;

    utterance.onstart = () => {
      if (sessionRef.current !== session) return;
      setError("");
      setIndex(targetIndex);
      setStatus("playing");
    };

    utterance.onend = () => {
      if (sessionRef.current !== session) return;
      if (targetIndex + 1 < storiesRef.current.length) {
        speakItem(targetIndex + 1, false);
      } else {
        setStatus("idle");
        setIndex(0);
      }
    };

    utterance.onerror = (event) => {
      if (sessionRef.current !== session) return;
      if (event.error === "interrupted" || event.error === "canceled") return;
      setError("आवाज़ चलाने में समस्या आई।");
      setStatus("idle");
    };

    setError("");
    setIndex(targetIndex);
    setStatus("playing");
    synth.speak(utterance);
  }

  function togglePlay() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("इस ब्राउज़र में ऑडियो रीडर उपलब्ध नहीं है।");
      return;
    }
    const synth = window.speechSynthesis;
    if (status === "playing") {
      synth.pause();
      setStatus("paused");
      return;
    }
    if (status === "paused") {
      synth.resume();
      setStatus("playing");
      return;
    }
    speakItem(0, true);
  }

  function toggleRate() {
    const next = rate === 1 ? 1.25 : 1;
    setRate(next);
    rateRef.current = next;
    if (status === "playing") {
      speakItem(index, false);
    }
  }

  if (!stories.length) return null;

  const active = stories[index] || stories[0];
  const isActive = status !== "idle";

  return (
    <section className="wrap top-briefing" aria-label="आज की 5 खबरें ऑडियो बुलेटिन">
      <button
        type="button"
        className={"briefing-play" + (status === "playing" ? " playing" : "")}
        onClick={togglePlay}
        aria-pressed={status === "playing"}
      >
        {status === "playing" ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
        <span>आज की 5 खबरें</span>
        {status === "playing" && (
          <span className="eq-bars" aria-hidden="true">
            <i /><i /><i />
          </span>
        )}
      </button>

      <div className="briefing-track">
        {isActive ? (
          <Link href={"/story/" + active.slug} className="briefing-headline">
            <Volume2 size={15} />
            <strong>{index + 1}/{stories.length}:</strong>
            <span>{active.title}</span>
          </Link>
        ) : (
          <span className="briefing-idle">
            <Volume2 size={15} />
            <span>शीर्ष 5 बड़ी खबरें सुनें — </span>
            <Link href={"/story/" + active.slug}>{active.title}</Link>
          </span>
        )}
        {error && <small className="briefing-error" role="status">{error}</small>}
      </div>

      <div className="briefing-controls">
        <div className="briefing-dots" role="group" aria-label="5 प्रमुख खबरों में से चुनें">
          {stories.map((s, i) => (
            <button
              key={s.slug}
              type="button"
              className={isActive && i === index ? "selected" : undefined}
              title={s.title}
              aria-label={`खबर ${i + 1}: ${s.title}`}
              onClick={() => speakItem(i, false)}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {isActive && (
          <>
            <button
              type="button"
              aria-label="पिछली खबर"
              disabled={index === 0}
              onClick={() => speakItem(index - 1, false)}
            >
              <SkipBack size={14} />
            </button>
            <button
              type="button"
              aria-label="अगली खबर"
              disabled={index >= stories.length - 1}
              onClick={() => speakItem(index + 1, false)}
            >
              <SkipForward size={14} />
            </button>
            <button
              type="button"
              className="briefing-rate"
              aria-label="बोलने की गति बदलें"
              onClick={toggleRate}
            >
              {rate}x
            </button>
            <button
              type="button"
              aria-label="बुलेटिन बंद करें"
              onClick={stopPlayback}
            >
              <Square size={13} fill="currentColor" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
