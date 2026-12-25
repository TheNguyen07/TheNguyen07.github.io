import { other } from './knowledge.js'
export const modes = {
  Simple: { limit: 13, widths: [4, 2], requests: 2 },
  Expanded: { limit: 31, widths: [6, 3, 2], requests: 6 },
  Detailed: { limit: 85, widths: [8, 4, 3, 2], requests: 10 },
  Explorer: { limit: 180, widths: [12, 5, 4, 3, 2], requests: 16 },
}
export function pathTo(node) {
  const path = []
  while (node?.parent) {
    path.unshift(node.edge)
    node = node.parent
  }
  return path
}
// Reserve paths first so asynchronous results cannot displace a selected branch.
export function forest(
  title,
  mode,
  first,
  lookup,
  { pins = new Map(), actions = new Map(), selection = [] } = {},
) {
  const { limit, widths } = modes[mode]
  const root = { title, depth: 0, children: [] },
    nodes = new Map([[title, root]])
  function add(parent, edge) {
    const name = other(parent.title, edge)
    if (!name || nodes.has(name) || nodes.size >= limit) return
    const node = { title: name, parent, depth: parent.depth + 1, edge, children: [] }
    parent.children.push(node)
    nodes.set(name, node)
  }
  function reserve(path) {
    let n = root
    for (const edge of path) {
      if (!n || ![edge.from, edge.to].includes(n.title)) break
      add(n, edge)
      n = nodes.get(other(n.title, edge))
    }
  }
  for (const path of pins.values()) reserve(path)
  reserve(selection)
  for (const a of actions.values()) reserve(a.path)
  function fill(n, lines, count) {
    if (!n || actions.get(n.title)?.closed) return
    for (const e of lines) {
      if (n.children.length >= count || nodes.size >= limit) break
      add(n, e)
    }
  }
  for (const [t, a] of [...actions].reverse()) if (a.count) fill(nodes.get(t), lookup(t), a.count)
  fill(root, first, first.length + pins.size)
  // Breadth first, giving each branch a turn before adding further siblings.
  for (let d = 1; d < widths.length && nodes.size < limit; d++) {
    const layer = [...nodes.values()].filter((n) => n.depth === d)
    for (let c = 1; c <= widths[d]; c++) for (const n of layer) fill(n, lookup(n.title), c)
  }
  const cross = [],
    pairs = new Set()
  for (const n of nodes.values()) {
    for (const e of lookup(n.title)) {
      const b = nodes.get(other(n.title, e))
      if (!b || n === b || n.parent === b || b.parent === n || e.label.startsWith('mentions'))
        continue
      const id = JSON.stringify([n.title, b.title].sort())
      if (!pairs.has(id)) {
        pairs.add(id)
        cross.push(e)
      }
    }
  }
  // Keep sibling order stable after a pin or selection.
  for (const n of nodes.values()) {
    const priority = lookup(n.title).map((e) => other(n.title, e))
    n.children.sort((a, b) => priority.indexOf(a.title) - priority.indexOf(b.title))
  }
  // Pack adjacent subtrees using their left/right extents at each depth.
  // Sparse branches can share space without placing peers on top of one another.
  const ordered = []
  function pack(n) {
    ordered.push(n)
    const left = [],
      right = []
    for (const child of n.children) {
      const bounds = pack(child)
      child.offset = Math.max(
        0,
        ...bounds.left.map((x, i) => (right[i] == null ? 0 : right[i] + 1 - x)),
      )
      bounds.left.forEach((x, i) => {
        left[i] ??= child.offset + x
        right[i] = child.offset + bounds.right[i]
      })
    }
    const center = n.children.length ? (n.children[0].offset + n.children.at(-1).offset) / 2 : 0
    for (const child of n.children) child.offset -= center
    return {
      left: [0, ...left.map((x) => x - center)],
      right: [0, ...right.map((x) => x - center)],
    }
  }
  // Large networks grow on both sides. Balance by the number of terminal nodes.
  const split = nodes.size > 31 && root.children.length > 1
  if (split) {
    const sides = [[], []],
      weights = [0, 0]
    function leaves(n) {
      return n.children.reduce((sum, c) => sum + leaves(c), 0) || 1
    }
    for (const n of root.children) {
      const i = weights[0] <= weights[1] ? 0 : 1
      weights[i] += leaves(n)
      n.side = i ? -1 : 1
      sides[i].push(n)
    }
    ordered.push(root)
    for (const children of sides) {
      const start = ordered.length
      pack({ children })
      ordered.splice(start, 1)
      const middle = children[Math.floor(children.length / 2)].offset
      for (const child of children) child.offset -= middle
    }
  } else pack(root)
  for (const n of ordered) {
    n.lane = n.parent ? n.parent.lane + n.offset : 0
    n.side ??= n.parent?.side || 1
  }
  return { nodes, ordered, cross, split }
}

// Traverse existing country facts in reverse without inventing inverse labels.
import { countryMap, propNames, wd } from './knowledge.js'
const incoming = new Map()
for (const c of countryMap.values()) {
  for (const key of ['P36', 'P37', 'P30', 'P47', 'P122']) {
    for (const t of c.claims[key] || []) {
      if (!incoming.has(t)) incoming.set(t, [])
      incoming.get(t).push({
        from: c.title,
        to: t,
        label: propNames[key],
        source: wd(c.id) + '#' + key,
        cat: 'Countries',
      })
    }
  }
}
export function reverseFacts(t) {
  return incoming.get(t) || []
}
