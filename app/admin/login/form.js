"use client";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { login } from "../actions";
export default function LoginForm() {
  const [error, action, busy] = useActionState(login, "");
  return (
    <form action={action} className="login-form">
      <label>
        Email address
        <input
          type="email"
          name="email"
          required
          autoComplete="username"
          autoFocus
        />
      </label>
      <label>
        Password
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="action" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"} <ArrowRight size={17} />
      </button>
    </form>
  );
}
