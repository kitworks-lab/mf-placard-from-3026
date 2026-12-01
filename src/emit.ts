import { chmodSync, existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

export const FILE_MODE = 0o644;

export function emit(outPath: string, text: string): void {
  const dir = dirname(outPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const tmp = join(dir, `.${basename(outPath)}.tmp`);
  try {
    writeFileSync(tmp, text, { encoding: "utf8", mode: FILE_MODE });
    renameSync(tmp, outPath);
  } catch {
    try {
      rmSync(tmp, { force: true });
    } catch {}
    writeFileSync(outPath, text, { encoding: "utf8", mode: FILE_MODE });
  }
  try {
    chmodSync(outPath, FILE_MODE);
  } catch {}
}
