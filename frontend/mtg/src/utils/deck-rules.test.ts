import { describe, expect, it } from "vitest";
import {
    Visibility,
    type BracketRulesResponse,
    type DeckCardResponse,
    type DeckResponse,
    type FormatRulesResponse,
} from "src/api/generated";
import {
    bracketBreaks,
    checkBracket,
    checkDeck,
    deckRuleZero,
    detectedBracket,
    hasRuleZero,
    houseRulesSummary,
    playedBracket,
    ruleZeroCount,
    ruleZeroSave,
    type BracketCandidate,
    type BracketCounts,
    type BracketRuleCheck,
    type DeckLegality,
    type RuleZeroForm,
    type SlotViolation,
} from "src/utils/deck-rules";

/**
 * One bracket, named by number and given the rules it asks for
 *
 * @param number which bracket
 * @param rules what it tolerates
 *
 * @returns the bracket
 */
function bracket(number: number, rules: Partial<BracketRulesResponse> = {}): BracketRulesResponse {
    return {
        number,
        slug: `b${number}`,
        max_game_changers: null,
        max_fast_mana: null,
        mass_land_denial: true,
        extra_turns: "any",
        combos: "any",
        ...rules,
    };
}

/** The five brackets as the webserver states them */
const BRACKETS = [
    bracket(1, {
        max_game_changers: 0,
        max_fast_mana: 0,
        mass_land_denial: false,
        extra_turns: "no-chaining",
        combos: "no-two-card",
    }),
    bracket(2, {
        max_game_changers: 0,
        max_fast_mana: 0,
        mass_land_denial: false,
        extra_turns: "no-chaining",
        combos: "no-two-card",
    }),
    bracket(3, {
        max_game_changers: 3,
        max_fast_mana: 0,
        mass_land_denial: false,
        extra_turns: "no-chaining",
        combos: "no-two-card",
    }),
    bracket(4, { max_game_changers: 6, max_fast_mana: 3, mass_land_denial: false }),
    bracket(5),
];

/** The five rungs, named rather than indexed: `BRACKETS[1]` is bracket 2 */
const [EXHIBITION, BATTLECRUISER, CLASH, HIGH_POWER, UNLIMITED] = BRACKETS;

/**
 * A counted deck, as far as the bracket rules read it
 *
 * @param counts what the catalog flagged
 *
 * @returns the legality
 */
function counted(counts: Partial<BracketCounts>): DeckLegality {
    return {
        deck: [],
        slots: new Map(),
        allowedColors: [],
        colorsOverruled: false,
        cards: 100,
        gameChangers: [],
        fastMana: [],
        massLandDenial: [],
        extraTurns: [],
        // Derived by `checkDeck` from the extra-turn cards, so a fixture that
        // names two of them without saying so would be a deck that cannot be
        // built.
        chainsExtraTurns: (counts.extraTurns ?? []).length > 1,
        combos: null,
        houseRules: [],
        ...counts,
    };
}

/**
 * A deck header, filled with placeholder values `checkDeck` does not read
 * when called without format rules
 *
 * @param overrides fields to set
 *
 * @returns the deck
 */
function deckHeader(overrides: Partial<DeckResponse> = {}): DeckResponse {
    return {
        allow_banned: false,
        allow_duplicates: false,
        allow_extra_commanders: false,
        can_redo: false,
        can_undo: false,
        created_at: "2024-01-01T00:00:00Z",
        format: "commander",
        name: "Test deck",
        uuid: "deck-1",
        visibility: Visibility.Private,
        ...overrides,
    };
}

/**
 * A Main-zone slot for a card the catalog flags as a Game Changer
 *
 * @param oracle the card's oracle id, shared by two printings of the same card
 * @param printing the printing id, so two calls can name two different prints
 *
 * @returns the slot
 */
function gameChangerSlot(oracle: string, printing: string): DeckCardResponse {
    return {
        card: { oracle_id: oracle, name: "Rhystic Study", game_changer: true } as DeckCardResponse["card"],
        foil: false,
        printing,
        quantity: 1,
        tags: [],
        uuid: printing,
        zone: "Main" as DeckCardResponse["zone"],
    };
}

/**
 * What a format asks, filled with Commander's rules
 *
 * @param overrides fields to set
 *
 * @returns the rules
 */
