// Rebuild original promotional layouts with Playwright + FFmpeg. No external services.
const {chromium}=require('playwright')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {mkdirSync,copyFileSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
process.chdir(__dirname)
mkdirSync('_build',{recursive:true})
mkdirSync('发布素材',{recursive:true})
copyFileSync('../dist/元气课堂.html','_build/game.html')
const pageUrl=p=>pathToFileURL(resolve(p)).href
const size={width:1080,height:1920}
const wait=n=>new Promise(r=>setTimeout(r,n))
const gameAction=(frame,k)=>frame.locator('[data-do="'+k+'"]').first().click()

const ff=(args)=>execFileSync('ffmpeg',['-v','error','-y',...args])
const tap=async (frame,i)=>{
 const q=frame.locator('#side'+i+' .question')
 const [A,op,B]=(await q.innerText()).split(' ')
 const a=Number(A),b=Number(B),right=({'＋':a+b,'−':a-b,'×':a*b,'÷':a/b})[op]
 const opts=frame.locator('#side'+i+' .choice')
 const vals=await opts.locator('span').allTextContents()
 const idx=vals.findIndex(x=>Number(x)===right)
 if(idx===-1)throw new Error([A,op,B,vals])
 await opts.nth(idx).click({force:true})
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 const capture=process.argv.includes('--video')
 try{
 const src=await b.newPage({viewport:{width:1440,height:870},offline:true})
 src.setDefaultTimeout(4000)
 await src.goto(pageUrl('_build/game.html')+'#game')
 await src.evaluate(()=>document.fonts.ready)
 const logo=await src.locator('.logo').innerHTML()
 const doIt=k=>gameAction(src,k)
 if(!capture){
 await doIt('start');await doIt('skip');await wait(655)
 await tap(src,1);await wait(615);await tap(src,0);await wait(210)
 await src.screenshot({path:'_build/duel.png'})
 await doIt('pause');await doIt('home');await doIt('control');await doIt('how-host');await doIt('start');await doIt('skip');await wait(540)
 await doIt('reveal');await wait(600);await src.screenshot({path:'_build/host.png'})
 const poster=await b.newPage({viewport:{width:1080,height:1440},deviceScaleFactor:4/3,offline:true})
 await poster.goto(pageUrl('compose.html'))
 for(let i=1;i<=3;i++){
   await poster.evaluate(async ([i,logo])=>{await layout(i,logo);await document.fonts.ready},[i,logo])
   const file='发布素材/0'+i+'-'+['','课前90秒口算拔河','触控大屏','普通投影'][i]+'.jpg'
   await poster.screenshot({path:file,type:'jpeg',quality:96})
   ff(['-i',file,'-vf','scale=540:-2','_build/poster'+i+'.png'])
 }
 await poster.close()
 }
 await src.close()
 const context=await b.newContext({viewport:size,offline:true})
 const reel=await context.newPage()
 reel.on('pageerror',e=>console.log('page error',e.message))
 reel.setDefaultTimeout(5000)
 await reel.addInitScript(()=>{
   const animations=new WeakMap()
   window.snapshot=(ms)=>{
     for(const a of document.getAnimations()){
       if(!animations.has(a)){animations.set(a,ms);a.pause()}
       a.currentTime=ms-animations.get(a)
     }
   }
   addEventListener('pointerdown',e=>{
     const el=document.createElement('div')
     el.style.cssText='position:fixed;pointer-events:none;z-index:99999;border-radius:50%;background:#ffffff77;box-shadow:0 0 0 5px white,0 2px 8px #10387455;width:80px;height:80px;left:'+(e.clientX-40)+'px;top:'+(e.clientY-40)+'px'
     document.body.appendChild(el)
     el.animate([{opacity:1,transform:'scale(.4)'},{opacity:0,transform:'scale(1.4)'}],{duration:420,fill:'forwards'})
   })
 })
 const now=Date.now()
 await reel.clock.install({time:new Date(now)})
 await reel.clock.pauseAt(new Date(now+30000))
 await reel.goto(pageUrl('compose.html'))
 await reel.evaluate(logo=>layout(0,logo),logo)
 const frame=reel.frames()[1]
 const click=k=>frame.locator('[data-do="'+k+'"]').first().click({force:true})
 const say=t=>reel.evaluate(t=>caption(t),t)
 await frame.locator('.start').waitFor()
 await frame.evaluate(()=>document.fonts.ready);await reel.evaluate(()=>document.fonts.ready)
 await say('两队同屏，各答各题')
 async function advance(ms,elapsed){
   await reel.clock.runFor(ms)
   await Promise.all(reel.frames().map(f=>f.evaluate(t=>snapshot(t),elapsed)))
 }
 await advance(40,-1720)
 await advance(800,-920)
 await click('start');await click('skip')
 await advance(40,-880)
 await advance(840,-40)
 const frames='_build/frames'
 mkdirSync(frames,{recursive:true})
 const actions={
   320:()=>tap(frame,1),
   1080:()=>tap(frame,0),
   1680:()=>tap(frame,0),
   2040:()=>say('每答对一题，<strong>拉一格</strong>'),
   2400:()=>tap(frame,0),
   3200:()=>tap(frame,0),
   4000:()=>tap(frame,0),
   4400:()=>say('领先 <strong>5 格</strong>，赢下这局！'),
   4800:()=>tap(frame,0),
   6880:()=>say('教室只有投影？'),
   7120:()=>click('home'),
   7800:()=>click('control'),
   8320:async()=>{await reel.evaluate(()=>document.getElementById('code').textContent='活动码 10115');await say('切换到 <strong>老师判分</strong>')},
   9280:()=>click('how-host'),
   9920:async()=>{await click('start');await click('skip')},
   10240:()=>say('两队一起亮答案'),
   11800:()=>click('reveal'),
   12200:()=>say('老师点一下，<strong>加分！</strong>'),
   13360:()=>click('grade-1')
 }
 const total=capture?375:1
 for(let index=0;index<total;index++){
   const ms=index*40
   if(actions[ms])await actions[ms]()
   await advance(40,ms)
   await reel.screenshot({path:frames+'/'+String(index).padStart(3,'0')+'.jpg',type:'jpeg',quality:95})
   if(index%25===0)console.log(index,await frame.locator('#app').getAttribute('class'),await frame.locator('.timer').allTextContents())
 }
 await context.close()
 if(!capture){
   ff(['-i',frames+'/000.jpg','-vf','scale=540:-2','_build/reel-preview.png'])
   return
 }
 const fx=['hit','tap','win']
 const starts=[[320,0],[1080,0],[1680,0],[2400,0],[3200,0],[4000,0],[4800,0],[5680,2],[7120,1],[7800,1],[9280,1],[9920,1],[11800,1],[13360,0]]
 const mix=starts.map(([ms,k],i)=>'['+(k+1)+':a]volume='+[.82,.48,.82][k]+',adelay='+ms+':all=1[s'+i+']').join(';')+';'+starts.map((_,i)=>'[s'+i+']').join('')+'amix=inputs='+starts.length+':normalize=0,apad=whole_dur=15[a]'
 const out=resolve('发布素材/90秒口算拔河-竖屏实机演示.mp4')
 ff(['-framerate','25','-i',frames+'/%03d.jpg',...fx.flatMap(id=>['-i','../art/'+id+'.mp3']),'-filter_complex',mix,'-t','15','-map','0:v:0','-map','[a]','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-preset','fast','-c:a','aac','-ar','48000','-b:a','128k','-movflags','+faststart',out])
 ff(['-i',out,'-vf','fps=2,scale=216:-2,tile=6x5','-frames:v','1','_build/video-check.jpg'])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
