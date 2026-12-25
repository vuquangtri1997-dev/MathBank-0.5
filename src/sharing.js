export const audiences = {
  private: 'Chỉ quản lý',
  both: 'Giáo viên và học sinh',
  teacher: 'Chỉ giáo viên',
  student: 'Chỉ học sinh',
}
export function audienceOf(q, scope) {
  if (q.audience !== undefined) return q.audience
  // Only the original bundled, unmodified demo set is shared on upgrade.
  return scope === 'demo' &&
    /^Q\d{4}$/.test(q.id) &&
    q.source === 'Bài tập mẫu MathBank' &&
    !q.reviewed
    ? 'both'
    : 'private'
}
export const allowed = (audience, role) =>
  role === 'admin' ||
  (['teacher', 'student'].includes(role) && (audience === role || audience === 'both'))
export const usable = (q, scope, role) =>
  q?.state === 'approved' && q.rights === true && allowed(audienceOf(q, scope), role)
export const sharedState = (s, role) => ({
  ...s,
  questions: s.questions.filter((q) => usable(q, s.scope, role)),
})
export const fileLimit = 2 * 1024 ** 3
export const chunkSize = 1024 ** 2
export const fileTypes = ['pdf', 'docx', 'doc', 'png', 'jpg', 'jpeg', 'webp']
