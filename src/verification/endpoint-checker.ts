import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { glob } from "../utils/glob.js";

export interface EndpointCheckResult {
  passed: boolean;
  method: string;
  path: string;
  message: string;
  file?: string;
}

/**
 * Convert a scenario path (with {{var}} and literal segments) to a regex
 * that matches route declarations (with :param segments).
 * e.g., "/api/v1/tickets/{{ticket_id}}" → matches "/api/v1/tickets/:id"
 */
function scenarioPathToRoutePattern(scenarioPath: string): RegExp {
  // Strip query params
  const pathOnly = scenarioPath.split("?")[0];
  // Replace {{var}} with a pattern that matches :param
  const pattern = pathOnly.replace(/\{\{[^}]+\}\}/g, "[^/]+");
  return new RegExp(`^${pattern}$`);
}

/**
 * Extract route path from a declaration like app.post('/api/v1/tickets/:id',
 */
function extractRoutePath(line: string): string | null {
  const match = line.match(/app\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/);
  return match ? match[2] : null;
}

function extractRouteMethod(line: string): string | null {
  const match = line.match(/app\.(get|post|put|patch|delete)\(/);
  return match ? match[1].toUpperCase() : null;
}

export function checkEndpoint(
  method: string,
  scenarioPath: string,
  routeFiles: string[]
): EndpointCheckResult {
  const pathOnly = scenarioPath.split("?")[0];
  const pattern = scenarioPathToRoutePattern(pathOnly);

  for (const file of routeFiles) {
    const content = readFileSync(file, "utf-8");
    const lines = content.split("\n");

    for (const line of lines) {
      const routeMethod = extractRouteMethod(line);
      const routePath = extractRoutePath(line);

      if (
        routeMethod &&
        routePath &&
        routeMethod === method.toUpperCase() &&
        pattern.test(routePath)
      ) {
        return {
          passed: true,
          method,
          path: scenarioPath,
          message: `Endpoint ${method} ${pathOnly} found`,
          file,
        };
      }
    }
  }

  return {
    passed: false,
    method,
    path: scenarioPath,
    message: `Endpoint ${method} ${pathOnly} not found in route files`,
  };
}

export function findRouteFiles(
  repoPath: string,
  routesGlob?: string
): string[] {
  if (routesGlob) {
    return glob(resolve(repoPath, routesGlob));
  }
  // Fallback: common locations
  for (const dir of ["src/routes", "routes", "app/routes", "src/api"]) {
    const files = glob(resolve(repoPath, dir, "**/*.ts"));
    if (files.length > 0) return files;
  }
  return [];
}
