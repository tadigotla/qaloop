export interface HttpRequest {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
}

export interface HttpResponse {
  status: number;
  headers: Record<string, string>;
  body: unknown;
}

export async function executeRequest(req: HttpRequest): Promise<HttpResponse> {
  const init: RequestInit = {
    method: req.method,
    headers: { ...req.headers },
  };

  if (req.body !== undefined && req.method !== "GET" && req.method !== "HEAD") {
    init.body = JSON.stringify(req.body);
    const headers = init.headers as Record<string, string>;
    if (!headers["Content-Type"] && !headers["content-type"]) {
      headers["Content-Type"] = "application/json";
    }
  }

  const response = await fetch(req.url, init);

  const responseHeaders: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    responseHeaders[key] = value;
  });

  let body: unknown;
  if (response.status === 204) {
    body = null;
  } else {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      body = await response.json();
    } else {
      body = await response.text();
    }
  }

  return {
    status: response.status,
    headers: responseHeaders,
    body,
  };
}

export function buildUrl(baseUrl: string, path: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}
