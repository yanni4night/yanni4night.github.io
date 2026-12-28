/* global hexo */
/* 为静态资源生成内容 hash，用于破浏览器缓存 */
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

hexo.extend.filter.register('template_locals', function (locals) {
  let hash = 'v1'
  try {
    const file = path.join(hexo.theme_dir, 'source', 'css', 'main.css')
    const buf = fs.readFileSync(file)
    hash = crypto.createHash('md5').update(buf).digest('hex').slice(0, 8)
  } catch {
    // 保持默认值
  }
  locals.asset_hash = hash
})
