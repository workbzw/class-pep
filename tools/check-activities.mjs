// node tools/check-activities.mjs — browser-independent transfer and library tests.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const root = 'https://school.example/games/'
const location = {protocol:'https:', hash:''}
const meta = {content:''}
const document = {baseURI:root, body:{dataset:{}}, querySelector: selector => {
  assert.equal(selector, 'meta[name="class-pack"]')
  return meta
}}
const store = new Map()
const localStorage = {getItem:key => store.get(key) ?? null, setItem:(key,value) => store.set(key,value)}
const env = {URL, TextEncoder, TextDecoder, btoa, atob, location, document, localStorage}
env.window = env
for (const file of ['vendor/transfer.min','transfer','banks','lessons','more-lessons','activities']) {
  const path = new URL('../src/'+file+'.js', import.meta.url)
  runInNewContext(readFileSync(path,'utf8'), env, {filename:path.pathname})
}
const A = runInNewContext('Activities', env)
const equal = (a,b) => assert.deepEqual(structuredClone(a), structuredClone(b))
const settings = {game:'tug', seconds:90, control:'touch'}
const banks = [...A.builtins.keys(),...A.catalog.keys()]
assert.equal(A.lessons.length,50)
assert.equal(A.catalog.size,50)
assert.equal(banks.length,55)
const codes = new Set()
let mutations = 0

// The full table must be one-to-one and stable across releases.
assert.equal(A.codeFor({...settings, bank:'math'}), '10014')
assert.equal(A.codeFor({...settings, bank:'math-tug'}), '15019')
for (const bank of banks)
  for (const game of ['tug','rocket','pair'])
    for (const control of ['touch','host'])
      for (const seconds of [0,60,90,120]) {
        const activity = {bank,game,control,seconds}
        const code = A.codeFor(activity)
        assert.match(code, /^\d{5}$/)
        assert.equal(A.encode(activity),code)
        assert.ok(!codes.has(code),'duplicate code '+code)
        codes.add(code)
        equal(A.byCode(code),activity)
        equal(A.decode(code),activity)
        for (let i=0; i<5; i++) {
          for (const digit of '0123456789') {
            if (digit===code[i]) continue
            const bad = code.slice(0,i)+digit+code.slice(i+1)
            assert.throws(()=>A.byCode(bad), 'single digit change accepted '+code+' → '+bad)
            mutations++
          }
        }
      }
assert.equal(codes.size, banks.length*24)
assert.equal(codes.size,1320)
for (let n=0; n<=99999; n++) {
  const code = String(n).padStart(5,'0')
  if (!codes.has(code)) assert.throws(()=>A.byCode(code),'accepted code outside table '+code)
}
for (const bad of ['', '1501', '150190', ' 15019', '１５０１９', '1-019','15019\n',null,undefined,15019])
  assert.throws(()=>A.decode(bad))
console.log('✓',codes.size,'个活动码逐一还原、',mutations,'次单数字改动和全部越界码均已拒绝')

assert.equal(A.incoming(),null)
for (const entry of A.lessons) {
  const preset = A.fromLesson(entry)
  const url = A.urlFor(preset)
  assert.equal(url, root+entry.id+'/')
  document.body.dataset.activity = entry.id
  equal(A.incoming(),preset)
  assert.equal(A.title(preset),entry.title)
  assert.equal(A.readText(preset),entry.text)
  const modified = {...preset, seconds:preset.seconds===0?60:0}
  assert.equal(A.urlFor(modified),root+'#q='+A.codeFor(modified))
  location.hash = new URL(A.urlFor(modified)).hash
  equal(A.incoming(),modified)
  location.hash = ''
}
const first = {...settings, bank:'custom', title:'三年级 🌱', text:'三角形有几条边？|3|2|4|6|三条边围成三角形。'}
const second = {...first, text:'一周有几天？|7|3|4|9'}
const extra = {...first, custom:'其他班的题库', misses:['不应分享'], scores:[1,2], sound:false}
const token = A.encode(extra)
assert.match(token,/^x[A-Za-z0-9_-]+$/)
assert.equal(A.codeFor(first),'')
equal(A.decode(token),first)
equal(env.Transfer.unpack(token.slice(1)),first)
assert.equal(A.urlFor(first),root+'#q='+token)
meta.content = token
equal(A.incoming(),first)
location.hash = '#q='+A.encode(second)
equal(A.incoming(),second)
location.hash = '#q=invalid'
assert.throws(()=>A.incoming())
location.hash = ''
meta.content = ''
delete document.body.dataset.activity