function formatRules(overrides: Partial<FormatRulesResponse> = {}): FormatRulesResponse {
    return {
        color_identity_locked: true,
        has_brackets: true,
        commander: { kind: "required", min: 1, max: 1 },
        deck_size: { kind: "exactly", cards: 100 },
        max_copies: 1,
        // Commander publishes none of these, and the formats that do have them
        // fetched rather than declared — so the default is "nothing to say".
        role_bans: { commander: [], partner: [], companion: [], pairings: [] },
        sideboard: 0,
        slug: "commander",
        ...overrides,
    };
}

/**
 * A Main-zone slot holding some number of copies of one card
 *
 * @param oracle the card's oracle id
 * @param name the card's name
 * @param quantity how many copies the slot holds
 * @param typeLine the card's type line, which is what tells a basic land apart
 *
 * @returns the slot
 */
function copiesSlot(oracle: string, name: string, quantity: number, typeLine = "Creature — Rat"): DeckCardResponse {
    return {
        card: {
            oracle_id: oracle,
            name,
            type_line: typeLine,
            color_identity: "",
            legal_formats: ["commander"],
        } as DeckCardResponse["card"],
        foil: false,
        printing: `${oracle}-printing`,
        quantity,
        tags: [],
        uuid: `${oracle}-slot`,
        zone: "Main" as DeckCardResponse["zone"],
    };
}

/**
 * A Main-zone slot for a card the catalog does not list as Commander-legal
 *
 * @param oracle the card's oracle id
 * @param name the card's name
 *
 * @returns the slot
 */
function bannedSlot(oracle: string, name: string): DeckCardResponse {
    return {
        card: {
            oracle_id: oracle,
            name,
            type_line: "Artifact",
            color_identity: "",
            legal_formats: ["vintage"],
        } as DeckCardResponse["card"],
        foil: false,
        printing: `${oracle}-printing`,
        quantity: 1,
        tags: [],
        uuid: `${oracle}-slot`,
        zone: "Main" as DeckCardResponse["zone"],
    };
}

/**
 * A command-zone slot holding one legendary creature
 *
 * @param oracle the card's oracle id
 * @param name the card's name
 *
 * @returns the slot
 */
function commanderSlot(oracle: string, name: string): DeckCardResponse {
    return {
        card: {
            oracle_id: oracle,
            name,
            type_line: "Legendary Creature — Human",
            color_identity: "W",
            legal_formats: ["commander"],
        } as DeckCardResponse["card"],
        foil: false,
        printing: `${oracle}-printing`,
        quantity: 1,
        tags: [],
        uuid: `${oracle}-slot`,
        zone: "Commander" as DeckCardResponse["zone"],
    };
}

/** Relentless Rats, whose text lets a deck hold any number of it */
const RELENTLESS_RATS = "104ea189-14cd-420f-afdc-57b0f827ab8e";
/** Seven Dwarves, whose text lets a deck hold seven of it and no more */
const SEVEN_DWARVES = "526ca4a9-3f50-4f7a-8169-2bda95792401";

/**
 * What `checkDeck` faults one slot for, read against Commander's rules
 *
 * @param slot the only slot in the deck
 *
 * @returns its remarks, empty when it has none
 */
function remarksFor(slot: DeckCardResponse): Array<SlotViolation> {
    return checkDeck(deckHeader(), [slot], formatRules()).slots.get(slot.uuid) ?? [];
}

describe("checkDeck", () => {
    it("dedupes Game Changers by oracle id, not by printing", () => {
        const legality = checkDeck(
            deckHeader(),
            [gameChangerSlot("oracle-1", "printing-1"), gameChangerSlot("oracle-1", "printing-2")],
            undefined,
        );
        expect(legality.gameChangers).toEqual(["Rhystic Study"]);
    });

    it("lets a card whose own text says so be played in any number", () => {
        const remarks = remarksFor(copiesSlot(RELENTLESS_RATS, "Relentless Rats", 21));
        expect(remarks.some((remark) => remark.kind === "too-many")).toBe(false);
    });

    it("holds a card that names a number to that number", () => {
        expect(remarksFor(copiesSlot(SEVEN_DWARVES, "Seven Dwarves", 8))).toContainEqual({
            kind: "too-many",
            copies: 8,
            allowed: 7,
        });
        const atSeven = remarksFor(copiesSlot(SEVEN_DWARVES, "Seven Dwarves", 7));
        expect(atSeven.some((remark) => remark.kind === "too-many")).toBe(false);
    });

    it("still faults an ordinary card at two copies in Commander", () => {
        expect(remarksFor(copiesSlot("oracle-sol-ring", "Sol Ring", 2))).toContainEqual({
            kind: "too-many",
            copies: 2,
            allowed: 1,
        });
    });

    it("leaves basic lands uncounted", () => {
        const remarks = remarksFor(copiesSlot("oracle-mountain", "Mountain", 30, "Basic Land — Mountain"));
        expect(remarks.some((remark) => remark.kind === "too-many")).toBe(false);
    });
});

