import { describe, it, expect } from "vitest";
import { parseRolePermissions, checkPermission } from "./permission-checker.js";

const sampleRoles = `
const rolePermissions: Record<string, string[]> = {
  management_admin: [
    'approval_rules:create', 'approval_rules:read', 'approval_rules:update', 'approval_rules:delete',
    'purchase_requisitions:create', 'purchase_requisitions:read',
  ],
  maintenance_staff: [
    'purchase_requisitions:create', 'purchase_requisitions:read',
    'work_orders:create', 'work_orders:read',
  ],
  resident: [
    'tickets:create', 'tickets:read',
  ],
}
`;

describe("parseRolePermissions", () => {
  it("parses role-permission map", () => {
    const perms = parseRolePermissions(sampleRoles);
    expect(perms.management_admin).toContain("approval_rules:create");
    expect(perms.maintenance_staff).toContain("purchase_requisitions:create");
    expect(perms.resident).toContain("tickets:create");
    expect(perms.resident).not.toContain("purchase_requisitions:create");
  });
});

describe("checkPermission", () => {
  const perms = parseRolePermissions(sampleRoles);

  it("passes when role lacks permission (403 valid)", () => {
    const result = checkPermission("resident", "purchase_requisitions:create", perms);
    expect(result.passed).toBe(true);
    expect(result.message).toContain("lacks");
  });

  it("fails when role has permission (403 invalid)", () => {
    const result = checkPermission("maintenance_staff", "purchase_requisitions:create", perms);
    expect(result.passed).toBe(false);
    expect(result.message).toContain("HAS");
  });

  it("passes for unknown role (assumes no permissions)", () => {
    const result = checkPermission("unknown_role", "anything:create", perms);
    expect(result.passed).toBe(true);
  });
});
