/* Activities are a portable snapshot of a lesson, never a whole browser profile. */
const Activities=(()=>{
 'use strict';
 const lessons=window.Lessons, banks=window.AcademyBanks;
 const catalog=new Map(lessons.map(x=>[x.id,x]));
 const builtins=new Map(banks.sets.map(x=>[x.id,x]));
 // Stable IDs, independent of how the catalog is sorted or displayed.
 const codes=['math','poem','english','science','idiom','math-tug','math-times','math-share',
   'poem-pair','idiom-tug','word-race','animal-pair','food-tug','school-race','water-tug','animal-race','tool-pair',
   'count-dots','ten-steps','make-ten','whole-tens','picture-words','opposite-words','first-colours','five-senses',
   'quick-sums','missing-factor','read-clock','length-units','word-parts','measure-words','first-numbers','materials-lab',
   'three-digits','double-product','find-remainder','poem-authors','body-words','everyday-force',
   'order-ops','angle-math','similar-words','sound-lab','decimal-product','decimal-division','box-volume','idiom-meaning','calendar-words','food-web',
   'divide-fractions','percent-math','ratio-share','writing-tricks','past-tense','earth-moon'];
 const times=[60,90,120,0],modes=['tug','rocket','pair'];
 const storeKey='yuanqi-library-02';
 const lesson=x=>catalog.get(x.bank);
 const readText=x=>x.bank==='custom'?x.text:lesson(x)?.text;
 const title=x=>x.bank==='custom'?x.title:lesson(x)?.title||builtins.get(x.bank)?.name;
 function clean(x){
   if(!x || !modes.includes(x.game)||!['host','touch'].includes(x.control)||!times.includes(x.seconds))throw Error('活动设置不完整');
   const out={bank:x.bank,game:x.game,seconds:x.seconds,control:x.control};
   if(x.bank==='custom'){
     if(typeof x.title!=='string'||!x.title.trim()||x.title.length>32||/[\u0000-\u001f]/.test(x.title)||
        typeof x.text!=='string'||x.text.length>50000||banks.validate(x.text).errors.length)throw Error('题库不完整');
     out.title=x.title.trim();out.text=x.text;
   }else if(!catalog.has(x.bank)&&!builtins.has(x.bank))throw Error('找不到这份活动');
   return out;
 }
 const fromLesson=entry=>clean({...entry,bank:entry.id});
 function codeFor(x){
   x=clean(x);
   const bank=codes.indexOf(x.bank);
   if(bank<0)return '';
   const body=String(10+bank)+(2*modes.indexOf(x.game)+Number(x.control==='host'))+times.indexOf(x.seconds);
   return body+checkDigit(body);
 }
 function checkDigit(body){return [...body].reduce((s,d,i)=>s+(+d)*(i%2?3:1),0)%10}
 function byCode(code){
   if(!/^\d{5}$/.test(code)||+code[4]!==checkDigit(code.slice(0,4)))throw Error('请核对 5 位活动码');
   return clean({bank:codes[+code.slice(0,2)-10],game:modes[Math.floor(+code[2]/2)],control:+code[2]%2?'host':'touch',seconds:times[+code[3]]});
 }
 function encode(x){return codeFor(x)||'x'+Transfer.pack(clean(x))}
 function decode(token){
   if(token[0]==='x'&&/^x[A-Za-z0-9_-]{1,450000}$/.test(token))return clean(Transfer.unpack(token.slice(1)));
   return byCode(token);
 }
 function incoming(){
   const tag=document.querySelector('meta[name="class-pack"]')?.content;
   const id=document.body.dataset.activity;
   if(location.hash.startsWith('#q='))return decode(location.hash.slice(3));
   if(tag)return decode(tag);
   if(id)return fromLesson(catalog.get(id));
   return null;
 }
 function urlFor(x){
   x=clean(x);
   if(!/^https?:$/.test(location.protocol))return '';
   const root=new URL('./',document.baseURI);
   const l=lesson(x);
   if(l && codeFor(x)===codeFor(fromLesson(l)))return new URL(l.id+'/',root).href;
   const full=root.href+'#q='+encode(x);
   return full.length<=1850?full:'';
 }
 function saved(){
   try{
     const records=JSON.parse(localStorage.getItem(storeKey));
     if(Array.isArray(records))return records.slice(0,100).flatMap(x=>{try{return [clean(x)]}catch{return []}});
   }catch{}
   return [];
 }
 const same=(a,b)=>JSON.stringify(clean(a))===JSON.stringify(clean(b));
 function toggle(x){
   const records=saved(),i=records.findIndex(a=>same(a,x));
   if(i!==-1)records.splice(i,1);
   else if(records.length>=100)throw Error('已收好 100 份活动，请先移除不常用的活动');
   else records.unshift(clean(x));
   try{localStorage.setItem(storeKey,JSON.stringify(records))}
   catch{throw Error('设备存储不可用，请下载离线课件保留活动')}
   return i===-1;
 }
 function download(data,file,type){
   const a=document.createElement('a');
   const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
   a.href=url;a.download=file.replace(/[\\/:*?"<>|]/g,'-');document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),45000);
 }
 async function offline(x){
   let text;
   if(typeof singleFileShell==='string'){
     // Only take the original program and assets, never serialize a live screen or teacher inputs.
     text=singleFileShell.replace('/*STYLES*/',()=>document.querySelector('#all-css').textContent)
       .replace('/*MEDIA*/{}',()=>JSON.stringify(media))
       .replace('/*JS*/',()=>document.querySelector('#all-js').textContent);
   }else{
     const response=await fetch(new URL('offline.html',document.baseURI));
     if(!response.ok)throw Error('下载失败，请检查网络后再试');
     text=await response.text();
   }
   const marker='<meta name="class-pack" content="">',token=encode(x);
   if(!text.includes(marker)||!/^[A-Za-z0-9_-]+$/.test(token))throw Error('课件未能生成，请刷新重试');
   download(text.replace(marker,'<meta name="class-pack" content="'+token+'">'),'元气课堂-'+title(x)+'.html','text/html;charset=utf-8');
 }
 return {lessons,catalog,builtins,lesson,title,readText,clean,fromLesson,codeFor,byCode,encode,decode,incoming,urlFor,saved,same,toggle,download,offline};
})();

