#!/usr/bin/env tsx

/**
 * Database Integrity Checker
 *
 * يفحص سلامة قاعدة البيانات:
 * - Schema validation
 * - Migrations status
 * - RLS policies
 * - Indexes
 * - Foreign keys
 */

import { db } from "@/lib/db";
import { sql } from "drizzle-orm";
import chalk from "chalk";
import ora from "ora";

interface DBIntegrityResult {
  success: boolean;
  errors: string[];
  warnings: string[];
  checks: {
    connection: boolean;
    migrations: boolean;
    rlsPolicies: boolean;
    indexes: boolean;
    foreignKeys: boolean;
  };
  duration: number;
}

class DatabaseIntegrityChecker {
  private startTime: number = 0;
  private spinner = ora();
  private errors: string[] = [];
  private warnings: string[] = [];

  /**
   * فحص الاتصال بقاعدة البيانات
   */
  async checkConnection(): Promise<boolean> {
    this.spinner.start("Checking database connection...");

    try {
      await db.execute(sql`SELECT 1`);
      this.spinner.succeed("Database connection OK");
      return true;
    } catch (error) {
      this.spinner.fail("Database connection failed");
      this.errors.push("Cannot connect to database");
      return false;
    }
  }

  /**
   * فحص حالة الـ migrations
   */
  async checkMigrations(): Promise<boolean> {
    this.spinner.start("Checking migrations status...");

    try {
      // فحص جدول migrations
      const result: any = await db.execute(sql`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = '__drizzle_migrations'
        )
      `);

      if (!result[0]?.exists) {
        this.spinner.warn("Migrations table not found");
        this.warnings.push("Migrations may not have been run");
        return false;
      }

      // عد الـ migrations
      const migrations: any = await db.execute(sql`
        SELECT COUNT(*) as count FROM __drizzle_migrations
      `);

      const count = migrations[0]?.count || 0;
      this.spinner.succeed(`Migrations OK (${count} applied)`);
      return true;
    } catch (error) {
      this.spinner.fail("Migrations check failed");
      this.errors.push(`Migrations error: ${error}`);
      return false;
    }
  }

  /**
   * فحص RLS policies
   */
  async checkRLSPolicies(): Promise<boolean> {
    this.spinner.start("Checking RLS policies...");

    try {
      const result: any = await db.execute(sql`
        SELECT 
          schemaname,
          tablename,
          policyname,
          permissive,
          roles,
          cmd
        FROM pg_policies
        WHERE schemaname = 'public'
        ORDER BY tablename, policyname
      `);

      const policies = result;
      const policyCount = policies.length;

      if (policyCount === 0) {
        this.spinner.warn("No RLS policies found");
        this.warnings.push("RLS policies not configured - security risk!");
        return false;
      }

      // فحص الجداول المهمة
      const criticalTables = [
        "profiles",
        "google_accounts",
        "locations",
        "reviews",
      ];
      const tablesWithPolicies = new Set(policies.map((p: any) => p.tablename));

      const missingPolicies = criticalTables.filter(
        (table) => !tablesWithPolicies.has(table),
      );

      if (missingPolicies.length > 0) {
        this.spinner.warn(
          `RLS policies missing for: ${missingPolicies.join(", ")}`,
        );
        this.warnings.push(
          `Missing RLS policies for: ${missingPolicies.join(", ")}`,
        );
        return false;
      }

      this.spinner.succeed(`RLS policies OK (${policyCount} policies)`);
      return true;
    } catch (error) {
      this.spinner.fail("RLS policies check failed");
      this.errors.push(`RLS error: ${error}`);
      return false;
    }
  }

  /**
   * فحص Indexes
   */
  async checkIndexes(): Promise<boolean> {
    this.spinner.start("Checking database indexes...");

    try {
      const result: any = await db.execute(sql`
        SELECT 
          schemaname,
          tablename,
          indexname,
          indexdef
        FROM pg_indexes
        WHERE schemaname = 'public'
        ORDER BY tablename, indexname
      `);

      const indexes = result;
      const indexCount = indexes.length;

      // فحص indexes مهمة
      const requiredIndexes = [
        { table: "profiles", column: "email" },
        { table: "reviews", column: "location_id" },
        { table: "locations", column: "account_id" },
      ];

      const indexNames = indexes.map(
        (idx: any) => idx.indexdef?.toLowerCase() || "",
      );

      const missingIndexes = requiredIndexes.filter((req) => {
        return !indexNames.some(
          (def: string) => def.includes(req.table) && def.includes(req.column),
        );
      });

      if (missingIndexes.length > 0) {
        this.spinner.warn("Some recommended indexes are missing");
        this.warnings.push(
          `Missing indexes: ${missingIndexes.map((i) => `${i.table}.${i.column}`).join(", ")}`,
        );
      } else {
        this.spinner.succeed(`Indexes OK (${indexCount} indexes)`);
      }

      return true;
    } catch (error) {
      this.spinner.fail("Indexes check failed");
      this.errors.push(`Indexes error: ${error}`);
      return false;
    }
  }

