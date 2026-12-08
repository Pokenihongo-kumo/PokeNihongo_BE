#!/usr/bin/env node
// DTO files cleanup, batch 2 (docs/standardization/dto-files-cleanup-plan.md):
// a dto file holding only inferred types and createZodDto classes is merged
// into the <feature>.zod-dto.ts next to it.
//
// For each file: every `export type X = z.infer<typeof S>` and
// `export class XDTO extends createZodDto(S) {}` moves right below its schema S
// in the zod-dto file (type first, then class). One that the zod-dto file
// already declares is dropped when it is the same text, and the run stops when
// it differs. Imports the moved code needs are added, every file importing the
// old path imports the zod-dto file instead (imports of the same module are
// merged), and the old file is deleted. Anything else in the old file stops the
// run: nothing is written until every file checks out.
//
// Batch 3: with --with-schemas the old file may also hold schemas and helper
// consts (a <feature>.response.dto.ts); they are appended to the zod-dto file
// and their companions follow them. A file in dto/zod/ merges into the
// zod-dto file of the dto/ folder above it.
//
// Usage: node scripts/codemods/merge-dto-class-files.mjs [--dry] [--with-schemas] <old.ts>...
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(import.meta.url)
const ts = require('typescript')

const ROOT = process.cwd()
const DRY = process.argv.includes('--dry')
const WITH_SCHEMAS = process.argv.includes('--with-schemas')
const olds = process.argv.slice(2).filter((a) => !a.startsWith('--'))
if (!olds.length) throw new Error('give the dto files to merge')

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const crlfOf = (p) => fs.readFileSync(p, 'utf8').includes('\r\n')
const parse = (p, text) => ts.createSourceFile(p, text, ts.ScriptTarget.Latest, true)
const norm = (s) => s.replace(/\s+/g, ' ').trim()
const writes = new Map() // path -> text (LF)
const deletes = []

// companion of a schema: an inferred type or a createZodDto class
const companion = (sf, s) => {
  const t = s.getText(sf)
  let m = t.match(
    /^export type (\w+)\s*=\s*z\.(?:infer|input|output)<\s*typeof (\w+)\s*>\s*;?$/s
  )
  if (m) return { name: m[1], of: m[2], kind: 0 }
  m = t.match(/^export class (\w+) extends createZodDto\(\s*(\w+)\s*\)\s*\{\s*\}$/s)
  if (m) return { name: m[1], of: m[2], kind: 1 }
  return null
}
const chunk = (text, s) => text.slice(s.getFullStart(), s.end).replace(/^\n+/, '')
const topNames = (sf) => {
  const names = new Set()
  for (const s of sf.statements) {
    if (ts.isImportDeclaration(s) && s.importClause) {
      if (s.importClause.name) names.add(s.importClause.name.text)
      const nb = s.importClause.namedBindings
      if (nb && ts.isNamedImports(nb)) nb.elements.forEach((e) => names.add(e.name.text))
      if (nb && ts.isNamespaceImport(nb)) names.add(nb.name.text)
    } else if (ts.isVariableStatement(s)) {
      s.declarationList.declarations.forEach((d) => names.add(d.name.getText(sf)))
    } else if (s.name) names.add(s.name.text)
  }
  return names
}
const importsOf = (sf) => {
  const map = new Map() // local name -> module specifier
  for (const s of sf.statements) {
    if (!ts.isImportDeclaration(s) || !s.importClause) continue
    const spec = s.moduleSpecifier.text
    const nb = s.importClause.namedBindings
    if (nb && ts.isNamedImports(nb))
      nb.elements.forEach((e) => map.set(e.name.text, { spec, el: e.getText(sf) }))
  }
  return map
}

function resolveSpec(from, spec) {
  if (spec.startsWith('@/')) return path.join(ROOT, 'src', spec.slice(2))
  if (spec.startsWith('src/')) return path.join(ROOT, spec)
  if (spec.startsWith('.')) return path.resolve(path.dirname(from), spec)
  return null
}
// relative import specifier from a file to a module path (no extension)
function relSpec(from, to) {
  const r = path.relative(path.dirname(from), to).split(path.sep).join('/')
  return r.startsWith('.') ? r : './' + r
}
// identifiers a statement uses (a superset is fine: only imported ones count)
function usedNames(node) {
  const names = new Set()
  const visit = (n) => {
    if (ts.isIdentifier(n)) names.add(n.text)
    ts.forEachChild(n, visit)
  }
  visit(node)
  return names
}
function declaredNames(sf, s) {
  if (ts.isVariableStatement(s))
    return s.declarationList.declarations.map((d) => d.name.getText(sf))
  return s.name ? [s.name.text] : []
}

