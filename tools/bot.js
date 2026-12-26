// 機器人照著遊戲的指引箭頭玩，快轉量節奏
const fs=require('fs'),vm=require('vm');const D=require('path').join(__dirname,'..','js')+'/';
vm.runInThisContext(fs.readFileSync(D+'data.js','utf8')+';'+fs.readFileSync(D+'sim.js','utf8')+';'+fs.readFileSync(D+'save.js','utf8')+';globalThis.X={SaveCode,SAVE_HOME,Sim,UPS,PERKS,PADS,WEAPONS,fmt,beastInfo,beastPow,freshState}');
const {Sim,UPS,PERKS,fmt}=X;
class Bot{constructor(sim,o={}){this.s=sim;this.o=o;this.buyT=0;this.stuck=0;}
 input(dt){const s=this.s,g=s.goal();this.g=g;const p=s.p;let dx=g.x-p.x,dz=g.z-p.z;
  const a=s.region(p.x,p.z),b=s.region(g.x,g.z);if(a!==b){let tx,tz;const w=a===1?b:a,k=a===1?-1:1;if(w===0){tx=Math.max(-1.6,Math.min(1.6,p.x));tz=-7+1.4*k}else if(w===4){tx=2.7;tz=14.4-1.3*k;if(k<0&&Math.abs(p.x-2.7)>.6)tz=p.z<11.2?11.2:p.z>13?13.2:p.z;else if(k>0&&Math.abs(p.x-2.7)>.6)tz=15.3}else{const gx=w===2?7.5:-7.9,o=(w===2?-1:1)*k,gz=w===2?2.6:.1;tx=Math.abs(p.z-gz)>.9&&Math.abs(p.x-gx)<1.6?gx-1.7*o:gx+1.4*o;tz=gz}dx=tx-p.x;dz=tz-p.z}
  let d=Math.hypot(dx,dz);
  // 閃避危險圈
  if(this.o.dodge!==false)for(const h of s.hazards)if(!h.done&&h.T-h.t<(this.o.rt||.9)){const q=Math.hypot(p.x-h.x,p.z-h.z);if(q<h.r+.3){return{x:(p.x-h.x)/(q||1),z:(p.z-h.z)/(q||1)+.3}}}
  const near=g.k==='beast'?.25:g.k==='item'?.3:.35;let x=0,z=0;if(d>near){x=dx/d;z=dz/d;if(a===b)for(const c of s.cols()){const q=Math.hypot(p.x-c[0],p.z-c[1]);if(q<c[2]+.7&&d>c[2]*.6){const nx=(p.x-c[0])/q,nz=(p.z-c[1])/q;if(x*nx+z*nz<-.2){const sd=(x*nz-z*nx)>0?1:-1;x=nz*sd+nx*.2;z=-nx*sd+nz*.2}}}}
  if(s.s.pick&&s.s.offer)s.takeBoon(s.s.offer[0]);
  this.buyT-=dt;if(this.buyT<0&&s.s.pads.stall){this.buyT=this.o.buy||6;for(const cur of['meat','coin','wood'])for(let k=0;k<6;k++){let b=null,bc=s.has(cur)*(cur==='meat'?.5:.8);for(const u of UPS)if((u.cur||'meat')===cur&&s.canUp(u)){const w={dmg:1,adm:1.2,val:.8,acnt:.8}[u.id]||.5;const c=s.cost(u);if(c<s.has(cur)*.6&&c/w<bc){bc=c/w;b=u}}if(b)s.buy(b);else break}}
  return{x,z}}}
module.exports={Bot,...X};
if(require.main===module){const mins=+process.argv[2]||60,L=[];let sim;const log=(m)=>console.log((sim.s.time/60).toFixed(1).padStart(6)+'m '+m);
 let lastKill=0;sim=new Sim(null,(e,d)=>{if(!sim)return;if((e==='build'||e==='hire')&&d.id!=='pot'&&d.id!=='totem'&&d.step!=='l')log('蓋 '+d.name+' 魚'+fmt(sim.s.coin)+' +'+fmt(sim.s.rate.c)+'/s');if(e==='kill'){const t=sim.s.time-lastKill;lastKill=sim.s.time;if(sim.s.stage<=6||sim.s.stage%5===0)log('  殺第'+sim.s.stage+' '+d.name+' '+t.toFixed(0)+'s 兵'+sim.fighters.length+' 肉'+fmt(sim.wealth)+' 魚'+fmt(sim.s.coin)+' 鍋'+sim.s.pot+' dmg'+sim.lv('dmg')+' adm'+sim.lv('adm')+' val'+sim.lv('val')+' acnt'+sim.lv('acnt')+' price'+sim.lv('price'))}if(e==='migrate')log('=== 遷營 +'+d+' 骨')});
 const bot=new Bot(sim);const dt=1/30,mig=+process.argv[3]||0;for(let t=0;t<mins*60;t+=dt){sim.step(dt,bot.input(dt));if(mig&&sim.s.stage>=mig){sim.migrate();lastKill=sim.s.time;for(let k=0;k<30;k++){let b=null;for(const u of PERKS)if(!(u.max&&sim.plv(u.id)>=u.max)&&sim.s.bone>=sim.pcost(u)&&(!b||sim.pcost(u)<sim.pcost(b)))b=u;if(!b||!sim.buyPerk(b))break}sim.applyStart()}}
 console.log('end stage',sim.s.stage,'time',(sim.s.time/60).toFixed(1),'rate',fmt(sim.s.rate.m),sim.s.rate.c.toFixed(2),'stock',JSON.stringify(sim.s.stock),bot.g,JSON.stringify(sim.s.up),'items',sim.items.length,'bones',sim.boneGain());}
