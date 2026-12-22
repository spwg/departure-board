"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { BoardChoice } from "@/lib/boardChoices";
import { useFavorites } from "@/lib/favorites";
import { disruptionCount, useServiceStatus, type ServiceStatusScope } from "./ServiceStatus";

const ITEM =
  "flex min-h-12 w-full items-center justify-between gap-4 px-4 py-2 text-left text-base text-text transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current";

/**
 * The one menu in every page's upper right corner: whatever the page adds
 * (a favorite to toggle, its service status), then the app's own pages.
 *
 * A disclosure of ordinary links and buttons rather than an ARIA menu, which
 * would promise arrow-key behaviour site navigation does not need. A current
 * disruption marks the closed button with a red dot, since the status link it
 * belongs to is out of sight; planned advisories never do.
 */
export function HeaderMenu({
  favorite,
  status,
  about = false,
}: {
  favorite?: BoardChoice;
  status?: { scope: ServiceStatusScope; href: string };
  /** Adds the About page, which boards and trains leave out. */
  about?: boolean;
}) {
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
  const open = position !== null;
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  // Without a scope this fetches nothing.
  const { disruptions } = useServiceStatus(status?.scope ?? {});
  const disrupted = status !== undefined && (disruptions?.length ?? 0) > 0;
  const close = () => setPosition(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    // The panel is placed once, on opening, so it must not outlive the
    // button's position.
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function toggle() {
    if (open || !button.current) return close();
    const box = button.current.getBoundingClientRect();
    setPosition({ top: box.bottom + 4, right: document.documentElement.clientWidth - box.right });
  }

  return (
    <div
      ref={container}
      className="shrink-0"
      onBlur={(event) => {
        // Tabbing past the last item closes the menu. A tap that focuses
        // nothing has no related target and is left to the pointer handler.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={disrupted ? `Menu, ${disruptionCount(disruptions!.length)}` : "Menu"}
        className="relative grid h-11 w-11 place-items-center rounded-full text-muted transition-colors hover:bg-bg hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        {disrupted && (
          <span
            aria-hidden
            data-testid="disruption-dot"
            className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-danger"
          />
        )}
      </button>

      {open && (
        // Fixed, because the page's card clips what overflows it and a card
        // can be shorter than the menu.
        <div
          id={panelId}
          style={position}
          className="fixed z-20 w-60 divide-y divide-edge overflow-hidden rounded-xl border border-edge-strong bg-surface shadow-lg"
        >
          {favorite && <FavoriteItem choice={favorite} />}
          {status && (
            <Link href={status.href} onClick={close} className={ITEM}>
              Service status
              {disrupted && (
                <span className="text-sm font-medium text-danger">{disruptionCount(disruptions!.length)}</span>
              )}
            </Link>
          )}
          <Link href="/settings" onClick={close} className={ITEM}>Settings</Link>
          {about && <Link href="/about" onClick={close} className={ITEM}>About data</Link>}
        </div>
      )}
    </div>
  );
}

/** Toggles the board as a favorite. The menu stays open to show the change. */
function FavoriteItem({ choice }: { choice: BoardChoice }) {
  const { isFavorite, toggle } = useFavorites();
  const active = isFavorite(choice);
  return (
    <button type="button" onClick={() => toggle(choice)} className={ITEM}>
      {active ? "Remove from favorites" : "Add to favorites"}
      <svg
        viewBox="0 0 24 24"
        className={`h-5 w-5 shrink-0 ${active ? "text-[#f59e0b]" : "text-muted"}`}
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z" />
      </svg>
    </button>
  );
}
