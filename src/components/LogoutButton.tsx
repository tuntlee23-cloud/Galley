"use client";

import { logoutAction } from "@/app/actions";

export default function LogoutButton() {
  return (
    <form action={logoutAction} style={{ marginTop: "0.5rem" }}>
      <button type="submit" className="secondary" style={{ width: "100%" }}>
        Sign out
      </button>
    </form>
  );
}
