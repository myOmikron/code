import { describe, expect, it } from "vitest";
import { formFactorOf } from "src/workspace/form-factor";

describe("the kind of window", () => {
    it("is a phone in a narrow window, on any device", () => {
        expect(formFactorOf({ narrow: true, shortSide: 390, touch: true })).toBe("phone");
        expect(formFactorOf({ narrow: true, shortSide: 1080, touch: false })).toBe("phone");
        expect(formFactorOf({ narrow: false, shortSide: 768, touch: true })).toBe("desktop");
    });

    it("stays a phone held sideways, but not for a wide window on a computer", () => {
        expect(formFactorOf({ narrow: false, shortSide: 390, touch: true })).toBe("phone");
        expect(formFactorOf({ narrow: false, shortSide: 1080, touch: false })).toBe("desktop");
    });

    it("is a desktop on a tablet, whichever way it is held", () => {
        expect(formFactorOf({ narrow: false, shortSide: 820, touch: true })).toBe("desktop");
        expect(formFactorOf({ narrow: false, shortSide: 820, touch: true })).toBe("desktop");
    });
});
