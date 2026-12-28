import { expect, it } from "vitest";
import { APP_TRIES, HAND, HAND_FIT, HAND_LATE, LIB_MONEY_TRIES, LIB_TRIES, LIBRARIES } from "./fail.data";

it("both libraries did what the lesson says of them", () => {
  for (const { requests, default_seconds_for_a_try, streams } of LIBRARIES) {
    expect([requests.too_fast, requests.status_503, requests.late, requests.money]).toEqual([LIB_TRIES, LIB_TRIES, LIB_TRIES, LIB_MONEY_TRIES]);
    expect([requests.status_400, requests.status_401, requests.money_told_to_stop]).toEqual([1, 1, 1]);
    expect(requests.with_a_loop_and_no_retries).toBe(APP_TRIES);
    expect(default_seconds_for_a_try).toBe(LIBRARIES[0]!.default_seconds_for_a_try);
    expect(streams.ends_too_early.raised).toBeNull();
  }
  expect(LIBRARIES[1]!.streams.error_in_the_middle.raised).toBeNull();
});

it("some tries of the example by hand fit in its deadline, and the next one does not", () => {
  expect(HAND_FIT).toHaveLength(3);
  expect(HAND_LATE).toBeGreaterThan(HAND.deadline);
});