describe("deckRuleZero", () => {
    it("reads the flags the deck carries", () => {
        expect(deckRuleZero(deckHeader({ allow_duplicates: true, deck_size: 60 }))).toStrictEqual({
            extraCommanders: false,
            duplicates: true,
            banned: false,
            deckSize: 60,
        });
    });

    it("says a deck played by the book records nothing", () => {
        expect(ruleZeroCount(deckHeader())).toBe(0);
        expect(hasRuleZero(deckHeader())).toBe(false);
    });

    it("counts the colour override as a deviation of its own", () => {
        expect(ruleZeroCount(deckHeader({ allowed_color_identity: "WU" }))).toBe(1);
        expect(hasRuleZero(deckHeader({ allowed_color_identity: "WU" }))).toBe(true);
    });

    it("counts every deviation a deck records, a colourless claim included", () => {
        const deck = deckHeader({
            allow_banned: true,
            allow_duplicates: true,
            allow_extra_commanders: true,
            allowed_color_identity: "",
            deck_size: 60,
        });
        expect(ruleZeroCount(deck)).toBe(5);
    });
});

/**
 * The Rule 0 dialog's form as it opens on a deck played by the book
 *
 * @param overrides what the reader changed
 *
 * @returns the form
 */
function ruleZeroForm(overrides: Partial<RuleZeroForm> = {}): RuleZeroForm {
    return {
        follow: true,
        colors: [],
        extraCommanders: false,
        duplicates: false,
        banned: false,
        deckSize: "",
        ...overrides,
    };
}

describe("ruleZeroSave", () => {
    it("asks for nothing when the form was not touched", () => {
        expect(ruleZeroSave(deckHeader(), ruleZeroForm())).toBeNull();
    });

    it("writes the whole form when only the colours moved", () => {
        const save = ruleZeroSave(deckHeader(), ruleZeroForm({ follow: false, colors: ["G", "U"] }));
        expect(save).toStrictEqual({
            colors: "UG",
            allow_extra_commanders: false,
            allow_duplicates: false,
            allow_banned: false,
            deck_size: null,
        });
    });

    it("hands the colours back to the commander", () => {
        const deck = deckHeader({ allowed_color_identity: "UG" });
        expect(ruleZeroSave(deck, ruleZeroForm({ colors: ["U", "G"] }))?.colors).toBeNull();
    });

    it("keeps the colours the deck claims when only a switch moved", () => {
        const deck = deckHeader({ allowed_color_identity: "UG" });
        const save = ruleZeroSave(deck, ruleZeroForm({ follow: false, colors: ["U", "G"], duplicates: true }));
        expect(save).toStrictEqual({
            colors: "UG",
            allow_extra_commanders: false,
            allow_duplicates: true,
            allow_banned: false,
            deck_size: null,
        });
    });

    it("writes both halves in one request when both moved", () => {
        const save = ruleZeroSave(deckHeader(), ruleZeroForm({ follow: false, colors: ["W"], banned: true }));
        expect(save?.colors).toBe("W");
        expect(save?.allow_banned).toBe(true);
    });

    it("reads an empty size field as the format's own rule", () => {
        const save = ruleZeroSave(deckHeader({ deck_size: 60 }), ruleZeroForm({ deckSize: "" }));
        expect(save?.deck_size).toBeNull();
        expect(save?.colors).toBeNull();
    });

    it("keeps a size the deck already carries out of the request", () => {
        expect(ruleZeroSave(deckHeader({ deck_size: 60 }), ruleZeroForm({ deckSize: "60" }))).toBeNull();
    });
});

