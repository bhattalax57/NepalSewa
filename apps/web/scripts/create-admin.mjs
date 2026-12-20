#!/usr/bin/env node
/**
 * Creates (or resets the password of) an admin account in D1.
 * The password is typed at a hidden prompt, hashed on this computer with
 * PBKDF2-SHA256 (same format as src/server/crypto.ts) and never stored in plain text.
 *
 *   npm run admin:create -- --email you@example.com --name "Laxman Bhatta" --role super_admin --remote
 *   (use --local instead of --remote for the local dev database)
 */
import { execFileSync } from "node:child_process";
import { randomBytes, pbkdf2Sync } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : true]] : acc), []),
);
const email = String(args.email ?? "").trim().toLowerCase();
const name = String(args.name ?? "").trim();
const role = String(args.role ?? "admin");
const target = args.remote ? "--remote" : args.local ? "--local" : null;
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || name.length < 2 || !["super_admin", "admin", "staff"].includes(role) || !target) {
  console.error('Usage: npm run admin:create -- --email you@example.com --name "Full Name" [--role super_admin|admin|staff] --local|--remote');
  process.exit(1);
}

function askHidden(q) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.startsWith(q) ? s : "");
    rl.question(q, (a) => {
      rl.close();
      process.stdout.write("\n");
      resolve(a);
    });
  });
}

const password = process.env.ADMIN_PASSWORD ?? (await askHidden("Password (min 12 characters): "));
if (password.length < 12) {
  console.error("Password must be at least 12 characters.");
  process.exit(1);
}
if (!process.env.ADMIN_PASSWORD && (await askHidden("Repeat password: ")) !== password) {
  console.error("Passwords do not match.");
  process.exit(1);
}

const iterations = 100_000;
const salt = randomBytes(16);
const hash = pbkdf2Sync(password.normalize("NFKC"), salt, iterations, 32, "sha256");
const stored = `pbkdf2-sha256$${iterations}$${salt.toString("base64")}$${hash.toString("base64")}`;
const q = (s) => `'${s.replace(/'/g, "''")}'`;
const sql = `INSERT INTO admin_users (email, full_name, password_hash, role) VALUES (${q(email)}, ${q(name)}, ${q(stored)}, ${q(role)})
ON CONFLICT(email) DO UPDATE SET full_name = excluded.full_name, password_hash = excluded.password_hash, role = excluded.role,
  failed_logins = 0, locked_until = NULL, disabled_at = NULL, updated_at = unixepoch();
DELETE FROM admin_sessions WHERE admin_id = (SELECT id FROM admin_users WHERE email = ${q(email)});`;

// Written to a private temp file so the hash never appears in shell history or process lists.
const dir = mkdtempSync(path.join(tmpdir(), "nos-admin-"));
const file = path.join(dir, "admin.sql");
try {
  writeFileSync(file, sql, { mode: 0o600 });
  // Run Wrangler through Node directly: works the same on Windows, macOS and Linux, with no shell.
  const wrangler = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "node_modules", "wrangler", "bin", "wrangler.js");
  execFileSync(process.execPath, [wrangler, "d1", "execute", "nepalonlinesewa", target, "--file", file, "--yes"], { stdio: "inherit" });
  console.log(`Admin ${email} (${role}) saved ${target === "--remote" ? "to the live database" : "locally"}.`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
