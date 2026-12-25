import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
function bytes(dir, source = false) {
  return readdirSync(dir, { withFileTypes: true }).reduce((sum, file) => {
    if (source && ['dist', 'node_modules', '.git'].includes(file.name)) return sum
    const path = join(dir, file.name)
    return sum + (file.isDirectory() ? bytes(path, source) : statSync(path).size)
  }, 0)
}
const size = bytes('dist'),
  source = bytes('.', true)
console.log(
  'Published files',
  size,
  'bytes. Working source excluding dependencies, build and Git history',
  source,
  'bytes.',
)
if (source > 1e9) console.warn('Check repository size before publishing.')
if (size > 1e9) throw Error('Published files exceed the Pages limit')
