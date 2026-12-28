const readHeader = (
  headers: Headers | Record<string, unknown> | undefined,
  name: string,
) => {
  if (!headers) return "";
  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name) || "";
  }
  const record = headers as Record<string, unknown>;
  const direct = record[name] ?? record[name.toLowerCase()];
  return typeof direct === "string" ? direct : "";
};

export const isRenderHibernateLimited = (
  status: number,
  headers?: Headers | Record<string, unknown>,
  body?: unknown,
) => {
  if (status !== 429 && status !== 503) return false;

  const routing = readHeader(headers, "x-render-routing").toLowerCase();
  if (routing.includes("hibernate")) return true;

  if (body && typeof body === "object" && "code" in body) {
    return (body as { code?: string }).code === "API_WAKING";
  }

  return false;
};

export const API_WAKING_RESPONSE = {
  success: false,
  code: "API_WAKING",
  message:
    "The server is waking up. Please wait a few seconds and try again.",
};
