/**
 * LifeLink - Test Database Safety Validator
 * Guarantees destructive integration tests never execute against production,
 * development, or unauthorized database instances.
 */

const { Client } = require('pg');

const APPROVED_TEST_HOSTS = (process.env.TEST_DB_ALLOWED_HOSTS || 'localhost,127.0.0.1')
  .split(',')
  .map((h) => h.trim().toLowerCase());

const FORBIDDEN_USERS = new Set(['lifelink_admin', 'lifelink_app', 'postgres', 'root']);

async function validateTestDatabaseSafety() {
  // 1. Environment mode check
  if (process.env.NODE_ENV !== 'test') {
    return { safe: false, reason: `NODE_ENV must be 'test', currently '${process.env.NODE_ENV}'.` };
  }

  // 2. Explicit authorization flag check
  if (process.env.ALLOW_TEST_DB_OPERATIONS !== 'true') {
    return { safe: false, reason: "ALLOW_TEST_DB_OPERATIONS must be explicitly set to 'true'." };
  }

  // 3. Dedicated test URL check (Strictly NO fallback to DATABASE_URL or APP_DATABASE_URL)
  const testDbUrl = process.env.TEST_DATABASE_URL;
  if (!testDbUrl) {
    return { safe: false, reason: 'TEST_DATABASE_URL is not set. Fallback to DATABASE_URL or APP_DATABASE_URL is strictly prohibited.' };
  }

  // 4. URL parsing and structural validation
  let parsed;
  try {
    parsed = new URL(testDbUrl);
  } catch (err) {
    return { safe: false, reason: `Malformed TEST_DATABASE_URL: ${err.message}` };
  }

  // 5. Database name suffix check
  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    return {
      safe: false,
      reason: `Target database '${dbName}' does not end with '_test'. Aborting to protect data.`,
    };
  }

  // 6. Host allowlist check
  const host = parsed.hostname.toLowerCase();
  if (!APPROVED_TEST_HOSTS.includes(host)) {
    return {
      safe: false,
      reason: `Host '${host}' is not in approved test-host allowlist (${APPROVED_TEST_HOSTS.join(', ')}). Aborting.`,
    };
  }

  // 7. Dedicated test credentials check
  const configuredUser = process.env.TEST_DB_USER;
  const configuredPassword = process.env.TEST_DB_PASSWORD;

  if (!configuredUser || !configuredPassword) {
    return { safe: false, reason: 'TEST_DB_USER and TEST_DB_PASSWORD must be configured and non-empty.' };
  }

  if (parsed.username !== configuredUser) {
    return {
      safe: false,
      reason: `TEST_DATABASE_URL username '${parsed.username}' does not match TEST_DB_USER '${configuredUser}'.`,
    };
  }

  if (parsed.password !== configuredPassword) {
    return {
      safe: false,
      reason: 'TEST_DATABASE_URL password does not match configured TEST_DB_PASSWORD.',
    };
  }

  if (FORBIDDEN_USERS.has(parsed.username.toLowerCase())) {
    return {
      safe: false,
      reason: `Dedicated test credentials required. Cannot run destructive test operations as '${parsed.username}'.`,
    };
  }

  // 8. Live Database Connection & Non-Superuser Verification
  const client = new Client({ connectionString: testDbUrl });
  try {
    await client.connect();
    const res = await client.query(`
      SELECT 
        current_user AS actual_user, 
        current_database() AS actual_db, 
        r.rolsuper 
      FROM pg_roles r 
      WHERE r.rolname = current_user
    `);
    await client.end();

    if (res.rows.length === 0) {
      return { safe: false, reason: 'Could not determine role privileges for current connected user.' };
    }

    const { actual_user, actual_db, rolsuper } = res.rows[0];

    // Confirm connected user matches expected test user
    if (actual_user !== configuredUser) {
      return {
        safe: false,
        reason: `Connected user '${actual_user}' does not match expected test user '${configuredUser}'.`,
      };
    }

    // Confirm connected database matches expected _test database
    if (actual_db !== dbName) {
      return {
        safe: false,
        reason: `Connected database '${actual_db}' does not match expected test database '${dbName}'.`,
      };
    }

    // Confirm role is non-superuser
    if (rolsuper === true) {
      return { safe: false, reason: `Connected test database role '${actual_user}' is a superuser. Superuser test execution is prohibited.` };
    }
  } catch (err) {
    return { safe: false, reason: `Unable to connect to test database at '${host}': ${err.message}` };
  }

  return { safe: true, dbName, host, user: parsed.username };
}

module.exports = {
  validateTestDatabaseSafety,
  APPROVED_TEST_HOSTS,
};
