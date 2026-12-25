// Records actual gameplay from the standalone offline file. No screen capture outside the test page.
const {chromium}=require('playwright')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {writeFileSync,mkdirSync,mkdtempSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
const {tmpdir}=require('node:os')
const dir=mkdtempSync(resolve(tmpdir(),'yq-demo-'))
const size={width:1440,height:810}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true})
  const ctx=await browser.newContext({viewport:size,recordVideo:{dir,size},offline:true})
  const page=await ctx.newPage(),video=page.video()
  page.setDefaultTimeout(4000)
  page.on('pageerror',e=>{console.log(e.message)})
  await page.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(node,...args){
      if(node instanceof AudioDestinationNode){
        if(!window.recordSound){
          const dest=this.context.createMediaStreamDestination(),rec=new MediaRecorder(dest.stream,{mimeType:'audio/webm;codecs=opus'})
          const chunks=[]
          rec.ondataavailable=e=>chunks.push(e.data)
          rec.start(); window.recordSound={dest,rec,chunks}
        }
        connect.call(this,window.recordSound.dest)
      }
      return connect.call(this,node,...args)
    }
    addEventListener('pointerdown',e=>{
      const tap=document.createElement('div')
      tap.style.cssText='position:fixed;z-index:9999;pointer-events:none;border-radius:50%;width:62px;height:62px;background:#ffffff72;box-shadow:0 0 0 4px white,0 1px 8px #135c9d30;left:'+(e.clientX-31)+'px;top:'+(e.clientY-31)+'px'
      document.body.appendChild(tap)
      tap.animate([{opacity:1,transform:'scale(.28)'},{opacity:0,transform:'scale(1.55)'}],350).finished.then(()=>tap.remove())
    })
  })
  await page.goto(pathToFileURL(resolve(__dirname,'../dist/元气课堂.html')).href+'#game')
  const wait=n=>page.waitForTimeout(n)
  const click=key=>page.locator('[data-do="'+key+'"]').first().click()
  const answer=async(i,correct=true)=>{
    const q=page.locator('#side'+i+' .question')
    const [A,op,B]=(await q.innerText()).split(' ')
    const a=Number(A),b=Number(B)
    const right=({'＋':a+b,'−':a-b,'×':a*b,'÷':a/b})[op]
    const opts=page.locator('#side'+i+' .choice')
    const values=await opts.locator('span').allTextContents()
    const idx=values.findIndex(x=>(Number(x)===right)===correct)
    await opts.nth(idx).click()
  }
  await page.evaluate(()=>document.fonts.ready)
  await wait(1650)
  await click('start');await page.locator('#duel').waitFor();await wait(600)
  await answer(0);await wait(490);await answer(1);await wait(630)
  await answer(0);await wait(510);await answer(1,false);await wait(440)
  for(let i=0;i<4;i++){await answer(0);await wait(710)}
  await page.locator('.results').waitFor();await wait(1900)
  await click('home');await wait(480);await click('game-rocket');await wait(1050)
  await click('start');await click('skip');await wait(550)
  for(let i=0;i<4;i++){await answer(1);await wait(300);if(i<3)await answer(0);await wait(330)}
  await wait(380);await click('pause');await wait(380);await click('home');await wait(250)
  await click('game-pair');await wait(420);await click('banks');await wait(490);await click('bank-english')
  await wait(700);await click('start');await click('skip');await wait(620)
  const wordList=await page.evaluate(()=>window.AcademyBanks.make('english',40).map(q=>[q.q,q.a]))
  const dict=new Map(wordList)
  const prompts=page.locator('.tile.prompt span'),answers=page.locator('.tile.answer span')
  for(let i=0;i<6;i++){
    const p=prompts.first(),text=await p.innerText()
    const idx=(await answers.allTextContents()).indexOf(dict.get(text))
    await p.click();await wait(310);await answers.nth(idx).click();await wait(350)
  }
  await page.locator('.results').waitFor();await wait(2200)
  const snd=await page.evaluate(async()=>{
    const {rec,chunks}=window.recordSound
    return await new Promise(res=>{
      rec.onstop=()=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.readAsDataURL(new Blob(chunks))}
      rec.stop()
    })
  })
  writeFileSync(resolve(dir,'effects.webm'),Buffer.from(snd,'base64'))
  await ctx.close();await browser.close()
  const source=await video.path()
  const info=file=>Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',file]).toString().trim())
  const duration=info(source),soundfile=resolve(dir,'effects.webm')
  const end=+execFileSync('ffprobe',['-v','error','-select_streams','a:0','-show_entries','packet=pts_time','-of','csv=p=0',soundfile]).toString().trim().split('\n').at(-1)
  const offset=Math.max(0,duration-end-.08)
  console.log(dir,duration,offset)
  execFileSync('ffmpeg',['-y','-v','error','-i',source,'-itsoffset',String(offset),'-i',soundfile,'-ss','0.62','-map','0:v:0','-map','1:a:0','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','veryfast','-c:a','aac','-movflags','+faststart',resolve(__dirname,'../dist/元气课堂实机演示.mp4')])
})().catch(e=>{console.error(e);process.exit(1)})
