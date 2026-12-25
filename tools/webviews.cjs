const {chromium}=require('playwright')
const {resolve}=require('node:path')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN}),p=await b.newPage()
 try{
 p.setDefaultTimeout(4000)
 p.on('pageerror',e=>console.log('Error:',e.message))
 await p.route('https://classroom.test/**',r=>r.fulfill({path:resolve(__dirname,'../site/dist',(new URL(r.request().url()).pathname.slice(1)||'index.html'))}))
 await p.goto('https://classroom.test/#game')
 await p.evaluate(()=>document.fonts.ready)
 const act=id=>p.locator('[data-do="'+id+'"]').first().click()
 async function shot(key){await p.waitForTimeout(450);await p.screenshot({path:resolve(__dirname,'../screens/new-'+key+'.jpg'),quality:83})}
 for(const [width,height] of [[1366,768],[390,844],[768,1024],[844,390],[320,568],[1024,768]]){
   await p.setViewportSize({width,height})
   await shot(width+'home')
   await act('gallery');await shot(width+'gallery')
   await act('detail-0');await shot(width+'detail')
   await act('shareDetail');await shot(width+'share')
   await act('close')
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
