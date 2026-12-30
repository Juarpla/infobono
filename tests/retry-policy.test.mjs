import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { firstNewsDay } from "../src/editorial/news-window.mjs";
import {
  reviewState, reviewLabel, firstEligibleReviewDay, savePendingSql,
  syncPendingSql, flyerSlot, queueFlyerSql, claimFlyersSql,
} from "../src/editorial/retry-policy.mjs";

const day = "2026-12-30";
function database(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const file of ["0001_editorial", "0003_infographics", "0005_news_pending", "0006_news_flyer_retries"])
    db.exec(readFileSync(new URL("../migrations/" + file + ".sql", import.meta.url), "utf8"));
  return db;
}

function queue(t) {
  const db = database(t);
  const save = (run, today, status = "audit") => db.prepare(savePendingSql).run({
    "?1": "test", "?2": day, "?3": status, "?4": JSON.stringify({ status }),
    "?5": Number(status !== "pending"), "?6": run, "?7": Date.parse(today),
    "?8": today, "?9": firstEligibleReviewDay(today),
  }).changes;
  const row = () => {
    const current = db.prepare("SELECT * FROM news_pending").get();
    return { ...current, ...JSON.parse(current.payload) };
  };
  const sync = today => db.prepare(syncPendingSql).run({
    "?1": firstNewsDay(today), "?2": firstEligibleReviewDay(today),
  });
  return { db, save, sync, row };
}

test("Una revisión inicial y hasta tres recuperaciones, sin duplicar el mismo día ni reabrir el tema", t => {
  const { save, row } = queue(t);
  assert.equal(save("a", day, "pending"), 1);
  assert.equal(row().attempts, 0);
  assert.equal(reviewLabel(row().attempts), "Revisión inicial");
  assert.equal(save("b", day), 1);
  assert.equal(save("b", day), 0);
  assert.equal(reviewState(row(), day), "ready");
  assert.equal(save("c", day), 1);
  assert.equal(reviewState(row(), day), "waiting");
  assert.equal(save("d", day), 0);
  assert.equal(save("e", "2026-12-31"), 1);
  assert.equal(reviewLabel(row().attempts), "Recuperación 3 de 3");
  assert.equal(save("f", "2027-01-01"), 1);
  assert.equal(row().attempts, 4);
  assert.equal(row().archived, "exhausted");
  assert.equal(save("g", "2027-01-02"), 0);
  assert.equal(reviewState(row(), "2027-01-02"), "exhausted");
});

test("El límite de tres días se aplica aunque queden reintentos", t => {
  const { save, sync, row } = queue(t);
  save("a", day);
  assert.equal(reviewState(row(), "2027-01-02"), "ready");
  assert.equal(reviewState(row(), "2027-01-03"), "expired");
  assert.equal(save("b", "2027-01-03"), 0);
  sync("2027-01-03");
  assert.equal(row().archived, "exhausted");
});

test("Se respetan los intentos acumulados por filas antiguas y la vigencia de la fuente", t => {
  const { db, save, sync, row } = queue(t);
  save("a", day);
  db.exec("UPDATE news_pending SET attempts = 6, payload = '{}'");
  sync(day);
  assert.equal(row().archived, "exhausted");
  db.exec("UPDATE news_pending SET archived = NULL, attempts = 1");
  sync("2027-01-14");
  assert.equal(row().archived, "expired");
});

test("El lote de cada turno tiene una sola recuperación y omite las láminas ya guardadas", t => {
  const db = database(t);
  const insert = db.prepare(`INSERT INTO news_articles
    (id, path, share_code, agency, date, source_title, url, image, headline, published, intro, details, sections)
    VALUES (?, ?, ?, 'MTPE', ?, 'Título', ?, '', 'Titular', ?, '', '', '[]')`);
  for (const [id, time, recovery] of [["a", "07:34", false], ["b", "08:00", false], ["c", "12:42", true]]) {
    insert.run(id, "/noticias/mtpe/" + id + "/", id, day, "https://www.gob.pe/" + id, day);
    db.prepare(queueFlyerSql).run(...flyerSlot(day, time, recovery), id, day);
  }
  db.exec(`INSERT INTO infographic_plans VALUES ('/n/b','ok','[1,2,3,4]','2026-12-30')`);
  const claim = (slot, run) => db.prepare(claimFlyersSql)
    .all(run, day, slot, run, firstNewsDay(day), day).map(r => r.share_path);
  assert.deepEqual(claim("10:30", "a"), ["/n/a"]);
  assert.deepEqual(claim("10:30", "a"), ["/n/a"]);
  assert.deepEqual(claim("10:30", "b"), []);
  assert.deepEqual(claim("15:30", "c"), ["/n/c"]);
  assert.deepEqual(claim("15:30", "d"), []);
  assert.deepEqual(flyerSlot(day, "16:02", true), ["2026-12-31", "10:30"]);
});
