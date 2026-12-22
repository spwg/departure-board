import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { StopList } from "@/components/StopList";
import {
  TrainLineProvider,
  TrainMenu,
  TrainTitle,
} from "@/components/TrainServiceStatus";
import { isNjtTrainId } from "@/lib/departures";
import { getStation } from "@/lib/stations";
import { decodeRouteParam } from "@/lib/routeParams";

/**
 * Not prerendered, unlike the station shells: train numbers are reassigned
 * daily and there is no fixed set of them to generate. `loading.tsx` supplies
 * the Suspense boundary the runtime params need.
 */
export async function generateMetadata({
  params,
}: PageProps<"/train/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Train ${decodeRouteParam(id)} stops` };
}

export default async function TrainPage({
  params,
  searchParams,
}: PageProps<"/train/[id]">) {
  const { id } = await params;
  const train = decodeRouteParam(id).trim();
  // This app shows NJ Transit trains only, however you arrive at the page.
  if (!isNjtTrainId(train)) notFound();

  // Which board sent you here, so the remaining-route list can mark where you
  // are standing; an unknown code degrades quietly.
  const { from } = await searchParams;
  const origin = typeof from === "string" ? getStation(from) : undefined;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col sm:py-6">
      <TrainLineProvider>
        <div className="flex flex-1 flex-col overflow-hidden border-edge bg-surface sm:flex-none sm:rounded-2xl sm:border sm:shadow-sm">
          <PageHeader menu={<TrainMenu train={train} from={origin?.code ?? ""} />}>
            <TrainTitle train={train} />
          </PageHeader>

          <StopList train={train} from={origin?.code ?? ""} />
        </div>
      </TrainLineProvider>
    </main>
  );
}
