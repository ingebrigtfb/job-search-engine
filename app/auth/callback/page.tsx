import { Suspense } from "react";
import { AuthCallbackClient } from "./AuthCallbackClient";

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div className="page-body mx-auto">Completing sign-in…</div>}>
      <AuthCallbackClient />
    </Suspense>
  );
}