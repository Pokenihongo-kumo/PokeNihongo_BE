#!/usr/bin/env node
// Remove Swagger from the backend (2026-12-09: the user no longer uses the
// docs; validation and serialization stay on Zod).
//
// For every .ts file under src/ and test/:
// - decorators imported from @nestjs/swagger or from the local api-errors /
//   api-zod-params decorators are removed, with their imports;
// - patchNestJsSwagger() and extendZodWithOpenApi(z) calls and their imports
//   are removed;
// - classes whose name contains "Swagger" are deleted, and so are the import
//   and export-from specifiers naming them anywhere;
// - a file left with no statement but imports is deleted.
// Usage: node scripts/codemods/remove-swagger.mjs [--dry]
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(import.meta.url)
const ts = require('typescript')

const DRY = process.argv.includes('--dry')
const SWAGGER_MODULES =
  /^(@nestjs\/swagger|@\/common\/decorators\/api-(errors|zod-params)\.decorator|\.\.?\/.*api-(errors|zod-params)\.decorator)$/
const walk = (d) =>
  fs.readdirSync(d).flatMap((n) => {
    const p = path.join(d, n)
    if (n === 'node_modules') return []
    return fs.statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : []
  })
const files = [...walk('src'), ...walk('test')]
const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const parse = (p, t) => ts.createSourceFile(p, t, ts.ScriptTarget.Latest, true)
const texts = new Map(files.map((f) => [f, read(f)]))
// cut [a, b) and the whitespace after it, so no blank line is left behind
const cutWithSpace = (t, a, b) => {
  let e = b
  while (e < t.length && /\s/.test(t[e])) e++
  return [a, e]
}
const apply = (t, cuts) => {
  for (const [a, b, r = ''] of cuts.sort((x, y) => y[0] - x[0]))
    t = t.slice(0, a) + r + t.slice(b)
  return t
}

// pass 1: decorators, swagger imports, patch calls, Swagger classes
const deleted = new Set()
for (const f of files) {
  let t = texts.get(f)
  const sf = parse(f, t)
  const swaggerNames = new Set()
  const cuts = []
  for (const s of sf.statements) {
    if (ts.isImportDeclaration(s)) {
      const spec = s.moduleSpecifier.text
      const nb = s.importClause?.namedBindings
      if (SWAGGER_MODULES.test(spec) || spec === '@anatine/zod-openapi') {
        if (nb && ts.isNamedImports(nb))
          nb.elements.forEach((e) => swaggerNames.add(e.name.text))
        cuts.push(cutWithSpace(t, s.getStart(sf), s.end))
      } else if (spec === 'nestjs-zod' && nb && ts.isNamedImports(nb)) {
        const keep = nb.elements.filter((e) => e.name.text !== 'patchNestJsSwagger')
        if (keep.length !== nb.elements.length)
          cuts.push(
            keep.length
              ? [
                  nb.getStart(sf),
                  nb.end,
                  `{ ${keep.map((e) => e.getText(sf)).join(', ')} }`
                ]
              : cutWithSpace(t, s.getStart(sf), s.end)
          )
      }
    }
  }
  const visit = (n) => {
    if (
      ts.isExpressionStatement(n) &&
      /^(patchNestJsSwagger\(\)|extendZodWithOpenApi\(z\))$/.test(n.getText(sf))
    ) {
      cuts.push(cutWithSpace(t, n.getStart(sf), n.end))
      return
    }
    if (ts.isClassDeclaration(n) && n.name && /Swagger/.test(n.name.text)) {
      deleted.add(n.name.text)
      cuts.push(
        cutWithSpace(
          t,
          n.getFullStart() === 0 ? 0 : n.getStart(sf) - leadingComment(n),
          n.end
        )
      )
      return
    }
    if (ts.isDecorator(n)) {
      let e = n.expression
      if (ts.isCallExpression(e)) e = e.expression
      if (ts.isIdentifier(e) && swaggerNames.has(e.text)) {
        cuts.push(cutWithSpace(t, n.getStart(sf), n.end))
        return
      }
    }
    ts.forEachChild(n, visit)
  }
  // a comment right above a deleted class goes with it
  const leadingComment = (n) => {
    const ranges = ts.getLeadingCommentRanges(t, n.getFullStart()) ?? []
    if (!ranges.length) return 0
    return n.getStart(sf) - ranges[0].pos
  }
  visit(sf)
  if (cuts.length) texts.set(f, apply(t, cuts))
}

// pass 2: drop specifiers naming deleted classes; delete files left with imports only
const removed = []
for (const f of files) {
  let t = texts.get(f)
  const sf = parse(f, t)
  const cuts = []
  for (const s of sf.statements) {
    const isImp = ts.isImportDeclaration(s)
    const isExp = ts.isExportDeclaration(s) && s.moduleSpecifier && s.exportClause
    if (!isImp && !isExp) continue
    const els = isImp ? s.importClause?.namedBindings?.elements : s.exportClause.elements
    if (!els) continue
    const keep = els.filter((e) => !deleted.has((e.propertyName ?? e.name).text))
    if (keep.length === els.length) continue
    if (!keep.length) cuts.push(cutWithSpace(t, s.getStart(sf), s.end))
    else {
      const list = els[0].parent
      cuts.push([
        list.getStart(sf),
        list.end,
        `{ ${keep.map((e) => e.getText(sf)).join(', ')} }`
      ])
    }
  }
  if (cuts.length) texts.set(f, (t = apply(t, cuts)))
  const left = parse(f, t).statements.filter((s) => !ts.isImportDeclaration(s))
  if (!left.length) removed.push(f)
}

let n = 0
for (const f of files) {
  if (removed.includes(f)) continue
  const t = texts.get(f)
  if (t === read(f)) continue
  n++
  const crlf = fs.readFileSync(f, 'utf8').includes('\r\n')
  if (!DRY) fs.writeFileSync(f, crlf ? t.replace(/\n/g, '\r\n') : t)
}
for (const f of removed) {
  console.log(`${DRY ? 'would delete' : 'delete'} ${f}`)
  if (!DRY) fs.unlinkSync(f)
}
console.log(
  `${deleted.size} Swagger classes deleted, ${n} files written, ${removed.length} files deleted`
)
