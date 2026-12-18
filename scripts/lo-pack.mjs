// Empacota o LibreOffice WASM (Word para PDF) em dist/lo/.
// Os dois arquivos grandes (soffice.wasm e soffice.data) não cabem no repositório nem no limite de 25 MiB por arquivo
// do Cloudflare. Este script baixa o pacote do npm em versão fixa, confere o SHA-256 de cada arquivo,
// comprime (gzip) e corta em pedaços de até 8 MiB. O navegador baixa os pedaços, junta e descomprime.
// Uso: node scripts/lo-pack.mjs [dist]   (LO_TGZ=caminho.tgz reaproveita um pacote já baixado)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createGzip } from "node:zlib";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";

const PKG = "@matbee/libreoffice-converter";
const VERSION = "2.7.2";
const INTEGRITY = "sha512-62S8uLiFvwbXiCu3IfkO1cDjTyZWUy5nlMsTrmj3l+G5zf5fQcgpvzfRDR9wId+bduarrv11ZDb8Olz5zj4zJA==";
const FILES = {
  "soffice.wasm": "ea3d8f3b69bd1e586a8ea973e0dfa61c758612fcc529dc94ac2e30519f8b4f7b",
  "soffice.data": "8f4e98aa67e108e161cecc7906d7ac0dd3941ef9347f999c3b9dbc049f165020",
};
const PART = 8 * 1024 * 1024; // pedaços pequenos: o navegador baixa vários ao mesmo tempo (e fica longe dos 25 MiB do Cloudflare)
const out = join(process.argv[2] || "dist", "lo", VERSION); // a versão no caminho permite cache "immutable" sem risco ao atualizar

const sha = (p, alg = "sha256", enc = "hex") => new Promise((res, rej) => {
  const h = createHash(alg); createReadStream(p).on("data", (d) => h.update(d)).on("end", () => res(h.digest(enc))).on("error", rej);
});

const work = mkdtempSync(join(tmpdir(), "lo-"));
try {
  let tgz = process.env.LO_TGZ;
  if (!tgz) {
    execFileSync("npm", ["pack", `${PKG}@${VERSION}`, "--silent"], { cwd: work, stdio: ["ignore", "ignore", "inherit"] });
    tgz = join(work, `matbee-libreoffice-converter-${VERSION}.tgz`);
  }
  const integ = "sha512-" + (await sha(tgz, "sha512", "base64"));
  if (integ !== INTEGRITY) throw new Error(`Pacote ${PKG}@${VERSION} com integridade diferente do esperado: ${integ}`);
  execFileSync("tar", ["-xzf", tgz, "-C", work, "--strip-components=1", ...Object.keys(FILES).map((f) => "package/wasm/" + f)]);

  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  const manifest = { version: VERSION, files: {} };
  for (const [name, want] of Object.entries(FILES)) {
    const src = join(work, "wasm", name);
    const got = await sha(src);
    if (got !== want) throw new Error(`${name}: SHA-256 diferente do esperado (${got})`);
    const gz = join(work, name + ".gz");
    await pipeline(createReadStream(src), createGzip({ level: 9 }), createWriteStream(gz));
    const buf = readFileSync(gz), parts = [];
    for (let i = 0, n = 0; i < buf.length; i += PART, n++) {
      const pn = `${name.replace("soffice.", "")}.${String(n).padStart(2, "0")}.bin`;
      writeFileSync(join(out, pn), buf.subarray(i, i + PART)); parts.push(pn);
    }
    manifest.files[name] = { size: statSync(src).size, gz: buf.length, parts };
  }
  writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest));
  const total = Object.values(manifest.files).reduce((s, f) => s + f.gz, 0);
  console.log(`lo-pack ok: ${Object.values(manifest.files).reduce((s, f) => s + f.parts.length, 0)} pedaços, ${(total / 1048576).toFixed(1)} MiB`);
} finally { rmSync(work, { recursive: true, force: true }); }
