const pool = require("../config/db");
const cloudinary = require("../config/cloudinary");

const DEMO_CLEANUP_LOCK_ID = 84729104;
const DEMO_CLEANUP_INTERVAL_MS = 5 * 60 * 1000;

let lastCleanupAt = 0;
let cleanupInFlight = null;

function getSessionCookieOptions() {
  return {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  };
}

async function deleteCloudinaryImages(publicIds) {
  const succeeded = [];
  const failed = [];

  for (const publicId of publicIds) {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      if (result && (result.result === "ok" || result.result === "not found")) {
        succeeded.push(publicId);
      } else {
        failed.push({
          publicId,
          reason: result?.result || "unexpected_response",
        });
      }
    } catch (err) {
      failed.push({
        publicId,
        reason: err?.message || "destroy_error",
      });
    }
  }

  return { succeeded, failed };
}

async function cleanupDemoUserData(userId, { requireExpired = false } = {}) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const lockQuery = requireExpired
      ? "SELECT id FROM users WHERE id = $1 AND is_demo = TRUE AND last_active_at < NOW() - INTERVAL '30 minutes' FOR UPDATE"
      : "SELECT id FROM users WHERE id = $1 AND is_demo = TRUE FOR UPDATE";
    const userResult = await client.query(lockQuery, [userId]);

    if (userResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { deleted: false, reason: "not_eligible" };
    }

    const imagesResult = await client.query(
      "SELECT DISTINCT image_public_id FROM transactions WHERE user_id = $1 AND image_public_id IS NOT NULL AND image_public_id <> ''",
      [userId]
    );
    const publicIds = imagesResult.rows.map((row) => row.image_public_id);

    if (publicIds.length > 0) {
      const { succeeded, failed } = await deleteCloudinaryImages(publicIds);
      if (failed.length > 0) {
        if (succeeded.length > 0) {
          await client.query(
            "UPDATE transactions SET image_public_id = NULL, image_url = NULL WHERE user_id = $1 AND image_public_id = ANY($2)",
            [userId, succeeded]
          );
          await client.query("COMMIT");
        } else {
          await client.query("ROLLBACK");
        }
        console.error(
          `Demo cleanup failed deleting ${failed.length} receipt image(s) for demo user ${userId}`
        );
        return {
          deleted: false,
          reason: "cloudinary_failed",
          failedCount: failed.length,
        };
      }
    }

    await client.query("DELETE FROM transactions WHERE user_id = $1", [userId]);
    await client.query("DELETE FROM users WHERE id = $1 AND is_demo = TRUE", [
      userId,
    ]);
    await client.query("COMMIT");
    return { deleted: true };
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch (_) {}
    throw err;
  } finally {
    client.release();
  }
}

async function cleanupExpiredDemoAccounts() {
  const client = await pool.connect();
  let lockAcquired = false;

  try {
    const lockResult = await client.query(
      "SELECT pg_try_advisory_lock($1) AS locked",
      [DEMO_CLEANUP_LOCK_ID]
    );
    lockAcquired = Boolean(lockResult.rows[0]?.locked);
    if (!lockAcquired) {
      return { skipped: true, cleanedCount: 0, failedCount: 0 };
    }

    const expiredResult = await client.query(
      `SELECT id
       FROM users
       WHERE is_demo = TRUE
         AND last_active_at < NOW() - INTERVAL '30 minutes'
       ORDER BY last_active_at ASC
       LIMIT 50`
    );

    let cleanedCount = 0;
    let failedCount = 0;

    for (const row of expiredResult.rows) {
      try {
        const outcome = await cleanupDemoUserData(row.id, {
          requireExpired: true,
        });
        if (outcome.deleted) {
          cleanedCount += 1;
        } else if (outcome.reason === "cloudinary_failed") {
          failedCount += 1;
        }
      } catch (err) {
        failedCount += 1;
        console.error(
          `Demo cleanup failed for user ${row.id}:`,
          err.code || err.message
        );
      }
    }

    return { skipped: false, cleanedCount, failedCount };
  } catch (err) {
    console.error("Demo inactivity cleanup error:", err.code || err.message);
    return { skipped: false, cleanedCount: 0, failedCount: 0, error: true };
  } finally {
    if (lockAcquired) {
      try {
        await client.query("SELECT pg_advisory_unlock($1)", [
          DEMO_CLEANUP_LOCK_ID,
        ]);
      } catch (_) {}
    }
    client.release();
  }
}

function scheduleDemoCleanup() {
  const now = Date.now();
  if (cleanupInFlight || now - lastCleanupAt < DEMO_CLEANUP_INTERVAL_MS) {
    return;
  }
  lastCleanupAt = now;
  cleanupInFlight = cleanupExpiredDemoAccounts()
    .catch((err) => {
      console.error("Scheduled demo cleanup failed:", err.code || err.message);
    })
    .finally(() => {
      cleanupInFlight = null;
    });
}

// Auth middleware
async function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  if (req.session.isDemo === true) {
    try {
      const result = await pool.query(
        "UPDATE users SET last_active_at = NOW() WHERE id = $1 AND is_demo = TRUE",
        [req.session.userId]
      );
      if (result.rowCount === 0) {
        req.session.destroy(() => {});
        res.clearCookie("connect.sid", getSessionCookieOptions());
        return res.status(401).json({ error: "Not authenticated" });
      }
    } catch (err) {
      console.error("Error updating demo activity:", err.code || err.message);
      return res.status(500).json({ error: "Authentication check failed" });
    }
  }

  scheduleDemoCleanup();
  next();
}

module.exports = {
  requireAuth,
  cleanupDemoUserData,
  cleanupExpiredDemoAccounts,
  scheduleDemoCleanup,
  getSessionCookieOptions,
};