import { expect, it } from "vitest";
import { pieces, seconds } from "./say";

it("says a number of pieces", () => expect([0, 1, 10, 13].map(pieces)).toEqual(["no pieces", "one piece", "ten pieces", "13 pieces"]));
it("says a time to the nearest half second", () => expect([90, 531, 1000, 1318, 2100].map(seconds)).toEqual(["half a second", "half a second", "one second", "one and a half seconds", "two seconds"]));
