// All positions use CSS pixels. The rope, ribbon, runners and dust have separate motion.
const Stage = (() => {
  const cv=document.querySelector('#scene'), fg=document.querySelector('#fx');
  const c=cv.getContext('2d'),f=fg.getContext('2d');
  if(!c.roundRect)c.roundRect=function(x,y,width,height){this.rect(x,y,width,height)};
  const art={}, motion=matchMedia('(prefers-reduced-motion: reduce)');
  let quiet=false;
  function calm(on){
    if(on===undefined)return quiet;
    quiet=!!on;
    document.documentElement.classList.toggle('yq-calm',quiet);
    if(quiet)balls=[];
    try{localStorage.setItem('yq-calm',quiet?'1':'0')}catch{}
  }
  const reduce={get matches(){return quiet||motion.matches}};
  for(const k of ['players','rockets','cheers']){
    art[k]=new Image(); art[k].src=media[k];
  }
  let w,h,u, last=0, t=0, mode='tug', page='home', paused=false, goal=5;
  let progress=[0,0],velocity=[0,0],target=[0,0],kick=[0,0],balls=[],entry=0, anchors=[], winner=null;
  try{if(localStorage.getItem('yq-calm')==='1')calm(true)}catch{}
  const random=(a,b)=>a+(b-a)*Math.random();
  const colors=['#FF5748','#FFD323','#38D7FF','#FFFAE2','#87EE57','#FD84CF'];
  const motes=Array.from({length:34},(_,i)=>({x:Math.random(),y:Math.random(),size:random(.38,1),t:random(0,7),color:colors[i%6]}));
  function resize(){
    const d=Math.min(devicePixelRatio||1,2,2800/innerWidth);
    w=innerWidth;h=innerHeight;u=Math.min(w/1600,h/850);
    for(const b of [cv,fg]){
      b.width=Math.round(w*d);b.height=Math.round(h*d);
      b.getContext('2d').setTransform(d,0,0,d,0,0);
    }
  }
  resize();addEventListener('resize',resize);
  function setup(nextMode,nextPage,amount=5,win=null){
    mode=nextMode;page=nextPage;goal=amount;winner=win;paused=false;
    progress=[0,0];velocity=[0,0];target=[0,0];kick=[0,0];balls=[];entry=t;
    const env=mode==='rocket'?'space':'stadium', bg=document.querySelector('#sky');
    if(env!==bg.dataset.env){bg.style.backgroundImage='url("'+media[env]+'")';bg.dataset.env=env}
    document.querySelector('#app').className=(mode==='rocket'?'cosmos ':'')+nextPage;
  }
  function star(ctx,x,y,r,a,n=5,fill='#fff',inner=.48){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=fill;ctx.beginPath();
    for(let i=0;i<n*2;i++){
      const p=i*Math.PI/n,rr=i%2===0?r:r*inner;
      ctx.lineTo(Math.sin(p)*rr,-Math.cos(p)*rr);
    }
    ctx.closePath();ctx.fill();ctx.restore();
  }
  function burst(x,y,n=22,team=-1,type='party'){
    if(reduce.matches)return;
    for(let i=0;i<n;i++){
      const angle=random(-Math.PI,0),speed=random(170,740)*u,party=type==='party',dust=type==='dust';
      balls.push({x,y,dx:Math.cos(angle)*speed*(dust?.42:1),dy:Math.sin(angle)*speed*(dust?.29:1)-(party?150:5)*u,
        s:random(6,15)*u,col:team===-1?colors[i%6]:[team?'#58BFFF':'#FF6A54','#FFE440','#fff'][i%3],
        p:0,life:party?random(.76,1.53):dust?random(.23,.53):random(.37,.72),rot:random(0,6),spin:random(-10,10),type});
    }
  }
  function score(points,i=-1){
    target=[...points];
    if(i>=0&&anchors[i]){
      kick[i]=1;
      const {x,y}=anchors[i];
      burst(x, y-45*u,13,i,'star');
      if(mode==='tug')burst(x,y+4*u,14,i,'dust');
    }
  }
  function particles(dt){
    f.clearRect(0,0,w,h);
    balls=balls.filter(b=>{
      b.p+=dt; if(b.p>=b.life)return false;
      b.x+=b.dx*dt;b.y+=b.dy*dt;b.rot+=b.spin*dt;
      b.dy+=dt*(b.type==='dust'?170:1180)*u;
      const r=b.p/b.life;
      f.save();f.translate(b.x,b.y);f.rotate(b.rot);
      f.globalAlpha=Math.min(1,(1-r)*2.9);
      if(b.type==='party'){
        f.fillStyle=b.col;f.fillRect(-b.s*.42,-b.s*.65,b.s*.85,b.s*1.3*Math.sin(9*r+b.spin));
      }else if(b.type==='dust'){
        f.fillStyle='rgba(255,247,193,.8)'; f.beginPath();f.arc(0,0,b.s*(.45+r),0,7);f.fill();
      }else star(f,0,0,b.s*(1-r*.34),0,5,b.col);
      f.restore();return true;
    });
  }
  function specks(isHome){
    if(!isHome && mode!=='rocket')return;
    for(let i=0;i<motes.length;i++){
      const b=motes[i],cosmos=mode==='rocket';
      let x=(b.x+Math.sin(t*.67+b.t)*.035)*w,y=(b.y+t*.045*b.size)%1*h;
      if(cosmos){x=((b.x+10-t*.074*b.size)%1+1)%1*w;y=b.y*h;}
      if(x>w*.24&&x<w*.76&&isHome&&y<h*.38)continue;
      c.save();c.globalAlpha=.68+.29*Math.cos(b.t+t*1.71);
      if(cosmos||i%3===0)star(c,x,y,b.size*u*(cosmos?9:14),0,4,'#fff',.25);
      else{c.translate(x,y);c.rotate(t*1.4+b.t);c.fillStyle=b.color;c.fillRect(-4*u,-8*u,9*u,17*u*b.size*Math.sin(t+b.t));}
      c.restore();
    }
  }
  function shadow(x,y,s){
    c.fillStyle='rgba(49,95,23,.23)';c.beginPath();c.ellipse(x,y,s,s*.115,0,0,Math.PI*2);c.fill();
  }
  function sprite(name,x,y,W,H,src){
    const img=art[name];if(img.complete&&img.naturalWidth)c.drawImage(img,...src,x,y,W,H);
  }
  // Real-time drape between the two grips, with the midpoint following the net pull.
  function tug(isHome){
    const portrait=w/h<=1;
    const size=Math.min((isHome?.448:.321)*h,w*(isHome?.365:.245));
    const sy=size/765, y=h*(isHome?(portrait?.685:.747):portrait?.426:.516);
    const diff=progress[1]-progress[0], offset=w*(isHome?.014*Math.sin(2.4*t):.116*diff/goal);
    const gap=Math.max(.22*w,size*.52);
    const center=w*.5+offset, left=center-gap, right=center+gap;
    const bob=isHome?Math.sin(t*2.4)*2.7*sy:0;
    const ropeY=y-285*sy+bob, span=416*sy;
    const ribbonX=center, tension=2.7*sy*(1+Math.cos(3*t))+(kick[0]+kick[1])*5*u;
    for(let i=0;i<2;i++){
      const x=i?right:left;
      shadow(x,y+2*sy,330*sy);
      anchors[i]={x,y};
    }
    const from=left+span-14*sy,to=right-span+14*sy;
    const textureWidth=111*sy;
    if(textureWidth>0){
      for(let x=from;x<to;x+=textureWidth){
        const piece=Math.min(textureWidth+.6,to-x);
        const step=Math.min(1,(x-from+piece/2)/(to-from));
        const sag=Math.sin(step*Math.PI)*tension;
        sprite('players',x,ropeY-22*sy+sag,piece,45*sy,[725,557,piece/sy,45]);
      }
    }
    for(let i=0;i<2;i++){
      const x=i?right:left;
      const handX=x+(i?-1:1)*span;
      c.save();c.translate(handX,ropeY);
      const tilt=(i?1:-1)*(Math.sin(2.4*t)*.009+kick[i]*.051);
      c.rotate(tilt);
      sprite('players',i?0:-836*sy,-579*sy,836*sy,941*sy,[i*836,0,836,941]);
      c.restore();
    }
    c.save();c.translate(ribbonX,ropeY+tension);c.scale(sy,sy);
    c.rotate(Math.sin(3*t)*.05+Math.max(-.28,Math.min(.28,(velocity[1]-velocity[0])*.05)));
    c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#922023';c.fillStyle='#e62938';
    c.beginPath();c.moveTo(-19,0);c.quadraticCurveTo(-19,54,-46,113);
    c.lineTo(-9,91);c.lineTo(11,129);c.quadraticCurveTo(33,75,18,0);c.closePath();c.fill();c.stroke();
    c.beginPath();c.moveTo(10,13);c.quadraticCurveTo(39,42,72,72);c.lineTo(43,69);c.lineTo(41,103);c.lineTo(1,33);c.closePath();c.fillStyle='#ff4d40';c.fill();c.stroke();
    c.fillStyle='#ff4e46';c.beginPath();c.roundRect(-28,-31,56,62,12);c.fill();c.stroke();
    star(c,0,0,22,.1,5,'#fff575');c.restore();
    if(!isHome){
      const yy=y+17*u, wd=w*.116, step=wd/goal;
      c.fillStyle='#193d5d99';c.beginPath();c.roundRect(w/2-wd-13*u,yy-11*u,2*wd+26*u,22*u,12*u);c.fill();
      for(let i=-goal;i<=goal;i++){
        const x=w/2+i*step;
        c.fillStyle=i===-goal?'#ff4a3c':i===goal?'#3292ff':'#fff';
        c.beginPath();c.arc(x,yy,i===0?6*u:Math.abs(i)===goal?9*u:3.6*u,0,7);c.fill();
      }
      c.fillStyle='#ffdd36';c.strokeStyle='#693920';c.lineWidth=2*u;
      c.beginPath();c.arc(center,yy,8*u,0,7);c.fill();c.stroke();
    }
  }
  function rockets(isHome){
    const portrait=w/h<=1;
    const H=Math.min(h*(isHome?.409:.18),w*(isHome?.38:.174)),W=H*812/756;
    if(!isHome){
      for(let j=0;j<2;j++){
        const y=h*(portrait?.224:.254)+j*h*(portrait?.127:.169);
        c.save();c.fillStyle='#e5f9ff1c';c.beginPath();c.roundRect(.04*w,y-.058*h,w*.92,h*.116,100);c.fill();
        c.strokeStyle='#fff6';c.lineWidth=u*3;c.setLineDash([12*u,18*u]);c.beginPath();c.moveTo(.06*w,y);c.lineTo(.92*w,y);c.stroke();c.restore();
        for(let k=0;k<8;k++)for(let l=0;l<2;l++){
          c.fillStyle=(k+l)%2?'#ffffffec':'#0b1455';
          c.fillRect(w*.903+l*h*.0145,y+h*.0145*(k-4),h*.0145+.4,h*.0145+.4);
        }
      }
    }
    for(let i=0;i<2;i++){
      const x=isHome?w*(i?.733:.262)+Math.sin(1.6*t+i*3)*w*.02:W*.49+w*.029+Math.min(progress[i]/goal,1)*(.884*w-W*.97);
      const y=(isHome?h*(portrait?.541:.539):h*(portrait?.224:.254)+i*h*(portrait?.127:.169)-H*.17)+Math.sin(3.4*t+3*i)*H*.03;
      const endX=x-W*.43, endY=y+H*.35;
      anchors[i]={x,y};
      for(let j=0;j<12;j++){
        const a=(t*1.3+j/12)%1;c.save();c.globalAlpha=(1-a)*.69;
        c.fillStyle=j%2?'#ffde61':'#ff9f36';
        c.beginPath();c.arc(endX-W*a*(.43+kick[i]*.6),endY+Math.sin(j*17)*a*H*.085,H*(1-a)*.049,0,7);c.fill();c.restore();
      }
      sprite('rockets',x-W/2,y-H/2,W,H,[i?836:8,110,812,756]);
    }
  }
  function cheers(isHome){
    const win=page==='result';
    const size=win?Math.min(w*.237,h*.41):Math.min(w*.35,h*.405);
    if(win&&winner===-1)return;
    for(let i=0;i<2;i++){
      if(win&&winner!==null&&winner!==i)continue;
      const x=w*(win?(i?.84:.16):(i?.75:.25));
      const floor=h*(win?.7:w/h<=1?.684:.74);
      const p=(t*.71+i*.45)%1, jump=4*p*(1-p);
      const y=floor-size*(.02+.083*jump);
      shadow(x,floor,size*(.33-.03*jump));
      sprite('cheers',x-size/2,y-size,size,size,[887*i,0,887,887]);
    }
    if(isHome){
      for(let i=0;i<2;i++){
        const r=Math.min(w*.093,h*.147);
        c.save();c.translate(w/2+r*(i?.32:-.32),h*.54+Math.sin(t*2+i)*7*u);
        c.rotate((i?1:-1)*.19);c.fillStyle='#fff';c.lineWidth=4*u;c.strokeStyle='#17345b';
        c.beginPath();c.roundRect(-r*.39,-r*.51,r*.78,r*1.02,r*.12);c.fill();c.stroke();
        c.fillStyle=i?'#2585ee':'#fe6449';c.beginPath();c.roundRect(-r*.335,-r*.45,r*.67,r*.9,r*.09);c.fill();
        star(c,0,0,r*.28,0,5,'#ffeb68');c.restore();
      }
    }
  }
  function draw(now){
    if(page==='desk'||page==='quest'){last=now;requestAnimationFrame(draw);return}
    const dt=Math.min(.04,Math.max(.001,(now-last)/1000));last=now;
    if(!paused&&!reduce.matches)t+=dt;
    for(let i=0;i<2;i++){
      if(paused)break;
      const force=115*(target[i]-progress[i])-18*velocity[i];
      velocity[i]+=force*dt;progress[i]+=velocity[i]*dt;
      if(reduce.matches)progress[i]=target[i];
      kick[i]*=Math.exp(-5*dt);
    }
    c.clearRect(0,0,w,h);
    const isHome=page==='home';
    specks(isHome);
    c.save();if(!reduce.matches&&t-entry<.4)c.globalAlpha=Math.min(1,(t-entry)*4);
    if(page==='result')cheers(false);
    else if(mode==='tug')tug(isHome);
    else if(mode==='rocket')rockets(isHome);
    else if(isHome)cheers(true);
    c.restore();particles(dt);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  return {setup,score,burst,calm,freeze:b=>paused=b};
})();
