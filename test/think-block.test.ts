// Thinking written into the answer itself (engine.ts thinkingFirst): some open models put a <think> block before the
// answer. 5 Dec 2026: a plan's part asked for JSON came back with such a block first, and the JSON did not parse.
import { beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { runDelegate } from "../src/delegate";
import { thinkingFirst } from "../src/engine";
import { boot, fake, keys, reset } from "./app";

const MISTRAL = "mistral/mistral-large-4";
beforeAll(async () => { await boot(); });
beforeEach(async () => { await reset({ ticked: [MISTRAL] }); await keys("mistral"); });
const handOff = (task: string) => runDelegate({ task, files: [], kind: "write", effort: "low", check: "never", maxOut: 4000, model: MISTRAL }, new AbortController().signal);

describe("a <think> block before the answer", () => {
  test("is thinking: the answer is what follows it", () => {
    expect(thinkingFirst('<think>\nThe user wants JSON.\n</think>\n\n{"ok":true}')).toEqual({ text: '{"ok":true}', thinking: "\nThe user wants JSON.\n" });
    expect(thinkingFirst("  <Thinking>a</Thinking>b")).toEqual({ text: "b", thinking: "a" });
    expect(thinkingFirst("<thought>x</thought >y")).toEqual({ text: "y", thinking: "x" });
    expect(thinkingFirst("<think>still going")).toEqual({ text: "", thinking: "still going" }); // cut off while thinking
    expect(thinkingFirst("<think></think>Hi")).toEqual({ text: "Hi", thinking: "" });
    expect(thinkingFirst("Use a <think> tag here.")).toBeNull(); // only at the very start
    expect(thinkingFirst('{"a":1}')).toBeNull();
  });

  test("a hand off's answer comes back without it", async () => {
    fake.hooks.answer = () => '<think>\nThey want JSON. Keep it short.\n</think>\n\n{"ok":true}';
    const r = await handOff("Answer in JSON.");
    expect(r.answer).toBe('{"ok":true}');
  });

  test("a block that never closes is thinking with no answer: asked once more", async () => {
    let n = 0;
    fake.hooks.answer = () => (++n === 1 ? "<think>\nLet me think about the files first and" : '{"ok":true}');
    const r = await handOff("Answer in JSON.");
    expect(r.answer).toBe('{"ok":true}');
    expect(n).toBe(2);
  });
});
