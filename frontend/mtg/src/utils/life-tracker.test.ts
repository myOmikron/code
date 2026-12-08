import { afterEach, describe, expect, it, vi } from "vitest";
import type { LifeTrackerSettings, Seating } from "src/utils/life-tracker";
import {
    DEFAULT_LIFE_TRACKER_SETTINGS,
    PLAYER_COUNTS,
    SOLO_PLAYER_COUNT,
    emptyCommanderDamage,
    isEliminated,
    loadLifeTrackerGame,
    loadLifeTrackerSettings,
    opponentOrder,
    REBOOK_REACTION,
    rebookableHit,
    resizeCommanderDamage,
    saveLifeTrackerGame,
    saveLifeTrackerArrangement,
    saveLifeTrackerSettings,
    seatingFor,
    seatsFacing,
    trackHit,
    withHit,
} from "src/utils/life-tracker";

afterEach(() => vi.unstubAllGlobals());

/**
 * A minimal localStorage implementation backed by the supplied map
 *
 * @param values the mutable key/value backing store
 *
 * @returns a Storage-compatible wrapper
 */
function storage(values: Map<string, string>): Storage {
    return {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: (key) => values.delete(key),
        clear: () => values.clear(),
        key: (index) => [...values.keys()][index] ?? null,
        /** @returns number of keys currently stored */
        get length() {
            return values.size;
        },
    };
}

describe("life tracker seating", () => {
    it("seats one player per edge in the cross, whichever way round the screen lies", () => {
        for (const orientation of ["landscape", "portrait"] as const) {
            const cross = seatingFor(4, "cross", orientation);

            expect(cross.seats.map((placement) => placement.seat)).toEqual(["left", "top", "right", "bottom"]);
            expect(cross.flush).toBe(true);
        }
    });

    it("collides the middle pair sideways and lays the others on the edges", () => {
        const [first, second, third, fourth] = seatingFor(4, "cross", "landscape").seats;

        expect(first.area).toBe("col-start-1 row-start-2");
        expect(third.area).toBe("col-start-2 row-start-2");
        expect(second.area).toBe("col-span-2 row-start-1");
        expect(fourth.area).toBe("col-span-2 row-start-3");
    });

    it("gives a player counting alone the whole screen, read upright", () => {
        for (const orientation of ["landscape", "portrait"] as const) {
            for (const arrangement of ["sides", "cross"] as const) {
                const solo = seatingFor(SOLO_PLAYER_COUNT, arrangement, orientation);

                expect(solo.seats).toEqual([
                    { seat: "bottom", area: "col-start-1 row-start-1", center: { x: 0.5, y: 0.5 } },
                ]);
            }
        }
    });

    it("falls back to the sides for pods the cross was not built for", () => {
        expect(seatingFor(3, "cross", "landscape")).toEqual(seatingFor(3, "sides", "landscape"));
        expect(seatingFor(6, "cross", "portrait")).toEqual(seatingFor(6, "sides", "portrait"));
    });

    it("reads a wide screen across it", () => {
        expect(seatingFor(3, "sides", "landscape").seats.map((placement) => placement.seat)).toEqual([
            "top",
            "bottom",
            "bottom",
        ]);
        expect(seatingFor(4, "sides", "landscape").seats.map((placement) => placement.seat)).toEqual([
            "top",
            "top",
            "bottom",
            "bottom",
        ]);
    });

    it("turns the tiles that stand tall on an upright screen", () => {
        const three = seatingFor(3, "sides", "portrait");

        expect(three.seats.map((placement) => placement.seat)).toEqual(["top", "right", "left"]);
        expect(three.seats.map((placement) => placement.area)).toEqual([
            "col-span-2 row-start-1",
            "col-start-2 row-start-2",
            "col-start-1 row-start-2",
        ]);
    });

    it("keeps a full-width row read from the near edge", () => {
        for (const orientation of ["landscape", "portrait"] as const) {
            expect(seatingFor(2, "sides", orientation).seats.map((placement) => placement.seat)).toEqual([
                "top",
                "bottom",
            ]);
        }
        expect(seatingFor(5, "sides", "portrait").seats[3]?.seat).toBe("bottom");
    });

    it("turns the side seats and keeps them apart", () => {
        const sides = seatingFor(4, "sides", "portrait");

        expect(sides.seats.map((placement) => placement.seat)).toEqual(["left", "right", "right", "left"]);
        expect(sides.flush).toBe(false);
    });

    it("counts the side seats clockwise from the top left", () => {
        expect(seatingFor(4, "sides", "portrait").seats.map((placement) => placement.area)).toEqual([
            "col-start-1 row-start-1",
            "col-start-2 row-start-1",
            "col-start-2 row-start-2",
            "col-start-1 row-start-2",
        ]);
        expect(seatingFor(6, "sides", "portrait").seats.map((placement) => placement.area)).toEqual([
            "col-start-1 row-start-1",
            "col-start-2 row-start-1",
            "col-start-2 row-start-2",
            "col-start-2 row-start-3",
            "col-start-1 row-start-3",
            "col-start-1 row-start-2",
        ]);
        expect(seatingFor(6, "sides", "landscape").seats.map((placement) => placement.area)).toEqual([
            "col-start-1 row-start-1",
            "col-start-2 row-start-1",
            "col-start-3 row-start-1",
            "col-start-3 row-start-2",
            "col-start-2 row-start-2",
            "col-start-1 row-start-2",
        ]);
    });

    it("places one tile per player", () => {
        for (const orientation of ["landscape", "portrait"] as const) {
            for (const count of PLAYER_COUNTS) {
                expect(seatingFor(count, "sides", orientation).seats).toHaveLength(count);
            }
        }
    });
});

