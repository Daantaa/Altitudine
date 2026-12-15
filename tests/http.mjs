import assert from "node:assert/strict";
const base = "http://127.0.0.1:3000";
const id = "2f99f1aa-6f6e-4b2e-a592-16db43f53808";
const publicRoutes = [
  "/",
  "/drone",
  "/inregistrare",
  "/autentificare",
  "/recuperare-parola",
  "/parola-noua",
];
const protectedRoutes = [
  "/client",
  "/client/profil",
  "/client/inchirieri",
  "/client/inchirieri/" + id,
  "/client/rezervare/" + id,
  "/admin",
  ...["clienti", "locatii", "drone", "inchirieri"].flatMap((x) => [
    "/admin/" + x,
    "/admin/" + x + "/" + id,
  ]),
];
for (const path of [...publicRoutes, ...protectedRoutes, "/auth/callback"]) {
  const start = performance.now();
  const response = await fetch(base + path);
  const html = await response.text();
  assert.equal(response.status, 200, path);
  if (!publicRoutes.includes(path))
    assert.ok(
      response.url.includes("/autentificare") ||
        (html.includes("NEXT_REDIRECT") && html.includes("/autentificare")),
      path,
    );
  else assert.ok(html.includes("<h1") && !html.includes("NEXT_REDIRECT"), path);
  console.log(path, Math.round(performance.now() - start), "ms");
}
for (const path of ["/", "/drone", "/autentificare"]) {
  const samples = [];
  for (let i = 0; i < 10; i++) {
    const start = performance.now();
    await (await fetch(base + path)).text();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  console.log("median", path, ((samples[4] + samples[5]) / 2).toFixed(1), "ms");
}
