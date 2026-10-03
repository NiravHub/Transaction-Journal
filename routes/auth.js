const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { getProfile } = require("../controllers/authController");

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
    req.session.userId = user.id;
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

    req.session.userId = user.id;
    res.json({ id: user.id, name: user.name, username: user.username });
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ error: 'Failed to login' });
  }
});

// Demo Login
router.post('/demo-login', async (req, res) => {
  try {
    let result = await pool.query('SELECT * FROM users WHERE username = $1', ['demo']);
    if (result.rows.length === 0) {
      const password_hash = await bcrypt.hash('Demo@Journal2026', 10);
      result = await pool.query(
        'INSERT INTO users (name, username, password_hash) VALUES ($1, $2, $3) RETURNING *',
        ['Demo User', 'demo', password_hash]
      );
    }

    const user = result.rows[0];
    req.session.userId = user.id;
    res.json({ id: user.id, name: user.name, username: user.username });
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

    const userResult = await pool.query('SELECT id, username FROM users WHERE username = $1', [username.trim()]);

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

      console.log(`[Password Reset] Reset token generated for user "${user.username}". Reset URL: /reset-password?token=${rawToken}`);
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
      'SELECT id, user_id FROM password_resets WHERE token_hash = $1 AND used = FALSE AND expires_at > NOW()',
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
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to logout' });
    }
    res.json({ success: true });
  });
});

// Get current user
router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, username, created_at FROM users WHERE id = $1', [req.session.userId]);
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