// VS Code can open the project as "d:\" while Node resolves "D:\". Vitest then loads itself
// twice and crashes on start, so run it from the real path.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
const cwd = realpathSync.native(process.cwd());
process.exit(spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", ...process.argv.slice(2)], { cwd, stdio: "inherit" }).status ?? 1);
