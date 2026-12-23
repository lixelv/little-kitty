import { expect, test } from "vitest"

import { fit } from "./fitting"

test("the same as the table in CLAUDE.md", () => {
  expect(fit([])).toEqual({ wear: [], names: "ничего" })
  expect(fit(["new-year"])).toEqual({ wear: ["santa-hat"], names: "шапка" })
  expect(fit(["new-year", "audio-playing"])).toEqual({ wear: ["headphones-max"], names: "наушники" })
  const both = { wear: ["airpods", "santa-hat"], names: "AirPods и шапка" }
  expect(fit(["new-year", "airpods-connected"])).toEqual(both)
  expect(fit(["new-year", "airpods-connected", "audio-playing"])).toEqual(both)
})
