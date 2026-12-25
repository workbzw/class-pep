// node tools/check-math.mjs [number-of-seeds]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const browser={window:{},Math:Object.create(Math)}
for(const file of ['banks','math-lab']){
  const path=new URL('../src/'+file+'.js',import.meta.url)
  runInNewContext(readFileSync(path,'utf8'),browser,{filename:path.pathname})
}
const {MathLab:{topics,generate},AcademyBanks}=browser.window
const times=Number(process.argv[2]||1)
assert.ok(Number.isInteger(times)&&times>=1)
const seeds=[]
let seed=0
browser.Math.random=()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}

// Independent arithmetic check. Represent each printed choice as a pair of
// integers. Cross-multiplication keeps decimal and percentage comparisons exact.
function number(text){
  assert.match(text,/^(0|[1-9]\d*)(?:\.\d*[1-9]|[∶/][1-9]\d*|%)?$/)
  if(/[∶/]/.test(text)) return text.split(/[∶/]/).map(Number)
  if(text.endsWith('%')) return [Number(text.slice(0,-1)),100]
  const [whole,part='']=text.split('.')
  return [Number(whole+part),10**part.length]
}
function equal([x,y],[z,t]){return x*t===z*y}
function equation([x,y],op,[a,b],[p,q]){
  switch(op){
    case '＋':return (x*b+a*y)*q===p*y*b
    case '−':return (x*b-a*y)*q===p*y*b
    case '×':return x*a*q===p*y*b
    case '÷':return a>0&&x*b*q===p*y*a
    default:assert.fail(op)
  }
}
function lowestTerms(n,d){
  for(let i=2;i<=Math.min(n,d);i++) if(n%i===0&&d%i===0)return false
  return true
}
function crosses(a,b){
  while(a||b){
    if(a%10+b%10>=10) return true
    a=Math.floor(a/10)
    b=Math.floor(b/10)
  }
  return false
}
function checkPercent(q,option){
  const rules={
    part:/^(\d+) 的 (\d+)% 是？$/,
    rate:/^(\d+) 是 (\d+) 的百分之几？$/,
    base:/^一个数的 (\d+)% 是 (\d+)，这个数是？$/
  }
  assert.match(q,rules[option])
  const [a,b]=q.match(rules[option]).slice(1).map(Number)
  return option==='part'?[a*b,100]:option==='rate'?[a,b]:[b*100,a]
}
function checkRatio(q,option){
  if(option==='simple'){
    assert.match(q,/^化简比 \d+∶\d+$/)
    return number(q.slice(4))
  }
  assert.match(q,/^\d+∶\d+ = (□∶\d+|\d+∶□)$/)
  const [a,b,c,d]=q.split(/∶| = /)
  return c==='□'?[+a*d,+b]:[+b*c,+a]
}

