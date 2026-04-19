import { readdirSync, statSync } from "node:fs";
import { resolve, join } from "node:path";

/**
 * Simple recursive glob that matches files by extension.
 * Supports patterns like "src/routes/**\/*.ts"
 */
export function glob(pattern: string): string[] {
  // Split into directory base and file pattern
  const parts = pattern.split("**/");
  if (parts.length === 2) {
    const base = parts[0].replace(/\/$/, "");
    const ext = parts[1].replace("*", "");
    return findFilesRecursive(base, ext);
  }

  // Simple pattern without **
  const dir = pattern.substring(0, pattern.lastIndexOf("/"));
  const filePattern = pattern.substring(pattern.lastIndexOf("/") + 1);
  const ext = filePattern.replace("*", "");

  try {
    return readdirSync(dir)
      .filter((f) => f.endsWith(ext))
      .map((f) => join(dir, f));
  } catch {
    return [];
  }
}

function findFilesRecursive(dir: string, ext: string): string[] {
  const results: string[] = [];
  try {
    const entries = readdirSync(dir);
    for (const entry of entries) {
      const fullPath = join(dir, entry);
      try {
        const stat = statSync(fullPath);
        if (stat.isDirectory()) {
          results.push(...findFilesRecursive(fullPath, ext));
        } else if (entry.endsWith(ext)) {
          results.push(fullPath);
        }
      } catch {
        // skip inaccessible files
      }
    }
  } catch {
    // directory doesn't exist
  }
  return results;
}
