(() => {
  'use strict';

  const options = names => Object.entries(names).map(([id,name]) => ({id,name}));
  const add = options({mix:'加减混合',add:'只练加法',sub:'只练减法'});
  const column = [...add,...options({carry:'进位加法',borrow:'退位减法',plain:'不进位不退位'})];
  const multiply = options({mix:'乘除混合',mul:'只练乘法',div:'只练除法'});
  const topics = [
    {id:'ten',name:'10 以内加减',grades:[1],desc:'从加减 1、2、3 到在算式里填空。',options:add},
    {id:'twenty',name:'20 以内加减',grades:[1,2],desc:'练习凑十和破十，可单练进位或退位。',options:column},
    {id:'hundred',name:'100 以内加减',grades:[1,2],desc:'一年级加减一位数，二年级逐步过渡到两位数。',options:column},
    {id:'table',name:'乘法口诀与表内除法',grades:[2,3],desc:'用乘法口诀求积、求商或找出缺少的数。',options:multiply},
    {id:'thousand',name:'千以内加减',grades:[3,4],desc:'练习三位数的加减与数位间的进退位。',options:column},
    {id:'multi',name:'多位数乘除',grades:[3,4],desc:'练习笔算乘法和没有余数的除法。',options:multiply},
    {id:'decimal',name:'小数加减',grades:[3,4,5,6],desc:'对齐小数点，三年级只用一位小数。',options:add},
    {id:'decimalMulti',name:'小数乘除',grades:[5,6],desc:'从小数乘除整数到小数乘除小数，结果都能算尽。',options:multiply},
    {id:'fraction',name:'分数加减',grades:[5,6],desc:'练习通分、计算和约分，答案用最简分数表示。',options:options({same:'同分母',different:'异分母',mix:'混合练习'})},
    {id:'fractionMulti',name:'分数乘除',grades:[6],desc:'分子分母分别相乘，除法用乘倒数来算。',options:multiply},
    {id:'percent',name:'百分数',grades:[6],desc:'分清部分量、总量和百分率之间的关系。',options:options({part:'求部分量',rate:'求百分率',base:'求总量'})},
    {id:'ratio',name:'比与比例',grades:[6],desc:'化简整数比，或根据相等的比求未知项。',options:options({simple:'化简比',term:'按比例填数'})}
  ];

  function shuffle(list) {
    for (let i=list.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  function range(low,high) {
    const all=Array.from({length:high-low+1},(_,i)=>low+i);
    // Limit the product of large operand ranges without narrowing their span.
    return all.length>120 ? shuffle(all).slice(0,120) : all;
  }
  function pairs(xs,ys,keep=()=>true) {
    const rows=[];
    for(const x of xs) for(const y of ys) if(keep(x,y)) rows.push([x,y]);
    return rows;
  }
  function gcd(a,b) {
    while(b) [a,b]=[b,a%b];
    return a;
  }
  function simplest(n,d,ratio=false) {
    const g=gcd(n,d);
    return !ratio&&d===g ? String(n/g) : (n/g)+(ratio?'∶':'/')+(d/g);
  }
  // Scaled integers only, including products with up to three decimal places.
  function decimal(n,places) {
    if(!places) return String(n);
    const s=String(n).padStart(places+1,'0');
    return (s.slice(0,-places)+'.'+s.slice(-places)).replace(/0+$/,'').replace(/\.$/,'');
  }
  function row(q,n,format,explain,step=10,max=Infinity) {
    const offsets=[1,2,3,step].flatMap(i=>[i,-i]);
    const near=[...new Set(offsets)].map(k=>n+k).filter(v=>v>0&&v<=max);
    const wrong=shuffle(near).slice(0,3).map(format);
    return [q,format(n),...wrong,explain];
  }

  // A fact is built from two positive addends or factors. Reverse the relation to
  // produce subtraction or division, so negative results and remainders cannot occur.
  function integerPairs(id,grade,level,option,op) {
    if(id==='table') {
      if(level===0) return pairs(range(2,7),range(2,5));
      return pairs(range(2,9),range(2,9),(x,y)=>level===1||Math.max(x,y)>=7);
    }
    if(id==='multi') {
      if(grade===3) {
        if(op==='div') return pairs(range(11,level===0?24:99),range(2,level===0?5:9),
          (x,y)=>level===0||x*y>=100);
        return pairs(range(11,level===2?999:99),range(2,level===0?5:9),
          (x,y)=>level===0?x%10*y<10:level===1?x%10*y>=10:x>=100);
      }
      if(op==='div') return pairs(range(2,99),range(11,level===0?20:99),
        (x,y)=>x*y<=999 && (level===0?x<=9:level===1?x>=10:x>=10&&y>=21));
      return pairs(range(level===0?11:101,level===0?99:999),range(11,level===0?19:99),
        (x,y)=>level!==2||y>=21);
    }

    const cap={ten:10,twenty:20,hundred:100,thousand:1000}[id];
    const small=cap<=20;
    const focus=option==='carry'||option==='borrow';
    const left=small?range(1,cap-1):cap===100?range(10,grade===1&&level===0?40:99):range(100,899);
    let right;
    if(small) right=range(1,level===0&&!focus?3:9);
    else if(cap===100) right=grade===1||level===0?range(1,9):range(11,88);
    else right=level===0?range(11,99):range(101,899);
    return pairs(left,right,(x,y)=>{
      if(x+y>cap || (cap===20 && x+y<=10)) return false;
      const crossed=x%10+y%10>=10 || x%100+y%100>=100 || x+y===1000;
      if(option==='plain' && crossed) return false;
      if(focus && !crossed) return false;
      if(cap===20 && focus && level===0 && Math.max(x,y)<8) return false;
      return true;
    });
  }

  function operations(id,opt) {
    const plus=['ten','twenty','hundred','thousand','decimal','fraction'].includes(id);
    if(opt==='add'||opt==='carry') return ['add'];
    if(opt==='sub'||opt==='borrow') return ['sub'];
    if(opt==='mul'||opt==='div') return [opt];
    return plus?['add','sub']:['mul','div'];
  }
  const signs={add:'＋',sub:'−',mul:'×',div:'÷'};
  const inverse={add:'−',sub:'＋',mul:'÷',div:'×'};
  const scaled=(n,p)=>({n,label:decimal(n,p),format:v=>decimal(v,p)});
  function fractional(n,d) {
    return {n,label:simplest(n,d),format:v=>simplest(v,d)};
  }
  function equation(op,values,slot,explanation,step,max) {
    const {n,format}=values[slot];
    const labels=values.map(v=>v.label);
    const [a,b,c]=labels;
    if(slot===0) explanation='倒推，'+c+' '+inverse[op]+' '+b+' = '+a+'。';
    if(slot===1) {
      const expr=op==='sub'||op==='div'?[a,signs[op],c]:[c,inverse[op],a];
      explanation='倒推，'+expr.join(' ')+' = '+b+'。';
    }
    labels[slot]=slot===2?'?':'□';
    const q=labels[0]+' '+signs[op]+' '+labels[1]+' = '+labels[2];
    return row(q,n,format,explanation,step,max);
  }
  function basicFact(id,op,x,y,px,py,slot) {
    const times=op==='mul'||op==='div';
    const a=scaled(x,px), b=scaled(y,py);
    const c=times?scaled(x*y,px+py):scaled(x+y,px);
    const values=op==='add'||op==='mul'?[a,b,c]:[c,b,a];
    let explain='验算，'+values[2].label+' '+inverse[op]+' '+b.label+' = '+values[0].label+'。';
    if(id==='twenty' && x<10) {
      explain=op==='add'
        ? '把 '+y+' 拆成 '+(10-x)+' 和 '+(x+y-10)+'，先把 '+x+' 凑成 10，再加 '+(x+y-10)+'。'
        : '先算 10 − '+y+' = '+(10-y)+'，再加 '+(x+y-10)+'，得到 '+x+'。';
    }
    if(id==='decimal') explain='先对齐小数点，再按相同数位计算。'+explain;
    if(id==='decimalMulti' && op==='mul')
      explain='先算 '+x+' × '+y+' = '+x*y+'，再从右向左数 '+(px+py)+' 位点上小数点。';
    if(id==='table' && op==='mul') explain=x+' 个 '+y+' 相加，得到 '+x*y+'。';
    let max={ten:10,twenty:20,hundred:100,thousand:1000}[id];
    if(id==='table') max=values[slot]===c?81:9;
    return equation(op,values,slot,explain,times?y:10,max);
  }
  function numericLane(id,grade,level,opt,op) {
    let px=0,py=0,deck;
    if(id==='decimal'||id==='decimalMulti') {
      const times=id==='decimalMulti';
      px=times?(level===2?2:1):(grade===3||level===0?1:2);
      py=times?(level===0?0:1):px;
      const high=grade===3?(level===0?29:49):level===0?99:999;
      deck=pairs(range(11,high),range(py?11:2,py?Math.min(99,high):9),
        (x,y)=>x%10!==0 && (!py||y%10!==0));
    } else deck=integerPairs(id,grade,level,opt,op);
    return lane(deck,([x,y],slot)=>basicFact(id,op,x,y,px,py,slot));
  }

  function fractionLane(id,level,opt,op) {
    const fractions=[];
    const times=id==='fractionMulti';
    const maxDen=times?[6,9,12][level]:[9,12,16][level];
    for(let d=2;d<=maxDen;d++) for(let n=1;n<d;n++)
      if(gcd(n,d)===1) fractions.push([n,d]);
    const deck=pairs(fractions,fractions,([a,b],[c,d])=>{
      if(level===2 && Math.max(b,d)<8) return false;
      if(times) return op==='mul'||a!==c||b!==d;
      if(opt==='same'&&b!==d || opt==='different'&&b===d) return false;
      return op==='add'?a*d+b*c < b*d:a*d > b*c;
    });
    return lane(deck,([[a,b],[c,d]],slot)=>{
      const x=fractional(a,b),y=fractional(c,d);
      let z,explain;
      if(times) {
        const [top,bottom]=op==='mul'?[c,d]:[d,c];
        z=fractional(a*top,b*bottom);
        explain=(op==='div'?'乘倒数，':'分子、分母分别相乘，')+x.label+' × '+top+'/'+bottom+' = '+z.label+'。';
      } else {
        const denominator=b*d/gcd(b,d);
        const p=a*(denominator/b),q=c*(denominator/d);
        z=fractional(op==='add'?p+q:p-q,denominator);
        explain=(b===d?'分母不变，':'先通分，')+p+'/'+denominator+' '+signs[op]+' '+q+'/'+denominator+' = '+z.label+'。';
      }
      return equation(op,[x,y,z],slot,explain,2);
    });
  }
  function percentLane(level,opt) {
    const rates=[[5,10,20,25,50,75],[15,30,35,45,55,65,70,85],[12,16,24,28,36,44,52,68,76,88]][level];
    const deck=pairs(rates,range(1,[8,18,31][level]));
    return lane(deck,([rate,k])=>{
      const total=k*(level===2?25:20),part=total*rate/100;
      if(opt==='part') return row(total+' 的 '+rate+'% 是？',part,String,
        total+' × '+rate+' ÷ 100 = '+part+'。');
      if(opt==='rate') return row(part+' 是 '+total+' 的百分之几？',rate,n=>n+'%',
        '用部分量除以总量，'+part+' ÷ '+total+' = '+rate+'%。',5,100);
      return row('一个数的 '+rate+'% 是 '+part+'，这个数是？',total,String,
        '用部分量除以百分率，'+part+' ÷ '+rate+'% = '+total+'。',20);
    });
  }
  function ratioLane(level,opt) {
    const values=range(level===2?4:1,[7,12,19][level]);
    const ratios=pairs(values,values,(a,b)=>a!==b&&gcd(a,b)===1);
    const deck=pairs(ratios,range([2,4,8][level],[5,9,19][level]));
    return lane(deck,([[a,b],factor],slot)=>{
      const x=a*factor,y=b*factor;
      if(opt==='simple') return row('化简比 '+x+'∶'+y,a,v=>simplest(v,b,true),
        '前项和后项都除以 '+factor+'，得到 '+a+'∶'+b+'。',4);
      const scale=[1,2,3][level];
      const left=a*scale+'∶'+b*scale;
      const known=slot===1?x+'∶□':'□∶'+y;
      const explain='左边化简为 '+a+'∶'+b+'，前后项同时乘 '+factor+'，得到 '+x+'∶'+y+'。';
      return row(left+' = '+known,slot===1?y:x,String,explain,factor);
    });
  }

  // Draw without replacement. Prefer six distinct solutions so the same deck
  // can be used in the matching game, even when several sums have one result.
  function lane(deck,make) {
    shuffle(deck);
    return (slot,answers)=>{
      for(let i=deck.length-1;i>=0;i--) {
        const candidate=make(deck[i],slot);
        if(i===0 || answers.size>=6 || !answers.has(candidate[1])) {
          deck[i]=deck[deck.length-1];
          deck.pop();
          return candidate;
        }
      }
      throw Error('当前条件下的题目不足，请减少题量或切换练习范围。');
    };
  }
  function generate(config={}) {
    const {grade,topic:id,option,level,count}=config;
    const topic=topics.find(item=>item.id===id);
    if(!topic||!topic.grades.includes(grade)) throw Error('请选择适合这个年级的知识点。');
    const opt=option==null||option===''?topic.options[0].id:option;
    if(!topic.options.some(item=>item.id===opt)) throw Error('请重新选择练习范围。');
    const rank=['基础','标准','挑战'].indexOf(level);
    if(rank<0) throw Error('请选择基础、标准或挑战。');
    if(![6,12,20].includes(count)) throw Error('请选择 6、12 或 20 题。');

    let lanes;
    if(id==='percent') lanes=[percentLane(rank,opt)];
    else if(id==='ratio') lanes=[ratioLane(rank,opt)];
    else if(id==='fraction'&&opt==='mix') {
      lanes=['same','different'].flatMap(kind=>['add','sub'].map(op=>fractionLane(id,rank,kind,op)));
    } else lanes=operations(id,opt).map(op=>id==='fraction'||id==='fractionMulti'
      ?fractionLane(id,rank,opt,op):numericLane(id,grade,rank,opt,op));

    const rows=[],answers=new Set();
    for(let i=0;i<count;i++) {
      if(i%lanes.length===0) shuffle(lanes);
      // A third grader can reverse a product by dividing by its one-digit factor.
      const slot=rank<2?2:id==='multi'&&grade===3?0:i%2;
      const item=lanes[i%lanes.length](slot,answers);
      answers.add(item[1]);
      rows.push(item.join('|'));
    }
    return rows.join('\n');
  }
  window.MathLab={topics,generate};
})();
