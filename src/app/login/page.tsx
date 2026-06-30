"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";

const initialState = { error: "" };

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>RBCC</h1>
        <p className="muted" style={{ marginBottom: "1.5rem" }}>
          Integrated Management System
        </p>
        <form action={formAction}>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoFocus />
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required />
          {state?.error && <p className="error-text">{state.error}</p>}
          <button type="submit" disabled={pending} style={{ marginTop: "1.25rem", width: "100%" }}>
            {pending ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
