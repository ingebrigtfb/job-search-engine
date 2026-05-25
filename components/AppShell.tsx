"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { loadOnboardingState } from "@/lib/localStorage";
import { supabaseBrowser } from "@/lib/supabase/client";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(() => !supabaseBrowser);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    const client = supabaseBrowser;

    if (!client) {
      return;
    }

    let mounted = true;

    client.auth.getSession().then(({ data }) => {
      if (!mounted) {
        return;
      }

      const sessionExists = Boolean(data.session);
      setHasSession(sessionExists);

      const onboardingComplete = loadOnboardingState().onboardingFinished;

      if (!sessionExists && pathname !== "/onboarding" && pathname !== "/") {
        router.replace("/onboarding");
      } else if (sessionExists && pathname === "/") {
        router.replace(onboardingComplete ? "/dashboard" : "/onboarding");
      } else if (sessionExists && !onboardingComplete && pathname !== "/onboarding") {
        router.replace("/onboarding");
      }

      setReady(true);
    });

    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) {
        return;
      }

      setHasSession(Boolean(session));
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [pathname, router]);

  const isPublicAuthRoute =
    pathname.startsWith("/onboarding") || pathname.startsWith("/auth") || pathname === "/";

  if (!ready) {
    return <div className="min-h-screen bg-[var(--bg)]">{children}</div>;
  }

  if (isPublicAuthRoute || !hasSession) {
    return <div className="min-h-screen bg-[var(--bg)]">{children}</div>;
  }

  return (
    <div className="app">
      <Sidebar />
      <main className="main-pane">{children}</main>
    </div>
  );
}
