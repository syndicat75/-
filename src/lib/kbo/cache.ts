import fs from "fs";
import path from "path";

const CACHE_DIR = path.join(process.cwd(), "data", "cache");

// Memory cache fallback in case file system is read-only (e.g., Serverless/Vercel)
const memoryCache: Record<string, { data: any; timestamp: number }> = {};

function ensureCacheDir() {
  try {
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
  } catch (err) {
    // Silent fail if file system is read-only
  }
}

export function getCache<T>(key: string, ttlMs: number): T | null {
  const now = Date.now();

  // Try memory cache first
  const memCached = memoryCache[key];
  if (memCached && now - memCached.timestamp < ttlMs) {
    return memCached.data as T;
  }

  // Try file system cache
  try {
    ensureCacheDir();
    const filePath = path.join(CACHE_DIR, `${encodeURIComponent(key)}.json`);
    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      if (now - stat.mtimeMs < ttlMs) {
        const content = fs.readFileSync(filePath, "utf-8");
        const parsed = JSON.parse(content);
        
        // Populate memory cache for next fast read
        memoryCache[key] = { data: parsed, timestamp: stat.mtimeMs };
        return parsed as T;
      }
    }
  } catch (err) {
    // Fail silently
  }

  return null;
}

export function setCache<T>(key: string, data: T): void {
  const now = Date.now();
  
  // Set in memory cache
  memoryCache[key] = { data, timestamp: now };

  // Set in file system
  try {
    ensureCacheDir();
    const filePath = path.join(CACHE_DIR, `${encodeURIComponent(key)}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    // Fail silently if read-only
  }
}

export function clearCache(key?: string): void {
  if (key) {
    delete memoryCache[key];
    try {
      const filePath = path.join(CACHE_DIR, `${encodeURIComponent(key)}.json`);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (err) {}
  } else {
    // Clear all
    Object.keys(memoryCache).forEach(k => delete memoryCache[k]);
    try {
      if (fs.existsSync(CACHE_DIR)) {
        const files = fs.readdirSync(CACHE_DIR);
        for (const file of files) {
          fs.unlinkSync(path.join(CACHE_DIR, file));
        }
      }
    } catch (err) {}
  }
}
