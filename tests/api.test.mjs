import { test } from "node:test";
import assert from "node:assert/strict";
import handler from "../api/temas.js";

Object.assign(process.env, { ADMIN_KEY: "clave-de-prueba-larga", GITHUB_TOKEN: "t", GITHUB_REPO: "u/r" });
const md = '---\ntitulo: "X"\n---\n# X\n';

async function call(method, body, key = process.env.ADMIN_KEY) {
  const res = { setHeader() {}, status(c) { this.code = c; return this; }, json(d) { this.data = d; return this; } };
  await handler({ method, body, headers: { "x-admin-key": key } }, res);
  return res;
}
function fakeGitHub(exists) {
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url, ...opts });
    if (opts.method === "GET") return exists ? new Response('{"sha":"abc"}') : new Response("{}", { status: 404 });
    return new Response("{}");
  };
  return calls;
}

test("rechaza clave incorrecta sin llamar a GitHub", async () => {
  const calls = fakeGitHub(false);
  assert.equal((await call("POST", { filename: "a.md", content: md }, "mala")).code, 401);
  assert.equal(calls.length, 0);
});
test("rechaza rutas fuera de 06-temas-propios", async () => {
  fakeGitHub(false);
  for (const filename of ["../x.md", "a/b.md", ".env", "x.js", ""]) {
    assert.equal((await call("POST", { filename, content: md })).code, 400, filename);
  }
});
test("guarda en content/06-temas-propios", async () => {
  const calls = fakeGitHub(false);
  const r = await call("POST", { filename: "a.md", content: md });
  assert.equal(r.code, 200);
  assert.match(calls[1].url, /repos\/u\/r\/contents\/content\/06-temas-propios\/a\.md$/);
});
test("no sobrescribe sin confirmación; sí con ella", async () => {
  fakeGitHub(true);
  assert.equal((await call("POST", { filename: "a.md", content: md })).code, 409);
  const calls = fakeGitHub(true);
  assert.equal((await call("POST", { filename: "a.md", content: md, overwrite: true })).code, 200);
  assert.equal(JSON.parse(calls[1].body).sha, "abc");
});
test("elimina y avisa si no está configurada", async () => {
  fakeGitHub(true);
  assert.equal((await call("DELETE", { filename: "a.md" })).code, 200);
  const key = process.env.ADMIN_KEY;
  process.env.ADMIN_KEY = "corta";
  assert.equal((await call("GET")).code, 503);
  process.env.ADMIN_KEY = key;
});
