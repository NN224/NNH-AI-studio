/**
 * Egress check: lists the queries that return the most rows from Postgres.
 * The free Supabase plan blocks the project for egress without warning, so
 * run this weekly, and the day after any deploy that touches Inngest jobs.
 * A query returning hundreds of rows per call and running thousands of times
 * is the usual culprit (healthy rows/call for hourly jobs is about 50 or less).
 * Run with: npx tsx scripts/egress-check.ts [--top 15] [--reset]
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import postgres from "postgres";

type Sql = postgres.Sql;

interface StatementRow {
  queryid: string;
  calls: string;
  rows: string;
  sec: string;
  q: string;
}

interface StatsInfoRow {
  stats_reset: Date | null;
}

interface AvgBytesRow {
  bytes: number | null;
}

interface Options {
  top: number;
  reset: boolean;
}

// Only these tables are ever measured; names are never taken from query text.
const MEASURABLE_TABLES = [
  "reviews",
  "media",
  "posts",
  "locations",
  "messages",
  "business_memory",
  "review_patterns",
  "knowledge_base",
  "agent_actions",
] as const;

type MeasurableTable = (typeof MEASURABLE_TABLES)[number];

const WARN_ROWS_PER_CALL = 200;
const WARN_CALLS = 1000;

function parseArgs(argv: readonly string[]): Options {
  const topIndex = argv.indexOf("--top");
  const rawTop = topIndex >= 0 ? Number(argv[topIndex + 1]) : 15;
  const top =
    Number.isInteger(rawTop) && rawTop > 0 ? Math.min(rawTop, 200) : 15;
  return { top, reset: argv.includes("--reset") };
}

function isMeasurable(name: string): name is MeasurableTable {
  return (MEASURABLE_TABLES as readonly string[]).includes(name);
}

function tableFromQuery(query: string): MeasurableTable | null {
  const match = /from "([a-z_]+)"/i.exec(query);
  const name = match?.[1];
  return name !== undefined && isMeasurable(name) ? name : null;
}

async function fetchStatsReset(sql: Sql): Promise<string> {
  const rows = await sql<StatsInfoRow[]>`
    select stats_reset from pg_stat_statements_info
  `;
  const reset = rows[0]?.stats_reset;
  return reset ? reset.toISOString() : "unknown";
}

async function fetchTopStatements(
  sql: Sql,
  top: number,
): Promise<StatementRow[]> {
  return sql<StatementRow[]>`
    select queryid, calls, rows,
           round(total_exec_time::numeric/1000,1) as sec,
           left(regexp_replace(query, '\\s+', ' ', 'g'), 110) as q
    from pg_stat_statements
    where rows > 0
    order by rows desc
    limit ${top}
  `;
}

async function fetchAvgRowBytes(
  sql: Sql,
  tables: readonly MeasurableTable[],
): Promise<ReadonlyMap<MeasurableTable, number>> {
  const entries = await Promise.all(
    tables.map(async (table): Promise<[MeasurableTable, number] | null> => {
      const rows = await sql<AvgBytesRow[]>`
        select avg(pg_column_size(t.*))::float8 as bytes from ${sql(table)} t
      `;
      const bytes = rows[0]?.bytes;
      return bytes === null || bytes === undefined ? null : [table, bytes];
    }),
  );
  return new Map(
    entries.filter((e): e is [MeasurableTable, number] => e !== null),
  );
}

function formatRow(
  row: StatementRow,
  avgBytes: ReadonlyMap<MeasurableTable, number>,
): string[] {
  const rows = Number(row.rows);
  const calls = Number(row.calls);
  const perCall = calls > 0 ? rows / calls : 0;
  const table = tableFromQuery(row.q);
  const bytes = table ? avgBytes.get(table) : undefined;
  const mb = bytes === undefined ? "?" : ((rows * bytes) / 1e6).toFixed(1);
  return [String(rows), String(calls), perCall.toFixed(1), row.sec, mb, row.q];
}

function printTable(lines: readonly string[][]): void {
  // ~MB(max) multiplies rows by the table's average full-row size, so it is an
  // upper bound: a query selecting three narrow columns moves far fewer bytes.
  const header = ["rows", "calls", "rows/call", "seconds", "~MB(max)", "query"];
  const all = [header, ...lines];
  const widths = header.map((_, i) =>
    i === header.length - 1
      ? 0
      : Math.max(...all.map((l) => (l[i] ?? "").length)),
  );
  for (const line of all) {
    console.log(
      line.map((cell, i) => cell.padStart(widths[i] ?? 0)).join("  "),
    );
  }
}

function printWarnings(statements: readonly StatementRow[]): void {
  for (const s of statements) {
    const calls = Number(s.calls);
    const perCall = calls > 0 ? Number(s.rows) / calls : 0;
    if (perCall > WARN_ROWS_PER_CALL && calls > WARN_CALLS) {
      console.log(
        `WARN queryid=${s.queryid}: ${perCall.toFixed(0)} rows/call over ${calls} calls: ${s.q}`,
      );
    }
  }
}

function createClient(): Sql {
  const url = process.env.DATABASE_URL;
  if (url === undefined || url === "") {
    throw new Error("DATABASE_URL is not set (expected in .env.local).");
  }
  return postgres(url, {
    max: 1,
    prepare: !url.includes(":6543"),
    connect_timeout: 10,
  });
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const sql = createClient();
  try {
    console.log(
      `pg_stat_statements window starts at: ${await fetchStatsReset(sql)}\n`,
    );
    const statements = await fetchTopStatements(sql, options.top);
    const tables = [
      ...new Set(
        statements
          .map((s) => tableFromQuery(s.q))
          .filter((t): t is MeasurableTable => t !== null),
      ),
    ];
    const avgBytes = await fetchAvgRowBytes(sql, tables);
    printTable(statements.map((s) => formatRow(s, avgBytes)));
    console.log("");
    printWarnings(statements);
    if (options.reset) {
      await sql`select pg_stat_statements_reset()`;
      console.log(
        "\nNote: pg_stat_statements was reset; the next run measures a fresh window.",
      );
    }
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error: unknown) => {
  console.error(
    "egress-check failed:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
