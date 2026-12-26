import { spawn } from "node:child_process";

// The build runs without its own typecheck, which is a part here. The longer time limit is for a machine that runs all three.
const PARTS = {
  typecheck: ["npm", "run", "typecheck"],
  tests: ["npm", "test", "--", "--testTimeout=30000"],
  build: ["npx", "vite", "build"],
};

const run = ([command, ...args]: string[]) =>
  new Promise<{ ok: boolean; output: string }>((done) => {
    const child = spawn(command!, args, { stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    const add = (data: Buffer) => { output += data; };
    child.stdout.on("data", add);
    child.stderr.on("data", add);
    child.on("error", (error) => done({ ok: false, output: error.message }));
    child.on("close", (code) => done({ ok: code === 0, output }));
  });

// Each part prints only when it ends, so their lines do not mix.
const results = await Promise.all(Object.entries(PARTS).map(async ([name, command]) => {
  const { ok, output } = await run(command);
  console.log(ok ? `${name}: passed` : `\n${output}\n${name}: FAILED`);
  return ok;
}));
if (results.includes(false)) process.exitCode = 1;