const many = {...first,text:Array.from({length:200},(_,i)=>
  '第'+(i+1)+'题 1+2=?|3|2|4|6|第'+(i+1)+'次练习，编号'+(i**3+1234).toString(36)
).join('\n')}
const lengthy = A.encode(many)
assert.ok(lengthy.length>1850)
equal(A.decode(lengthy),many)
assert.equal(A.urlFor(many),'')
const urlLength = root.length+3+token.length
document.baseURI = root+'a'.repeat(1850-urlLength-1)+'/'
assert.equal(A.urlFor(first).length,1850)
document.baseURI += 'b/'
assert.equal(A.urlFor(first),'')
document.baseURI = root
location.protocol = 'file:'
assert.equal(A.urlFor(first),'')
assert.equal(A.urlFor(A.fromLesson(A.lessons[0])),'')
location.protocol = 'https:'

for (const patch of [
  {title:''},{title:' '.repeat(3)},{title:'题'.repeat(33)},{title:'坏\n题'},{title:10},
  {text:''},{text:0},{text:'题'.repeat(50001)},{text:'题|答|答|错|对'},
  {text:first.text+'\n'+first.text},{text:many.text+'\n'+first.text},
  {control:'???'},{game:'invalid'},{seconds:'90'},{bank:'__proto__'}
]) {
  const bad = {...first,...patch}
  assert.throws(()=>A.clean(bad))
  assert.throws(()=>A.encode(bad))
  assert.throws(()=>A.decode('x'+env.Transfer.pack(bad)))
}
for(const bad of ['x','x#bad',token.slice(0,-1),'x'+'A'.repeat(450001)])
  assert.throws(()=>A.decode(bad))
console.log('✓ 50 个预设页、分享链接、离线元数据、200 道自编题、长链接边界和失效内容')

equal(A.saved(),[])
assert.equal(A.toggle(extra),true)
assert.equal(A.toggle(second),true)
equal(A.saved(),[second,first])
assert.equal(A.same(first,extra),true)
assert.equal(A.same(first,second),false)
assert.equal(A.toggle({...first}),false)
equal(A.saved(),[second])
const other = {...second,control:'host'}
assert.equal(A.toggle(other),true)
equal(A.saved(),[other,second])
assert.equal(A.toggle(second),false)
equal(A.saved(),[other])
const key = [...store.keys()][0]
store.set(key,'{')
equal(A.saved(),[])
store.set(key,JSON.stringify([null,{},first,second,{...first,text:''}]))
equal(A.saved(),[first,second])
store.clear()
const hundred = [...codes].slice(0,100).map(c=>A.byCode(c))
for(const x of hundred) assert.equal(A.toggle(x),true)
assert.throws(()=>A.toggle(first))
equal(A.saved(),hundred.slice().reverse())
assert.equal(A.toggle(hundred[0]),false)
assert.equal(A.toggle(first),true)
assert.equal(A.saved().length,100)
env.localStorage = {getItem(){throw Error('disabled')}, setItem(){throw Error('disabled')}}
equal(A.saved(),[])
assert.throws(()=>A.toggle(first))
console.log('✓ 收藏与移除、同名题库隔离、存储损坏、100 份上限和禁用存储')

for(const patch of [{control:'???'},{seconds:'90'},{game:'invalid'}]){
  const bad = {...settings,bank:'math-tug',...patch}
  assert.throws(()=>A.encode(bad),'invalid preset encoded: '+JSON.stringify(patch))
  assert.throws(()=>A.urlFor(bad),'invalid preset shared: '+JSON.stringify(patch))
}
console.log('✓ 内置活动异常设置已拒绝')
