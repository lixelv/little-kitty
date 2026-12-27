import { expect, test } from "vitest"

import { kindOf } from "./dropped"

test("the cat is told only what kind of thing it is", () => {
  expect(kindOf({ types: ["Files"], files: [1] })).toBe("file")
  expect(kindOf({ types: ["Files"], files: [1, 2] })).toBe("files")
  expect(kindOf({ types: ["text/html", "text/plain"], files: [] })).toBe("text")
  expect(kindOf({ types: ["text/uri-list"], files: [] })).toBeNull()
})
