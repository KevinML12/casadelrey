import { execFileSync } from "node:child_process";
import { createHash, createDecipheriv } from "node:crypto";

// Only controlled test identities in the disposable local database. Links are
// read from the queued email, as the recipient would get them: the users table
// keeps only a hash of each single-use token, and the API rejects that hash.
// Transport credentials never enter the runner.
function latestMailPayload(email) {
  const db = new URL(process.env.DATABASE_URL || "http://invalid");
  if (
    process.env.CDR_LOCAL_E2E !== "1" ||
    db.hostname !== "127.0.0.1" ||
    db.pathname !== "/cdr_e2e" ||
    !/^[\w.+-]+@example\.invalid$/.test(email)
  )
    throw new Error("Only isolated mail fixtures may be read");
  return execFileSync(
    "psql",
    [
      "-X",
      "-A",
      "-t",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      `SELECT payload FROM email_messages WHERE recipient='${email}' AND deleted_at IS NULL AND payload <> '' ORDER BY id DESC LIMIT 1;`,
    ],
    {
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        PGHOST: db.hostname,
        PGPORT: db.port,
        PGUSER: decodeURIComponent(db.username),
        PGPASSWORD: decodeURIComponent(db.password),
        PGDATABASE: "cdr_e2e",
        PGSSLMODE: "disable",
      },
    },
  ).trim();
}
// Links of the latest email queued for the recipient.
export function localMailLinks(email) {
  const encoded = latestMailPayload(email);
  if (!encoded) throw new Error("No queued email for this recipient");
  const encrypted = Buffer.from(encoded, "base64");
  const key = createHash("sha256")
    .update("casadelrey/email-outbox/v1/" + process.env.JWT_SECRET)
    .digest();
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    encrypted.subarray(0, 12),
  );
  decipher.setAuthTag(encrypted.subarray(-16));
  const message = JSON.parse(
    Buffer.concat([
      decipher.update(encrypted.subarray(12, -16)),
      decipher.final(),
    ]).toString(),
  );
  return [...message.html.matchAll(/href="([^"]+)"/g)].map((match) =>
    match[1].replaceAll("&amp;", "&"),
  );
}