describe("checkDeck under house rules", () => {
    it("waives the copy limit and says which card it covers", () => {
        const slot = copiesSlot("oracle-sol-ring", "Sol Ring", 2);
        const legality = checkDeck(deckHeader({ allow_duplicates: true }), [slot], formatRules());
        expect(legality.slots.get(slot.uuid) ?? []).toStrictEqual([]);
        expect(legality.houseRules).toContainEqual({ kind: "duplicates", cards: ["Sol Ring"] });
    });

    it("leaves a card its own text frees out of the agreed duplicates", () => {
        const slot = copiesSlot(RELENTLESS_RATS, "Relentless Rats", 21);
        const legality = checkDeck(deckHeader({ allow_duplicates: true }), [slot], formatRules());
        expect(legality.houseRules).toStrictEqual([]);
    });

    it("waives the format's legality and says which card it covers", () => {
        const slot = bannedSlot("oracle-black-lotus", "Black Lotus");
        const legality = checkDeck(deckHeader({ allow_banned: true }), [slot], formatRules());
        expect(legality.slots.get(slot.uuid) ?? []).toStrictEqual([]);
        expect(legality.houseRules).toContainEqual({ kind: "banned", cards: ["Black Lotus"] });
    });

    it("still faults a card the format does not list without the agreement", () => {
        const slot = bannedSlot("oracle-black-lotus", "Black Lotus");
        const legality = checkDeck(deckHeader(), [slot], formatRules());
        expect(legality.slots.get(slot.uuid)).toContainEqual({ kind: "not-legal" });
        expect(legality.houseRules).toStrictEqual([]);
    });

    it("measures the deck against the agreed size instead of the format's", () => {
        const legality = checkDeck(deckHeader({ deck_size: 60 }), [], formatRules());
        expect(legality.deck).toContainEqual({ kind: "deck-size", have: 0, want: 60, exact: true });
        expect(legality.houseRules).toContainEqual({ kind: "deck-size", want: 60 });
    });

    it("stops asking for the format's number once a size is agreed", () => {
        const sixty = copiesSlot("oracle-mountain", "Mountain", 60, "Basic Land — Mountain");
        const legality = checkDeck(deckHeader({ deck_size: 60 }), [sixty], formatRules());
        expect(legality.deck.some((violation) => violation.kind === "deck-size")).toBe(false);
    });

    it("seats more commanders than the format does", () => {
        const zone = [commanderSlot("oracle-tana", "Tana"), commanderSlot("oracle-tymna", "Tymna")];
        const legality = checkDeck(deckHeader({ allow_extra_commanders: true }), zone, formatRules());
        expect(legality.deck.some((violation) => violation.kind === "commander-count")).toBe(false);
        expect(legality.houseRules).toContainEqual({ kind: "commanders", have: 2 });
    });

    it("still remarks on an empty command zone", () => {
        const legality = checkDeck(deckHeader({ allow_extra_commanders: true }), [], formatRules());
        expect(legality.deck).toContainEqual({ kind: "commander-count", have: 0, min: 1, max: 1 });
        expect(legality.houseRules).toStrictEqual([]);
    });

    it("states the claimed colours", () => {
        const legality = checkDeck(deckHeader({ allowed_color_identity: "UG" }), [], formatRules());
        expect(legality.houseRules).toContainEqual({ kind: "colors", colors: "UG" });
    });

    it("says nothing about an agreement that is covering nothing", () => {
        const deck = deckHeader({ allow_banned: true, allow_duplicates: true, allow_extra_commanders: true });
        const legality = checkDeck(deck, [copiesSlot("oracle-sol-ring", "Sol Ring", 1)], formatRules());
        expect(legality.houseRules).toStrictEqual([]);
    });

    it("says nothing at all for a format without rules", () => {
        const deck = deckHeader({ allow_banned: true, allowed_color_identity: "U", deck_size: 60 });
        expect(checkDeck(deck, [], undefined).houseRules).toStrictEqual([]);
    });
});

describe("houseRulesSummary", () => {
    it("reads what the deck is playing under, in the order it is stated", () => {
        const deck = deckHeader({ allowed_color_identity: "R", deck_size: 60 });
        const cards = [copiesSlot("oracle-sol-ring", "Sol Ring", 1)];
        expect(houseRulesSummary(deck, cards, formatRules())).toStrictEqual([
            { kind: "colors", colors: "R" },
            { kind: "deck-size", want: 60 },
        ]);
    });
});

/**
 * One rule out of a bracket's checks, found by its kind
 *
 * @param checks what {@link checkBracket} read
 * @param kind the rule
 *
 * @returns the check, `undefined` when the bracket leaves the rule out
 */
function rule(checks: Array<BracketRuleCheck>, kind: BracketRuleCheck["kind"]): BracketRuleCheck | undefined {
    return checks.find((check) => check.kind === kind);
}

