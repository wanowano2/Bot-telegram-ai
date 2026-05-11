import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'data', 'bot.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db = null;

// Promisify database methods
function promisifyDb(database) {
  return {
    run: (sql, params) => new Promise((resolve, reject) => {
      database.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    }),
    get: (sql, params) => new Promise((resolve, reject) => {
      database.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    }),
    all: (sql, params) => new Promise((resolve, reject) => {
      database.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    }),
  };
}

export async function initializeDatabase() {
  try {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Database connection error:', err);
      } else {
        console.log('✅ Database connected successfully');
      }
    });

    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Create tables
    await createTables();
    return db;
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
}

function createTables() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          user_id INTEGER PRIMARY KEY,
          username TEXT,
          first_name TEXT,
          last_name TEXT,
          language_code TEXT,
          mode TEXT DEFAULT 'chat',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_active DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Conversations table
      db.run(`
        CREATE TABLE IF NOT EXISTS conversations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          title TEXT DEFAULT 'New Chat',
          mode TEXT DEFAULT 'chat',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
        )
      `);

      // Messages table
      db.run(`
        CREATE TABLE IF NOT EXISTS messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          conversation_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          role TEXT NOT NULL,
          content TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
          FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
        )
      `);

      // User settings table
      db.run(`
        CREATE TABLE IF NOT EXISTS user_settings (
          user_id INTEGER PRIMARY KEY,
          notifications_enabled INTEGER DEFAULT 1,
          auto_delete_messages INTEGER DEFAULT 0,
          theme TEXT DEFAULT 'dark',
          language TEXT DEFAULT 'ar',
          FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) reject(err);
        else {
          console.log('✅ All tables created successfully');
          resolve();
        }
      });
    });
  });
}

// User operations
export function getOrCreateUser(userId, userData) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE user_id = ?', [userId], (err, row) => {
      if (err) {
        reject(err);
      } else if (row) {
        // Update last_active
        db.run('UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE user_id = ?', [userId]);
        resolve(row);
      } else {
        // Create new user
        db.run(
          `INSERT INTO users (user_id, username, first_name, last_name, language_code)
           VALUES (?, ?, ?, ?, ?)`,
          [userId, userData.username, userData.first_name, userData.last_name, userData.language_code],
          function(err) {
            if (err) reject(err);
            else {
              db.get('SELECT * FROM users WHERE user_id = ?', [userId], (err, newUser) => {
                if (err) reject(err);
                else resolve(newUser);
              });
            }
          }
        );
      }
    });
  });
}

// Conversation operations
export function createConversation(userId, title = 'محادثة جديدة', mode = 'chat') {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO conversations (user_id, title, mode)
       VALUES (?, ?, ?)`,
      [userId, title, mode],
      function(err) {
        if (err) {
          reject(err);
        } else {
          db.get('SELECT * FROM conversations WHERE id = ?', [this.lastID], (err, row) => {
            if (err) reject(err);
            else resolve(row);
          });
        }
      }
    );
  });
}

export function getUserConversations(userId) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM conversations WHERE user_id = ? ORDER BY updated_at DESC LIMIT 10`,
      [userId],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      }
    );
  });
}

export function getConversation(conversationId) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM conversations WHERE id = ?',
      [conversationId],
      (err, row) => {
        if (err) reject(err);
        else resolve(row);
      }
    );
  });
}

export function deleteConversation(conversationId) {
  return new Promise((resolve, reject) => {
    db.run(
      'DELETE FROM conversations WHERE id = ?',
      [conversationId],
      function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      }
    );
  });
}

export function clearConversationMessages(conversationId) {
  return new Promise((resolve, reject) => {
    db.run(
      'DELETE FROM messages WHERE conversation_id = ?',
      [conversationId],
      function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      }
    );
  });
}

// Message operations
export function addMessage(conversationId, userId, role, content) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO messages (conversation_id, user_id, role, content)
       VALUES (?, ?, ?, ?)`,
      [conversationId, userId, role, content],
      function(err) {
        if (err) {
          reject(err);
        } else {
          db.get('SELECT * FROM messages WHERE id = ?', [this.lastID], (err, row) => {
            if (err) reject(err);
            else resolve(row);
          });
        }
      }
    );
  });
}

export function getConversationMessages(conversationId, limit = 20) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT ?`,
      [conversationId, limit],
      (err, rows) => {
        if (err) reject(err);
        else resolve((rows || []).reverse());
      }
    );
  });
}

// User settings operations
export function getUserSettings(userId) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM user_settings WHERE user_id = ?',
      [userId],
      (err, row) => {
        if (err) {
          reject(err);
        } else if (row) {
          resolve(row);
        } else {
          // Create default settings
          db.run(
            'INSERT INTO user_settings (user_id) VALUES (?)',
            [userId],
            (err) => {
              if (err) reject(err);
              else {
                db.get('SELECT * FROM user_settings WHERE user_id = ?', [userId], (err, newRow) => {
                  if (err) reject(err);
                  else resolve(newRow);
                });
              }
            }
          );
        }
      }
    );
  });
}

export function updateUserSettings(userId, settings) {
  return new Promise((resolve, reject) => {
    const updates = Object.keys(settings)
      .map(key => `${key} = ?`)
      .join(', ');
    const values = [...Object.values(settings), userId];

    db.run(
      `UPDATE user_settings SET ${updates} WHERE user_id = ?`,
      values,
      function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      }
    );
  });
}

export function closeDatabase() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    } else {
      resolve();
    }
  });
}
