import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { env } from './env.js';

const txStorage = new AsyncLocalStorage();

let dbInstance = null;
let initPromise = null;

function normalizeArg(value) {
  if (value === undefined) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return value;
}

function normalizeArgs(params) {
  if (params.length === 0) return [];
  if (
    params.length === 1 &&
    params[0] !== null &&
    typeof params[0] === 'object' &&
    !Array.isArray(params[0]) &&
    !(params[0] instanceof Uint8Array)
  ) {
    const out = {};
    for (const [k, v] of Object.entries(params[0])) {
      out[k] = normalizeArg(v);
    }
    return out;
  }
  const flat = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
  return flat.map(normalizeArg);
}

function rowToPlainObject(row) {
  if (!row || typeof row !== 'object') return row;
  const obj = {};
  for (const key of Object.keys(row)) {
    const v = row[key];
    obj[key] = typeof v === 'bigint' ? Number(v) : v;
  }
  return obj;
}

function stripRemotePragmas(sql) {
  return sql
    .replace(/PRAGMA\s+journal_mode\s*=\s*[^;]+;?/gi, '')
    .replace(/PRAGMA\s+synchronous\s*=\s*[^;]+;?/gi, '')
    .replace(/PRAGMA\s+busy_timeout\s*=\s*[^;]+;?/gi, '')
    .trim();
}

function createLibsqlAdapter(client, mode = 'turso') {
  const getExecutor = () => txStorage.getStore()?.tx || client;

  const adapter = {
    mode,
    isRemote: mode === 'turso',

    prepare(sql) {
      return {
        async get(...params) {
          const executor = getExecutor();
          const rs = await executor.execute({
            sql,
            args: normalizeArgs(params),
          });
          if (!rs.rows || rs.rows.length === 0) return undefined;
          return rowToPlainObject(rs.rows[0]);
        },
        async all(...params) {
          const executor = getExecutor();
          const rs = await executor.execute({
            sql,
            args: normalizeArgs(params),
          });
          return (rs.rows || []).map(rowToPlainObject);
        },
        async run(...params) {
          const executor = getExecutor();
          const rs = await executor.execute({
            sql,
            args: normalizeArgs(params),
          });
          return {
            changes: Number(rs.rowsAffected ?? 0),
            lastInsertRowid: Number(rs.lastInsertRowid ?? 0),
          };
        },
      };
    },

    async exec(sql) {
      const cleaned = mode === 'turso' ? stripRemotePragmas(sql) : sql;
      if (!cleaned) return;
      const executor = getExecutor();
      await executor.executeMultiple(cleaned);
    },

    async close() {
      client.close();
    },

    async _runInTransaction(fn) {
      const existing = txStorage.getStore();
      if (existing && existing.adapter === adapter) {
        return fn();
      }
      const tx = await client.transaction('write');
      try {
        const result = await txStorage.run({ adapter, tx }, () => fn());
        await tx.commit();
        return result;
      } catch (err) {
        try {
          await tx.rollback();
        } catch {
          // ignore rollback error after closed/aborted tx
        }
        throw err;
      } finally {
        try {
          tx.close();
        } catch {
          // ignore close error
        }
      }
    },
  };

  return adapter;
}

async function createLocalSqliteAdapter(filePath) {
  const { DatabaseSync } = await import('node:sqlite');
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const rawDb = new DatabaseSync(filePath);
  rawDb.exec('PRAGMA journal_mode = WAL;');
  rawDb.exec('PRAGMA foreign_keys = ON;');
  rawDb.exec('PRAGMA busy_timeout = 5000;');
  rawDb.exec('PRAGMA synchronous = NORMAL;');

  const adapter = {
    mode: 'local_sqlite',
    isRemote: false,

    prepare(sql) {
      const stmt = rawDb.prepare(sql);
      return {
        async get(...params) {
          const args = normalizeArgs(params);
          const row = Array.isArray(args) ? stmt.get(...args) : stmt.get(args);
          return row === undefined || row === null ? undefined : rowToPlainObject(row);
        },
        async all(...params) {
          const args = normalizeArgs(params);
          const rows = Array.isArray(args) ? stmt.all(...args) : stmt.all(args);
          return (rows || []).map(rowToPlainObject);
        },
        async run(...params) {
          const args = normalizeArgs(params);
          const res = Array.isArray(args) ? stmt.run(...args) : stmt.run(args);
          return {
            changes: Number(res.changes ?? 0),
            lastInsertRowid: Number(res.lastInsertRowid ?? 0),
          };
        },
      };
    },

    async exec(sql) {
      rawDb.exec(sql);
    },

    async close() {
      rawDb.close();
    },

    async _runInTransaction(fn) {
      const existing = txStorage.getStore();
      if (existing && existing.adapter === adapter) {
        return fn();
      }
      rawDb.exec('BEGIN IMMEDIATE;');
      try {
        const result = await txStorage.run({ adapter, tx: null }, () => fn());
        rawDb.exec('COMMIT;');
        return result;
      } catch (err) {
        try {
          rawDb.exec('ROLLBACK;');
        } catch {
          // ignore
        }
        throw err;
      }
    },
  };

  return adapter;
}

/**
 * Initializes the singleton async database adapter (Turso/libSQL when
 * TURSO_DATABASE_URL is configured, local node:sqlite async wrapper otherwise).
 */
export async function initDb() {
  if (dbInstance) return dbInstance;
  if (!initPromise) {
    initPromise = (async () => {
      if (env.turso.isConfigured) {
        const client = createClient({
          url: env.turso.url,
          authToken: env.turso.authToken || undefined,
        });
        // Enable foreign keys safely on Turso
        try {
          await client.execute('PRAGMA foreign_keys = ON');
        } catch {
          // ignore if provider disallows PRAGMA statement
        }
        dbInstance = createLibsqlAdapter(client, 'turso');
      } else {
        dbInstance = await createLocalSqliteAdapter(env.dbPath);
      }
      return dbInstance;
    })();
  }
  return initPromise;
}

/**
 * Returns the initialized singleton async database adapter.
 * Call `await initDb()` during server startup before serving requests.
 */
export function getDb() {
  if (!dbInstance) {
    throw new Error(
      'Database not initialized. Call `await initDb()` during startup before calling `getDb()`.'
    );
  }
  return dbInstance;
}

export async function closeDb() {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    initPromise = null;
  }
}

export async function runInTransaction(db, fn) {
  const target = db && typeof db._runInTransaction === 'function' ? db : getDb();
  return target._runInTransaction(fn);
}
