import Link from "next/link";
import { HeaderMenu } from "@/components/HeaderMenu";

/**
 * Every card header's height. A station header holds exactly this, because
 * Subway direction headings pin directly beneath it on phones; other headers
 * start here and grow when a long title wraps.
 */
export const PAGE_HEADER_HEIGHT = "4.5rem";

/**
 * A header's title is the largest text on its page, above the destinations and
 * stops it heads. A name too long for one line on a phone (about 242px beside
 * Home and the menu) steps down so two lines still fit the fixed height.
 */
export function headerTitleClass(title: string): string {
  return `font-semibold tracking-tight sm:text-2xl sm:leading-7 ${
    title.length > 22 ? "text-lg leading-5" : "text-[1.375rem] leading-6"
  }`;
}

/**
 * The bar across the top of a page's card: Home, the page's name, and the
 * menu. One component so every page gets the same controls in the same places.
 * `menu` replaces the plain menu where a page adds its own items.
 * `sticky` keeps it on screen while a phone scrolls the page (loading
 * placeholders pass false); `fixedHeight` is for headers that must never grow.
 */
export function PageHeader({
  children,
  menu = <HeaderMenu />,
  sticky = true,
  fixedHeight = false,
}: {
  children: React.ReactNode;
  menu?: React.ReactNode;
  sticky?: boolean;
  fixedHeight?: boolean;
}) {
  return (
    <header
      className={`flex items-center gap-1 border-b border-edge px-3 sm:px-4 ${fixedHeight ? "" : "py-3"} ${
        sticky ? "sticky top-0 z-10 bg-surface sm:static" : ""
      }`}
      style={fixedHeight ? { height: PAGE_HEADER_HEIGHT } : { minHeight: PAGE_HEADER_HEIGHT }}
    >
      <HomeButton />
      {children}
      {menu}
    </header>
  );
}

/** Returns to Home, where search and Favorites live. */
function HomeButton() {
  return (
    <Link
      href="/"
      aria-label="Home"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-bg hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9v11a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9" />
      </svg>
    </Link>
  );
}