/**
 * Every table the tracker can lay out
 *
 * @returns one seating per pod size, arrangement and orientation
 */
function everySeating(): Array<Seating> {
    return ["landscape" as const, "portrait" as const].flatMap((orientation) =>
        ["sides" as const, "cross" as const].flatMap((arrangement) =>
            PLAYER_COUNTS.map((count) => seatingFor(count, arrangement, orientation)),
        ),
    );
}

describe("commander damage order", () => {
    it("runs clockwise from every edge of the cross", () => {
        const { seats } = seatingFor(4, "cross", "landscape");

        expect(opponentOrder(seats, 3)).toEqual([0, 1, 2]);
        expect(opponentOrder(seats, 1)).toEqual([2, 3, 0]);
        expect(opponentOrder(seats, 0)).toEqual([1, 2, 3]);
        expect(opponentOrder(seats, 2)).toEqual([3, 0, 1]);
    });

    it("starts with the player on the left, whichever way the tile is turned", () => {
        const { seats } = seatingFor(4, "sides", "landscape");

        expect(opponentOrder(seats, 3)).toEqual([0, 1, 2]);
        expect(opponentOrder(seats, 0)).toEqual([1, 2, 3]);
    });

    it("keeps a big pod in the turn order it plays in", () => {
        const { seats } = seatingFor(6, "sides", "portrait");

        expect(opponentOrder(seats, 0)).toEqual([1, 2, 3, 4, 5]);
        expect(opponentOrder(seats, 4)).toEqual([5, 0, 1, 2, 3]);
    });

    // The rotation above is only turn order because the seats are numbered
    // clockwise around the table. Nothing in a seating table says so out loud,
    // so this walks the tiles the players actually sit at and checks it.
    it("numbers every seating clockwise around the table", () => {
        for (const { seats } of everySeating()) {
            if (seats.length < 3) continue;

            const middle = {
                x: seats.reduce((sum, { center }) => sum + center.x, 0) / seats.length,
                y: seats.reduce((sum, { center }) => sum + center.y, 0) / seats.length,
            };
            // Screen coordinates run y downwards, which turns the usual
            // anticlockwise sweep of `atan2` into a clockwise one.
            const bearings = seats.map(({ center }) => Math.atan2(center.y - middle.y, center.x - middle.x));
            const steps = bearings.map((bearing, seat) => {
                const step = bearings[(seat + 1) % bearings.length] - bearing;
                return step <= 0 ? step + 2 * Math.PI : step;
            });

            // Every step forward and the whole lap coming to one turn: the
            // seats go round the table once, in order, and never double back.
            for (const step of steps) expect(step).toBeGreaterThan(0);
            expect(steps.reduce((lap, step) => lap + step, 0)).toBeCloseTo(2 * Math.PI);
        }
    });

    it("leaves a player counting alone without opponents", () => {
        const { seats } = seatingFor(SOLO_PLAYER_COUNT, "sides", "portrait");

        expect(opponentOrder(seats, 0)).toEqual([]);
    });

    it("leaves every player out of their own order", () => {
        for (const orientation of ["landscape", "portrait"] as const) {
            for (const count of PLAYER_COUNTS) {
                const { seats } = seatingFor(count, "sides", orientation);

                for (let player = 0; player < count; player++) {
                    const order = opponentOrder(seats, player);

                    expect(order).not.toContain(player);
                    expect(new Set(order).size).toBe(count - 1);
                }
            }
        }
    });
});

