import { lineName } from "@/lib/stations";

/**
 * The names of the lines serving a station. A phone has room for only a couple
 * beneath the station's name, so a busier station leaves them to screen readers
 * there; the departure rows name each train's line anyway.
 */
export function NjtLines({ lines }: { lines: string[] }) {
  return (
    // Inline items so a long list ends in an ellipsis rather than a cut word.
    <ul className={`min-w-0 truncate text-sm leading-5 text-muted ${lines.length > 2 ? "sr-only sm:not-sr-only sm:truncate" : ""}`}>
      {lines.map((line, index) => (
        <li key={line} className="inline">
          {index > 0 && <span aria-hidden> · </span>}
          {lineName(line)}
        </li>
      ))}
    </ul>
  );
}
