// A part's files when the plan's own list leaves them out (5 Dec): an app gave its split with each part's files by
// full path and no files at the top. The door measured only the top list, so every part went out with no files, and
// the models answered "none" or "no code was provided" about code they never saw.
import { describe, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkPlan } from "../src/planner";
import { sizesForPlan, withPartFiles } from "../src/readfiles";

function project() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "partfiles-")));
  mkdirSync(join(dir, "src"));
  writeFileSync(join(dir, "src", "a.ts"), "export const a = 1;\n");
  writeFileSync(join(dir, "src", "b.ts"), "export const b = 2;\n");
  writeFileSync(join(dir, "README.md"), "# app\n");
  return dir;
}

describe("a part's files that the plan's own list leaves out", () => {
  test("are measured too, once each; a path that is not there drops out", () => {
    const dir = project();
    const listed = sizesForPlan([join(dir, "README.md")], dir);
    if (typeof listed === "string") throw new Error(listed);
    const parts = [
      { title: "Read a", files: [join(dir, "src", "a.ts"), join(dir, "README.md")] },
      { title: "Read the folder", files: [join(dir, "src"), join(dir, "gone.ts")] },
      { title: "No files" },
    ];
    const files = withPartFiles(listed, parts, dir);
    rmSync(dir, { recursive: true, force: true });
    expect(files.map((f) => f.name).sort()).toEqual(["README.md", "src/a.ts", "src/b.ts"]);
    expect(withPartFiles(listed, undefined, dir)).toEqual(listed);
  });

  test("so the app's own split keeps them, where before each part went out with none", () => {
    const dir = project();
    const parts = [{ title: "Review a", kind: "read", effort: "low", files: [join(dir, "src", "a.ts")], task: "Review it" },
      { title: "Review src", kind: "read", effort: "low", files: [join(dir, "src")], task: "Review them" }];
    const before = checkPlan({ task: "Review the code", files: [], folder: dir, parts }, true);
    const files = withPartFiles([], parts, dir);
    const after = checkPlan({ task: "Review the code", files, folder: dir, parts }, true);
    rmSync(dir, { recursive: true, force: true });
    if (typeof before === "string" || typeof after === "string") throw new Error("the plan was refused");
    expect(before.parts!.map((p) => p.files)).toEqual([[], []]);
    expect(after.parts!.map((p) => p.files)).toEqual([["src/a.ts"], ["src/a.ts", "src/b.ts"]]);
  });
});
