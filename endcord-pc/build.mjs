import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const source = "https://github.com/Endcord/Endcord.git";
const revision = "ca350b148a2f7900575b479895edda10a814d9a3";
const here = fileURLToPath(new URL("./", import.meta.url));
const parent = join(here, "build-cache");
const patch = fileURLToPath(new URL("./oraculox.patch", import.meta.url));
const windows = process.platform === "win32";

function run(command, args, cwd, capture = false, input) {
    const windowsPnpm = windows && command === "pnpm";
    // Only fixed developer-authored pnpm arguments enter the Windows shell.
    // Paths are passed via cwd, not inserted into the command.
    const result = spawnSync(windowsPnpm ? process.env.ComSpec || "cmd.exe" : command,
        windowsPnpm ? ["/d", "/c", "pnpm.cmd " + args.join(" ")] : args, {
        cwd,
        input,
        encoding: "utf8",
        stdio: [input === undefined ? "inherit" : "pipe", capture ? "pipe" : "inherit", "inherit"]
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} falhou (${result.status ?? result.signal}).`);
    return result.stdout?.trim();
}

if (Number(process.versions.node.split(".")[0]) < 24) {
    console.error("Use Node.js 24 ou mais recente.");
    process.exit(1);
}
try {
    run("git", ["--version"], here);
    run("pnpm", ["--version"], here);
    mkdirSync(parent, { recursive: true });
    const cwd = mkdtempSync(join(parent, "endcord-"));
    run("git", ["init", "--quiet"], cwd);
    run("git", ["-c", "core.autocrlf=false", "fetch", "--depth=1", source, revision], cwd);
    run("git", ["-c", "core.autocrlf=false", "checkout", "--detach", "FETCH_HEAD"], cwd);
    if (run("git", ["rev-parse", "HEAD"], cwd, true) !== revision) throw new Error("Revisão inesperada do Endcord.");
    const patchText = readFileSync(patch, "utf8").replace(/\r\n/g, "\n");
    run("git", ["apply", "--check", "-"], cwd, false, patchText);
    run("git", ["apply", "-"], cwd, false, patchText);
    run("pnpm", ["install", "--frozen-lockfile"], cwd);
    run("pnpm", ["buildStandalone"], cwd);
    run("pnpm", ["testUi"], cwd);
    run("pnpm", ["testTsc"], cwd);
    const output = join(cwd, "dist");
    const renderer = join(output, "renderer.js");
    if (statSync(renderer).size === 0 || !readFileSync(renderer, "utf8").includes("OraculoX")) {
        throw new Error("O nome OraculoX não foi encontrado no arquivo compilado.");
    }
    if (process.env.GITHUB_ACTIONS === "true" && process.env.GITHUB_OUTPUT) {
        const { appendFileSync } = await import("node:fs");
        appendFileSync(process.env.GITHUB_OUTPUT, `checkout=${cwd}\n`);
    }
    console.log(`OraculoX PC: compilação e testes passaram. Arquivos: ${output}`);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