describe("checkBracket", () => {
    it("leaves the combo rule out while its answer is missing", () => {
        const checks = checkBracket(counted({}), CLASH);
        expect(checks.map((check) => check.kind)).toStrictEqual([
            "game-changers",
            "fast-mana",
            "mass-land-denial",
            "extra-turns",
        ]);
        expect(checks.every((check) => check.kept)).toBe(true);
    });

    it("leaves the fast mana rule out where no Game Changer is played at all", () => {
        const checks = checkBracket(counted({ combos: [] }), EXHIBITION);
        expect(checks.map((check) => check.kind)).toStrictEqual([
            "game-changers",
            "mass-land-denial",
            "extra-turns",
            "combos",
        ]);
    });

    it("reads the combo rule once the graph has answered, an empty answer included", () => {
        expect(rule(checkBracket(counted({ combos: [] }), EXHIBITION), "combos")).toStrictEqual({
            kind: "combos",
            kept: true,
            have: 0,
            allowed: 0,
            cards: [],
            names: [],
            step: "limited",
            breaking: 0,
        });
    });

    it("breaks on a two-card combo, named by its pieces", () => {
        const combo = ["Thassa's Oracle", "Demonic Consultation"];
        expect(rule(checkBracket(counted({ combos: [combo] }), CLASH), "combos")).toStrictEqual({
            kind: "combos",
            kept: false,
            have: 1,
            allowed: 0,
            cards: ["Thassa's Oracle + Demonic Consultation"],
            names: ["Thassa's Oracle", "Demonic Consultation"],
            step: "limited",
            breaking: 1,
        });
    });

    it("counts only the pairs in brackets 1 to 3", () => {
        const combos = [
            ["Devoted Druid", "Vizier of Remedies", "Walking Ballista"],
            ["Kinnan, Bonder Prodigy", "Basalt Monolith"],
        ];
        for (const bracket of [EXHIBITION, BATTLECRUISER, CLASH]) {
            expect(rule(checkBracket(counted({ combos }), bracket), "combos")).toMatchObject({
                kept: false,
                have: 2,
                breaking: 1,
            });
            expect(rule(checkBracket(counted({ combos: [combos[0]] }), bracket), "combos")?.kept).toBe(true);
        }
    });

    it("tolerates combos from High-Power up", () => {
        expect(rule(checkBracket(counted({ combos: [["A", "B"]] }), HIGH_POWER), "combos")).toMatchObject({
            kept: true,
            allowed: null,
            step: "any",
        });
    });

    it("counts the Game Changers against the bracket's ceiling", () => {
        const checks = checkBracket(counted({ gameChangers: ["Rhystic Study", "Cyclonic Rift"] }), CLASH);
        expect(rule(checks, "game-changers")).toStrictEqual({
            kind: "game-changers",
            kept: true,
            have: 2,
            allowed: 3,
            cards: ["Rhystic Study", "Cyclonic Rift"],
            names: ["Rhystic Study", "Cyclonic Rift"],
            step: "limited",
            breaking: 0,
        });
        expect(
            rule(
                checkBracket(counted({ gameChangers: ["Rhystic Study", "Cyclonic Rift"] }), BATTLECRUISER),
                "game-changers",
            ),
        ).toMatchObject({ kept: false, breaking: 2 });
    });

    it("seats six Game Changers at High-Power, and no seventh", () => {
        const six = ["a", "b", "c", "d", "e", "f"];
        expect(rule(checkBracket(counted({ gameChangers: six }), HIGH_POWER), "game-changers")?.kept).toBe(true);
        expect(rule(checkBracket(counted({ gameChangers: [...six, "g"] }), HIGH_POWER), "game-changers")).toMatchObject(
            { kept: false, allowed: 6, breaking: 1 },
        );
    });

    it("plays no fast mana Game Changer at Clash, and three at High-Power", () => {
        const fast = counted({ gameChangers: ["Mox Diamond"], fastMana: ["Mox Diamond"] });
        expect(rule(checkBracket(fast, CLASH), "fast-mana")).toStrictEqual({
            kind: "fast-mana",
            kept: false,
            have: 1,
            allowed: 0,
            cards: ["Mox Diamond"],
            names: ["Mox Diamond"],
            step: "none",
            breaking: 1,
        });
        const four = ["Chrome Mox", "Mana Vault", "Mox Diamond", "Mox Opal"];
        expect(
            rule(checkBracket(counted({ gameChangers: four, fastMana: four.slice(0, 3) }), HIGH_POWER), "fast-mana"),
        ).toMatchObject({
            kept: true,
            step: "limited",
            allowed: 3,
        });
        expect(
            rule(checkBracket(counted({ gameChangers: four, fastMana: four }), HIGH_POWER), "fast-mana"),
        ).toMatchObject({
            kept: false,
            breaking: 1,
        });
    });

    it("reads a tolerated rule as no limit at all", () => {
        const checks = checkBracket(
            counted({
                gameChangers: ["Mox Diamond"],
                fastMana: ["Mox Diamond"],
                massLandDenial: ["Armageddon"],
                extraTurns: ["Time Warp", "Temporal Manipulation"],
            }),
            UNLIMITED,
        );
        expect(checks.map((check) => check.allowed)).toStrictEqual([null, null, null, null]);
        expect(checks.every((check) => check.kept)).toBe(true);
    });

    it("plays no mass land denial below Unlimited", () => {
        expect(
            rule(checkBracket(counted({ massLandDenial: ["Armageddon"] }), HIGH_POWER), "mass-land-denial"),
        ).toStrictEqual({
            kind: "mass-land-denial",
            kept: false,
            have: 1,
            allowed: 0,
            cards: ["Armageddon"],
            names: ["Armageddon"],
            step: "none",
            breaking: 1,
        });
    });

    it("seats one extra turn in brackets 1 to 3, and faults the chain", () => {
        for (const bracket of [EXHIBITION, BATTLECRUISER, CLASH]) {
            expect(rule(checkBracket(counted({ extraTurns: ["Time Warp"] }), bracket), "extra-turns")).toMatchObject({
                kept: true,
                have: 1,
                step: "limited",
                breaking: 0,
            });
            expect(
                rule(
                    checkBracket(counted({ extraTurns: ["Time Warp", "Temporal Manipulation"] }), bracket),
                    "extra-turns",
                ),
            ).toMatchObject({ kept: false, have: 2, step: "limited", breaking: 2 });
        }
    });
});

