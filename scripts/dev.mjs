// VS Code can open the project as "d:\" while Node resolves "D:\". Started from the lowercase
// path, Next's dev server launches CSS helper processes without end until memory runs out.
import { spawn } from "node:child_process";
import { realpathSync } from "node:fs";
const cwd = realpathSync.native(process.cwd());
const dev = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.on("SIGINT", () => {}); // Ctrl+C reaches Next directly; wait for it to close.
dev.on("exit", (code) => process.exit(code ?? 0));
