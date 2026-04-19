import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

export interface PermissionCheckResult {
  passed: boolean;
  message: string;
}

/**
 * Parse a role-permission map from a seed file.
 * Handles patterns like: rolePermissions = { role: ['perm1', 'perm2'], ... }
 */
export function parseRolePermissions(content: string): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  // Match role blocks: roleName: [\n  'perm1', 'perm2',\n]
  const roleBlockRe = /(\w+)\s*:\s*\[([\s\S]*?)\]/g;
  let match;

  // Find the rolePermissions object
  const rpStart = content.indexOf("rolePermissions");
  if (rpStart === -1) return result;

  const rpContent = content.slice(rpStart);

  while ((match = roleBlockRe.exec(rpContent)) !== null) {
    const roleName = match[1];
    // Skip non-role keys
    if (["const", "export", "type", "interface"].includes(roleName)) continue;

    const permsBlock = match[2];
    const perms: string[] = [];
    const permRe = /'([^']+)'/g;
    let permMatch;
    while ((permMatch = permRe.exec(permsBlock)) !== null) {
      perms.push(permMatch[1]);
    }

    if (perms.length > 0) {
      result[roleName] = perms;
    }
  }

  return result;
}

/**
 * Extract the required permission from a route's preHandler.
 * Matches: requirePermission('some:permission')
 */
export function extractRoutePermission(
  method: string,
  path: string,
  routeFiles: string[]
): string | null {
  const pathOnly = path.split("?")[0];
  const pathPattern = pathOnly.replace(/\{\{[^}]+\}\}/g, ":[^/'\"]+");
  const endpointRe = new RegExp(
    `app\\.${method.toLowerCase()}\\(\\s*['"]${pathPattern}['"]`
  );

  for (const routeFile of routeFiles) {
    const content = readFileSync(routeFile, "utf-8");
    if (!endpointRe.test(content)) continue;

    const lines = content.split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (endpointRe.test(lines[i])) {
        // Look at this line and nearby lines for requirePermission
        const context = lines.slice(Math.max(0, i - 2), i + 5).join("\n");
        const permMatch = context.match(/requirePermission\(\s*['"]([^'"]+)['"]\s*\)/);
        if (permMatch) return permMatch[1];
        return null; // Endpoint found but no permission guard
      }
    }
  }

  return null;
}

/**
 * Check if a 403 scenario is valid: the test role must LACK the required permission.
 */
export function checkPermission(
  roleName: string,
  requiredPermission: string,
  rolePermissions: Record<string, string[]>
): PermissionCheckResult {
  const rolePerms = rolePermissions[roleName];

  if (!rolePerms) {
    return {
      passed: true,
      message: `Role '${roleName}' not found in permission map — assuming no permissions`,
    };
  }

  if (rolePerms.includes(requiredPermission)) {
    return {
      passed: false,
      message: `Role '${roleName}' HAS '${requiredPermission}' — 403 will not occur`,
    };
  }

  return {
    passed: true,
    message: `Role '${roleName}' lacks '${requiredPermission}' — 403 expected`,
  };
}

export function loadPermissions(
  repoPath: string,
  permissionsPath?: string
): Record<string, string[]> {
  const paths = permissionsPath
    ? [resolve(repoPath, permissionsPath)]
    : [
        resolve(repoPath, "src/db/seed/roles.ts"),
        resolve(repoPath, "src/seed/roles.ts"),
        resolve(repoPath, "src/config/permissions.ts"),
      ];

  for (const p of paths) {
    if (existsSync(p)) {
      return parseRolePermissions(readFileSync(p, "utf-8"));
    }
  }

  return {};
}
