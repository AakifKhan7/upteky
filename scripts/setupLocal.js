import { copyFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

const copyIfMissing = (directory) => {
  const target = path.join(root, directory, ".env");
  if (!existsSync(target)) copyFileSync(`${target}.example`, target);
};

const run = (command, args, cwd = root) => {
  process.stdout.write(`\n> ${command} ${args.join(" ")}\n`);
  execFileSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32" && command.endsWith(".cmd"),
  });
};

copyIfMissing("server");
copyIfMissing("client");
copyIfMissing("ai");
run(npmCommand, ["install"], path.join(root, "server"));
run(npmCommand, ["install"], path.join(root, "client"));
run("python", ["-m", "pip", "install", "-r", "requirements.txt"], path.join(root, "ai"));
run(npmCommand, ["run", "seed"], path.join(root, "server"));
process.stdout.write("\nFlowTwin setup is complete. Run npm run dev from the repository root.\n");
