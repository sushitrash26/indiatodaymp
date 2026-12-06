import Link from "next/link";
import {
  Search,
  Radio,
  MapPin,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";
import { Brand, stamp } from "@/app/components";
import { desks } from "@/app/news";
import AdPlaceholder from "@/app/ad-placeholder";
import Tracker from "@/app/tracker";
import { Suspense } from "react";
export const dynamic = "force-dynamic";
export default function Paper({ children }) {
  return (
    <>
      <a className="skip" href="#content">
        खबरों पर जाएँ
      </a>
      <div className="utility">
        <div className="wrap">
          <span>
            <CalendarDays size={13} /> {stamp(Date.now())}
          </span>
          <span>
            <MapPin size={13} /> ग्वालियर • मध्य प्रदेश
          </span>
        </div>
      </div>
      <header className="wrap mast">
        <Brand />
        <nav aria-label="मुख्य नेविगेशन">
          <Link href="/">मुखपृष्ठ</Link>
          {Object.entries(desks).map(([id, name]) => (
            <Link key={id} href={"/section/" + id}>
              {name}
            </Link>
          ))}
        </nav>
        <div className="mast-actions">
          <Link className="radio" href="/updates">
            <Radio size={16} /> न्यूज़ फ्लैश
          </Link>
          <Link className="icon-link" aria-label="खोजें" href="/search">
            <Search size={21} />
          </Link>
        </div>
      </header>
      <div className="wrap paper-body">
        <AdPlaceholder placement="header" />
        <div className="ad-rail rail-left"><AdPlaceholder placement="rail" /></div>
        <div className="ad-rail rail-right"><AdPlaceholder placement="rail" /></div>
        <main id="content">
          {children}
        </main>
        <AdPlaceholder placement="footer" />
      </div>
      <footer>
        <div className="wrap">
          <Brand />
          <span>ग्वालियर व मध्य प्रदेश का विश्वसनीय हिंदी न्यूज़ पोर्टल</span>
          <a href="https://indiatodaymp.com/feed/">RSS फ़ीड</a>
          <Link href="/admin">
            न्यूज़रूम <ArrowUpRight size={15} />
          </Link>
        </div>
      </footer>
      <Suspense>
        <Tracker />
      </Suspense>
    </>
  );
}
