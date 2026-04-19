import { loadProjectConfig } from "../config/loader.js";
import { loadScenario } from "../scenario/executor.js";
import { checkEndpoint, findRouteFiles } from "../verification/endpoint-checker.js";
import {
  findSchemaForEndpoint,
  checkBodyAgainstSchema,
  extractBodyFields,
} from "../verification/schema-matcher.js";
import {
  extractResponseFields,
  checkAssertionsAgainstResponse,
} from "../verification/response-matcher.js";
import {
  extractRoutePermission,
  loadPermissions,
  checkPermission,
} from "../verification/permission-checker.js";
import { checkIdempotency } from "../verification/idempotency-checker.js";
import type { Assertion } from "../assertions/engine.js";

const projectName = process.argv[2];
const scenarioFile = process.argv[3];

if (!projectName || !scenarioFile) {
  console.error("Usage: verify-scenario <project-name> <scenario-file>");
  process.exit(2);
}

try {
  const config = loadProjectConfig(projectName);
  const scenario = loadScenario(scenarioFile);
  const routeFiles = findRouteFiles(config.repo_path, config.codebase?.routes_glob);

  let errors = 0;
  let warnings = 0;

  // Helper to print results
  function pass(check: string, msg: string) {
    console.log(`✓ ${check}: ${msg}`);
  }
  function fail(check: string, msg: string) {
    console.log(`✗ ${check}: ${msg}`);
    errors++;
  }
  function warn(check: string, msg: string) {
    console.log(`⚠ ${check}: ${msg}`);
    warnings++;
  }

  // 1. ENDPOINT CHECK
  const actionEndpoint = checkEndpoint(scenario.action.method, scenario.action.path, routeFiles);
  if (actionEndpoint.passed) {
    pass("Endpoint", `${scenario.action.method} ${scenario.action.path.split("?")[0]} exists`);
  } else {
    fail("Endpoint", actionEndpoint.message);
  }

  if (scenario.preconditions) {
    for (const pre of scenario.preconditions) {
      const preEndpoint = checkEndpoint(pre.method, pre.path, routeFiles);
      if (preEndpoint.passed) {
        pass("Endpoint (precondition)", `${pre.method} ${pre.path.split("?")[0]} exists`);
      } else {
        fail("Endpoint (precondition)", preEndpoint.message);
      }
    }
  }

  // 2. REQUEST BODY CHECK
  if (scenario.action.body) {
    const schema = findSchemaForEndpoint(scenario.action.method, scenario.action.path, routeFiles);
    if (schema) {
      const bodyFields = extractBodyFields(scenario.action.body);
      const bodyCheck = checkBodyAgainstSchema(bodyFields, schema);
      if (bodyCheck.passed) {
        pass("Request body", `all fields match ${schema.name}`);
      } else {
        for (const err of bodyCheck.errors) fail("Request body", err);
      }
      for (const w of bodyCheck.warnings) warn("Request body", w);
    } else {
      warn("Request body", "Could not find schema for action endpoint");
    }
  }

  if (scenario.preconditions) {
    for (const pre of scenario.preconditions) {
      if (pre.body) {
        const schema = findSchemaForEndpoint(pre.method, pre.path, routeFiles);
        if (schema) {
          const bodyFields = extractBodyFields(pre.body);
          const bodyCheck = checkBodyAgainstSchema(bodyFields, schema);
          if (bodyCheck.passed) {
            pass("Request body (precondition)", `${pre.method} ${pre.path.split("?")[0]} fields match ${schema.name}`);
          } else {
            for (const err of bodyCheck.errors) fail("Request body (precondition)", err);
          }
          for (const w of bodyCheck.warnings) warn("Request body (precondition)", w);
        }
        // Don't warn if schema not found for preconditions — many endpoints don't use parseBody
      }
    }
  }

  // 3. RESPONSE ASSERTION CHECK
  const bodyAssertions = scenario.assertions
    .filter((a: Assertion) => a.check === "body" && a.path)
    .map((a: Assertion) => a.path as string);

  if (bodyAssertions.length > 0) {
    const { fields, warning: respWarning } = extractResponseFields(
      scenario.action.method,
      scenario.action.path,
      routeFiles
    );
    if (fields && fields.length > 0) {
      const respCheck = checkAssertionsAgainstResponse(bodyAssertions, fields);
      if (respCheck.passed) {
        pass("Response", `assertion paths match handler fields`);
      } else {
        for (const err of respCheck.errors) fail("Response", err);
      }
    } else if (respWarning) {
      warn("Response", respWarning);
    }
  } else {
    pass("Response", "No body assertions to check");
  }

  // 4. PERMISSION CHECK
  const expects403 = scenario.assertions.some(
    (a: Assertion) => a.check === "status" && a.expected === 403
  );
  if (expects403) {
    const permission = extractRoutePermission(scenario.action.method, scenario.action.path, routeFiles);
    if (permission) {
      // Determine which role the scenario uses (from the auth header token name)
      const rolePermissions = loadPermissions(config.repo_path, config.codebase?.permissions_path);
      // Infer role from token variable name
      const authHeader = scenario.action.headers?.["Authorization"] || "";
      let roleName = "unknown";
      if (authHeader.includes("resident_token")) roleName = "resident";
      else if (authHeader.includes("staff_token")) roleName = "maintenance_staff";
      else if (authHeader.includes("admin_token")) roleName = "management_admin";
      else if (authHeader.includes("platform_token")) roleName = "platform_admin";
      else if (authHeader.includes("board_token")) roleName = "board_director";

      const permCheck = checkPermission(roleName, permission, rolePermissions);
      if (permCheck.passed) {
        pass("Permission", permCheck.message);
      } else {
        fail("Permission", permCheck.message);
      }
    } else {
      warn("Permission", "Could not find permission guard on route");
    }
  } else {
    pass("Permission", "N/A (not a 403 scenario)");
  }

  // 5. IDEMPOTENCY CHECK
  if (scenario.action.body && typeof scenario.action.body === "object") {
    const idempCheck = checkIdempotency(
      scenario.action.body as Record<string, unknown>,
      scenario.action.method
    );
    if (idempCheck.warnings.length === 0) {
      pass("Idempotency", "No unique-constrained fields or all use _timestamp");
    } else {
      for (const w of idempCheck.warnings) warn("Idempotency", w);
    }
  } else {
    pass("Idempotency", "No request body");
  }

  // Summary
  console.log("");
  if (errors === 0 && warnings === 0) {
    console.log("RESULT: PASS");
  } else if (errors === 0) {
    console.log(`RESULT: PASS (${warnings} warning${warnings > 1 ? "s" : ""})`);
  } else {
    console.log(`RESULT: FAIL (${errors} error${errors > 1 ? "s" : ""}, ${warnings} warning${warnings > 1 ? "s" : ""})`);
  }

  process.exit(errors > 0 ? 1 : 0);
} catch (err) {
  console.error(`Verifier error: ${(err as Error).message}`);
  process.exit(2);
}