describe("playedBracket", () => {
    it("puts a deck that breaks nothing in the lowest bracket", () => {
        expect(playedBracket(counted({}), BRACKETS)).toBe(1);
    });

    it("climbs to the first bracket that tolerates what the deck plays", () => {
        expect(playedBracket(counted({ gameChangers: ["Rhystic Study"] }), BRACKETS)).toBe(3);
        expect(playedBracket(counted({ gameChangers: ["a", "b", "c", "d"] }), BRACKETS)).toBe(4);
        expect(playedBracket(counted({ gameChangers: ["a", "b", "c", "d", "e", "f", "g"] }), BRACKETS)).toBe(5);
        expect(playedBracket(counted({ extraTurns: ["Time Warp"] }), BRACKETS)).toBe(1);
        expect(playedBracket(counted({ extraTurns: ["Time Warp", "Capture of Jingzhou"] }), BRACKETS)).toBe(4);
        expect(playedBracket(counted({ massLandDenial: ["Armageddon"] }), BRACKETS)).toBe(5);
    });

    it("climbs to High-Power on a single fast mana Game Changer", () => {
        expect(playedBracket(counted({ gameChangers: ["Mox Diamond"], fastMana: ["Mox Diamond"] }), BRACKETS)).toBe(4);
    });

    it("climbs on a complete two-card combo, and only on an answered one", () => {
        expect(playedBracket(counted({ combos: [["A", "B"]] }), BRACKETS)).toBe(4);
        expect(playedBracket(counted({ combos: null }), BRACKETS)).toBe(1);
    });

    it("keeps a three-card combo on Exhibition", () => {
        expect(playedBracket(counted({ combos: [["A", "B", "C"]] }), BRACKETS)).toBe(1);
    });

    it("says nothing for a format without brackets", () => {
        expect(playedBracket(counted({}), [])).toBeNull();
    });
});

