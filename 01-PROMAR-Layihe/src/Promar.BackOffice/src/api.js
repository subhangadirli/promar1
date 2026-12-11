const defaultMessages = {
  400: "Məlumatlar qəbul edilmədi. Sahələri yoxlayın.",
  401: "Sessiya müddəti bitib və ya giriş tələb olunur.",
  403: "Bu əməliyyat üçün rolunuzun icazəsi yoxdur.",
  404: "Qeyd tapılmadı. Siyahını yeniləyin.",
  409: "Məlumat ziddiyyəti yarandı. Siyahını yeniləyin və yenidən cəhd edin.",
  429: "Çoxsaylı uğursuz giriş cəhdi. Bir qədər sonra yenidən yoxlayın."
};

let memoryToken = "";
let unauthorizedHandler = null;

export function setAuthToken(token) {
  memoryToken = typeof token === "string" ? token.trim() : "";
}

export function clearAuthToken() {
  memoryToken = "";
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === "function" ? handler : null;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function request(
  path,
  { method = "GET", data, key, signal, expectArray = false, suppressUnauthorized = false } = {}
) {
  const upperMethod = method.toUpperCase();
  const headers = { Accept: "application/json" };

  if (upperMethod !== "GET" && upperMethod !== "HEAD" && upperMethod !== "OPTIONS") {
    headers["X-Promar-Client"] = "backoffice";
  }
  if (data !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  if (key) {
    headers["X-Promar-Key"] = key;
  }

  let response;
  try {
    response = await fetch(path, {
      method: upperMethod,
      headers,
      signal,
      credentials: "same-origin",
      redirect: "error",
      body: data === undefined ? undefined : JSON.stringify(data)
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Servislə əlaqə qurulmadı.", 0);
  }

  if (!response.ok) {
    let serverMessage = "";
    try {
      const errorBody = await response.json();
      if (errorBody && typeof errorBody.message === "string" && errorBody.message.trim()) {
        serverMessage = errorBody.message.trim();
      }
    } catch {
      // Non-JSON error response body.
    }

    const message = serverMessage || defaultMessages[response.status] || `Servis xətası (${response.status}).`;
    if (response.status === 401 && !suppressUnauthorized) {
      clearAuthToken();
      unauthorizedHandler?.(message);
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  if (!text) return null;

  let result;
  try {
    result = JSON.parse(text);
  } catch {
    throw new ApiError("Servisdən gözlənilməz cavab formatı gəldi.", response.status);
  }

  if (expectArray && !Array.isArray(result)) {
    throw new ApiError("Servisdən gözlənilən siyahı gəlmədi.", response.status);
  }
  return result;
}
