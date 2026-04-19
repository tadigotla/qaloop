import { describe, it, expect } from "vitest";
import { checkIdempotency } from "./idempotency-checker.js";

describe("checkIdempotency", () => {
  it("warns on static email", () => {
    const result = checkIdempotency({ email: "test@test.com" }, "POST");
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain("email");
    expect(result.warnings[0]).toContain("_timestamp");
  });

  it("passes on timestamped email", () => {
    const result = checkIdempotency(
      { email: "qa-{{_timestamp}}@test.com" },
      "POST"
    );
    expect(result.warnings).toHaveLength(0);
  });

  it("warns on static code", () => {
    const result = checkIdempotency({ code: "PRJ-QA" }, "POST");
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain("code");
  });

  it("skips non-POST methods", () => {
    const result = checkIdempotency({ email: "test@test.com" }, "GET");
    expect(result.warnings).toHaveLength(0);
  });

  it("skips non-string values", () => {
    const result = checkIdempotency({ count: 5 as any }, "POST");
    expect(result.warnings).toHaveLength(0);
  });
});
