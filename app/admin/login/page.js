import { signedIn } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Brand } from "@/app/components";
import LoginForm from "./form";
export const metadata = { title: "Newsroom sign in" };
export default async function Login() {
  if (await signedIn()) redirect("/admin");
  return (
    <main className="login" lang="en">
      <div className="login-photo">
        <img src="/photos/parliament.webp" alt="" />
        <Brand />
        <small>नई दिल्ली · संसद भवन</small>
      </div>
      <section>
        <div className="login-inner">
          <span className="studio-label">INDIA TODAY MP / NEWSROOM</span>
          <h1>Editor sign in</h1>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
