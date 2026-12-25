import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync as copy} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const text=f=>read(f,'utf8')
const site='site/dist'
for(const d of ['dist',site,site+'/assets'])mkdirSync(d,{recursive:true})
const src=text('src/index.html'),css=text('src/style.css')+'\n'+text('src/teacher.css')+'\n'+text('src/workbench.css')+'\n'+text('src/class-tools.css')+'\n'+['quest','quest-prep','quest-battle'].map(f=>text('src/'+f+'.css')).join('\n')
const files={candyMap:'webp',camp:'webp',forest:'webp',covers:'webp',stadium:'webp',space:'webp',players:'webp',cheers:'webp',rockets:'webp',sport:'woff2',tap:'mp3',hit:'mp3',win:'mp3'}
const inline={},online={}
for(const [id,ext] of Object.entries(files)){
 const mime={webp:'image/webp',woff2:'font/woff2',mp3:'audio/mpeg'}[ext]
 const path='art/'+(ext==='webp'?'web/':'')+id+'.'+ext
 const dest='assets/'+id+'.'+ext
 if(ext==='webp'||ext==='woff2'){online[id]=dest;copy(path,site+'/'+dest)}
 inline[id]='data:'+mime+';base64,'+read(path).toString('base64')
 if(ext==='mp3')online[id]=inline[id];
}
const fontData=inline.sport
delete inline.sport
const js=['vendor/transfer.min','transfer','banks','lessons','more-lessons','math-lab','activities','stage','poster','teacher','desk-tools','workbench','class-tools','quest-book','quest-scene','quest-prep','quest-battle','quest','app'].map(f=>text('src/'+f+'.js')).join('\n;\n')
const env={window:{}}
runInNewContext(text('src/lessons.js'),env)
runInNewContext(text('src/more-lessons.js'),env)
const lessons=env.window.Lessons
const licenses=text('art/OFL.txt')+'\n'+text('src/vendor/LICENSES.txt')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const defaultTitle='元气课堂 · 大屏互动游戏'
const desc='和全班一起挑战元气冒险，用答题拔河、火箭竞速和闪电配对给课堂热身。精选小学数学、语文、英语和科学互动练习，支持自编题库、教师判分和离线使用。'
const shell=src.replace('<title>元气课堂 · 动物运动会</title>','<title>'+defaultTitle+'</title>\n<meta name="class-pack" content="">\n<meta name="referrer" content="no-referrer">')
const bare=shell.replace('<style>','<style id="all-css">').replace('<script>/*JS*/','<script id="all-js">/*JS*/')+'\n<!--\n'+licenses.replaceAll('-->','-- >')+'\n-->\n'
const singleJS='const singleFileShell='+JSON.stringify(bare).replaceAll('<','\\u003c')+';\n'+js
if(/<\/script/i.test(singleJS))throw Error('Check inline JS escaping')
const single=bare.replace('/*MEDIA*/{}',()=>JSON.stringify(inline)).replace('/*STYLES*/',()=>css.replace('FONT_FILE',fontData)).replace('/*JS*/',()=>singleJS)
write('dist/元气课堂.html',single)
write(site+'/offline.html',single)
write(site+'/assets/app.js',js)
write(site+'/assets/all.css',css.replace('FONT_FILE','sport.woff2'))
write(site+'/LICENSES.txt',licenses)
const footer=text('src/footer.html')
copy('art/web/public-security.png',site+'/assets/public-security.png')
const web=shell.replace('<style>/*STYLES*/</style>','<link rel="stylesheet" href="assets/all.css">')
 .replace('/*MEDIA*/{}',()=>JSON.stringify(online)).replace('<script>/*JS*/</script>','<script src="assets/app.js"></script>')
const names={tug:'答题拔河',rocket:'火箭竞速',pair:'闪电配对'}
const indexLinks=lessons.map(l=>'<a href="'+l.id+'/">'+esc(l.title)+'</a>').join(' · ')
for(const l of [null,...lessons]){
 const folder=site+(l?'/'+l.id:'')
 mkdirSync(folder,{recursive:true})
 const title=l?l.title+' · '+l.grade+l.subject+'课堂游戏 · '+names[l.game]+' | 元气课堂':defaultTitle
 const description=l?l.desc+' '+l.tip:desc
 const extra='<meta name="description" content="'+esc(description)+'">\n<meta property="og:title" content="'+esc(title)+'">\n<meta property="og:description" content="'+esc(description)+'">\n<link rel="icon" href="assets/star.svg" type="image/svg+xml">\n<link rel="preload" href="assets/sport.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="assets/'+(l?.game==='rocket'?'space':'stadium')+'.webp" as="image">'
 const markup=web.replace('<head>','<head>'+(l?'\n<base href="../">':'')).replace(defaultTitle,()=>esc(title)).replace('</head>',()=>extra+'\n</head>')
  .replace('<body>','<body data-activity="'+(l?.id||'')+'">')
  .replace('<main id="screen"></main>',()=>'<main id="screen"><div class="welcome"><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p><noscript>请启用 JavaScript 开始游戏。</noscript><div>'+indexLinks+'</div></div>'+footer+'</main>')
 write(folder+'/index.html',markup)
}
const logo=text('src/app.js').match(/<svg viewBox="0 0 70 64".*?<\/svg>/)[0]
write(site+'/assets/star.svg',logo.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))
console.log('离线版', (Buffer.byteLength(single)/1048576).toFixed(2),'MiB · 网页',lessons.length+1,'个入口')

