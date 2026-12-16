import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SCRIPT = path.resolve(__dirname, "../scripts/respaldo/migrar-con-respaldo.sh");

// Programas falsos en el PATH: npx (status/deploy), pg_dump y pg_restore. Anotan cada llamada en calls.log.
function correr(opts: { status: string; dumpFalla?: boolean }) {
  const raiz = mkdtempSync(path.join(tmpdir(), "migrar-"));
  const bin = path.join(raiz, "bin");
  const dir = path.join(raiz, "respaldos");
  const log = path.join(raiz, "calls.log");
  mkdirSync(bin);
  const falso = (nombre: string, cuerpo: string) => {
    const f = path.join(bin, nombre);
    writeFileSync(f, `#!/bin/sh\necho "${nombre} $*" >> "${log}"\n${cuerpo}\n`);
    chmodSync(f, 0o755);
  };
  falso("npx", `case "$3" in status) echo "${opts.status}";; esac`);
  falso("pg_dump", opts.dumpFalla ? "exit 1" : 'for a; do case "$a" in --file=*) echo datos > "${a#--file=}";; esac; done');
  falso("pg_restore", "exit 0");
  const r = spawnSync("sh", [SCRIPT], {
    env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, DATABASE_URL: "postgresql://u:p@h/db?schema=public", RESPALDO_MIGRAR_DIR: dir },
    encoding: "utf8",
  });
  const llamadas = existsSync(log) ? readFileSync(log, "utf8") : "";
  const archivos = existsSync(dir) ? readdirSync(dir) : [];
  return { r, llamadas, archivos };
}

const haySh = spawnSync("sh", ["-c", "true"]).status === 0;

// shortcut: 30 s por prueba; lanzar bash tarda más de 5 s en Windows con la suite completa corriendo.
describe.skipIf(!haySh)("migrar-con-respaldo.sh", { timeout: 30_000 }, () => {
  it("con migraciones pendientes respalda y luego migra", () => {
    const { r, llamadas, archivos } = correr({ status: "Following migration have not yet been applied" });
    expect(r.status).toBe(0);
    expect(archivos).toHaveLength(1);
    expect(archivos[0]).toMatch(/^antes-de-migrar-\d{4}-\d{2}-\d{2}-\d{4}\.dump$/);
    expect(llamadas).toContain("--dbname=postgresql://u:p@h/db");
    expect(llamadas).not.toContain("schema=");
    expect(llamadas.indexOf("pg_dump")).toBeLessThan(llamadas.indexOf("migrate deploy"));
  });

  it("si el respaldo falla no migra", () => {
    const { r, llamadas, archivos } = correr({ status: "have not yet been applied", dumpFalla: true });
    expect(r.status).not.toBe(0);
    expect(llamadas).not.toContain("migrate deploy");
    expect(archivos).toHaveLength(0);
  });

  it("sin pendientes no respalda y migra", () => {
    const { r, llamadas, archivos } = correr({ status: "Database schema is up to date!" });
    expect(r.status).toBe(0);
    expect(llamadas).not.toContain("pg_dump");
    expect(llamadas).toContain("migrate deploy");
    expect(archivos).toHaveLength(0);
  });
});
