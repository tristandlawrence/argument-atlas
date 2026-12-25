/**
 * Runs the whole app on this computer: database, API and site, from one command.
 *
 *   npm run local         start, reachable from this computer only
 *   npm run local:phone   start, reachable from other devices on the same Wi-Fi
 *   npm run local:reset   delete the local data and start again from the examples
 *
 * The database is a real Postgres that npm downloads, so nothing else needs
 * installing. Its data lives in .local/ and survives restarts. Only the site is
 * ever opened to the network: it passes /api on to the API, and the API and the
 * database listen on this computer alone.
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { networkInterfaces } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BACKEND = path.join(ROOT, "backend");
const FRONTEND = path.join(ROOT, "frontend");
const DATA = path.join(ROOT, ".local");
const DATABASE = path.join(DATA, "database");
const SEED = path.join(BACKEND, "prisma", "seed.ts");
const HERE = "127.0.0.1";

const phone = process.argv.includes("--phone");
const reset = process.argv.includes("--reset");

/** A problem the person can fix, shown without a stack trace. */
class Problem extends Error {}

const say = (text) => console.log(`\n▸ ${text}`);
const hash = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const note = (name) => path.join(DATA, name);
const readNote = (name) => (existsSync(note(name)) ? readFileSync(note(name), "utf8") : null);
const writeNote = (name, text) => writeFileSync(note(name), text, { mode: 0o600 });

const windows = process.platform === "win32";
const children = new Set();
let database = null;
let stopping = false;

function start(command, args, cwd, env = {}) {
  // Each gets its own process group, so that stopping it also stops whatever it started.
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "inherit", "inherit"], shell: windows, detached: !windows });
  children.add(child);
  child.on("exit", () => children.delete(child));
  return child;
}

function signal(child, name) {
  try {
    if (windows) spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"]);
    else process.kill(-child.pid, name);
  } catch {
    // Already gone.
  }
}

function run(command, args, cwd, env) {
  return new Promise((resolve, reject) => {
    const child = start(command, args, cwd, env);
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Problem(`"${command} ${args.join(" ")}" failed. The reason is above.`))));
  });
}

async function stop(code) {
  if (stopping) return;
  stopping = true;
  await Promise.all(
    [...children].map(
      (child) =>
        new Promise((resolve) => {
          child.once("exit", resolve);
          signal(child, "SIGTERM");
          setTimeout(() => signal(child, "SIGKILL"), 5000).unref();
        })
    )
  );
  await database?.stop().catch(() => {});
  process.exit(code);
}

function portIsFree(port, host) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", (err) => resolve(err.code !== "EADDRINUSE"));
    server.listen({ port, host, ipv6Only: host === "::" }, () => server.close(() => resolve(true)));
  });
}

/** The first port from `from` that nothing is using. */
async function freePort(from) {
  for (let port = from; port < from + 50; port++) {
    // Another program may hold the port on only one kind of address. One at a time, or the checks collide.
    if ((await portIsFree(port, HERE)) && (await portIsFree(port, "0.0.0.0")) && (await portIsFree(port, "::"))) return port;
  }
  throw new Problem(`No free port between ${from} and ${from + 49}.`);
}

