const messages = {
  400: "Məlumatlar qəbul edilmədi. Sahələri yoxlayın.",
  401: "Servis açarı tələb olunur.",
  403: "Servis açarı bu əməliyyata icazə vermir.",
  404: "Qeyd tapılmadı. Siyahını yeniləyin.",
  409: "Qeyd dəyişib. Siyahını yeniləyin və yenidən cəhd edin."
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function request(path, { key, method = "GET", data, signal } = {}) {
  const headers = { Accept: "application/json" };
  if (data !== undefined) headers["Content-Type"] = "application/json";
  if (key) headers["X-Promar-Key"] = key;
  let response;
  try {
    response = await fetch(path, {
      method, headers, signal, redirect: "error",
      body: data === undefined ? undefined : JSON.stringify(data)
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Servislə əlaqə qurulmadı.");
  }
  if (!response.ok) {
    throw new ApiError(messages[response.status] ?? `Servis xətası (${response.status}).`, response.status);
  }
  if (response.status === 204 || method !== "GET") return null;
  const result = await response.json().catch(() => null);
  if (!Array.isArray(result)) throw new ApiError("Servisdən gözlənilən siyahı gəlmədi.");
  return result;
}
