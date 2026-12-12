require("dotenv").config();

// Core packages
const express = require("express");
const session = require("express-session");
const pgSession = require("connect-pg-simple")(session);
const path = require("path");

// App modules
const pool = require("./config/db");
const authRoutes = require("./routes/auth");
const transactionRoutes = require("./routes/transactions");
const { upload } = require("./config/upload");
const { scheduleDemoCleanup } = require("./middleware/auth");

const app = express();
app.set('trust proxy', 1);

// Create tables on startup
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        amount REAL NOT NULL,
        datetime TEXT NOT NULL,
        notes TEXT,
        payment_method TEXT NOT NULL,
        location TEXT,
        image_url TEXT,
        image_public_id TEXT,
        user_id INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS password_resets (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        used BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Add user_id column if it doesn't exist (for existing tables)
    try {
      await pool.query(`ALTER TABLE transactions ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id)`);
    } catch (err) {
      // Column might already exist
    }

    // Add demo account columns and index (idempotent migration)
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP NULL`);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_users_demo_last_active
      ON users (last_active_at)
      WHERE is_demo = TRUE
    `);

    console.log('Database initialized');
    const demoCleanupTimer = setInterval(scheduleDemoCleanup, 5 * 60 * 1000);
    demoCleanupTimer.unref();
  } catch (err) {
    console.error('Error initializing database:', err);
  }
}

initDB();

// Session middleware
const sessionSecret = process.env.SESSION_SECRET?.trim();
if (process.env.NODE_ENV === 'production' && !sessionSecret) {
  throw new Error('SESSION_SECRET environment variable must be set in production');
}

app.use(session({
  store: new pgSession({
    pool: pool,
    tableName: 'user_sessions'
  }),
  secret: sessionSecret || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));

// Body parsing middleware
app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);

// Web Share Target fallback routes
app.post('/share-target', upload.any(), (req, res) => {
  const file = (req.files && req.files.length > 0) ? req.files[0] : req.file;
  if (file && req.session) {
    req.session.sharedImage = {
      buffer: file.buffer.toString('base64'),
      originalname: file.originalname,
      mimetype: file.mimetype
    };
  }
  res.redirect(303, '/add-transaction?shared_session=1');
});

app.get('/api/pwa/shared-image', (req, res) => {
  if (req.session && req.session.sharedImage) {
    const data = req.session.sharedImage;
    delete req.session.sharedImage;
    return res.json({ success: true, image: data });
  }
  return res.json({ success: false });
});

// Static file serving
app.use(express.static(path.join(__dirname, 'public')));

// Individual page routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/forgot-password', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'forgot-password.html'));
});

app.get('/reset-password', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'reset-password.html'));
});

app.get(['/dashboard', '/profile', '/about', '/transactions', '/add-transaction', '/export'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Catch-all route (must be the absolute last route defined)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Transaction Journal running on port ${PORT}`);
});