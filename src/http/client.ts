export interface HttpRequest {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
  content_type?: "json" | "form";
  follow_redirects?: boolean;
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
    const headers = init.headers as Record<string, string>;
    if (req.content_type === "form") {
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(req.body as Record<string, unknown>)) {
        params.append(k, String(v));
      }
      init.body = params.toString();
      headers["Content-Type"] = "application/x-www-form-urlencoded";
    } else {
      init.body = JSON.stringify(req.body);
      if (!headers["Content-Type"] && !headers["content-type"]) {
        headers["Content-Type"] = "application/json";
      }
    }
  }

  if (req.follow_redirects === false) {
    init.redirect = "manual";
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
