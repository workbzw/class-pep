const {chromium}=require('playwright')
const {pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true})
 const p=await browser.newPage()
 p.setDefaultTimeout(3500)
 const click=key=>p.locator('[data-do="'+key+'"]').first().click()
 await p.goto(pathToFileURL(resolve(__dirname,'../dist/元气课堂.html')).href+'#game')
 await p.evaluate(()=>document.fonts.ready)
 for(const [width,height] of [[1024,768],[1280,800],[768,1024],[390,844],[844,390],[1440,900],[1920,1080],[1600,720],[667,375],[320,550]]){
   await p.setViewportSize({width,height})
   const shot=async k=>{
     await p.waitForTimeout(510)
     const issues=await p.evaluate(()=>[...document.querySelectorAll('.question,.choice,.tab,.opt,.tile,.hud,header,.round,.title-block,.options,.lobby-action,.sash span,.grade,.grading,.start,.score,.hint')].map(el=>{let r=el.getBoundingClientRect();return [el.className,el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth,Math.min(r.top,r.left,innerWidth-r.right,innerHeight-r.bottom)]}).filter(a=>a[1]>4||a[2]>4||a[3]<-2))
     if(issues.length)console.log(width,k,issues)
     if([1024,768,844,390].includes(width))await p.screenshot({path:'screens/'+width+'-'+k+'.png'})
   }
   await shot('home')
   await click('banks');await click('bank-science')
   await click('start');await click('skip');await shot('play');await click('pause');await click('home')
   await click('control');await click('how-host');await click('start');await click('skip');await click('reveal');await shot('host');await click('pause');await click('home')
   await click('control');await click('how-touch');await click('banks');await click('bank-math')
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