describe("the ladder a bracket falls back to", () => {
    it("reads the served rule when it is one it knows", () => {
        expect(rule(checkBracket(counted({ extraTurns: ["a", "b"] }), CLASH), "extra-turns")?.kept).toBe(false);
        expect(rule(checkBracket(counted({ extraTurns: ["a", "b"] }), HIGH_POWER), "extra-turns")?.kept).toBe(true);
    });

    it("falls back to what that rung is known to ask when the rule is not", () => {
        const stale = (number: number) =>
            ({
                number,
                slug: `b${number}`,
                max_game_changers: number >= 4 ? null : number === 3 ? 3 : 0,
                mass_land_denial: number >= 4,
                extra_turns: number >= 4,
            }) as unknown as BracketRulesResponse;

        const counts = counted({
            gameChangers: ["Mox Diamond"],
            fastMana: ["Mox Diamond"],
            extraTurns: ["a", "b"],
            combos: [["A", "B"]],
        });
        const clash = checkBracket(counts, stale(3));
        expect(rule(clash, "fast-mana")).toMatchObject({ kept: false, step: "none" });
        expect(rule(clash, "extra-turns")).toMatchObject({ kept: false, step: "limited" });
        expect(rule(clash, "combos")).toMatchObject({ kept: false, step: "limited" });

        const unlimited = checkBracket(counts, stale(5));
        expect(rule(unlimited, "fast-mana")).toMatchObject({ kept: true, step: "any" });
        expect(rule(unlimited, "extra-turns")).toMatchObject({ kept: true, step: "any" });
        expect(rule(unlimited, "combos")).toMatchObject({ kept: true, step: "any" });
    });

    it("never invents a restriction for a rung it does not know", () => {
        const seven = {
            number: 7,
            slug: "b7",
            max_game_changers: null,
            mass_land_denial: true,
        } as unknown as BracketRulesResponse;
        expect(
            checkBracket(counted({ fastMana: ["a"], extraTurns: ["a", "b"], combos: [["A", "B"]] }), seven).every(
                (c) => c.kept,
            ),
        ).toBe(true);
    });

    it("always finds a rung, so a claimed deck is never told it plays as none", () => {
        const stale = BRACKETS.map(
            (rules) =>
                ({
                    number: rules.number,
                    slug: rules.slug,
                    max_game_changers: rules.max_game_changers,
                    mass_land_denial: rules.mass_land_denial,
                    extra_turns: rules.number >= 4,
                }) as unknown as BracketRulesResponse,
        );
        expect(playedBracket(counted({ extraTurns: ["a", "b"], combos: [["A", "B"]] }), stale)).toBe(4);
    });
});

describe("detectedBracket", () => {
    it("never claims Exhibition, which is a statement of intent", () => {
        expect(detectedBracket(counted({}), BRACKETS)).toBe(2);
    });

    it("claims Unlimited for a deck no lower bracket seats", () => {
        expect(detectedBracket(counted({ massLandDenial: ["Armageddon"] }), BRACKETS)).toBe(5);
    });

    it("claims what the deck plays as in between", () => {
        expect(detectedBracket(counted({ gameChangers: ["Rhystic Study"] }), BRACKETS)).toBe(3);
    });

    it("says nothing for a format without brackets", () => {
        expect(detectedBracket(counted({}), [])).toBeNull();
    });
});

describe("checkDeck against a claimed bracket's combo rule", () => {
    it("faults a combo the claimed bracket plays none of", () => {
        const combos = [["Thassa's Oracle", "Demonic Consultation"]];
        const legality = checkDeck(deckHeader(), [], formatRules(), CLASH, combos);
        expect(legality.deck).toContainEqual({ kind: "combos", combos });
        expect(legality.combos).toStrictEqual(combos);
    });

    it("does not fault what the claimed bracket tolerates", () => {
        const legality = checkDeck(deckHeader(), [], formatRules(), HIGH_POWER, [["A", "B"]]);
        expect(legality.deck.some((violation) => violation.kind === "combos")).toBe(false);
    });

    it("never faults an unanswered question", () => {
        const legality = checkDeck(deckHeader(), [], formatRules(), BATTLECRUISER);
        expect(legality.deck.some((violation) => violation.kind === "combos")).toBe(false);
        expect(legality.combos).toBeNull();
    });

    it("carries the answer even for a format without rules", () => {
        expect(checkDeck(deckHeader(), [], undefined, BATTLECRUISER, []).combos).toStrictEqual([]);
    });
});

describe("checkDeck against a claimed bracket's fast mana rule", () => {
    it("counts a fast mana Game Changer once, whatever its printings", () => {
        const slot = (printing: string): DeckCardResponse => ({
            ...gameChangerSlot("oracle-mox", printing),
            card: {
                oracle_id: "oracle-mox",
                name: "Mox Diamond",
                game_changer: true,
                fast_mana: true,
            } as DeckCardResponse["card"],
        });
        const legality = checkDeck(deckHeader(), [slot("p1"), slot("p2")], undefined, CLASH);
        expect(legality.fastMana).toStrictEqual(["Mox Diamond"]);
        expect(legality.deck).toContainEqual({ kind: "fast-mana", cards: ["Mox Diamond"], allowed: 0 });
    });
});

