import { describe, expect, it, vi } from "vitest";
import { trainId } from "@/lib/boardLog";
import { normalizeDepartures, type RawDeparture } from "@/lib/departures";
import { InvalidTokenError } from "@/lib/njtApi";
import { collectPenn, holdPredictions, type CollectDeps } from "@/lib/pennCollect";
import { COLLECTOR_STATE_KEY, PREDICTIONS_KEY, agedDayKeys } from "@/lib/pennStore";

const NOW = Date.parse("2026-09-28T20:00:00.000Z");
const AT_PENN = { LATITUDE: "40.7506", LONGITUDE: "-73.9935" };
const raw = (train: string, track: string, minutes: number): RawDeparture => ({
  STATION_2CHAR: "NY", TRAIN_ID: train, LINECODE: "NE", LINE: "Northeast Corridor Line", LINEABBREVIATION: "NEC",
  DESTINATION: "Trenton", SCHED_DEP_DATE: "28-Sep-2026 04:" + String(minutes).padStart(2, "0") + ":00 PM", TRACK: track, STATUS: "in 5 Min", SEC_LATE: "0",
}) as unknown as RawDeparture;

/**
 * A Redis stand-in: GET answers with the stored collector state, the ageing
 * script with `table`, the save script by remembering the state it saves.
 */
function fakeRedis(table: string[] = ["P9\t9", "20"]) {
  let stored: string | null = null;
  return vi.fn(async (...command: Array<string | number>) => {
    if (command[0] === "GET") return command[1] === COLLECTOR_STATE_KEY ? stored : null;
    if (command[0] === "EVAL" && command[3] === "departure-board:penn-circuits:v2" && command[2] === 31) return table;
    if (command[0] === "EVAL") {
      stored = command[14] as string;
      return command.length - 19 - Number(command[18]);
    }
    return 1;
  }) as unknown as CollectDeps["redis"] & ReturnType<typeof vi.fn>;
}

function deps(overrides: Partial<CollectDeps> = {}): CollectDeps & { redis: ReturnType<typeof fakeRedis> } {
  return {
    redis: fakeRedis(),
    token: { get: vi.fn(async () => "token"), invalidate: vi.fn(async () => {}) },
    njt: {
      departures: vi.fn(async () => [raw("3861", "", 10), raw("3247", "7", 20)]),
      vehicles: vi.fn(async () => [{ ID: "3861", ICS_TRACK_CKT: "P9", ...AT_PENN }, { ID: "3247", ICS_TRACK_CKT: "P7", ...AT_PENN }, { ID: "9999", ICS_TRACK_CKT: "FAR" }]),
    },
    now: () => NOW,
    ...overrides,
  } as never;
}

const ageing = (redis: ReturnType<typeof fakeRedis>) =>
  redis.mock.calls.filter((call) => call[0] === "EVAL" && call[2] === 31);
const saves = (redis: ReturnType<typeof fakeRedis>) =>
  redis.mock.calls.filter((call) => call[0] === "EVAL" && call[2] === 6);

/** A save call's parts, by the positions saveCollection writes them in. */
function saved(call: unknown[]) {
  const pairings = Number(call[18]);
  return {
    keys: call.slice(3, 9),
    pollField: call[11] as string,
    setPollsExpiry: call[12],
    setPairingsExpiry: call[13],
    state: JSON.parse(call[14] as string),
    predictions: JSON.parse(call[16] as string),
    pairings: call.slice(19, 19 + pairings),
    entries: call.slice(19 + pairings).map((entry) => JSON.parse(entry as string)),
  };
}

