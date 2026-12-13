/* ============================================================
   SUÍTE DE TESTES — KIT-VIDEO (ferramentas/midia-web.mjs)
   Execução: node --test motor/kit-video-8.test.mjs
   ============================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  parseArgs,
  sanitizarNome,
  validarUrlPublica,
  ehIpBloqueado,
  registrarFonte,
  searchWikimediaCommons,
  downloadWebAsset,
  captureWebpageScreenshot,
} from "../ferramentas/midia-web.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");
const CLI_PATH = path.join(KIT_DIR, "ferramentas", "midia-web.mjs");

// PNG válido 1x1 pixel (68 bytes)
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

const mockPublicLookup = async () => [{ address: "93.184.216.34", family: 4 }];

test("CLI --help retorna exit 0 e lista os 4 comandos; comando inválido retorna exit 1", () => {
  const helpRes = spawnSync(process.execPath, [CLI_PATH, "--help"], { encoding: "utf8" });
  assert.equal(helpRes.status, 0);
  assert.match(helpRes.stdout, /search/);
  assert.match(helpRes.stdout, /wikimedia/);
  assert.match(helpRes.stdout, /download/);
  assert.match(helpRes.stdout, /capture/);

  const errRes = spawnSync(process.execPath, [CLI_PATH, "comando-que-nao-existe"], { encoding: "utf8" });
  assert.equal(errRes.status, 1);
  assert.match(errRes.stderr, /Comando desconhecido/);
});

test("parseArgs aceita flags válidas e rejeita comandos/valores inválidos", () => {
  assert.deepEqual(parseArgs([]), { help: true });
  assert.deepEqual(parseArgs(["-h"]), { help: true });
  assert.deepEqual(parseArgs(["--help"]), { help: true });

  const s = parseArgs(["search", "neural network", "--type", "video", "--limit", "5"]);
  assert.equal(s.command, "search");
  assert.equal(s.positional, "neural network");
  assert.equal(s.type, "video");
  assert.equal(s.limit, 5);

  const w = parseArgs([
    "wikimedia",
    "alan turing",
    "--index",
    "2",
    "--type",
    "all",
    "--out-dir",
    "tmp/web",
    "--name",
    "turing.png",
    "--to-png",
    "--max-width",
    "1280",
    "--trim-start",
    "1.5",
    "--trim-duration",
    "4.2",
  ]);
  assert.equal(w.command, "wikimedia");
  assert.equal(w.index, 2);
  assert.equal(w.type, "all");
  assert.equal(w.outDir, "tmp/web");
  assert.equal(w.fileName, "turing.png");
  assert.equal(w.convertToPng, true);
  assert.equal(w.maxWidth, 1280);
  assert.equal(w.trimStartSec, 1.5);
  assert.equal(w.trimDurationSec, 4.2);

  const c = parseArgs(["capture", "https://example.com", "--viewport", "mobile", "--scale", "1", "-o", "tela.png"]);
  assert.equal(c.command, "capture");
  assert.equal(c.viewport, "mobile");
  assert.equal(c.scale, 1);
  assert.equal(c.fileName, "tela.png");

  // Negativos
  assert.throws(() => parseArgs(["invalido", "x"]), /Comando desconhecido/);
  assert.throws(() => parseArgs(["search"]), /Informe os termos de busca/);
  assert.throws(() => parseArgs(["download"]), /Informe a URL/);
  assert.throws(() => parseArgs(["search", "ia", "--type", "audio"]), /--type/);
  assert.throws(() => parseArgs(["search", "ia", "--limit", "0"]), /--limit/);
  assert.throws(() => parseArgs(["wikimedia", "ia", "--index", "0"]), /--index/);
  assert.throws(() => parseArgs(["download", "https://x.com/a.jpg", "--max-width", "abc"]), /--max-width/);
  assert.throws(() => parseArgs(["download", "https://x.com/a.mp4", "--trim-start", "-2"]), /--trim-start/);
  assert.throws(() => parseArgs(["download", "https://x.com/a.mp4", "--trim-duration", "0"]), /--trim-duration/);
  assert.throws(() => parseArgs(["capture", "https://x.com", "--viewport", "tablet"]), /--viewport/);
  assert.throws(() => parseArgs(["capture", "https://x.com", "--scale", "4"]), /--scale/);
  assert.throws(() => parseArgs(["search", "ia", "--flag-falsa"]), /Argumento desconhecido/);
  assert.throws(() => parseArgs(["search", "ia", "--limit"]), /Informe um valor/);
});

test("sanitizarNome bloqueia path traversal, caracteres Windows e nomes reservados", () => {
  assert.equal(sanitizarNome("../../etc/passwd"), "passwd");
  assert.equal(sanitizarNome("..\\..\\segredo\\foto.png"), "foto.png");
  assert.equal(sanitizarNome('C:\\temp\\meu:arquivo*com?lixo|"<>!.jpg'), "meu-arquivo-com-lixo-!.jpg");
  assert.equal(sanitizarNome("CON.png"), "_CON.png");
  assert.equal(sanitizarNome("nul.jpg"), "_nul.jpg");
  assert.equal(sanitizarNome("   ...   ", "fallback.png"), "fallback.png");

  const longo = `${"a".repeat(200)}.png`;
  const resLongo = sanitizarNome(longo);
  assert.ok(resLongo.length <= 120);
  assert.ok(resLongo.endsWith(".png"));
});

test("validarUrlPublica bloqueia protocolos, hosts locais e IPs privados/SSRF e aceita URL pública", async () => {
  const bloqueadas = [
    "file:///C:/Windows/System32/drivers/etc/hosts",
    "ftp://example.com/arquivo.png",
    "javascript:alert(1)",
    "http://localhost/admin",
    "http://app.localhost:3000/img.png",
    "http://printer.local/status",
    "http://metadata.google.internal/computeMetadata/v1/",
    "http://db.internal/dump",
    "http://127.0.0.1/secret",
    "http://127.0.0.42:8080/x",
    "http://10.0.0.1/internal",
    "http://172.16.0.5/internal",
    "http://192.168.1.1/router",
    "http://169.254.169.254/latest/meta-data/",
    "http://100.64.0.1/cgnat",
    "http://0.0.0.0/",
    "http://[::1]/loopback",
    "http://[fc00::1]/ula",
    "http://[fe80::1]/link-local",
    "http://[::ffff:127.0.0.1]/mapped",
    "http://[::ffff:192.168.0.1]/mapped-lan",
  ];

  for (const u of bloqueadas) {
    await assert.rejects(
      () => validarUrlPublica(u, { lookup: mockPublicLookup }),
      /bloqueado|Protocolo|inválida/i,
      `deveria bloquear: ${u}`,
    );
  }

  // DNS que resolve para IP privado também deve ser bloqueado
  await assert.rejects(
    () =>
      validarUrlPublica("https://rebind.example.com/foto.png", {
        lookup: async () => [{ address: "10.0.0.8", family: 4 }],
      }),
    /anti-SSRF/i,
  );

  assert.equal(ehIpBloqueado("8.8.8.8"), false);
  assert.equal(ehIpBloqueado("2606:4700:4700::1111"), false);
  assert.equal(ehIpBloqueado("::ffff:10.1.2.3"), true);

  // URL pública válida passa
  const okIp = await validarUrlPublica("https://93.184.216.34/imagem.png");
  assert.equal(okIp.hostname, "93.184.216.34");

  const okDom = await validarUrlPublica("https://commons.wikimedia.org/wiki/Main_Page", {
    lookup: mockPublicLookup,
  });
  assert.equal(okDom.hostname, "commons.wikimedia.org");
});

test("registrarFonte cria e atualiza sources.json de forma idempotente", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-midia-src-"));
  try {
    const r1 = registrarFonte(tmpDir, {
      fileName: "foto-a.png",
      savedPath: path.join(tmpDir, "foto-a.png"),
      url: "https://example.com/foto-a.png",
      creditoSugerido: "Fonte: Example",
    });
    assert.equal(r1.total, 1);
    assert.ok(fs.existsSync(r1.sourcesPath));
    const addedAtOriginal = r1.entry.addedAt;

    // Atualização do mesmo fileName não duplica
    const r2 = registrarFonte(tmpDir, {
      fileName: "foto-a.png",
      savedPath: path.join(tmpDir, "foto-a.png"),
      url: "https://example.com/foto-a.png",
      creditoSugerido: "Fonte: Example Atualizada",
    });
    assert.equal(r2.total, 1);
    assert.equal(r2.entry.addedAt, addedAtOriginal);
    assert.equal(r2.entry.creditoSugerido, "Fonte: Example Atualizada");

    // Novo arquivo adiciona item
    const r3 = registrarFonte(tmpDir, {
      fileName: "foto-b.png",
      savedPath: path.join(tmpDir, "foto-b.png"),
      url: "https://example.com/foto-b.png",
    });
    assert.equal(r3.total, 2);

    const parsed = JSON.parse(fs.readFileSync(r3.sourcesPath, "utf8"));
    assert.equal(parsed.items.length, 2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("downloadWebAsset baixa com mock, aplica --to-png/--max-width via ffmpeg e bloqueia redirect SSRF/tamanho", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-midia-dl-"));
  try {
    const mockFetch = async (url) => {
      if (url === "https://example.com/pixel.png") {
        return new Response(PNG_1X1, {
          status: 200,
          headers: { "content-type": "image/png", "content-length": String(PNG_1X1.length) },
        });
      }
      if (url === "https://example.com/redir-ssrf") {
        return new Response(null, {
          status: 302,
          headers: { location: "http://127.0.0.1/secret" },
        });
      }
      if (url === "https://example.com/enorme.bin") {
        return new Response(Buffer.alloc(2048), {
          status: 200,
          headers: { "content-type": "application/octet-stream", "content-length": "2048" },
        });
      }
      return new Response("Not Found", { status: 404 });
    };

    // 1) Download simples + sources.json
    const asset = await downloadWebAsset({
      url: "https://example.com/pixel.png",
      destDir: tmpDir,
      fileName: "teste-ok.png",
      convertToPng: true,
      maxWidth: 64,
      fetchImpl: mockFetch,
      lookup: mockPublicLookup,
    });
    assert.equal(asset.fileName, "teste-ok.png");
    assert.equal(asset.transformed, true);
    assert.ok(fs.existsSync(asset.savedPath));
    assert.ok(fs.existsSync(asset.sourcesPath));
    assert.ok(asset.bytes > 0);

    // 2) Redirect para 127.0.0.1 deve ser bloqueado por anti-SSRF
    await assert.rejects(
      () =>
        downloadWebAsset({
          url: "https://example.com/redir-ssrf",
          destDir: tmpDir,
          fetchImpl: mockFetch,
          lookup: mockPublicLookup,
        }),
      /anti-SSRF|bloqueado/i,
    );

    // 3) Limite de tamanho respeitado
    await assert.rejects(
      () =>
        downloadWebAsset({
          url: "https://example.com/enorme.bin",
          destDir: tmpDir,
          maxBytes: 1024,
          fetchImpl: mockFetch,
          lookup: mockPublicLookup,
        }),
      /limite/i,
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("searchWikimediaCommons parseia resposta da API e filtra por tipo (mock determinístico)", async () => {
  const fakePayload = {
    query: {
      pages: {
        "101": {
          index: 1,
          title: "File:Alan Turing Aged 16.jpg",
          imageinfo: [
            {
              url: "https://upload.wikimedia.org/wikipedia/commons/a/a1/Alan_Turing_Aged_16.jpg",
              descriptionurl: "https://commons.wikimedia.org/wiki/File:Alan_Turing_Aged_16.jpg",
              mime: "image/jpeg",
              width: 800,
              height: 1000,
              extmetadata: {
                Artist: { value: "<span>Unknown photographer</span>" },
                LicenseShortName: { value: "Public domain" },
                LicenseUrl: { value: "https://creativecommons.org/publicdomain/mark/1.0/" },
              },
            },
          ],
        },
        "102": {
          index: 2,
          title: "File:Robot Demo.webm",
          imageinfo: [
            {
              url: "https://upload.wikimedia.org/wikipedia/commons/b/b2/Robot_Demo.webm",
              descriptionurl: "https://commons.wikimedia.org/wiki/File:Robot_Demo.webm",
              mime: "video/webm",
              width: 1280,
              height: 720,
              extmetadata: {
                Artist: { value: "Lab X" },
                LicenseShortName: { value: "CC BY-SA 4.0" },
              },
            },
          ],
        },
      },
    },
  };

  let sentUserAgent = "";
  const mockFetch = async (_url, opts) => {
    sentUserAgent = opts?.headers?.["User-Agent"] || "";
    return new Response(JSON.stringify(fakePayload), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const imgs = await searchWikimediaCommons({
    query: "alan turing",
    type: "image",
    limit: 5,
    fetchImpl: mockFetch,
    lookup: mockPublicLookup,
  });
  assert.match(sentUserAgent, /KitVideo-MidiaWeb/);
  assert.equal(imgs.length, 1);
  assert.equal(imgs[0].index, 1);
  assert.equal(imgs[0].fileName, "Alan-Turing-Aged-16.jpg");
  assert.equal(imgs[0].author, "Unknown photographer");
  assert.equal(imgs[0].license, "Public domain");
  assert.match(imgs[0].creditoSugerido, /Wikimedia Commons/);

  const vids = await searchWikimediaCommons({
    query: "robot",
    type: "video",
    limit: 5,
    fetchImpl: mockFetch,
    lookup: mockPublicLookup,
  });
  assert.equal(vids.length, 1);
  assert.equal(vids[0].mime, "video/webm");

  const all = await searchWikimediaCommons({
    query: "tech",
    type: "all",
    limit: 5,
    fetchImpl: mockFetch,
    lookup: mockPublicLookup,
  });
  assert.equal(all.length, 2);
});

test("searchWikimediaCommons consulta real na API do Wikimedia Commons (graceful se offline)", async () => {
  try {
    const items = await searchWikimediaCommons({
      query: "Alan Turing",
      type: "image",
      limit: 3,
      timeoutMs: 12_000,
    });
    assert.ok(Array.isArray(items));
    assert.ok(items.length >= 1, "esperava ao menos 1 imagem no Wikimedia Commons");
    const first = items[0];
    assert.equal(first.index, 1);
    assert.ok(first.url.startsWith("https://"));
    assert.ok(first.mime.startsWith("image/"));
    assert.ok(first.creditoSugerido.includes("Wikimedia Commons"));
  } catch (err) {
    // Permite passar com aviso se ambiente estiver offline ou sem DNS externo
    const msg = String(err?.message || err);
    if (/ENOTFOUND|EAI_AGAIN|fetch failed|Timeout|AbortError|429/i.test(msg)) {
      return;
    }
    throw err;
  }
});

test("captureWebpageScreenshot rejeita URL privada por anti-SSRF antes de abrir browser", async () => {
  await assert.rejects(
    () => captureWebpageScreenshot({ url: "http://127.0.0.1:8080/painel" }),
    /bloqueado|anti-SSRF/i,
  );
});