describe("seating the device holder", () => {
    it("puts the holder of a duel at the bottom, whichever seat they have", () => {
        const { seats } = seatingFor(2, "sides", "portrait");

        expect(seatsFacing(seats, 0).map((placement) => placement.seat)).toEqual(["bottom", "top"]);
        expect(seatsFacing(seats, 1)).toEqual(seats);
    });

    it("keeps the pod clockwise around the holder", () => {
        const { seats } = seatingFor(4, "cross", "landscape");
        const turned = seatsFacing(seats, 1);

        expect(turned[1].seat).toBe("bottom");
        expect(turned.map((placement) => placement.area)).toEqual(
            [...seats.slice(2), ...seats.slice(0, 2)].map((placement) => placement.area),
        );
    });

    it("leaves the table alone without a holder", () => {
        const { seats } = seatingFor(3, "sides", "portrait");

        expect(seatsFacing(seats, undefined)).toBe(seats);
    });
});

describe("life tracker settings", () => {
    it("keeps a stored setup", () => {
        const values = new Map<string, string>();
        vi.stubGlobal("localStorage", storage(values));

        saveLifeTrackerSettings({
            startingLife: 20,
            playerCount: 2,
            arrangement: "cross",
        });

        expect(loadLifeTrackerSettings()).toEqual({
            startingLife: 20,
            playerCount: 2,
            arrangement: "cross",
        });
    });

    it("keeps a setup for a player counting alone", () => {
        vi.stubGlobal("localStorage", storage(new Map()));

        saveLifeTrackerSettings({ startingLife: 20, playerCount: 1, arrangement: "sides" });

        expect(loadLifeTrackerSettings().playerCount).toBe(1);
    });

    it("keeps a typed starting total", () => {
        const values = new Map<string, string>();
        vi.stubGlobal("localStorage", storage(values));

        saveLifeTrackerSettings({
            startingLife: 13,
            playerCount: 4,
            arrangement: "sides",
        });

        expect(loadLifeTrackerSettings().startingLife).toBe(13);
    });

    it("keeps the stored pod and starting life when only the arrangement is saved", () => {
        vi.stubGlobal("localStorage", storage(new Map()));
        saveLifeTrackerSettings({ startingLife: 30, playerCount: 3, arrangement: "sides" });

        saveLifeTrackerArrangement("cross");

        expect(loadLifeTrackerSettings()).toEqual({ startingLife: 30, playerCount: 3, arrangement: "cross" });
    });

    it("replaces invalid stored fields with defaults", () => {
        const values = new Map([
            ["cardlens.life-tracker.v1", JSON.stringify({ startingLife: 0, playerCount: 9, arrangement: "circle" })],
        ]);
        vi.stubGlobal("localStorage", storage(values));

        expect(loadLifeTrackerSettings()).toEqual(DEFAULT_LIFE_TRACKER_SETTINGS);
    });

    it("opens on the defaults without stored settings", () => {
        vi.stubGlobal("localStorage", storage(new Map()));

        expect(loadLifeTrackerSettings()).toEqual(DEFAULT_LIFE_TRACKER_SETTINGS);
    });
});

