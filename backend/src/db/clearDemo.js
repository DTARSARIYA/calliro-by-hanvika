import { fileURLToPath } from 'node:url';
import { getDb, runInTransaction } from '../config/db.js';
import { env } from '../config/env.js';

/**
 * Removes all DEMO DATA records cleanly so the client product master sheet
 * can replace them without affecting schema, roles, or categories.
 */
export function clearDemoData(db = getDb()) {
  let deletedProducts = 0;
  let deletedDiamonds = 0;

  runInTransaction(db, () => {
    const pRes = db.prepare('DELETE FROM products WHERE is_demo = 1').run();
    const dRes = db.prepare('DELETE FROM diamonds WHERE is_demo = 1').run();
    deletedProducts = pRes.changes;
    deletedDiamonds = dRes.changes;
  });

  return { deletedProducts, deletedDiamonds };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = clearDemoData();
  console.log(`[ClearDemo] Database: ${env.dbPath}`);
  console.log(`[ClearDemo] Removed ${result.deletedProducts} demo products and ${result.deletedDiamonds} demo diamonds.`);
}
