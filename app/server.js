const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { WebSocketServer } = require('ws');
const chokidar = require('chokidar');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

// Configuration
const DEFAULT_WATCH_PATH = path.join(process.cwd(), 'monitored');
const BACKUP_DIR = path.join(process.cwd(), '.self-healing-backup');
const MAX_EVENTS = 200;
const PORT = process.env.PORT || 3000;

// State
let watchPath = DEFAULT_WATCH_PATH;
let watcher = null;
let events = [];
let fileCount = 0;
let healCount = 0;
let startTime = Date.now();
let isHealing = false; // flag to prevent infinite loops during restore

// Ensure directories exist
function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Get relative path from watch root
function getRelPath(filePath) {
  return path.relative(watchPath, filePath);
}

// Get backup path for a file
function getBackupPath(filePath) {
  const rel = getRelPath(filePath);
  return path.join(BACKUP_DIR, rel);
}

// Backup a file
function backupFile(filePath) {
  try {
    const backupPath = getBackupPath(filePath);
    ensureDir(path.dirname(backupPath));
    fs.copyFileSync(filePath, backupPath);
  } catch (err) {
    console.error(`[Backup Error] ${filePath}:`, err.message);
  }
}

// Restore a file from backup
function restoreFile(filePath) {
  const backupPath = getBackupPath(filePath);
  if (fs.existsSync(backupPath)) {
    try {
      isHealing = true;
      ensureDir(path.dirname(filePath));
      fs.copyFileSync(backupPath, filePath);
      console.log(`[HEALED] Restored: ${filePath}`);
      setTimeout(() => { isHealing = false; }, 500);
      return true;
    } catch (err) {
      console.error(`[Restore Error] ${filePath}:`, err.message);
      isHealing = false;
      return false;
    }
  }
  return false;
}

// Restore a directory from backup
function restoreDir(dirPath) {
  const backupPath = getBackupPath(dirPath);
  if (fs.existsSync(backupPath)) {
    try {
      isHealing = true;
      ensureDir(dirPath);
      // Recursively restore all files
      const files = getAllFiles(backupPath);
      for (const file of files) {
        const rel = path.relative(backupPath, file);
        const target = path.join(dirPath, rel);
        ensureDir(path.dirname(target));
        fs.copyFileSync(file, target);
      }
      console.log(`[HEALED] Restored directory: ${dirPath}`);
      setTimeout(() => { isHealing = false; }, 1000);
      return true;
    } catch (err) {
      console.error(`[Restore Dir Error] ${dirPath}:`, err.message);
      isHealing = false;
      return false;
    }
  }
  return false;
}

// Get all files recursively
function getAllFiles(dirPath, files = []) {
  if (!fs.existsSync(dirPath)) return files;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      getAllFiles(fullPath, files);
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

// Count files in watched directory
function countFiles() {
  try {
    if (!fs.existsSync(watchPath)) return 0;
    return getAllFiles(watchPath).length;
  } catch { return 0; }
}

// Build folder tree
function buildTree(dirPath, depth = 0, maxDepth = 5) {
  if (depth > maxDepth || !fs.existsSync(dirPath)) return [];
  
  const items = [];
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      const relPath = getRelPath(fullPath);
      const item = {
        name: entry.name,
        path: relPath,
        isDir: entry.isDirectory(),
        depth,
      };
      
      if (entry.isDirectory()) {
        item.children = buildTree(fullPath, depth + 1, maxDepth);
      } else {
        try {
          const stat = fs.statSync(fullPath);
          item.size = stat.size;
          item.modified = stat.mtimeMs;
        } catch {}
      }
      
      items.push(item);
    }
  } catch {}
  
  return items.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

// Create event object
function createEvent(type, filePath, extra = {}) {
  const evt = {
    id: crypto.randomUUID(),
    type,
    path: getRelPath(filePath),
    fullPath: filePath,
    timestamp: Date.now(),
    ...extra,
  };
  events.unshift(evt);
  if (events.length > MAX_EVENTS) events = events.slice(0, MAX_EVENTS);
  return evt;
}

// Get system status
function getStatus() {
  fileCount = countFiles();
  return {
    type: 'status',
    watchPath,
    fileCount,
    healCount,
    eventCount: events.length,
    uptime: Date.now() - startTime,
    health: isHealing ? 'healing' : 'healthy',
    tree: buildTree(watchPath),
  };
}

// Broadcast to all WebSocket clients
function broadcast(wss, data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(msg);
    }
  });
}