function checkQuestion({q,a,choices,explain},config,signs){
  const {topic,grade,level,option}=config
  assert.ok(explain&&explain.endsWith('。'),q)
  assert.equal(choices.length,4)
  const nums=choices.map(number)
  for(const [i,n] of nums.entries()){
    assert.ok(n[0]>0&&n[1]>0)
    assert.ok(nums.every((m,j)=>i===j||!equal(n,m)),'Equivalent options: '+choices)
    if(/[∶/]/.test(choices[i])) assert.ok(lowestTerms(...n),choices[i])
  }
  if(topic==='percent'||topic==='ratio'){
    const expected=topic==='percent'?checkPercent(q,option):checkRatio(q,option)
    assert.ok(equal(expected,number(a)),q+' '+a)
    assert.ok(choices.every(v=>v.endsWith('%')===(option==='rate')))
    assert.ok(choices.every(v=>v.includes('∶')===(option==='simple')))
    return
  }

  const m=/^([^ ]+) ([＋−×÷]) ([^ ]+) = ([^ ]+)$/.exec(q)
  assert.ok(m,q)
  const [,first,op,second,result]=m
  signs.add(op)
  const fields=[first,second,result]
  assert.equal(fields.filter(x=>['□','?'].includes(x)).length,1,q)
  assert.equal(level==='挑战',fields.includes('□'))
  assert.equal(level==='挑战',result!=='?')
  const fill=answer=>fields.map(v=>number(v==='□'||v==='?'?answer:v))
  const correct=choices.filter(v=>{
    const [x,y,z]=fill(v)
    return equation(x,op,y,z)
  })
  assert.equal(correct.length,1,q)
  assert.equal(correct[0],a,q)
  for(const [,left,sign,right,value] of explain.matchAll(/([\d./]+) ([＋−×÷]) ([\d./]+) = ([\d./]+)/g))
    assert.ok(equation(number(left),sign,number(right),number(value)),explain)
  if(['add','carry','sub','borrow','mul','div'].includes(option))
    assert.equal(op,({add:'＋',carry:'＋',sub:'−',borrow:'−',mul:'×',div:'÷'})[option])
  const [[x,dx],[y,dy],[z,dz]]=fill(a)
  if(['ten','twenty','hundred','thousand'].includes(topic)){
    const cap={ten:10,twenty:20,hundred:100,thousand:1000}[topic]
    assert.equal(dx*dy*dz,1)
    assert.ok(Math.max(x,y,z)<=cap,q)
    assert.ok(nums.every(([n,d])=>d===1&&n<=cap))
    const cross=crosses(op==='＋'?x:z,y)
    if(option==='plain') assert.ok(!cross,q)
    if(option==='carry'||option==='borrow') assert.ok(cross,q)
    if(topic==='hundred'&&grade===1) assert.ok(y<=9,q)
  } else if(topic==='multi'||topic==='table'){
    assert.equal(dx*dy*dz,1)
    const factor=op==='×'?x:z
    if(topic==='table') assert.ok(Math.max(factor,y)<=9)
    if(topic==='multi'){
      if(grade===3) assert.ok(y<=9&&factor>=10,q)
      if(grade===4) assert.ok(y>=10&&y<=99,q)
      if(op==='÷') assert.ok(x<=999,q)
    }
  } else if(topic==='fraction'||topic==='fractionMulti'){
    assert.ok(x<dx&&y<dy)
    if(option==='same') assert.equal(dx,dy)
    if(option==='different') assert.notEqual(dx,dy)
  } else {
    assert.ok(Math.max(dx,dy,dz)>1)
    if(grade===3) assert.ok(Math.max(dx,dy,dz)<=10)
    if(topic==='decimalMulti') assert.equal(dy===1,level==='基础')
  }
}

assert.equal(new Set(topics.map(t=>t.id)).size,topics.length)
for(let grade=1;grade<=6;grade++) assert.ok(topics.filter(t=>t.grades.includes(grade)).length>=2)
let rounds=0,total=0
for(let run=0;run<times;run++){
  seed=82731+run
  seeds.push(seed)
  for(const topic of topics) {
    assert.ok(topic.name&&topic.desc&&topic.options.length)
    assert.equal(new Set(topic.options.map(opt=>opt.id)).size,topic.options.length)
    for(const grade of topic.grades){
      const base={topic:topic.id,grade,level:'标准',count:6}
      assert.equal(AcademyBanks.validate(generate(base)).items.length,6)
      for(const {id:option} of topic.options)
        for(const level of ['基础','标准','挑战'])
          for(const count of [6,12,20]){
            const config={...base,option,level,count}
            try {
              const text=generate(config)
              assert.equal(text.split('\n').length,count)
              assert.ok(text.split('\n').every(line=>line.split('|').length===6))
              const {items,errors}=AcademyBanks.validate(text)
              assert.equal(errors.length,0,errors.join('\n'))
              assert.equal(items.length,count)
              assert.equal(new Set(items.map(it=>it.q)).size,count)
              assert.ok(new Set(items.map(it=>it.a)).size>=6,'配对所需不同答案不足')
              const signs=new Set()
              for(const card of items) checkQuestion(card,config,signs)
              if(['mix','plain','same','different'].includes(option)) assert.equal(signs.size,2)
              rounds++
              total+=count
            } catch(err){
              console.error('Seed',seeds.at(-1),config)
              throw err
            }
          }
    }
  }
}
const one={grade:1,topic:'ten',level:'标准',count:6}
for(const patch of [{grade:2},{grade:0},{topic:'unknown'},{option:'carry'},{level:'none'},{count:0},{count:7},{count:1000}])
  assert.throws(()=>generate({...one,...patch}),/请/)
console.log('通过',topics.length,'个知识点、',rounds,'套试题、',total,'道题。题库格式、进退位、每题唯一正确选项、最简分数和比、配对题量已验算。')