/** This computer's address on the Wi-Fi or wired network. */
function networkAddress() {
  const found = Object.entries(networkInterfaces())
    // Virtual machines, containers and VPNs have addresses a phone can't reach.
    .filter(([name]) => !/^(docker|br-|veth|virbr|vmnet|utun|tun|tap|bridge)/.test(name))
    .flatMap(([, addresses]) => addresses ?? [])
    .filter((a) => a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254."));
  return found[0]?.address ?? null;
}

async function waitFor(url, child, what) {
  let gone = false;
  child.once("exit", () => (gone = true));
  for (let i = 0; i < 240; i++) {
    if (gone) throw new Problem(`${what} stopped while starting. The reason is above.`);
    const ok = await fetch(url).then((res) => res.ok, () => false);
    if (ok) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Problem(`${what} did not start within a minute.`);
}

async function install(dir) {
  const name = `installed-${path.basename(dir)}`;
  const lock = hash(path.join(dir, "package-lock.json"));
  if (existsSync(path.join(dir, "node_modules")) && readNote(name) === lock) return;
  say(`Installing what the ${path.basename(dir)} needs. This happens the first time and after updates.`);
  await run("npm", ["ci", "--no-audit", "--no-fund"], dir);
  writeNote(name, lock);
}

function checkNotRunning() {
  const file = path.join(DATABASE, "postmaster.pid");
  if (!existsSync(file)) return;
  const pid = Number(readFileSync(file, "utf8").split("\n")[0]);
  try {
    process.kill(pid, 0);
  } catch {
    return; // Left behind by a crash. Postgres clears it up.
  }
  throw new Problem(
    `The local database is already running. Stop it with Ctrl+C in the window that started it.\nIf there is no such window, run: kill ${pid}`
  );
}

async function main() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 12)) {
    throw new Problem(`This needs Node 22.12 or later, and you have ${process.versions.node}. Get it from https://nodejs.org`);
  }
  if (process.getuid?.() === 0) throw new Problem("Postgres refuses to run as root. Use an ordinary account.");

  checkNotRunning();
  if (reset && existsSync(DATABASE)) {
    say("Deleting the local accounts, ratings and edits");
    rmSync(DATABASE, { recursive: true });
    rmSync(note("seeded"), { force: true });
  }
  mkdirSync(DATA, { recursive: true });

  await install(BACKEND);
  await install(FRONTEND);

  // --- database ---------------------------------------------------------------
  const require = createRequire(path.join(BACKEND, "package.json"));
  const { default: EmbeddedPostgres } = await import(pathToFileURL(require.resolve("embedded-postgres")).href);
  const databasePort = await freePort(54329);
  const log = [];
  database = new EmbeddedPostgres({
    databaseDir: DATABASE,
    user: "atlas",
    password: "atlas",
    port: databasePort,
    persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    postgresFlags: ["-c", `listen_addresses=${HERE}`],
    onLog: (line) => log.push(String(line)),
    onError: (line) => line && log.push(String(line)),
  });
  say("Starting the database");
  try {
    // PG_VERSION is the first file a finished set-up leaves behind; "created" says the rest worked too.
    if (readNote("created") === null || !existsSync(path.join(DATABASE, "PG_VERSION"))) {
      rmSync(DATABASE, { recursive: true, force: true });
      await database.initialise();
      await database.start();
      await database.createDatabase("atlas");
      writeNote("created", new Date().toISOString());
    } else {
      await database.start();
    }
  } catch (err) {
    throw new Problem(`The database did not start.\n${log.slice(-15).join("\n")}\n${err ?? ""}`);
  }

  const url = `postgresql://atlas:atlas@${HERE}:${databasePort}/atlas`;
  const databaseEnv = { DATABASE_URL: url, SHADOW_DATABASE_URL: `${url}_shadow` };
  await run("npx", ["prisma", "db", "push"], BACKEND, databaseEnv).catch(() => {
    throw new Problem(
      "The database could not be updated to match this version of the code. The reason is above.\nTo start again with fresh example data, losing your local accounts, ratings and edits: npm run local:reset"
    );
  });

  const seed = hash(SEED);
  const seeded = readNote("seeded");
  if (seeded === null) {
    say("Loading the example debates");
    await run("npm", ["run", "--silent", "seed"], BACKEND, databaseEnv);
    writeNote("seeded", seed);
  }

  // --- API and site -----------------------------------------------------------
  if (readNote("secret") === null) writeNote("secret", randomBytes(32).toString("hex"));
  const apiPort = await freePort(4000);
  const sitePort = await freePort(3000);
  const api = `http://${HERE}:${apiPort}`;
  const site = `http://localhost:${sitePort}`;
  const address = phone ? networkAddress() : null;
  const phoneSite = address && `http://${address}:${sitePort}`;

  say("Starting the API and the site");
  const apiProcess = start("npm", ["run", "--silent", "dev"], BACKEND, {
    ...databaseEnv,
    HOST: HERE,
    PORT: String(apiPort),
    FRONTEND_URL: site,
    EXTRA_ORIGINS: [`http://${HERE}:${sitePort}`, phoneSite].filter(Boolean).join(","),
    BETTER_AUTH_URL: site,
    BETTER_AUTH_SECRET: readNote("secret"),
    // There is no email here, so accounts work as soon as they are made.
    SKIP_EMAIL_VERIFICATION: "true",
    // Test versions of the sign-in providers without credentials. Never where others on the Wi-Fi could use them.
    OAUTH_STUBS: phone ? "false" : "true",
  });
  const siteProcess = start("npm", ["run", "--silent", "dev", "--", "-H", phone ? "0.0.0.0" : HERE, "-p", String(sitePort)], FRONTEND, {
    API_ORIGIN: api,
    NEXT_PUBLIC_API_URL: "/api",
    ALLOWED_DEV_ORIGINS: address ?? "",
    NEXT_TELEMETRY_DISABLED: "1",
  });
  await waitFor(`${api}/api/auth-info/providers`, apiProcess, "The API");
  await waitFor(`http://${HERE}:${sitePort}/`, siteProcess, "The site");
  for (const child of [apiProcess, siteProcess]) {
    child.once("exit", () => {
      if (stopping) return;
      console.error("\nPart of the app stopped, so the rest is stopping too.");
      stop(1);
    });
  }

  console.log(`\n────────────────────────────────────────\n\n  Argument Atlas is running: ${site}`);
  if (phoneSite) {
    const qr = createRequire(path.join(FRONTEND, "package.json"))("qrcode");
    console.log(`  On your phone:             ${phoneSite}\n`);
    console.log(await qr.toString(phoneSite, { type: "terminal", small: true }));
    console.log("  Anyone on this Wi-Fi can open it, and edit it, while it runs.");
  } else if (phone) {
    console.log("  No Wi-Fi address found, so a phone can't open it.");
  } else {
    console.log("  To open it on your phone too, stop it and run: npm run local:phone");
  }
  if (seeded !== null && seeded !== seed) {
    console.log("\n  The example debates have changed since yours were loaded. To get the new ones,");
    console.log("  losing your local accounts, ratings and edits: npm run local:reset");
  }
  console.log("\n  Password reset links appear in this window instead of being emailed.");
  console.log("  Stop with Ctrl+C. Your data is kept.\n\n────────────────────────────────────────\n");
}

for (const name of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(name, () => stop(0));

main().catch((err) => {
  if (!stopping) console.error(`\n${err instanceof Problem ? err.message : err.stack}`);
  return stop(1);
});