describe("resuming a game", () => {
    const POD: LifeTrackerSettings = { startingLife: 40, playerCount: 4, arrangement: "sides" };

    /**
     * Puts a table into storage as if it had been left there
     *
     * @param game what was stored under the game key
     *
     * @returns the backing store, for asserting on what was written
     */
    function stored(game: unknown): Map<string, string> {
        const values = new Map([["cardlens.life-tracker.game.v1", JSON.stringify(game)]]);
        vi.stubGlobal("localStorage", storage(values));
        return values;
    }

    it("carries on with the totals and the damage the table was on", () => {
        vi.stubGlobal("localStorage", storage(new Map()));
        const damage = [
            [0, 7, 0, 0],
            [0, 0, 0, 0],
            [0, 0, 0, 21],
            [0, 0, 0, 0],
        ];

        saveLifeTrackerGame({ life: [33, 40, 19, 40], damage, deltas: { 2: -21 }, hits: {} });

        expect(loadLifeTrackerGame(POD)).toEqual({ life: [33, 40, 19, 40], damage, deltas: {}, hits: {} });
    });

    it("starts fresh when nothing was left behind", () => {
        vi.stubGlobal("localStorage", storage(new Map()));

        expect(loadLifeTrackerGame(POD)).toBeNull();
    });

    it("forgets a game old enough to be over", () => {
        const day = 24 * 60 * 60 * 1000;
        stored({ life: [12, 3, 40, 8], damage: emptyCommanderDamage(4), at: Date.now() - day });

        expect(loadLifeTrackerGame(POD)).toBeNull();
    });

    it("keeps a game from earlier the same evening", () => {
        const hours = 4 * 60 * 60 * 1000;
        stored({ life: [12, 3, 40, 8], damage: emptyCommanderDamage(4), at: Date.now() - hours });

        expect(loadLifeTrackerGame(POD)?.life).toEqual([12, 3, 40, 8]);
    });

    it("fits a stored table to a pod that has since shrunk", () => {
        stored({
            life: [33, 40, 19, 40],
            damage: [
                [0, 7, 0, 0],
                [0, 0, 0, 0],
                [0, 0, 0, 21],
                [0, 0, 0, 0],
            ],
            at: Date.now(),
        });

        expect(loadLifeTrackerGame({ ...POD, playerCount: 2 })).toEqual({
            life: [33, 40],
            damage: [
                [0, 7],
                [0, 0],
            ],
            deltas: {},
            hits: {},
        });
    });

    it("seats a player the stored table did not have on the starting total", () => {
        stored({ life: [33, 12], damage: emptyCommanderDamage(2), at: Date.now() });

        expect(loadLifeTrackerGame(POD)?.life).toEqual([33, 12, 40, 40]);
    });

    it("keeps a table that was counted below zero", () => {
        stored({ life: [-3, 40, 40, 40], damage: emptyCommanderDamage(4), at: Date.now() });

        expect(loadLifeTrackerGame(POD)?.life).toEqual([-3, 40, 40, 40]);
    });

    it("refuses anything that does not read as a table", () => {
        const cases: Array<unknown> = [
            { life: [40, 40], damage: emptyCommanderDamage(2) },
            { life: [], damage: [], at: Date.now() },
            { life: [40, "40"], damage: emptyCommanderDamage(2), at: Date.now() },
            { life: [40, 20.5], damage: emptyCommanderDamage(2), at: Date.now() },
            { life: [40, 40], damage: emptyCommanderDamage(3), at: Date.now() },
            {
                life: [40, 40],
                damage: [
                    [0, 0, 0],
                    [0, 0],
                ],
                at: Date.now(),
            },
            {
                life: [40, 40],
                damage: [
                    [0, -7],
                    [0, 0],
                ],
                at: Date.now(),
            },
            { life: [40, 40], at: Date.now() },
            "not a game at all",
        ];

        for (const broken of cases) {
            stored(broken);
            expect(loadLifeTrackerGame(POD)).toBeNull();
        }
    });

    it("survives storage the browser will not hand out", () => {
        vi.stubGlobal("localStorage", {
            getItem: () => {
                throw new Error("denied");
            },
            setItem: () => {
                throw new Error("denied");
            },
        });

        expect(() => saveLifeTrackerGame({ life: [40], damage: [[0]], deltas: {}, hits: {} })).not.toThrow();
        expect(loadLifeTrackerGame(POD)).toBeNull();
    });
});

