import { db } from "./local.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const [admin, one, two, d, d2, l] = Array.from({ length: 6 }, () =>
  randomUUID(),
);
const run = async (sql) => (await db.query(sql)).rows;
const value = async (sql) => Object.values((await run(sql))[0])[0];
const fail = async (sql, msg) =>
  assert.rejects(run(sql), (e) => e.message.includes(msg) || e.code === msg);
async function as(id) {
  await db.exec("reset role");
  if (id) await db.exec("set role authenticated; set test.uid='" + id + "'");
}
const at = (min) =>
  "date_trunc('day',now())+interval '2 days " + min + " minutes'";
const book = (a, b, drone = d, rate = 100.01) =>
  "select book('" +
  drone +
  "','" +
  l +
  "'," +
  at(a) +
  "," +
  at(b) +
  "," +
  rate +
  ")";
const move = (r, state, n = "") =>
  "select transition('" + r + "','" + state + "','" + n + "')";
const inspect = (r, g) => "select inspect('" + r + "',true,true," + g + ",'')";
const signup = (id, birth = "1990-04-01") =>
  `insert into auth.users values('${id}','{"role":"admin","first_name":"Test","last_name":"Test","birth_date":"${birth}","phone":"+37369123456"}')`;
test("Auth trigger, RLS, privileges and booking invariants", async () => {
  await fail(signup(randomUUID(), "2020-01-01"), "age");
  for (const id of [admin, one, two]) await run(signup(id));
  assert.equal(
    await value(
      "select count(*)::int from profiles where role='customer' and phone='+37369123456'",
    ),
    3,
  );
  await run("update profiles set role='admin' where id='" + admin + "'");
  await as(admin);
  for (const id of [d, d2])
    await run(
      `insert into drones(id,model,description,category,autonomy_minutes,weight_kg,hourly_price_mdl)values('${id}','Test','Test','Test',20,1,100.01)`,
    );
  await run(
    `insert into locations(id,name,city,address)values('${l}','Test','Test','Test')`,
  );
  await db.exec("reset role; set role anon");
  assert.equal((await run("select * from locations")).length, 0);
  await fail("select * from profiles", "42501");
  await fail(book(0, 30), "42501");
  await as(one);
  await fail(book(0, 30), "unavailable");
  await as(admin);
  await run("update locations set is_permitted=true");
  await run("update drones set is_active=false");
  await as(one);
  await fail(book(0, 30), "unavailable");
  await as(admin);
  await run("update drones set is_active=true");
  await as(one);
  await fail("update profiles set role='admin'", "42501");
  await fail("update profiles set birth_date='2020-01-01'", "age");
  await run("update profiles set phone='+37368123456'");
  assert.equal(await value("select phone from profiles"), "+37368123456");
  await fail(book(20, 10), "interval");
  await fail(book(-5000, 1), "interval");
  await fail(book(0, 30, d, 1), "rate");
  const a = await value(book(0, 30));
  assert.equal(await value("select total_price_mdl from rentals"), "50.01");
  await fail(book(20, 45), "23P01");
  await value(book(30, 45));
  await value(book(0, 30, d2));
  await as(two);
  assert.equal((await run("select * from rentals")).length, 0);
  await fail(move(a, "cancelled", "test"), "denied");
  await fail("update rentals set total_price_mdl=1", "42501");
  await fail("select metrics()", "denied");
  await as(one);
  await fail(move(a, "confirmed"), "denied");
  await fail(move(a, "cancelled"), "reason");
  await run(move(a, "cancelled", "test"));
  const b = await value(book(0, 30));
  await as(admin);
  await fail(move(a, "confirmed"), "state");
  await fail(move(b, "rejected"), "reason");
  await run(move(b, "rejected", "test"));
  await as(one);
  const r = await value(book(0, 30));
  await fail(inspect(r, true), "denied");
  const recipient = "select rental_recipient('" + r + "')";
  await fail(recipient, "denied");
  await as();
  await run("update auth.users set email='test@example.org', email_confirmed_at=now() where id='" + one + "'");
  await as(admin);
  await run("update drones set hourly_price_mdl=200");
  assert.equal(
    await value(
      "select hourly_price_mdl_snapshot from rentals where id='" + r + "'",
    ),
    "100.01",
  );
  await fail(move(r, "active"), "state");
  await run(move(r, "confirmed"));
  assert.equal(await value(recipient), "test@example.org");
  await as(two);
  await fail(recipient, "denied");
  await as(admin);
  await fail(move(r, "active"), "inspection");
  await run(inspect(r, false));
  await fail(move(r, "active"), "inspection");
  await run(inspect(r, true));
  await fail(move(r, "active"), "window");
  await as();
  await run(
    `update rentals set start_at=now()-interval '10 minutes',end_at=now()+interval '20 minutes' where id='${r}'`,
  );
  await as(admin);
  await run(move(r, "active"));
  await fail(inspect(r, false), "state");
  assert.equal((await value("select metrics()")).out, 1);
  // Simulate overdue equipment without waiting for real time to elapse.
  await as();
  await run(
    `update rentals set end_at=now()-interval '1 minute' where id='${r}'`,
  );
  await as(one);
  assert.equal(
    await value(
      `select available('${d}',now()+interval '1 minute',now()+interval '30 minutes')`,
    ),
    true,
  );
  const waiting = await value(book(120, 150, d, 200));
  await as(admin);
  await run(move(waiting, "confirmed"));
  await run(inspect(waiting, true));
  await as();
  await run(
    `update rentals set start_at=now()-interval '10 seconds',end_at=now()+interval '30 minutes' where id='${waiting}'`,
  );
  await as(admin);
  await fail(move(waiting, "active"), "handover");
  await run(move(r, "completed"));
  await run(move(waiting, "active"));
  await run(move(waiting, "completed"));
  await fail(move(r, "active"), "state");
  assert.equal(
    await value(
      `select count(*)::int from rental_status_history where rental_id='${r}'`,
    ),
    4,
  );
  assert.equal(await value("select count(*)::int from inspection_log"), 3);
  await as(one);
  assert.equal((await run("select * from inspection_log")).length, 0);
  await value(
    `select book('${d}','${l}',now()+interval '1 minute',now()+interval '5 minutes',200)`,
  );
  await db.close();
});
