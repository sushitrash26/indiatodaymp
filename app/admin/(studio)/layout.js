import { requireEditor } from "@/lib/auth";
import { Brand } from "@/app/components";
import Link from "next/link";
import {
  Files,
  PanelsTopLeft,
  SquarePen,
  ChartNoAxesColumnIncreasing,
  ExternalLink,
  LogOut,
} from "lucide-react";
import { logout } from "../actions";
export default async function Studio({ children }) {
  await requireEditor();
  return (
    <div className="studio" lang="en">
      <aside className="side">
        <Brand />
        <span className="studio-label">EDITORIAL STUDIO</span>
        <nav>
          <Link href="/admin">
            <Files size={17} />
            Story desk
          </Link>
          <Link href="/admin/editor">
            <SquarePen size={17} />
            Write a story
          </Link>
          <Link href="/admin/live"><PanelsTopLeft size={17} /> Live layout</Link>
          <Link href="/admin/analytics">
            <ChartNoAxesColumnIncreasing size={17} />
            Analytics
          </Link>
        </nav>
        <div className="side-bottom">
          <Link href="/">
            <ExternalLink size={15} />
            View publication
          </Link>
          <form action={logout}>
            <button>
              <LogOut size={15} />
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="workspace">{children}</main>
    </div>
  );
}
