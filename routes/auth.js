const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const pool = require("../config/db");
const {
  requireAuth,
  cleanupDemoUserData,
  scheduleDemoCleanup,
  getSessionCookieOptions,
} = require("../middleware/auth");
const { getProfile } = require("../controllers/authController");

function establishSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((regenErr) => {
      if (regenErr) return reject(regenErr);
      req.session.userId = userId;
      delete req.session.isDemo;
      req.session.save((saveErr) => {
        if (saveErr) return reject(saveErr);
        resolve();
      });
    });
  });
}

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, username, password } = req.body;

    if (!name || !username || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existingUser = await pool.query('SELECT id FROM users WHERE username = $1', [username]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, username, password_hash) VALUES ($1, $2, $3) RETURNING id, name, username, created_at',
      [name, username, password_hash]
    );

    const user = result.rows[0];
    await establishSession(req, user.id);
    res.status(201).json(user);
  } catch (error) {
    console.error('Error registering:', error);
    res.status(500).json({ error: 'Failed to register' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    await establishSession(req, user.id);
    res.json({ id: user.id, name: user.name, username: user.username });
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ error: 'Failed to login' });
  }
});

// Demo Login
router.post('/demo-login', async (req, res) => {
  try {
    const username = `demo_${crypto.randomBytes(8).toString('hex')}`;
    const password_hash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    const result = await pool.query(
      'INSERT INTO users (name, username, password_hash, is_demo, last_active_at) VALUES ($1, $2, $3, TRUE, NOW()) RETURNING id, name, username',
      ['Demo User', username, password_hash]
    );

    const user = result.rows[0];
    req.session.regenerate((regenErr) => {
      if (regenErr) {
        console.error('Error regenerating demo session:', regenErr);
        pool.query('DELETE FROM users WHERE id = $1 AND is_demo = TRUE', [user.id]).catch(() => {});
        return res.status(500).json({ error: 'Failed to login as demo user' });
      }

      req.session.userId = user.id;
      req.session.isDemo = true;

      req.session.save((saveErr) => {
        if (saveErr) {
          console.error('Error saving demo session:', saveErr);
          pool.query('DELETE FROM users WHERE id = $1 AND is_demo = TRUE', [user.id]).catch(() => {});
          return res.status(500).json({ error: 'Failed to login as demo user' });
        }

        scheduleDemoCleanup();
        res.json({ id: user.id, name: user.name, username: user.username });
      });
    });
  } catch (error) {
    console.error('Error in demo login:', error);
    res.status(500).json({ error: 'Failed to login as demo user' });
  }
});

// Forgot Password - Request Reset Link
router.post('/forgot-password', async (req, res) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    const userResult = await pool.query(
      "SELECT id, username FROM users WHERE username = $1 AND NOT (id = 1 AND username = 'demo')",
      [username.trim()]
    );

    if (userResult.rows.length > 0) {
      const user = userResult.rows[0];
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiration

      // Invalidate existing unused tokens for this user
      await pool.query(
        'UPDATE password_resets SET used = TRUE WHERE user_id = $1 AND used = FALSE',
        [user.id]
      );

      // Save new reset token
      await pool.query(
        'INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [user.id, tokenHash, expiresAt]
      );
    }

    // Generic response to prevent user enumeration
    res.json({ message: 'If an account exists, password reset instructions have been sent.' });
  } catch (error) {
    console.error('Error requesting password reset:', error);
    res.status(500).json({ error: 'Failed to process password reset request' });
  }
});

// Verify Reset Token
router.get('/verify-reset-token', async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ valid: false, error: 'Reset token is required' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const result = await pool.query(
      'SELECT id FROM password_resets WHERE token_hash = $1 AND used = FALSE AND expires_at > NOW()',
      [tokenHash]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ valid: false, error: 'Invalid or expired reset token' });
    }

    res.json({ valid: true });
  } catch (error) {
    console.error('Error verifying reset token:', error);
    res.status(500).json({ valid: false, error: 'Failed to verify reset token' });
  }
});

// Reset Password - Submit New Password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const resetResult = await pool.query(
      `SELECT pr.id, pr.user_id
       FROM password_resets pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.token_hash = $1
         AND pr.used = FALSE
         AND pr.expires_at > NOW()
         AND NOT (u.id = 1 AND u.username = 'demo')`,
      [tokenHash]
    );

    if (resetResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    const resetRecord = resetResult.rows[0];
    const password_hash = await bcrypt.hash(password, 10);

    // Update user's password
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [password_hash, resetRecord.user_id]);

    // Mark reset token as used (single-use)
    await pool.query('UPDATE password_resets SET used = TRUE WHERE id = $1', [resetRecord.id]);

    res.json({ success: true, message: 'Password reset successfully. You can now log in with your new password.' });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Logout
router.post('/logout', async (req, res) => {
  try {
    if (req.session && req.session.userId && req.session.isDemo === true) {
      const cleanupResult = await cleanupDemoUserData(req.session.userId);
      if (!cleanupResult.deleted && cleanupResult.reason === 'cloudinary_failed') {
        return res.status(500).json({
          success: false,
          error: 'Failed to delete demo receipt images',
        });
      }
    }

    const cookieOptions = getSessionCookieOptions();

    if (!req.session) {
      res.clearCookie('connect.sid', cookieOptions);
      return res.json({ success: true });
    }

    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to logout' });
      }
      res.clearCookie('connect.sid', cookieOptions);
      res.json({ success: true });
    });
  } catch (error) {
    console.error('Error logging out:', error);
    res.status(500).json({ error: 'Failed to logout' });
  }
});

// Get current user
router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, username, is_demo, created_at FROM users WHERE id = $1', [req.session.userId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

router.get("/profile", requireAuth, getProfile);
module.exports = router;