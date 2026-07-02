"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { loginAction } from "./actions";
import { Suspense } from "react";

const DEPT_LABELS: Record<string, string> = {
  FINANCE: "Finance",
  HR: "Human Resources",
  PROCUREMENT: "Procurement",
  LEGAL: "Legal",
  IT: "IT Administration",
};

function LoginForm() {
  const searchParams = useSearchParams();
  const dept = searchParams.get("dept") || "";
  const deptLabel = DEPT_LABELS[dept] || "";

  const [state, formAction, pending] = useActionState(
    loginAction.bind(null, dept),
    { error: "" }
  );

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>RBCC</h1>
        {deptLabel ? (
          <p className="muted" style={{ marginBottom: "0.5rem" }}>
            {deptLabel}
          </p>
        ) : null}
        <p className="muted" style={{ marginBottom: "1.5rem" }}>
          Sign in to continue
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
        <a href="/" style={{ display: "block", marginTop: "1rem", fontSize: "0.85rem", color: "var(--muted)", textAlign: "center" }}>
          ← Back to departments
        </a>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