describe("Penn collector", () => {
  it("records pairings, predicts unposted trains, logs the board and publishes predictions", async () => {
    const d = deps();
    const summary = await collectPenn(d);
    expect(summary).toMatchObject({ event: "penn-collect", departures: 2, predicted: 1, recorded: 1, logged: 2, vehicles: true, history: true, at: new Date(NOW).toISOString() });
    expect(d.njt.departures).toHaveBeenCalledWith("token", "NY");
    // One token read serves both NJ Transit calls.
    expect(d.token.get).toHaveBeenCalledTimes(1);

    const [age] = ageing(d.redis);
    expect(age.slice(4)).toEqual(agedDayKeys(NOW));

    const [save] = saves(d.redis);
    const parts = saved(save);
    expect(parts.keys).toEqual([
      "departure-board:penn-circuits:v2",
      "departure-board:penn-circuits:v2:day:2026-09-28",
      "departure-board:penn-board-log:v1:2026-09-28",
      "departure-board:penn-board-log:v1:polls:2026-09-28",
      COLLECTOR_STATE_KEY,
      PREDICTIONS_KEY,
    ]);
    expect(parts.pairings).toEqual(["P7\t7"]);
    expect(parts.pollField).toMatch(/:collector:ok$/);
    expect(parts.setPollsExpiry).toBe(1);
    expect(parts.setPairingsExpiry).toBe(1);
    expect(parts.predictions.at).toBe(new Date(NOW).toISOString());
    expect(Object.values(parts.predictions.predictions)).toEqual([expect.objectContaining({ circuit: "P9", predictedTrack: "9", confidence: 21 / 22 })]);
    expect(parts.entries[0]).toMatchObject({ kind: "first", source: "collector", trainNumber: "3861", shownTrack: "9", shownTrackKind: "predicted", shownConfidence: 95 });
    expect(parts.entries[1]).toMatchObject({ kind: "first", trainNumber: "3247", shownTrack: "7", shownTrackKind: "posted" });
    // The recorded pairing is in the carried history, so the next run need not reload it.
    expect(parts.state.table).toEqual(["P9\t9", "20", "P7\t7", "1"]);
    expect(parts.state.tableDay).toBe("2026-09-28");
  });

  it("logs only what changed on later runs, records each pairing once, and logs trains that leave", async () => {
    const d = deps();
    await collectPenn(d);
    // Same board a minute later: nothing to log, nothing new to record, and
    // the history is not reloaded.
    await collectPenn({ ...d, now: () => NOW + 60_000 });
    expect(ageing(d.redis)).toHaveLength(1);
    const second = saved(saves(d.redis)[1]);
    expect(second.entries).toEqual([]);
    expect(second.pairings).toEqual([]);
    expect(second.setPollsExpiry).toBe(0);

    // 3247 departs the board and 3861 gets its posted track.
    d.njt.departures = vi.fn(async () => [raw("3861", "9", 10)]);
    await collectPenn({ ...d, now: () => NOW + 120_000 });
    const third = saved(saves(d.redis)[2]);
    expect(third.entries).toEqual([
      expect.objectContaining({ kind: "change", id: "3861|2026-09-28T20:10:00.000Z", postedTrack: "9", shownTrackKind: "posted" }),
      { kind: "gone", v: 1, at: new Date(NOW + 120_000).toISOString(), source: "collector", id: "3247|2026-09-28T20:20:00.000Z" },
    ]);
    expect(third.pairings).toEqual(["P9\t9"]);
    expect(Object.keys(third.state.trains)).toEqual(["3861|2026-09-28T20:10:00.000Z"]);
  });

  it("does not record a pairing twice when its train briefly leaves the board", async () => {
    const d = deps();
    await collectPenn(d);
    expect(saved(saves(d.redis)[0]).pairings).toEqual(["P7\t7"]);
    // A full-screen station alert empties the board for a minute.
    const board = d.njt.departures;
    d.njt.departures = vi.fn(async () => []);
    await collectPenn({ ...d, now: () => NOW + 60_000 });
    d.njt.departures = board;
    await collectPenn({ ...d, now: () => NOW + 120_000 });
    const back = saved(saves(d.redis)[2]);
    expect(back.pairings).toEqual([]);
    // The trains are logged afresh, as when they first appeared.
    expect(back.entries.map((entry) => entry.kind)).toEqual(["first", "first"]);
    // A day later the same train number is a new run, and is recorded again.
    await collectPenn({ ...d, now: () => NOW + 13 * 60 * 60_000 });
    expect(saved(saves(d.redis).at(-1)!).pairings).toEqual(["P7\t7"]);
  });

  it("holds a prediction while the vehicle feed loses the train, until its track posts", async () => {
    const d = deps();
    const id = "3861|2026-09-28T20:10:00.000Z";
    await collectPenn(d);
    expect(saved(saves(d.redis)[0]).state.trains[id].held).toMatchObject({ predictedTrack: "9" });

    // The feed stops reporting 3861, as it often does while a train waits in Penn.
    d.njt.vehicles = vi.fn(async () => [{ ID: "3247", ICS_TRACK_CKT: "P7", ...AT_PENN }]);
    expect(await collectPenn({ ...d, now: () => NOW + 60_000 })).toMatchObject({ predicted: 1 });
    const gap = saved(saves(d.redis)[1]);
    expect(gap.predictions.predictions[id]).toMatchObject({ circuit: "P9", predictedTrack: "9" });
    expect(gap.entries).toEqual([
      expect.objectContaining({ kind: "change", id, circuit: null, shownTrack: "9", shownTrackKind: "predicted", shownConfidence: 95 }),
    ]);

    // Still lost a minute later: the prediction holds, and nothing new is logged.
    await collectPenn({ ...d, now: () => NOW + 120_000 });
    const still = saved(saves(d.redis)[2]);
    expect(still.predictions.predictions[id]).toMatchObject({ predictedTrack: "9" });
    expect(still.entries).toEqual([]);

    // The track posts, which ends the hold.
    d.njt.departures = vi.fn(async () => [raw("3861", "9", 10), raw("3247", "7", 20)]);
    expect(await collectPenn({ ...d, now: () => NOW + 180_000 })).toMatchObject({ predicted: 0 });
    const posted = saved(saves(d.redis)[3]);
    expect(posted.predictions.predictions).toEqual({});
    expect(posted.state.trains[id].held).toBeUndefined();
  });

  it("replaces a held prediction with a fresh one, and drops it when the train is cancelled", async () => {
    const d = deps({ redis: fakeRedis(["P9\t9", "20", "P4\t4", "20"]) });
    const id = "3861|2026-09-28T20:10:00.000Z";
    await collectPenn(d);
    d.njt.vehicles = vi.fn(async () => [{ ID: "3861", ICS_TRACK_CKT: "P4", ...AT_PENN }]);
    await collectPenn({ ...d, now: () => NOW + 60_000 });
    expect(saved(saves(d.redis)[1]).predictions.predictions[id]).toMatchObject({ circuit: "P4", predictedTrack: "4" });

    d.njt.vehicles = vi.fn(async () => []);
    d.njt.departures = vi.fn(async () => [{ ...raw("3861", "", 10), STATUS: "Cancelled" } as RawDeparture]);
    await collectPenn({ ...d, now: () => NOW + 120_000 });
    expect(saved(saves(d.redis)[2]).predictions.predictions).toEqual({});
  });

  it("neither publishes nor holds a prediction under 70%, but keeps an earlier confident one", async () => {
    const d = deps({ redis: fakeRedis(["P9\t9", "20", "MIX\t4", "6", "MIX\t5", "5"]) });
    const id = "3861|2026-09-28T20:10:00.000Z";
    const on = (circuit: string) => vi.fn(async () => [{ ID: "3861", ICS_TRACK_CKT: circuit, ...AT_PENN }]);
    d.njt.vehicles = on("MIX");
    expect(await collectPenn(d)).toMatchObject({ predicted: 0 });
    const first = saved(saves(d.redis)[0]);
    expect(first.state.trains[id].held).toBeUndefined();
    // The log still records the circuit and history behind the hidden prediction.
    expect(first.entries[0]).toMatchObject({ circuit: "MIX", shownTrack: null, history: { pairings: 11, topTrack: "4", topCount: 6 } });

    d.njt.vehicles = on("P9");
    await collectPenn({ ...d, now: () => NOW + 60_000 });
    d.njt.vehicles = on("MIX");
    await collectPenn({ ...d, now: () => NOW + 120_000 });
    expect(saved(saves(d.redis)[2]).predictions.predictions[id]).toMatchObject({ circuit: "P9", predictedTrack: "9" });
  });

  it("drops a held prediction under 70% left by an earlier version", () => {
    const [departure] = normalizeDepartures([raw("3861", "", 10)]);
    const held = (confidence: number) => ({ [trainId(departure)]: { held: { circuit: "MIX", atPenn: true, updatedAt: null, predictedTrack: "4", confidence } } });
    expect(holdPredictions([departure], held(0.28))[0].position).toBeUndefined();
    expect(holdPredictions([departure], held(0.9))[0].position?.predictedTrack).toBe("4");
  });

  it("still logs the board, marked unable to predict, when the vehicle feed fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const d = deps({ njt: { departures: vi.fn(async () => [raw("3861", "", 10)]), vehicles: vi.fn(async () => { throw new Error("down"); }) } });
    expect(await collectPenn(d)).toMatchObject({ vehicles: false, history: false, predicted: 0 });
    expect(ageing(d.redis)).toHaveLength(0);
    const parts = saved(saves(d.redis)[0]);
    expect(parts.pollField).toMatch(/:collector:no-vehicles$/);
    expect(parts.predictions.predictions).toEqual({});
  });

  it("reads positions only for the board's trains, and stays healthy when none are running", async () => {
    const d = deps({ njt: { departures: vi.fn(async () => [raw("3861", "", 10)]), vehicles: vi.fn(async () => [{ ID: "9999", ICS_TRACK_CKT: "FAR" }]) } });
    expect(await collectPenn(d)).toMatchObject({ vehicles: true, history: true, predicted: 0 });
    expect(ageing(d.redis)).toHaveLength(1); // no pairings, but the history still loads
    const parts = saved(saves(d.redis)[0]);
    expect(parts.pollField).toMatch(/:collector:ok$/);
    expect(parts.entries[0]).toMatchObject({ trainNumber: "3861", circuit: null });
  });

  it("replaces a rejected token once and retries", async () => {
    const get = vi.fn().mockResolvedValueOnce("stale").mockResolvedValue("fresh");
    const departures = vi.fn(async (token: string) => { if (token === "stale") throw new InvalidTokenError(token); return [raw("3861", "", 10)]; });
    const vehicles = vi.fn(async (token: string) => { if (token === "stale") throw new InvalidTokenError(token); return []; });
    const d = deps({ token: { get, invalidate: vi.fn(async () => {}) }, njt: { departures, vehicles } });
    await collectPenn(d);
    // Both calls were rejected, but the token is replaced only once.
    expect(d.token.invalidate).toHaveBeenCalledTimes(1);
    expect(d.token.invalidate).toHaveBeenCalledWith("stale");
    expect(get).toHaveBeenCalledTimes(2);
    expect(departures).toHaveBeenLastCalledWith("fresh", "NY");
    expect(vehicles).toHaveBeenLastCalledWith("fresh");
  });

  it("writes nothing when the board itself cannot load", async () => {
    const d = deps({ njt: { departures: vi.fn(async () => { throw new Error("NJT down"); }), vehicles: vi.fn(async () => []) } });
    await expect(collectPenn(d)).rejects.toThrow("NJT down");
    expect(d.redis).not.toHaveBeenCalled();
  });
});
