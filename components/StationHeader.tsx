import Link from "next/link";
import { HeaderMenu } from "@/components/HeaderMenu";
import { PAGE_HEADER_HEIGHT, PageHeader, headerTitleClass } from "@/components/PageHeader";
import type { BoardChoice } from "@/lib/boardChoices";

/**
 * The header's fixed height. Direction headings pin directly beneath it on
 * phones, so the header must not grow with its content — a taller header
 * would leave rows showing through the gap, a shorter one would overlap them.
 */
export const STATION_HEADER_HEIGHT = PAGE_HEADER_HEIGHT;

/**
 * One station's header: its name with the routes that serve it, between Home
 * and a menu that can favorite the station. `titleHref` links the name back to
 * the station's main board from one of its sub-pages; `status` adds the
 * station's service status to the menu.
 */
export function StationHeader({
  name,
  titleHref,
  routes,
  choice,
  status,
}: {
  name: string;
  titleHref?: string;
  routes: React.ReactNode;
  choice: BoardChoice;
  status?: React.ComponentProps<typeof HeaderMenu>["status"];
}) {
  return (
    <PageHeader fixedHeight menu={<HeaderMenu favorite={choice} status={status} />}>
      <div className="min-w-0 flex-1 px-1">
        <h1 className={`line-clamp-2 break-words ${headerTitleClass(name)}`}>
          {titleHref ? (
            <Link
              href={titleHref}
              className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              {name}
            </Link>
          ) : name}
        </h1>
        <div className="mt-0.5 flex min-w-0 items-center overflow-hidden">{routes}</div>
      </div>
    </PageHeader>
  );
}
