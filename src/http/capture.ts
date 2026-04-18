import type { HttpResponse } from "./client.js";
import type { VariableContext } from "./interpolation.js";
import { resolvePath } from "../assertions/path.js";

function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid JWT format");
  const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
  const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
  return JSON.parse(Buffer.from(padded, "base64").toString("utf-8"));
}

export function captureVariables(
  captureSpec: Record<string, string>,
  response: HttpResponse,
  ctx: VariableContext
): VariableContext {
  const updated = { ...ctx };

  for (const [varName, capturePath] of Object.entries(captureSpec)) {
    let value: unknown;

    if (capturePath.startsWith("body.")) {
      const bodyPath = capturePath.slice(5);
      value = resolvePath(response.body, bodyPath);
    } else if (capturePath.startsWith("jwt.")) {
      // Decode a JWT from body and extract a claim: "jwt.<body-path-to-token>.<claim>"
      // e.g., "jwt.accessToken.tenantId" → decode body.accessToken, extract .tenantId
      const rest = capturePath.slice(4);
      const dotIdx = rest.indexOf(".");
      if (dotIdx === -1) throw new Error(`jwt capture path '${capturePath}' must be 'jwt.<token-field>.<claim-path>'`);
      const tokenField = rest.slice(0, dotIdx);
      const claimPath = rest.slice(dotIdx + 1);
      const token = resolvePath(response.body, tokenField);
      if (typeof token !== "string") throw new Error(`jwt capture: body.${tokenField} is not a string`);
      const claims = decodeJwtPayload(token);
      value = resolvePath(claims, claimPath);
    } else if (capturePath.startsWith("header.")) {
      const headerName = capturePath.slice(7).toLowerCase();
      const entry = Object.entries(response.headers).find(
        ([k]) => k.toLowerCase() === headerName
      );
      value = entry?.[1];
    } else {
      throw new Error(
        `Invalid capture path '${capturePath}' for variable '${varName}'. Must start with 'body.', 'jwt.', or 'header.'`
      );
    }

    if (value === undefined) {
      throw new Error(
        `Capture path '${capturePath}' did not resolve for variable '${varName}'`
      );
    }

    updated[varName] = value;
  }

  return updated;
}