// Move each schema's companions right below it (type first)
const reorder = (file, text) => {
  const sf = parse(file, text)
  const st = [...sf.statements]
  const varName = (s) =>
    ts.isVariableStatement(s) && s.declarationList.declarations.length === 1
      ? s.declarationList.declarations[0].name.getText(sf)
      : null
  const declared = new Set(st.map(varName).filter(Boolean))
  const groups = new Map()
  const rest = []
  for (const s of st) {
    const c = companion(sf, s)
    if (c && declared.has(c.of)) {
      if (!groups.has(c.of)) groups.set(c.of, [])
      groups.get(c.of).push({ s, kind: c.kind })
    } else rest.push(s)
  }
  const out = []
  for (const s of rest) {
    out.push(chunk(text, s))
    const n = varName(s)
    if (n && groups.has(n))
      for (const c of groups.get(n).sort((a, b) => a.kind - b.kind))
        out.push(chunk(text, c.s))
  }
  const header = text.slice(0, st[0].getFullStart())
  let body = ''
  out.forEach((c, i) => {
    const sep =
      i === 0
        ? ''
        : /^import /.test(c) && /^import [\s\S]*from '[^']+'$/.test(out[i - 1])
          ? '\n'
          : '\n\n'
    body += sep + c
  })
  return header + body + '\n'
}

const pairs = olds.map((old) => {
  const abs = path.resolve(ROOT, old)
  let dir = path.dirname(abs)
  if (path.basename(dir) === 'zod' && path.basename(path.dirname(dir)) === 'dto')
    dir = path.dirname(dir)
  const feature = path.basename(dir) === 'dto' ? path.basename(path.dirname(dir)) : null
  const zod = path.join(dir, `${feature}.zod-dto.ts`)
  if (!feature || !fs.existsSync(zod)) throw new Error(`no zod-dto file next to ${old}`)
  return { old: abs, zod }
})

for (const { old, zod } of pairs) {
  const oldText = read(old)
  const oldSf = parse(old, oldText)
  let zodText = writes.get(zod) ?? read(zod)
  const zodSf = parse(zod, zodText)
  const zodNames = topNames(zodSf)
  const zodDecls = new Map()
  for (const s of zodSf.statements) {
    const c = companion(zodSf, s)
    if (c) zodDecls.set(c.name, norm(s.getText(zodSf)))
  }
  const oldImports = importsOf(oldSf)
  const moved = []
  const needed = new Set()
  for (const s of oldSf.statements) {
    if (ts.isImportDeclaration(s)) continue
    const c = companion(oldSf, s)
    if (!c && WITH_SCHEMAS) {
      for (const n of declaredNames(oldSf, s))
        if (zodNames.has(n))
          throw new Error(
            `${path.relative(ROOT, old)}: ${n} is already a name in the zod-dto file`
          )
      moved.push(chunk(oldText, s))
      usedNames(s).forEach((n) => needed.add(n))
      continue
    }
    if (!c)
      throw new Error(
        `${path.relative(ROOT, old)}: not only types and DTO classes: ${s.getText(oldSf).slice(0, 80)}`
      )
    if (zodDecls.has(c.name)) {
      if (zodDecls.get(c.name) !== norm(s.getText(oldSf))) {
        throw new Error(
          `${path.relative(ROOT, old)}: ${c.name} differs from the one in the zod-dto file`
        )
      }
      continue // the same declaration is already there
    }
    if (zodNames.has(c.name))
      throw new Error(
        `${path.relative(ROOT, old)}: ${c.name} is already a name in the zod-dto file`
      )
    moved.push(chunk(oldText, s))
    usedNames(s).forEach((n) => needed.add(n))
  }
  const adds = new Map() // spec -> [elements]
  for (const name of needed) {
    if (zodNames.has(name)) continue
    const imp = oldImports.get(name)
    if (!imp) continue // declared in the old file itself, or a global
    const abs = resolveSpec(old, imp.spec)
    if (abs && abs === zod.replace(/.ts$/, '')) continue
    const spec = abs && imp.spec.startsWith('.') ? relSpec(zod, abs) : imp.spec
    if (!adds.has(spec)) adds.set(spec, [])
    adds.get(spec).push(imp.el)
  }
  let header = ''
  for (const [spec, els] of adds)
    header += `import { ${els.join(', ')} } from '${spec}'\n`
  zodText =
    header +
    zodText.replace(/\n*$/, '\n') +
    (moved.length ? '\n' + moved.join('\n\n') + '\n' : '')
  writes.set(zod, reorder(zod, mergeImports(zod, zodText)))
  deletes.push(old)
}