// Start file watcher
function startWatcher(wss) {
  if (watcher) {
    watcher.close();
  }

  ensureDir(watchPath);
  ensureDir(BACKUP_DIR);

  console.log(`[Watcher] Watching: ${watchPath}`);
  
  watcher = chokidar.watch(watchPath, {
    persistent: true,
    ignoreInitial: false,
    awaitWriteFinish: {
      stabilityThreshold: 300,
      pollInterval: 100,
    },
  });

  watcher.on('add', (filePath) => {
    if (isHealing) return;
    backupFile(filePath);
    const evt = createEvent('add', filePath);
    fileCount = countFiles();
    broadcast(wss, { type: 'event', event: evt, fileCount });
    console.log(`[ADD] ${getRelPath(filePath)}`);
  });

  watcher.on('change', (filePath) => {
    if (isHealing) return;
    backupFile(filePath);
    const evt = createEvent('change', filePath);
    broadcast(wss, { type: 'event', event: evt, fileCount });
    console.log(`[CHANGE] ${getRelPath(filePath)}`);
  });

  watcher.on('unlink', (filePath) => {
    if (isHealing) return;
    const restored = restoreFile(filePath);
    if (restored) {
      healCount++;
      const evt = createEvent('healed', filePath, { action: 'restored_file' });
      fileCount = countFiles();
      broadcast(wss, { type: 'event', event: evt, fileCount, healCount });
      console.log(`[HEALED] ${getRelPath(filePath)}`);
    } else {
      const evt = createEvent('unlink', filePath);
      fileCount = countFiles();
      broadcast(wss, { type: 'event', event: evt, fileCount });
      console.log(`[DELETE] ${getRelPath(filePath)} (no backup available)`);
    }
  });

  watcher.on('unlinkDir', (dirPath) => {
    if (isHealing) return;
    const restored = restoreDir(dirPath);
    if (restored) {
      healCount++;
      const evt = createEvent('healed', dirPath, { action: 'restored_dir' });
      fileCount = countFiles();
      broadcast(wss, { type: 'event', event: evt, fileCount, healCount });
    } else {
      const evt = createEvent('unlinkDir', dirPath);
      fileCount = countFiles();
      broadcast(wss, { type: 'event', event: evt, fileCount });
    }
  });

  watcher.on('addDir', (dirPath) => {
    if (isHealing) return;
    if (dirPath !== watchPath) {
      const evt = createEvent('addDir', dirPath);
      broadcast(wss, { type: 'event', event: evt, fileCount });
    }
  });

  watcher.on('ready', () => {
    fileCount = countFiles();
    console.log(`[Watcher] Ready. Watching ${fileCount} files.`);
    broadcast(wss, getStatus());
  });

  watcher.on('error', (err) => {
    console.error('[Watcher Error]', err.message);
    broadcast(wss, { type: 'error', message: err.message });
  });
}

// Main
app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    console.log('[WS] Client connected');
    
    // Send current status immediately
    ws.send(JSON.stringify(getStatus()));
    
    // Send recent events
    ws.send(JSON.stringify({ type: 'events-history', events }));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        
        switch (msg.action) {
          case 'get-status':
            ws.send(JSON.stringify(getStatus()));
            break;
            
          case 'get-events':
            ws.send(JSON.stringify({ type: 'events-history', events }));
            break;
            
          case 'set-watch-path':
            if (msg.path && typeof msg.path === 'string') {
              const newPath = path.resolve(msg.path);
              if (fs.existsSync(newPath)) {
                watchPath = newPath;
                events = [];
                healCount = 0;
                startTime = Date.now();
                startWatcher(wss);
                broadcast(wss, getStatus());
                console.log(`[Config] Watch path changed to: ${newPath}`);
              } else {
                ws.send(JSON.stringify({ type: 'error', message: `Path does not exist: ${newPath}` }));
              }
            }
            break;
            
          case 'get-tree':
            ws.send(JSON.stringify({ type: 'tree', tree: buildTree(watchPath) }));
            break;
        }
      } catch (err) {
        console.error('[WS Message Error]', err.message);
      }
    });

    ws.on('close', () => {
      console.log('[WS] Client disconnected');
    });
  });

  // Start the watcher
  startWatcher(wss);

  server.listen(PORT, () => {
    console.log(`\n  ✨ Self-Healing Folder Dashboard`);
    console.log(`  ➜ Dashboard:  http://localhost:${PORT}`);
    console.log(`  ➜ Watching:   ${watchPath}`);
    console.log(`  ➜ Backups:    ${BACKUP_DIR}\n`);
  });
});
