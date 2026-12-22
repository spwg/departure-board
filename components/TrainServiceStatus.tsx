"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { lineName } from "@/lib/stations";
import { HeaderMenu } from "./HeaderMenu";
import { headerTitleClass } from "./PageHeader";

type TrainRoute = { lineCode: string | null; destination: string | null };

type TrainLine = TrainRoute & {
  setRoute: (route: TrainRoute) => void;
};

const TrainLineContext = createContext<TrainLine | null>(null);

/**
 * Shares a train's line and destination, known only once its stops load,
 * between the stop list that learns them and the header that shows them.
 */
export function TrainLineProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<TrainRoute>({ lineCode: null, destination: null });
  return (
    <TrainLineContext.Provider value={{ ...route, setRoute }}>
      {children}
    </TrainLineContext.Provider>
  );
}

/** Reports the train's route to the page's header; a no-op outside a provider. */
export function useReportTrainLine(lineCode: string | null, destination: string | null = null) {
  const setRoute = useContext(TrainLineContext)?.setRoute;
  useEffect(() => {
    setRoute?.({ lineCode, destination });
  }, [lineCode, destination, setRoute]);
}

/**
 * The header's name for the train: its number, then its line and destination
 * once the stops have loaded. The number is known from the URL, so the page is
 * named from the first paint.
 */
export function TrainTitle({ train }: { train: string }) {
  const route = useContext(TrainLineContext);
  const lineCode = route?.lineCode;
  return (
    <div className="min-w-0 flex-1 px-1">
      <h1 className={headerTitleClass(`Train ${train}`)}>Train {train}</h1>
      {lineCode && (
        <p className="text-sm leading-5 text-muted">
          {lineName(lineCode)}
          {route.destination ? ` · to ${route.destination}` : ""}
        </p>
      )}
    </div>
  );
}

/**
 * The train page's menu, with its line's service-status page as a station
 * board has the station's. That item appears once the train's line is known.
 */
export function TrainMenu({ train, from }: { train: string; from: string }) {
  const lineCode = useContext(TrainLineContext)?.lineCode;
  if (!lineCode) return <HeaderMenu />;

  const query = new URLSearchParams({ line: lineCode });
  if (from) query.set("from", from);
  return (
    <HeaderMenu
      status={{ scope: { lineCode }, href: `/train/${encodeURIComponent(train)}/status?${query}` }}
    />
  );
}
