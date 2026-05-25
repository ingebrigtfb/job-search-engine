"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { loadApplicationHistory, loadProfile } from "@/lib/localStorage";
import { useLang } from "@/lib/i18n";

export function Sidebar() {
  const pathname = usePathname();
  const { t } = useLang();
  const [applicationCount, setApplicationCount] = useState(0);
  const [profileName, setProfileName] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setApplicationCount(loadApplicationHistory().length);
      setProfileName(loadProfile().fullName || "");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const initials = profileName
    .split(" ").map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "AB";

  const links = [
    {
      href: "/profile",
      label: t.nav.profile,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
        </svg>
      ),
    },
    {
      href: "/job",
      label: t.nav.addJob,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" /><path d="M3 13h18" />
        </svg>
      ),
    },
    {
      href: "/history",
      label: t.nav.history,
      countKey: true,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7" /><polyline points="3 4 3 10 9 10" /><path d="M12 7v5l3 2" />
        </svg>
      ),
    },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">L</div>
        <div>
          <div className="brand-name">Lattice</div>
          <div className="brand-sub">JOB-SEARCH ENGINE</div>
        </div>
      </div>

      <nav className="nav-section" aria-label="Main navigation">
        <div className="nav-label">Workspace</div>
        {links.map((link) => {
          const isActive = pathname.startsWith(link.href);
          const count = link.countKey ? applicationCount : 0;
          return (
            <Link key={link.href} href={link.href} className={`nav-item ${isActive ? "active" : ""}`}>
              <span className="nav-icon">{link.icon}</span>
              <span>{link.label}</span>
              {count > 0 && <span className="nav-count">{count}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="nav-section" style={{ marginTop: 8 }}>
        <div className="nav-label">Tools</div>
        <Link href="/job" className="nav-item">
          <span className="nav-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </span>
          <span>{t.nav.quickDraft}</span>
          <span className="kbd" style={{ marginLeft: "auto" }}>⌘K</span>
        </Link>
      </div>

      <div className="sidebar-footer">
        <Link href="/profile" className="me-card">
          <div className="me-avatar">{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="me-name">{profileName || t.nav.profile}</div>
            <div className="me-status"><span className="dot" />{t.nav.savedLocally}</div>
          </div>
        </Link>
      </div>
    </aside>
  );
}