// Every importer of an old path imports the zod-dto file
const walk = (d) =>
  fs.existsSync(d)
    ? fs.readdirSync(d).flatMap((n) => {
        const p = path.join(d, n)
        if (n === 'node_modules' || n.startsWith('.')) return []
        return fs.statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : []
      })
    : []
const target = new Map(
  pairs.map(({ old, zod }) => [old.replace(/\.ts$/, ''), zod.replace(/\.ts$/, '')])
)
for (const file of [...walk(path.join(ROOT, 'src')), ...walk(path.join(ROOT, 'test'))]) {
  if (deletes.includes(file)) continue
  let text = writes.get(file) ?? read(file)
  const sf = parse(file, text)
  const edits = []
  sf.forEachChild((s) => {
    if (!(ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) || !s.moduleSpecifier)
      return
    const spec = s.moduleSpecifier.text
    const abs = resolveSpec(file, spec)
    if (!abs || !target.has(abs)) return
    const to = target.get(abs)
    const newSpec = spec.startsWith('.')
      ? relSpec(file, to)
      : spec.startsWith('@/')
        ? '@/' + path.relative(path.join(ROOT, 'src'), to).split(path.sep).join('/')
        : spec.replace(/[^/]+$/, path.basename(to))
    edits.push([s.moduleSpecifier.getStart(sf) + 1, s.moduleSpecifier.end - 1, newSpec])
  })
  if (!edits.length) continue
  for (const [a, b, r] of edits.sort((x, y) => y[0] - x[0]))
    text = text.slice(0, a) + r + text.slice(b)
  writes.set(file, mergeImports(file, text))
}

function mergeImports(file, text) {
  const sf = parse(file, text)
  const bySpec = new Map()
  for (const s of sf.statements) {
    if (!ts.isImportDeclaration(s) || !s.importClause || s.importClause.isTypeOnly)
      continue
    const nb = s.importClause.namedBindings
    if (s.importClause.name || !nb || !ts.isNamedImports(nb)) continue
    const spec = s.moduleSpecifier.text
    if (!bySpec.has(spec)) bySpec.set(spec, [])
    bySpec.get(spec).push(s)
  }
  const cuts = []
  for (const [spec, list] of bySpec) {
    if (list.length < 2) continue
    const els = [
      ...new Set(
        list.flatMap((s) =>
          s.importClause.namedBindings.elements.map((e) => e.getText(sf))
        )
      )
    ]
    cuts.push([
      list[0].getStart(sf),
      list[0].end,
      `import { ${els.join(', ')} } from '${spec}'`
    ])
    for (const s of list.slice(1)) cuts.push([s.getFullStart(), s.end, ''])
  }
  for (const [a, b, r] of cuts.sort((x, y) => y[0] - x[0]))
    text = text.slice(0, a) + r + text.slice(b)
  return text
}

for (const [file, text] of writes) {
  const out = fs.existsSync(file) && crlfOf(file) ? text.replace(/\n/g, '\r\n') : text
  if (DRY) console.log(`would write ${path.relative(ROOT, file)}`)
  else fs.writeFileSync(file, out)
}
for (const file of deletes) {
  if (DRY) console.log(`would delete ${path.relative(ROOT, file)}`)
  else fs.unlinkSync(file)
}
console.log(`${pairs.length} files merged, ${writes.size} files written`)
