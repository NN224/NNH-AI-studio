// lib/db/index.ts
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Lazy initialization to avoid build-time errors when DATABASE_URL is not set
let _db: PostgresJsDatabase<typeof schema> | null = null;

function createDatabaseClient(): PostgresJsDatabase<typeof schema> {
  const connectionString = process.env.DATABASE_URL;

  if (
    connectionString === undefined ||
    connectionString === null ||
    connectionString === ""
  ) {
    throw new Error(
      "DATABASE_URL is not defined. Please set it in your environment variables.",
    );
  }

  // تحقق مما إذا كنا نستخدم Transaction Pool (المنفذ 6543)
  // عادةً ما يكون المنفذ 6543 لـ Transaction Pool و 5432 لـ Session Pool
  const isTransactionMode = connectionString.includes(":6543");

  const client = postgres(connectionString, {
    // التحسين 1: تفعيل الـ Prepare إلا في وضع Transaction Mode
    prepare: !isTransactionMode,

    // التحسين 2: زيادة عدد الاتصالات (Connection Pool)
    // القيمة 10-20 مناسبة جداً لتطبيقات Serverless/Edge
    // القيمة 40-50 مناسبة للسيرفرات الدائمة (VPS/Docker)
    max:
      process.env.DB_MAX_CONNECTIONS !== undefined &&
      process.env.DB_MAX_CONNECTIONS !== null &&
      process.env.DB_MAX_CONNECTIONS !== ""
        ? parseInt(process.env.DB_MAX_CONNECTIONS)
        : 20,

    // إعدادات إضافية للأداء والاستقرار
    // الاتصال الجديد بيكلّف رحلة كاملة للقاعدة بمنطقة تانية، وهيي أغلى من
    // كل الاستعلامات مجتمعة. موقع قليل الزيارات كان بيدفعها كل مرة تقريباً.
    idle_timeout: 60 * 5,
    connect_timeout: 10, // مهلة الاتصال
  });

  return drizzle(client, { schema });
}

// Getter that lazily initializes the database connection
export const db = new Proxy({} as PostgresJsDatabase<typeof schema>, {
  get(_target, prop): unknown {
    if (_db === null) {
      _db = createDatabaseClient();
    }
    return (_db as unknown as Record<string | symbol, unknown>)[prop];
  },
});
