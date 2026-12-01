import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { emit } from "./src/emit.ts";
import { PLACARD } from "./src/placard.ts";
import { assertValid, placardStats } from "./src/validate.ts";

export const DEFAULT_OUT = "/output/entry.txt";

export function parseOut(argv: string[]): string {
  let out = DEFAULT_OUT;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--out") {
      const value = argv[++i];
      if (!value) throw new Error("--out requires a path");
      out = value;
    } else if (arg.startsWith("--out=")) {
      out = arg.slice(6);
      if (!out) throw new Error("--out requires a path");
    }
  }
  return resolve(out);
}

export function parseCheck(argv: string[]): boolean {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out") i++;
    else if (argv[i] === "--check") return true;
  }
  return false;
}

export function main(argv: string[], log: (line: string) => void = console.log): string {
  const out = parseOut(argv);
  const text = assertValid(PLACARD);
  if (parseCheck(argv)) {
    const { chars, bytes } = placardStats(text);
    log(`valid: ${chars} chars, ${bytes} bytes`);
    return out;
  }
  emit(out, text);
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2));
}