  /**
   * فحص Foreign Keys
   */
  async checkForeignKeys(): Promise<boolean> {
    this.spinner.start("Checking foreign key constraints...");

    try {
      const result: any = await db.execute(sql`
        SELECT
          tc.table_name,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_schema = 'public'
        ORDER BY tc.table_name, kcu.column_name
      `);

      const foreignKeys = result;
      const fkCount = foreignKeys.length;

      if (fkCount === 0) {
        this.spinner.warn("No foreign key constraints found");
        this.warnings.push(
          "No referential integrity constraints - potential data integrity risk",
        );
        return false;
      }

      this.spinner.succeed(`Foreign keys OK (${fkCount} constraints)`);
      return true;
    } catch (error) {
      this.spinner.fail("Foreign keys check failed");
      this.errors.push(`Foreign keys error: ${error}`);
      return false;
    }
  }

  /**
   * فحص orphaned records (بيانات يتيمة)
   */
  async checkOrphanedRecords(): Promise<void> {
    this.spinner.start("Checking for orphaned records...");

    try {
      // فحص locations بدون google_accounts
      const orphanedLocations: any = await db.execute(sql`
        SELECT COUNT(*) as count
        FROM locations l
        LEFT JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.id IS NULL
      `);

      const locCount = Number(orphanedLocations[0]?.count || 0);

      if (locCount > 0) {
        this.spinner.warn(`Found ${locCount} orphaned locations`);
        this.warnings.push(
          `${locCount} locations have no associated Google account`,
        );
      } else {
        this.spinner.succeed("No orphaned records found");
      }
    } catch (error) {
      this.spinner.warn("Could not check for orphaned records");
    }
  }

  /**
   * التشغيل الرئيسي
   */
  async run(): Promise<DBIntegrityResult> {
    this.startTime = Date.now();

    console.log(chalk.blue.bold("\n🗄️  Database Integrity Check Started\n"));
    console.log(chalk.gray("Validating database schema and constraints...\n"));

    const checks = {
      connection: await this.checkConnection(),
      migrations: false,
      rlsPolicies: false,
      indexes: false,
      foreignKeys: false,
    };

    // إذا فشل الاتصال، لا نكمل
    if (!checks.connection) {
      const duration = Date.now() - this.startTime;
      const result: DBIntegrityResult = {
        success: false,
        errors: this.errors,
        warnings: this.warnings,
        checks,
        duration,
      };
      this.printResults(result);
      return result;
    }

    // الفحوصات الأخرى
    checks.migrations = await this.checkMigrations();
    checks.rlsPolicies = await this.checkRLSPolicies();
    checks.indexes = await this.checkIndexes();
    checks.foreignKeys = await this.checkForeignKeys();

    // فحوصات إضافية
    await this.checkOrphanedRecords();

    const duration = Date.now() - this.startTime;
    const success = this.errors.length === 0;

    const result: DBIntegrityResult = {
      success,
      errors: this.errors,
      warnings: this.warnings,
      checks,
      duration,
    };

    this.printResults(result);

    return result;
  }

  /**
   * طباعة النتائج
   */
  printResults(result: DBIntegrityResult): void {
    console.log("\n" + chalk.blue("═".repeat(60)));
    console.log(chalk.blue.bold("  Database Integrity Results"));
    console.log(chalk.blue("═".repeat(60)) + "\n");

    console.log(chalk.cyan("Checks Performed:\n"));
    console.log(
      `  Connection:    ${this.formatCheck(result.checks.connection)}`,
    );
    console.log(
      `  Migrations:    ${this.formatCheck(result.checks.migrations)}`,
    );
    console.log(
      `  RLS Policies:  ${this.formatCheck(result.checks.rlsPolicies)}`,
    );
    console.log(`  Indexes:       ${this.formatCheck(result.checks.indexes)}`);
    console.log(
      `  Foreign Keys:  ${this.formatCheck(result.checks.foreignKeys)}\n`,
    );

    console.log(`${chalk.cyan("Duration:")} ${result.duration}ms\n`);

    if (result.errors.length > 0) {
      console.log(chalk.red.bold("❌ Errors:\n"));
      result.errors.forEach((err) => console.log(`  ${chalk.red("→")} ${err}`));
      console.log("");
    }

    if (result.warnings.length > 0) {
      console.log(chalk.yellow.bold("⚠️  Warnings:\n"));
      result.warnings.forEach((warn) =>
        console.log(`  ${chalk.yellow("→")} ${warn}`),
      );
      console.log("");
    }

    if (result.success) {
      console.log(chalk.green.bold("✅ Database integrity check passed!\n"));
    } else {
      console.log(chalk.red.bold("❌ Database integrity check failed!\n"));
      process.exit(1);
    }
  }

  /**
   * تنسيق عرض الفحص
   */
  formatCheck(passed: boolean): string {
    return passed ? chalk.green("✓ PASS") : chalk.red("✗ FAIL");
  }
}

// تشغيل الفحص
if (require.main === module) {
  const checker = new DatabaseIntegrityChecker();
  checker.run().catch((error) => {
    console.error(chalk.red("Fatal error:"), error);
    process.exit(1);
  });
}

export { DatabaseIntegrityChecker };
export type { DBIntegrityResult };
