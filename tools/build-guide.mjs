// Generate a clickable, printable list from the app's stable activity IDs.
import { readFileSync, writeFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
const path = f => new URL('../'+f,import.meta.url)
const read = f => readFileSync(path(f),'utf8')
const env = {window:{}}
for (const file of ['banks','lessons','more-lessons','activities']) {
  runInNewContext(read('src/'+file+'.js'),env)
}
const A = runInNewContext('Activities',env)
const esc = t => t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const subjects = ['数学','语文','英语','科学']
const ids = new Set()
const sections = [...'一二三四五六'].map(n => {
  const grade = n+'年级'
  const items = A.lessons.filter(l=>l.grade===grade).sort((a,b)=>subjects.indexOf(a.subject)-subjects.indexOf(b.subject))
  const links = items.map(l=>{
    const code = A.codeFor(A.fromLesson(l))
    assert.equal(A.byCode(code).bank,l.id)
    ids.add(code)
    return '<a href="元气课堂.html#q='+code+'"><span>'+esc(l.subject)+'</span>'+esc(l.title)+'<b>'+code+'</b></a>'
  })
  return '<section><h3>'+grade+'</h3><div class="deck">'+links.join('\n')+'</div></section>'
})
assert.equal(ids.size,A.lessons.length)
writeFileSync(path('dist/老师先看这里.html'),read('tools/guide.html').replace('<!--ACTIVITIES-->',()=>sections.join('\n')))
console.log('教师活动目录',ids.size,'个互不重复的活动码')
