// Run only on a disposable, migrated local Supabase instance with a customer, drone and allowed location.
import pg from "pg";
import assert from "node:assert/strict";
const url = new URL(process.env.TEST_DATABASE_URL);
assert.ok(["localhost", "127.0.0.1"].includes(url.hostname) && !url.search);
const pool = new pg.Pool({ connectionString: url.href, max: 2 });
const clients = await Promise.all([pool.connect(), pool.connect()]);
try {
  const [a, b] = clients;
  const {
    rows: [ids],
  } = await a.query(
    "select p.id u,d.id d,l.id l,d.hourly_price_mdl rate from profiles p,drones d,locations l where p.role='customer' and d.is_active and l.is_active and l.is_permitted limit 1",
  );
  assert.ok(ids, "Create a local customer, drone and permitted pickup point");
  const start = new Date(Date.now() + 864000000);
  for (const c of clients) {
    await c.query("begin");
    await c.query(
      "select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",
      [ids.u, JSON.stringify({ sub: ids.u, role: "authenticated" })],
    );
    await c.query("set local role authenticated");
    await c.query("set local statement_timeout='8s'");
  }
  const insert = (c) =>
    c.query("select public.book($1,$2,$3,$4,$5) id", [
      ids.d,
      ids.l,
      start,
      new Date(+start + 3600000),
      ids.rate,
    ]);
  const first = await insert(a);
  const second = assert.rejects(insert(b), { code: "23P01" });
  let blocked = false;
  for (let i = 0; i < 100; i++) {
    const result = await a.query(
      "select pg_backend_pid()=any(pg_blocking_pids($1)) waiting",
      [b.processID],
    );
    if (result.rows[0].waiting) {
      blocked = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  await a.query("commit");
  await second;
  await b.query("rollback");
  await a.query("begin");
  await a.query(
    "select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",
    [ids.u, JSON.stringify({ sub: ids.u, role: "authenticated" })],
  );
  await a.query("set local role authenticated");
  await a.query("select transition($1,'cancelled','Test concurență')", [
    first.rows[0].id,
  ]);
  await a.query("commit");
  assert.ok(blocked);
  console.log("Second transaction waited and failed with 23P01");
} finally {
  for (const c of clients) c.release(true);
  await pool.end();
}
