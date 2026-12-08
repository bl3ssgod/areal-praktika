async function request(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Не удалось подключиться к серверу. Проверьте соединение и повторите попытку.');
  }

  if (!response.ok) {
    const details = await response.json().catch(() => null);
    throw new Error(response.status >= 500
      ? 'Сервер временно недоступен. Повторите попытку позже.'
      : Array.isArray(details?.message)
        ? details.message.join(' ')
        : details?.message || 'Не удалось выполнить операцию.');
  }
  if (response.status === 204) return;
  return response.json();
}

export const api = {
  list: (key) => request(key),
  find: (key, id) => request(`${key}/${id}`),
  create: (key, data) => request(key, 'POST', data),
  update: (key, id, data) => request(`${key}/${id}`, 'PUT', data),
  remove: (key, id) => request(`${key}/${id}`, 'DELETE'),
};
