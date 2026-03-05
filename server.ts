import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import session from 'express-session';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database('database.db');

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    password TEXT
  );
  CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY,
    userId TEXT,
    imageUrl TEXT,
    title TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(session({
    secret: 'vision-vault-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true if using https
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Auth Routes
  app.post('/api/auth/signup', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const id = uuidv4();
      const stmt = db.prepare('INSERT INTO users (id, email, password) VALUES (?, ?, ?)');
      stmt.run(id, email, hashedPassword);
      
      // @ts-ignore
      req.session.userId = id;
      res.json({ success: true, user: { id, email } });
    } catch (err: any) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Email already exists' });
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    const user = stmt.get(email) as any;

    if (user && await bcrypt.compare(password, user.password)) {
      // @ts-ignore
      req.session.userId = user.id;
      res.json({ success: true, user: { id: user.id, email: user.email } });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  });

  app.get('/api/auth/me', (req, res) => {
    // @ts-ignore
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ error: 'Not authenticated' });

    const stmt = db.prepare('SELECT id, email FROM users WHERE id = ?');
    const user = stmt.get(userId);
    res.json({ user });
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  // Bookmark Routes
  app.get('/api/bookmarks', (req, res) => {
    // @ts-ignore
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ error: 'Not authenticated' });

    const stmt = db.prepare('SELECT * FROM bookmarks WHERE userId = ? ORDER BY createdAt DESC');
    const bookmarks = stmt.all(userId);
    res.json({ bookmarks });
  });

  app.post('/api/bookmarks', (req, res) => {
    // @ts-ignore
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ error: 'Not authenticated' });

    const { imageUrl, title } = req.body;
    const id = uuidv4();
    const stmt = db.prepare('INSERT INTO bookmarks (id, userId, imageUrl, title) VALUES (?, ?, ?, ?)');
    stmt.run(id, userId, imageUrl, title);
    res.json({ success: true, bookmark: { id, imageUrl, title } });
  });

  app.delete('/api/bookmarks/:id', (req, res) => {
    // @ts-ignore
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ error: 'Not authenticated' });

    const { id } = req.params;
    const stmt = db.prepare('DELETE FROM bookmarks WHERE id = ? AND userId = ?');
    stmt.run(id, userId);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