describe("commander damage", () => {
    it("starts everyone on nothing taken", () => {
        expect(emptyCommanderDamage(3)).toEqual([
            [0, 0, 0],
            [0, 0, 0],
            [0, 0, 0],
        ]);
    });

    it("keeps what the seated players took when a seat is added", () => {
        const dealt = [
            [0, 7],
            [21, 0],
        ];

        expect(resizeCommanderDamage(dealt, 3)).toEqual([
            [0, 7, 0],
            [21, 0, 0],
            [0, 0, 0],
        ]);
    });

    it("drops the seats that left", () => {
        const dealt = [
            [0, 7, 3],
            [21, 0, 1],
            [2, 4, 0],
        ];

        expect(resizeCommanderDamage(dealt, 2)).toEqual([
            [0, 7],
            [21, 0],
        ]);
    });
});

describe("elimination", () => {
    it("keeps a player in while they hold a total", () => {
        expect(isEliminated(1, [0, 20, 0])).toBe(false);
    });

    it("counts a player on nothing out", () => {
        expect(isEliminated(0, [0, 0, 0])).toBe(true);
        expect(isEliminated(-3, [0, 0, 0])).toBe(true);
    });

    it("counts a lethal helping from one commander out", () => {
        expect(isEliminated(17, [0, 21, 0])).toBe(true);
    });
});

describe("ups, that was commander damage", () => {
    /** A moment to count time from, so nothing depends on the wall clock */
    const NOW = 1_700_000_000_000;

    it("carries a hit forward for the drawer to offer", () => {
        const hit = trackHit(undefined, -5, NOW);

        expect(hit).toEqual({ amount: 5, at: NOW });
        expect(rebookableHit(hit, NOW)).toBe(5);
    });

    it("counts a run of taps as the one hit the player means", () => {
        let hit = trackHit(undefined, -1, NOW);
        hit = trackHit(hit, -1, NOW + 200);
        hit = trackHit(hit, -1, NOW + 400);

        expect(hit).toEqual({ amount: 3, at: NOW + 400 });
    });

    it("starts over on a tap that comes in after the window", () => {
        const first = trackHit(undefined, -1, NOW);
        const later = trackHit(first, -6, NOW + REBOOK_REACTION + 1);

        expect(later).toEqual({ amount: 6, at: NOW + REBOOK_REACTION + 1 });
    });

    it("drops the hit as soon as the player gains life", () => {
        const hit = trackHit(undefined, -5, NOW);

        expect(trackHit(hit, 2, NOW + 100)).toBeUndefined();
    });

    it("offers nothing to a drawer opened after the window", () => {
        const hit = trackHit(undefined, -5, NOW);

        expect(rebookableHit(hit, NOW + REBOOK_REACTION)).toBe(5);
        expect(rebookableHit(hit, NOW + REBOOK_REACTION + 1)).toBeUndefined();
    });

    it("offers nothing to a player carrying no hit", () => {
        expect(rebookableHit(undefined, NOW)).toBeUndefined();
    });

    it("rewrites one seat's hit and leaves the rest of the table alone", () => {
        const hits = { 0: { amount: 3, at: NOW }, 1: { amount: 7, at: NOW } };

        expect(withHit(hits, 1, undefined)).toEqual({ 0: { amount: 3, at: NOW } });
        expect(withHit(hits, 2, { amount: 4, at: NOW })).toEqual({ ...hits, 2: { amount: 4, at: NOW } });
        expect(hits[1]).toEqual({ amount: 7, at: NOW });
    });

    it("ignores the removed opt-out in an older stored setup", () => {
        const values = new Map([
            [
                "cardlens.life-tracker.v1",
                JSON.stringify({ startingLife: 40, playerCount: 4, arrangement: "sides", rebook: false }),
            ],
        ]);
        vi.stubGlobal("localStorage", storage(values));

        expect(loadLifeTrackerSettings()).toEqual(DEFAULT_LIFE_TRACKER_SETTINGS);
        expect(loadLifeTrackerSettings()).not.toHaveProperty("rebook");
    });
});
