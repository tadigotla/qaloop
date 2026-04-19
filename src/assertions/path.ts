export function resolvePath(obj: unknown, path: string): unknown {
  if (path === "") return obj;
  const segments = path.split(".");
  let current: unknown = obj;

  for (const segment of segments) {
    if (current === null || current === undefined) {
      return undefined;
    }

    if (typeof current === "object") {
      if (Array.isArray(current)) {
        const index = Number(segment);
        if (Number.isNaN(index)) return undefined;
        current = current[index];
      } else {
        current = (current as Record<string, unknown>)[segment];
      }
    } else {
      return undefined;
    }
  }

  return current;
}
