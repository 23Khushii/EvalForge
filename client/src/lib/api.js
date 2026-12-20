export async function request(path = '', method = 'GET', data) {
  const csv = typeof data === 'string'
  let response
  try {
    response = await fetch('/api/cases' + path, {
      method,
      headers: data ? { 'Content-Type': csv ? 'text/csv' : 'application/json' } : {},
      body: csv ? data : JSON.stringify(data),
    })
  } catch {
    throw new Error('Cannot reach the API. Check the server and try again.')
  }
  if (response.status === 204) return null
  const value = await response.json().catch(() => null)
  if (!response.ok || !value)
    throw new Error(value?.error || 'Unexpected response from the server.')
  return value
}
