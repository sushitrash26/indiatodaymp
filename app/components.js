import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { desks } from "./news";
export function Brand({
  name = "इंडिया टुडे एमपी",
  tagline = "मध्य प्रदेश की धड़कन • निष्पक्ष और तेज़",
  logo = "/india-today-mp.png",
}) {
  return (
    <Link className="brand" href="/" aria-label="इंडिया टुडे एमपी मुखपृष्ठ">
      <img src={logo || "/india-today-mp.png"} alt="" width="800" height="533" />
      <span className="brand-type"><strong>{name}</strong><small>{tagline}</small></span>
    </Link>
  );
}
export function Rule({ children, aside }) {
  return (
    <div className="rule">
      <h2>{children}</h2>
      <i />
      {aside}
    </div>
  );
}
export function StoryLink({ story, slot, children, ...props }) {
  return (
    <Link
      href={"/story/" + story.slug}
      data-slot={slot}
      data-target={story.slug}
      {...props}
    >
      {children}
    </Link>
  );
}
export function Cover({ story, ...props }) {
  return (
    <img
      src={story.cover}
      alt={story.alt || ""}
      style={{
        objectFit: story.frame === "contain" ? "contain" : undefined,
        objectPosition: story.frame === "top" ? "center top" : undefined,
      }}
      {...props}
    />
  );
}
export function StoryList({ items, slot = "listing" }) {
  return (
    <div className="story-list">
      {items.map((s, index) => (
        <StoryLink key={s.slug} story={s} slot={slot} style={{ "--i": index % 4 }}>
          {s.cover && (
            <span className="list-photo">
              <Cover story={s} loading="lazy" />
            </span>
          )}
          <div>
            <small className="category">
              {desks[s.desk]} ／ {s.topic}
            </small>
            <h2>{s.title}</h2>
            <p>{s.summary}</p>
          </div>
          <ArrowUpRight size={20} />
        </StoryLink>
      ))}
    </div>
  );
}
export function stamp(date) {
  return new Intl.DateTimeFormat("hi-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
export function hour(date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
export function Timeline({ items }) {
  return (
    <ol className="timeline">
      {items.map((s) => (
        <li key={s.slug}>
          <div className="time">
            <Clock3 size={12} />
            {hour(s.created)} IST <b>{desks[s.desk]}</b>
          </div>
          <StoryLink story={s} slot="bulletin">
            {s.title}
          </StoryLink>
        </li>
      ))}
    </ol>
  );
}
