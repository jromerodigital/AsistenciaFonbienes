/**
 * Capa de comunicación con Google Apps Script
 * Evita preflight CORS usando Content-Type: text/plain;charset=utf-8 y redirect: "follow".
 */
const ApiClient = (() => {
  const MAX_RETRIES = 2;

  async function requestWithRetry(url, options, attempt = 0) {
    try {
      const response = await fetch(url, {
        ...options,
        redirect: 'follow',
      });

      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status}`);
      }

      const data = await response.json();
      if (data && data.ok === false) {
        throw new Error(data.error || 'Error en la operación.');
      }
      return data;
    } catch (err) {
      if (attempt < MAX_RETRIES && err.name !== 'SyntaxError') {
        await new Promise((res) => setTimeout(res, 700 * (attempt + 1)));
        return requestWithRetry(url, options, attempt + 1);
      }
      throw err;
    }
  }

  function get(action, params = {}) {
    const url = new URL(APP_CONFIG.GAS_WEB_APP_URL);
    url.searchParams.set('action', action);
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        url.searchParams.set(key, String(val));
      }
    });

    return requestWithRetry(url.toString(), {
      method: 'GET',
    });
  }

  function post(action, payload = {}) {
    return requestWithRetry(APP_CONFIG.GAS_WEB_APP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({ action, ...payload }),
    });
  }

  return { get, post };
})();
