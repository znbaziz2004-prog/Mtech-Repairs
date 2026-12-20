const { pool } = require('./db');

/**
 * Safely adds a column to a table if it does not already exist.
 * Works on both MySQL 8 and TiDB Serverless.
 */
async function ensureColumn(table, column, definition) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [table, column]
  );

  if (Number(rows[0]?.cnt || 0) === 0) {
    await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    console.log(`[migrate] Added ${table}.${column}`);
  }
}

/**
 * Ensures all schema extensions required by the updated website and admin panel exist.
 */
async function runMigrations() {
  try {
    // 1. Bookings: optional email, ready status, device_type, brand, repair_type, estimated_price
    try {
      await pool.query(
        `ALTER TABLE bookings MODIFY COLUMN email VARCHAR(255) DEFAULT ''`
      );
      await pool.query(
        `ALTER TABLE bookings MODIFY COLUMN status ENUM('pending','confirmed','in-progress','ready','completed','cancelled') DEFAULT 'pending'`
      );
    } catch (err) {
      console.warn('[migrate] bookings alter warning:', err.message);
    }

    await ensureColumn('bookings', 'device_type', "VARCHAR(100) DEFAULT ''");
    await ensureColumn('bookings', 'brand', "VARCHAR(100) DEFAULT ''");
    await ensureColumn('bookings', 'repair_type', "VARCHAR(255) DEFAULT ''");
    await ensureColumn('bookings', 'estimated_price', 'DECIMAL(10,2) DEFAULT NULL');

    // 2. Products: battery health, network, warranty, private IMEI, marks, testing, history, included, specs, gallery, variants, sell details
    await ensureColumn('products', 'battery_health', "VARCHAR(50) DEFAULT ''");
    await ensureColumn('products', 'network_status', "VARCHAR(100) DEFAULT ''");
    await ensureColumn('products', 'warranty', "VARCHAR(100) DEFAULT ''");
    await ensureColumn('products', 'imei', "VARCHAR(100) DEFAULT ''");
    await ensureColumn('products', 'visible_marks', 'TEXT');
    await ensureColumn('products', 'testing_results', 'TEXT');
    await ensureColumn('products', 'known_repair_history', 'TEXT');
    await ensureColumn('products', 'included_items', 'TEXT');
    await ensureColumn('products', 'specifications', 'TEXT');
    await ensureColumn('products', 'gallery_images', 'TEXT');
    await ensureColumn('products', 'variants', 'TEXT');
    await ensureColumn('products', 'sell_details', 'TEXT');

    // 3. Accessories: description, compatible_models, whats_included, specifications, gallery_images, variants, case_styles
    await ensureColumn('accessories', 'description', 'TEXT');
    await ensureColumn('accessories', 'compatible_models', 'TEXT');
    await ensureColumn('accessories', 'whats_included', 'TEXT');
    await ensureColumn('accessories', 'specifications', 'TEXT');
    await ensureColumn('accessories', 'gallery_images', 'TEXT');
    await ensureColumn('accessories', 'variants', 'TEXT');
    await ensureColumn('accessories', 'case_styles', "VARCHAR(255) DEFAULT ''");

    // 4. Devices: repair_prices, is_active
    await ensureColumn('devices', 'repair_prices', 'TEXT');
    await ensureColumn('devices', 'is_active', 'TINYINT(1) DEFAULT 1');

    // 5. Admins: permissions JSON for role-based staff access
    await ensureColumn('admins', 'permissions', 'TEXT');

    console.log('[migrate] Schema check complete');
  } catch (err) {
    console.error('[migrate] Migration error:', err.message);
  }
}

module.exports = { runMigrations };