/**
 * A card about to go in, flagged as the catalog would
 *
 * @param name the card's name
 * @param flags what the catalog says about it
 *
 * @returns the candidate
 */
function candidate(name: string, flags: Partial<BracketCandidate> = {}): BracketCandidate {
    return { name, gameChanger: false, fastMana: false, massLandDenial: false, extraTurns: false, ...flags };
}

describe("bracketBreaks", () => {
    const UPGRADED = CLASH;

    it("lets a Game Changer in while the bracket still seats it", () => {
        const deck = counted({ gameChangers: ["Cyclonic Rift", "Rhystic Study"] });
        expect(bracketBreaks(deck, UPGRADED, [candidate("Smothering Tithe", { gameChanger: true })]).size).toBe(0);
    });

    it("marks the Game Changer one past the limit", () => {
        const deck = counted({ gameChangers: ["Cyclonic Rift", "Rhystic Study", "Smothering Tithe"] });
        const breaks = bracketBreaks(deck, UPGRADED, [candidate("Demonic Tutor", { gameChanger: true })]);
        expect(breaks.get("Demonic Tutor")).toMatchObject([
            { kind: "game-changers", have: 4, allowed: 3, breaking: 1 },
        ]);
        expect(breaks.get("Demonic Tutor")?.[0].names).toContain("Demonic Tutor");
    });

    it("reads a batch as one step", () => {
        const deck = counted({ gameChangers: ["Cyclonic Rift", "Rhystic Study"] });
        const breaks = bracketBreaks(deck, UPGRADED, [
            candidate("Smothering Tithe", { gameChanger: true }),
            candidate("Demonic Tutor", { gameChanger: true }),
            candidate("Forest"),
        ]);
        expect([...breaks.keys()].sort()).toStrictEqual(["Demonic Tutor", "Smothering Tithe"]);
    });

    it("never marks a card the deck already plays", () => {
        const deck = counted({ gameChangers: ["Cyclonic Rift", "Demonic Tutor", "Rhystic Study", "Smothering Tithe"] });
        expect(bracketBreaks(deck, UPGRADED, [candidate("Demonic Tutor", { gameChanger: true })]).size).toBe(0);
    });

    it("marks a card that breaks a rule the deck already breaks", () => {
        const deck = counted({ massLandDenial: ["Armageddon"] });
        const breaks = bracketBreaks(deck, BATTLECRUISER, [candidate("Ravages of War", { massLandDenial: true })]);
        expect(breaks.get("Ravages of War")).toMatchObject([{ kind: "mass-land-denial", breaking: 2 }]);
    });

    it("marks the second extra-turn card where turns may not be chained", () => {
        expect(bracketBreaks(counted({}), BATTLECRUISER, [candidate("Time Warp", { extraTurns: true })]).size).toBe(0);
        const breaks = bracketBreaks(counted({ extraTurns: ["Time Warp"] }), BATTLECRUISER, [
            candidate("Temporal Manipulation", { extraTurns: true }),
        ]);
        expect(breaks.get("Temporal Manipulation")).toMatchObject([{ kind: "extra-turns" }]);
    });

    it("marks the first fast mana Game Changer at Clash", () => {
        const breaks = bracketBreaks(counted({}), CLASH, [
            candidate("Mox Diamond", { gameChanger: true, fastMana: true }),
            candidate("Rhystic Study", { gameChanger: true }),
        ]);
        expect([...breaks.keys()]).toStrictEqual(["Mox Diamond"]);
        expect(breaks.get("Mox Diamond")).toMatchObject([{ kind: "fast-mana", breaking: 1 }]);
    });

    it("marks nothing in a bracket without limits", () => {
        const deck = counted({ gameChangers: ["a", "b", "c", "d", "e", "f", "g"] });
        expect(
            bracketBreaks(deck, UNLIMITED, [
                candidate("Armageddon", { massLandDenial: true, gameChanger: true, fastMana: true }),
            ]).size,
        ).toBe(0);
    });

    it("leaves a card that falls under no rule unmarked", () => {
        expect(bracketBreaks(counted({}), EXHIBITION, [candidate("Forest")]).size).toBe(0);
    });
});
