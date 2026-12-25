/* A chapter is shared by the whole class. Only settled battles change progress. */
const QuestBook = (() => {
  'use strict';
  const grades = ['','一','二','三','四','五','六'];
  const names = ['薄荷团子','蘑菇捣蛋鬼','泡泡蝠','布丁大王'];
  const stages = [
    ['薄荷小径',0,600,19,66,'元气号迫降了！帮团子吹散迷雾，找回散落的碎片。','团子抖抖叶子，把闪亮的碎片送给船员。'],
    ['奶油花圃',1,750,28,63,'蘑菇把花苞当成了帽子，快帮它认出自己的家。','花朵又开了，一块水晶碎片藏在花心里。'],
    ['彩虹木桥',2,900,37,56,'泡泡蝠听不见水声了，合力打破桥上的泡泡。','彩虹桥通了！泡泡蝠从水里捞出水晶碎片。'],
    ['棉花糖坡',0,1000,48,58,'团子陷进了黏黏的糖霜，一起把它拉出来。','团子滚下山坡，露出了一块碎片。'],
    ['星糖草地',1,1150,57,45,'蘑菇在迷雾里打转，用星光为大家指路。','蘑菇排成了路标，水晶碎片在闪光。'],
    ['泡泡山谷',2,1300,72,45,'山谷里回声太响了，帮泡泡蝠找回自己的歌声。','泡泡蝠唱起了歌，一块碎片落在掌心。'],
    ['布丁城堡',3,1800,83,33,'布丁大王被浓雾困住了，留意它的第二形态！','浓雾散开，布丁大王送来了一位小伙伴。']
  ].map(([title,enemy,hp,x,y,desc,ending],i)=>({
    title,enemy,hp,x,y,desc,ending,id:i+1,name:names[enemy],
    type:i===6?'首领':i%2?'支线':'主线'
  }));
  const pets = [
    {id:'bud',name:'叶芽团子',kind:6,unlock:1,hint:'开场获得 1 格能量'},
    {id:'drop',name:'布丁宝宝',kind:7,unlock:7,hint:'首次答错也能获得 1 格能量'}
  ];
  const camps = ['星光帐篷','树屋小院','天空学校'];
  const camp = t=>t.cleared.length===7?2:t.cleared.length>=3?1:0;
  const next = t=>stages.find(s=>!t.cleared.includes(s.id)) || stages[6];
  const key='classpep-adventure-1';
  const create=(grade,name=grades[grade]+'年级一班')=>({
    name,grade,cleared:[],stars:Array(7).fill(0),pet:'',answered:0,correct:0,rounds:0,wrong:[]
  });
  const validNumber=(n,max=1e9)=>Number.isInteger(n)&&n>=0&&n<=max;
  const field=(s,n)=>typeof s==='string'&&s.length<=n&&s.trim()!=='';
  function question({q,a,opts,why}){
    if(!field(q,100)||!Array.isArray(opts)||opts.length!==4||!opts.includes(a)||
      new Set(opts).size!==4||!opts.every(x=>field(x,60))||
      (why!=null&&(typeof why!=='string'||why.length>256)))throw Error('题目格式不正确');
    return {q,a,opts:opts.slice(),why:why||''};
  }
  function validate({name,grade,pet,answered,correct,rounds,stars,wrong}){
    if(!field(name,20)||!validNumber(grade,6)||!grade||!validNumber(answered)||
      !validNumber(correct,answered)||!validNumber(rounds)||!Array.isArray(stars)||
      stars.length!==7||!stars.every(n=>validNumber(n,3))||!Array.isArray(wrong)||wrong.length>20)
      throw Error('班级数据不完整');
    const cleared=stages.filter(s=>stars[s.id-1]).map(s=>s.id);
    if(pet!==''&&!pets.some(p=>p.id===pet&&cleared.includes(p.unlock)))throw Error('伙伴信息不完整');
    return {name:name.trim(),grade,cleared,stars,pet,answered,correct,rounds,wrong:wrong.map(question)};
  }
  function settle(t,stage,result){
    const {correct,answered,wrong,won}=result;
    const first=won&&!t.cleared.includes(stage.id);
    const level=camp(t);
    t.correct+=correct;t.answered+=answered;t.rounds++;
    for(const entry of wrong){
      const item=question(entry);
      t.wrong=t.wrong.filter(x=>x.q!==item.q||x.a!==item.a);
      t.wrong.unshift(item);
    }
    t.wrong.length=Math.min(t.wrong.length,20);
    const stars=won?(correct===answered?3:correct>=answered*.75?2:1):0;
    t.stars[stage.id-1]=Math.max(stars,t.stars[stage.id-1]);
    if(first)t.cleared.push(stage.id);
    const pet=first&&pets.find(p=>p.unlock===stage.id);
    if(pet&&!t.pet)t.pet=pet.id;
    return {first,stars,pet,upgrade:camp(t)>level,complete:first&&t.cleared.length===7};
  }
  function restore(text){
    const x=JSON.parse(text);
    if(x.format!=='classpep-adventure'||x.version!==1)throw Error('未知存档');
    return validate(x.team);
  }
  const backup=team=>JSON.stringify({format:'classpep-adventure',version:1,team},null,2);
  function open(grade){
    let teams=[create(grade)],index=0,original=null,blocked=false;
    try{
      original=localStorage.getItem(key);
      if(original!==null){
        const record=JSON.parse(original);
        if(!Array.isArray(record.teams)||!validNumber(record.index,record.teams.length-1))throw Error('存档异常');
        teams=record.teams.map(validate);
        index=record.index;
      }
    }catch{blocked=true}
    function save(){
      if(blocked)return false;
      try{
        // Avoid silently overwriting a newer save in another tab.
        if(localStorage.getItem(key)!==original){blocked=true;return false}
        const text=JSON.stringify({teams,index});
        localStorage.setItem(key,text);
        original=text;
        return true;
      }catch{return false}
    }
    return {teams,get team(){return teams[index]},select(i){index=i},save};
  }
  return {grades,stages,pets,camps,camp,next,create,open,settle,restore,backup};
})();
