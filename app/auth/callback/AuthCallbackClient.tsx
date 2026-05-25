"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

export function AuthCallbackClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("Completing sign-in in your browser…");

  useEffect(() => {
    const exchange = async () => {
      const client = supabaseBrowser;
      if (!client) {
        setMessage("Supabase is not configured.");
        return;
      }

      const code = searchParams.get("code");
      if (!code) {
        router.replace("/onboarding");
        return;
      }

      const { error } = await client.auth.exchangeCodeForSession(code);
      if (error) {
        setMessage(error.message);
        return;
      }

      router.replace("/onboarding");
    };

    void exchange();
  }, [router, searchParams]);

  return (
    <div className="page-body mx-auto">
      <div className="card card-pad">
        <h1 className="h-2">Signing you in…</h1>
        <p className="mt-2 muted">{message}</p>
      </div>
    </div>
  );
}
