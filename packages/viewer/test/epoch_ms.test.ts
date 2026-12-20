// Copyright (c) 2025 Apple Inc. Licensed under MIT License.

import * as duckdb from "@duckdb/duckdb-wasm/blocking";
import * as SQL from "@uwdata/mosaic-sql";
import { createRequire } from "node:module";
import { beforeAll, describe, expect, test } from "vitest";

import { epochMs } from "../src/charts/common/aggregate.js";

const require = createRequire(import.meta.url);

let db: duckdb.DuckDBBindings;

beforeAll(async () => {
  db = await duckdb.createDuckDB(
    {
      base: {
        mainModule: require.resolve("@duckdb/duckdb-wasm/dist/duckdb-base.wasm"),
        mainWorker: require.resolve("@duckdb/duckdb-wasm/dist/duckdb-node-base.worker.cjs"),
      },
    },
    new duckdb.VoidLogger(),
    duckdb.NODE_RUNTIME,
  );
  await db.instantiate(() => {});
}, 30_000);

describe("epochMs", () => {
  test.each([
    ["DATE", "2024-01-02", Date.UTC(2024, 0, 2)],
    ["TIMESTAMP", "2024-01-02 03:04:05.678", Date.UTC(2024, 0, 2, 3, 4, 5, 678)],
    ["TIMESTAMP_S", "2024-01-02 03:04:05", Date.UTC(2024, 0, 2, 3, 4, 5)],
    ["TIMESTAMP_MS", "2024-01-02 03:04:05.678", Date.UTC(2024, 0, 2, 3, 4, 5, 678)],
    ["TIMESTAMP_NS", "2024-01-02 03:04:05.678901234", Date.UTC(2024, 0, 2, 3, 4, 5, 678)],
    ["TIMESTAMPTZ", "2024-01-02 03:04:05.678+00", Date.UTC(2024, 0, 2, 3, 4, 5, 678)],
  ])("%s", (type, value, expected) => {
    let conn = db.connect();
    let expr = epochMs(SQL.sql`CAST(${SQL.literal(value)} AS ${type})`);
    let result = conn.query(`SELECT ${expr} AS ms`).toArray()[0].ms;
    conn.close();
    expect(Number(result)).toBe(expected);
  });
});
