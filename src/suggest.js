export function pathOf(nodes, id) {
  const path = []
  let n = nodes.find((t) => t.id === id)
  while (n) {
    path.unshift(n)
    n = nodes.find((t) => t.id === n.parent)
  }
  return path
}
const clean = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
// Reuse token sets and examples for the whole file.
export function makeSuggest(grade, s) {
  const omit = new Set([
    'tinh',
    'tim',
    'cua',
    'cho',
    'mot',
    'cac',
    'biet',
    'va',
    'la',
    'co',
    'so',
    'hay',
    'sau',
  ])
  const features = (t) =>
    new Set(
      clean(t)
        .split(' ')
        .filter((w) => w.length > 1 && !omit.has(w) && !/^\d+$/.test(w)),
    )
  const topics = new Map()
  for (const n of s.nodes) {
    if (n.id !== grade && pathOf(s.nodes, n.id)[0]?.id === grade)
      topics.set(n.id, { name: clean(n.name), keys: features(n.desc + ' ' + n.name), examples: [] })
  }
  for (const b of s.questions) {
    const examples = topics.get(b.node)?.examples
    if (b.state === 'approved' && b.text && examples && examples.length < 60)
      examples.push({ keys: features(b.text), level: b.level })
  }
  return (q) => {
    const text = clean(q.text),
      tokens = features(q.text)
    function score(keys) {
      if (!keys.size || !tokens.size) return 0
      let matches = 0
      for (const value of keys) if (tokens.has(value)) matches++
      return matches / Math.sqrt(keys.size * tokens.size)
    }
    let best = 0,
      node = grade,
      level = 1
    for (const [id, topic] of topics) {
      let max = 0,
        exampleLevel = 1
      for (const example of topic.examples) {
        const value = score(example.keys)
        if (value > max) {
          max = value
          exampleLevel = example.level
        }
      }
      const value =
        score(topic.keys) + 1.5 * max + (topic.name && text.includes(topic.name) ? 0.35 : 0)
      if (value > best) {
        best = value
        node = id
        level = exampleLevel
      }
    }
    return { ...q, node, level }
  }
}
