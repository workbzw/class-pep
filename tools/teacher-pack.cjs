// Verify the teacher ZIP after extraction, then export the same code-only artwork a teacher can save.
const {chromium}=require('playwright')
const {resolve,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const {mkdtempSync,readFileSync,rmSync,mkdirSync,writeFileSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const dir=mkdtempSync(join(require('node:os').tmpdir(),'teacher-'))
const dest=resolve(__dirname,'../promo/活动海报V3')
// The original twelve activities form the curated poster set.
const featuredCount=12
mkdirSync(dest,{recursive:true})
async function check(){
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN})
 try{
   execFileSync('python3',['-m','zipfile','-e',resolve(__dirname,'../dist/元气课堂-教师试用包.zip'),dir])
   const guide=pathToFileURL(join(dir,'老师先看这里.html')).href
   const errors=[]
   const p=await b.newPage({viewport:{width:1280,height:800},offline:true})
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(r.url().startsWith('http'))errors.push('Unexpected network call')})
   const act=id=>p.locator('[data-do="'+id+'"]').first().click()
   p.setDefaultTimeout(4000)
   for(const [i,how] of ['同屏对战','老师判分','活动广场'].entries()){
     await p.goto(guide)
     await p.locator('a').nth(i).click()
     if(i===2){await p.waitForSelector('.activity');break}
     assert.equal(await p.locator('[data-do=control]').innerText(),how)
     await act('start');await act('skip')
     await p.waitForSelector(i?'#host':'#duel')
     console.log('✓ 断网试课卡',how)
   }
   assert.equal(await p.locator('.activity').count(),50)
   const lessons=await p.evaluate(n=>Lessons.slice(0,n).map(l=>({...l,code:Activities.codeFor(Activities.fromLesson(l))})),featuredCount)
   const lines=['# 元气课堂 · 12 份精选课堂活动','', '每张海报对应一个五位活动码。将离线游戏一并发给同事，在「活动广场」点「输入活动码」即可使用。年级为建议，带进课堂前可以先核对题目。','']
   for(const [i,l] of lessons.entries()){
     await act('detail-'+i);await act('shareDetail')
     assert.equal(await p.locator('.code-slip strong').textContent(),l.code)
     const [d]=await Promise.all([p.waitForEvent('download'),act('poster')])
     const f=String(i+1).padStart(2,'0')+'-'+l.subject+'-'+l.title+'-'+l.code+'.png'
     await d.saveAs(join(dest,f))
     const png=readFileSync(join(dest,f))
     assert.equal(png.readUInt32BE(16),1080);assert.equal(png.readUInt32BE(20),1440)
     lines.push('## '+l.grade+l.subject+' | '+l.title+' · '+l.code,'',l.desc,l.tip,'','![活动海报]('+f+')','')
     await act('backDetail');await act('libraryBack')
     console.log('✓ '+f)
   }
   writeFileSync(join(dest,'活动目录.md'),lines.join('\n'))
   await p.goto(guide)
   const links=await p.locator('.deck a').evaluateAll(list=>list.map(x=>[x.href,x.childNodes[1].textContent]))
   assert.equal(links.length,50)
   await p.locator('a').nth(3).click()
   await p.waitForSelector('.wb-grades')
   console.log('✓ 离线工作台')
   await p.goto(guide)
   await p.locator('a[href$="#adventure"]').click()
   await p.waitForSelector('.qa-mission')
   assert.equal(await p.locator('.qa-node').count(),7)
   console.log('✓ 离线冒险地图和七个关卡')
   for(const [i,[href,title]] of links.entries()){
     // A click from the guide opens a fresh courseware document each time.
     await p.goto(guide)
     if(i===0||i===links.length-1)await p.locator('.deck a').nth(i).click()
     else await p.goto(href)
     await p.waitForSelector('.bank-title')
     assert.equal((await p.locator('.bank-title').textContent()).trim(),title)
   }
   console.log('✓ 50 份活动按目录载入对应题库')
   assert.deepEqual(errors,[])
 }finally{await b.close();rmSync(dir,{recursive:true,force:true})}
}
check().catch(err=>{console.error(err);process.exit(1)})
