const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const Database = require("better-sqlite3");

let mainWindow;
let db;

function initializeDatabase() {
  const dataDir = path.join(app.getPath("userData"), "data");
  fs.mkdirSync(dataDir, { recursive: true });
  db = new Database(path.join(dataDir, "cs2-recap-studio.sqlite"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL,
      content_type TEXT NOT NULL DEFAULT 'daily-recap', status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS job_checkpoints (
      id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER, stage TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', payload_json TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS error_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER, stage TEXT,
      message TEXT NOT NULL, details TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'News',
      url TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1100, minHeight: 700,
    backgroundColor: "#0b0e13", title: "CS2 Recap Studio",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.cjs"),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL || "http://127.0.0.1:5173");
}

app.whenReady().then(() => {
  initializeDatabase();
  ipcMain.handle("app:get-status", () => ({ appName: "CS2 Recap Studio", database: "ready", mode: "development" }));
  ipcMain.handle("projects:list", () => db.prepare("SELECT * FROM projects ORDER BY updated_at DESC, id DESC").all());
  ipcMain.handle("projects:get", (_event, id) => db.prepare("SELECT * FROM projects WHERE id=?").get(Number(id)) || null);
  ipcMain.handle("projects:create", (_event, title) => {
    const cleanTitle = String(title || "").trim();
    if (!cleanTitle) throw new Error("Project title is required.");
    const result = db.prepare("INSERT INTO projects (title) VALUES (?)").run(cleanTitle);
    return db.prepare("SELECT * FROM projects WHERE id = ?").get(result.lastInsertRowid);
  });
  ipcMain.handle("sources:list", () => db.prepare("SELECT * FROM sources ORDER BY updated_at DESC, id DESC").all());
  ipcMain.handle("sources:open-external", async (_event, rawUrl) => {
    const parsed = new URL(String(rawUrl || ""));
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Only HTTP and HTTPS links can be opened.");
    await shell.openExternal(parsed.toString());
    return { opened: true };
  });
  ipcMain.handle("sources:save", (_event, source) => {
    const name = String(source?.name || "").trim();
    const sourceType = String(source?.source_type || "News").trim();
    const url = String(source?.url || "").trim();
    const notes = String(source?.notes || "").trim();
    const status = source?.status === "paused" ? "paused" : "active";
    if (!name) throw new Error("Source name is required.");
    if (url && !/^https?:\/\//i.test(url)) throw new Error("URL must start with http:// or https://");
    if (source?.id) {
      db.prepare("UPDATE sources SET name=?, source_type=?, url=?, notes=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
        .run(name, sourceType, url, notes, status, Number(source.id));
      return db.prepare("SELECT * FROM sources WHERE id=?").get(Number(source.id));
    }
    const result = db.prepare("INSERT INTO sources (name, source_type, url, notes, status) VALUES (?, ?, ?, ?, ?)")
      .run(name, sourceType, url, notes, status);
    return db.prepare("SELECT * FROM sources WHERE id=?").get(result.lastInsertRowid);
  });
  ipcMain.handle("sources:delete", (_event, id) => {
    const result = db.prepare("DELETE FROM sources WHERE id=?").run(Number(id));
    return { deleted: result.changes > 0 };
  });
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("before-quit", () => { if (db) db.close(); });
