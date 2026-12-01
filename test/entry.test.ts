import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, test } from "node:test";
import { DEFAULT_OUT, main, parseCheck, parseOut } from "../main.ts";
import { emit, FILE_MODE } from "../src/emit.ts";
import { PLACARD } from "../src/placard.ts";
import { MAX_CHARS, placardStats, validate } from "../src/validate.ts";

const work = mkdtempSync(join(tmpdir(), "placard-"));
after(() => rmSync(work, { recursive: true, force: true }));

function run(out: string): Buffer {
  assert.equal(main(["--out", out]), resolve(out));
  return readFileSync(out);
}

test("placard passes the gate", () => {
  assert.deepEqual(validate(PLACARD), []);
  const chars = [...PLACARD].length;
  assert.ok(chars >= 1 && chars <= MAX_CHARS);
  assert.notEqual(PLACARD.trim(), "");
});

test("placard is one sentence ending in one full stop", () => {
  assert.match(PLACARD, /^[A-Z][^.!?;]*\.$/);
  assert.equal(PLACARD.match(/[.!?]/g)?.length, 1);
});

test("main emits exact UTF-8 bytes deterministically", () => {
  const out = join(work, "nested", "entry.txt");
  const first = run(out);
  const second = run(out);
  assert.deepEqual(first, second);
  assert.equal(first.toString("utf8"), PLACARD);
  assert.equal(Buffer.byteLength(PLACARD), first.length);
});

test("emitted file is world-readable 0644", { skip: process.platform === "win32" }, () => {
  const out = join(work, "mode", "entry.txt");
  emit(out, PLACARD);
  assert.equal(statSync(out).mode & 0o777, FILE_MODE);
});

test("--out parsing and default path", () => {
  assert.equal(DEFAULT_OUT, "/output/entry.txt");
  assert.equal(parseOut([]), resolve("/output/entry.txt"));
  assert.equal(parseOut(["--out", "x.txt"]), resolve("x.txt"));
  assert.equal(parseOut(["--out=y.txt"]), resolve("y.txt"));
  assert.throws(() => parseOut(["--out"]));
});

test("--check validates and prints stats without writing", () => {
  assert.equal(parseCheck([]), false);
  assert.equal(parseCheck(["--check"]), true);
  assert.equal(parseCheck(["--out", "--check"]), false);
  const out = join(work, "check", "entry.txt");
  const lines: string[] = [];
  assert.equal(main(["--check", "--out", out], (line) => lines.push(line)), resolve(out));
  assert.equal(existsSync(out), false);
  const { chars, bytes } = placardStats(PLACARD);
  assert.deepEqual(lines, [`valid: ${chars} chars, ${bytes} bytes`]);
  assert.throws(() => main(["--check", "--out"], () => {}));
});

test("validator rejects edge cases", () => {
  const bad: unknown[] = [
    "",
    "   ",
    "\n",
    null,
    `A${"a".repeat(MAX_CHARS)}.`,
    "Kettle, 2026.\n",
    " Kettle, 2026.",
    "Kettle, 2026",
    "Kettle, 2026. It boiled water.",
    "Kettle, 2026; it boiled water.",
    "Kettle, 2026!",
    "Kettle, 2026?",
    "Kettle, 2026..",
    "Kettle, 2026...",
    "kettle, 2026.",
    "Kettle, 2026, literally.",
    "Kettle, 2026, a joke.",
    "Kettle, 2026 \u{1F602}.",
    "Kettle, \uD800 2026.",
    "Kettle,\t2026.",
  ];
  for (const text of bad) assert.notDeepEqual(validate(text), [], JSON.stringify(text));
});

test("validator rejects ASCII control characters and consecutive spaces", () => {
  for (const code of [0x00, 0x07, 0x0a, 0x0d, 0x1b, 0x1f, 0x7f]) {
    const text = `Kettle,${String.fromCharCode(code)}2026.`;
    assert.ok(validate(text).includes("control characters"), JSON.stringify(text));
  }
  assert.ok(validate("Kettle,  2026.").includes("consecutive spaces"));
  assert.ok(validate("Kettle,   2026.").includes("consecutive spaces"));
  assert.deepEqual(validate("Kettle, 2026."), []);
});

test("placardStats counts code points and UTF-8 bytes", () => {
  assert.deepEqual(placardStats(""), { chars: 0, bytes: 0 });
  assert.deepEqual(placardStats("Kettle."), { chars: 7, bytes: 7 });
  assert.deepEqual(placardStats("\u00C9t\u00E9."), { chars: 4, bytes: 6 });
  assert.deepEqual(placardStats("\u{1F373}."), { chars: 2, bytes: 5 });
  assert.deepEqual(placardStats(PLACARD), { chars: 157, bytes: Buffer.byteLength(PLACARD) });
});

test("validator counts characters, not bytes", () => {
  const text = `\u00C9${"\u00E9".repeat(MAX_CHARS - 2)}.`;
  assert.equal([...text].length, MAX_CHARS);
  assert.ok(Buffer.byteLength(text) > MAX_CHARS);
  assert.deepEqual(validate(text), []);
});
