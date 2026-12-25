const key = 'mathbank-session'
export const hasSession = () => !!sessionStorage.getItem(key)
export function setSession(token) {
  if (token) sessionStorage.setItem(key, token)
  else sessionStorage.removeItem(key)
}
export async function request(path, body, binary = false) {
  const token = sessionStorage.getItem(key)
  const response = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-MathBank': '1',
      ...(token ? { 'X-MathBank-Session': token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  })
  if (response.status === 401 && token === sessionStorage.getItem(key)) {
    setSession(null)
    window.dispatchEvent(new Event('mathbank-expired'))
  }
  if (response.status === 413)
    throw Error(
      'Máy chủ từ chối dung lượng phần này. Hãy thử trên bản MacBook hoặc chọn ít trang hơn.',
    )
  if (binary && response.ok) return response
  const data = await response.json()
  if (!response.ok) throw Error(data.error || 'Không thể kết nối.')
  return data
}
export const bankRequest = (scope, body) => request('/api?scope=' + scope, body)
