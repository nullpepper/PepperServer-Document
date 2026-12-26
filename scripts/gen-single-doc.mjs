// 生成 / 校验 docs/PepperCraft-玩家文档.md（单文件合并版）。
//
// 规则：按章顺序把各页拼起来，标题整体降一级（# → ##、## → ###、### → ####），
// 章与章之间用 `---` 分隔；文件开头的标题、日期与目录保留不动。
//
// 用法：
//   node scripts/gen-single-doc.mjs          生成（已是最新则不写文件）
//   node scripts/gen-single-doc.mjs --check  只校验，过期则退出码 1（供 check-docs.sh 使用）
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ORDER = [
  'connection', 'rules', 'ui', 'eject', 'teleport', 'economy', 'claims', 'union',
  'union-claims', 'harvest', 'minecart', 'chat', 'peppy', 'voice', 'titles', 'actions',
  'commands', 'faq', 'unavailable',
]

const checkOnly = process.argv.includes('--check')
const root = process.cwd()
const docsDir = join(root, 'docs')
const target = join(docsDir, 'PepperCraft-玩家文档.md')

const current = readFileSync(target, 'utf8')
// preamble = 第一个「## N. 标题」之前的部分（文件标题、日期、目录）
const start = current.search(/^## \d+\. /m)
if (start < 0) throw new Error('未找到第一个「## N. 」章节标题，preamble 解析失败')
const preamble = current.slice(0, start)

const demote = (text) =>
  text
    .split('\n')
    .map((line) => {
      const m = line.match(/^(#{1,4}) (.*)$/)
      return m ? `#${m[1]} ${m[2]}` : line
    })
    .join('\n')
    .replace(/^\n+|\n+$/g, '')

const blocks = ORDER.map((page) => demote(readFileSync(join(docsDir, `${page}.md`), 'utf8')))
const next = `${preamble}${blocks.join('\n\n---\n\n')}\n`

if (next === current) {
  console.log('单文件版已是最新')
  process.exit(0)
}

if (checkOnly) {
  console.error('单文件版已过期：分页文档改过，但 docs/PepperCraft-玩家文档.md 未重新生成')
  console.error('修复：npm run docs:merge')
  process.exit(1)
}

writeFileSync(target, next)
console.log(`已更新 docs/PepperCraft-玩家文档.md（${next.split('\n').length - 1} 行）`)
