import PaperShell from "./paper-shell";

export const dynamic = "force-dynamic";
export default function Paper({ children }) {
  return <PaperShell>{children}</PaperShell>;
}
