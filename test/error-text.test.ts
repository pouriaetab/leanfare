// The server's answers say what went wrong in an error's own words, never the error object itself (util.ts
// errorText; CodeQL js/stack-trace-exposure on src/server.ts).
import { expect, test } from "bun:test";
import { errorText } from "../src/util";

test("an error's message, else the fallback; never the thrown thing itself", () => {
  expect(errorText(new Error("database is locked"))).toBe("database is locked");
  expect(errorText(Object.assign(new Error(""), { stack: "Error\n    at secret (/Users/you/app/src/db.ts:1:1)" }))).toBe("an unexpected error");
  expect(errorText("a thrown string")).toBe("an unexpected error");
  expect(errorText({ message: 42 })).toBe("an unexpected error");
  expect(errorText(null)).toBe("an unexpected error");
  expect(errorText(undefined, "it stopped")).toBe("it stopped");
});
