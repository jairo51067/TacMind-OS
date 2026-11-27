// Función serverless (Vercel): guarda y elimina temas .md en content/06-temas-propios/ vía GitHub.
// Variables de entorno: ADMIN_KEY, GITHUB_TOKEN, GITHUB_REPO, GITHUB_BRANCH (opcional), GITHUB_BASE_PATH (opcional).
import { createHash, timingSafeEqual } from "node:crypto";
import { parseMarkdownDocument, MAX_MD_BYTES, OWN_FOLDER } from "../js/md-parser.js";

const FILE_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}\.md$/;
const MIN_KEY_LENGTH = 12;

function config() {
  const { ADMIN_KEY = "", GITHUB_TOKEN = "", GITHUB_REPO = "", GITHUB_BRANCH = "main", GITHUB_BASE_PATH = "" } = process.env;
  return {
    key: ADMIN_KEY, token: GITHUB_TOKEN, repo: GITHUB_REPO, branch: GITHUB_BRANCH,
    base: GITHUB_BASE_PATH.replace(/^\/+|\/+$/g, ""),
    ready: ADMIN_KEY.length >= MIN_KEY_LENGTH && Boolean(GITHUB_TOKEN) && /^[\w.-]+\/[\w.-]+$/.test(GITHUB_REPO)
  };
}

const digest = (s) => createHash("sha256").update(String(s)).digest();
const authorized = (req, key) => timingSafeEqual(digest(req.headers["x-admin-key"] || ""), digest(key));

async function github(cfg, method, file, body) {
  const path = [cfg.base, "content", OWN_FOLDER, file].filter(Boolean).join("/");
  const query = method === "GET" ? `?ref=${encodeURIComponent(cfg.branch)}` : "";
  return fetch(`https://api.github.com/repos/${cfg.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}${query}`, {
    method,
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "tacmind-os"
    },
    body: body ? JSON.stringify(body) : undefined
  });
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const send = (status, data) => res.status(status).json(data);
  const cfg = config();

  if (!["GET", "POST", "DELETE"].includes(req.method)) return send(405, { error: "Método no permitido." });
  if (!cfg.ready) return send(503, { error: "La nube no está configurada. Revisa las variables de entorno en Vercel (ADMIN_KEY de 12+ caracteres, GITHUB_TOKEN, GITHUB_REPO)." });
  if (!authorized(req, cfg.key)) {
    await new Promise((r) => setTimeout(r, 800)); // frena intentos repetidos
    return send(401, { error: "Clave incorrecta." });
  }

  try {
    if (req.method === "GET") {
      const r = await github(cfg, "GET", "");
      if (!r.ok) return send(502, { error: `GitHub respondió ${r.status}. Revisa token, repositorio, rama y GITHUB_BASE_PATH.` });
      return send(200, { ok: true });
    }

    let input = req.body;
    if (typeof input === "string") {
      try { input = JSON.parse(input); } catch { return send(400, { error: "JSON no válido." }); }
    }
    const filename = String(input?.filename || "");
    if (!FILE_RE.test(filename)) return send(400, { error: "Nombre de archivo no válido." });

    const found = await github(cfg, "GET", filename);
    if (!found.ok && found.status !== 404) return send(502, { error: `GitHub respondió ${found.status}.` });
    const sha = found.ok ? (await found.json()).sha : undefined;

    if (req.method === "DELETE") {
      if (!sha) return send(404, { error: "El archivo no existe en el repositorio." });
      const r = await github(cfg, "DELETE", filename, { message: `tema: eliminar ${filename}`, sha, branch: cfg.branch });
      return r.ok ? send(200, { ok: true }) : send(502, { error: `GitHub rechazó el borrado (${r.status}).` });
    }

    const content = String(input?.content || "");
    if (Buffer.byteLength(content, "utf8") > MAX_MD_BYTES) return send(413, { error: "El archivo supera 200 KB." });
    const parsed = parseMarkdownDocument(content, filename);
    if (parsed.errors.length) return send(400, { error: parsed.errors.join(" ") });
    if (sha && input.overwrite !== true) return send(409, { error: "Ya existe un tema con ese nombre de archivo." });

    const r = await github(cfg, "PUT", filename, {
      message: `tema: ${sha ? "actualizar" : "agregar"} ${filename}`,
      content: Buffer.from(parsed.markdown, "utf8").toString("base64"),
      branch: cfg.branch,
      ...(sha ? { sha } : {})
    });
    if (!r.ok) return send(502, { error: `GitHub rechazó el guardado (${r.status}). El token necesita permiso «Contents: Read and write».` });
    return send(200, { ok: true, path: `content/${OWN_FOLDER}/${filename}` });
  } catch (err) {
    console.error(err);
    return send(502, { error: "No se pudo contactar con GitHub." });
  }
}
