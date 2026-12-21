const KEY='tab_companion_v1';
/* Notes de mise à jour : affichées une seule fois par version du site (APP_VER). Clé hors de S (donc hors exports .zip), lue AVANT tout save() */
const SEEN_VER='tab_seen_ver';
let hadSave=false,seenVer='',needNotes=false;
try{hadSave=localStorage.getItem(KEY)!==null}catch{}
try{seenVer=localStorage.getItem(SEEN_VER)||''}catch{}
const markVerSeen=()=>{try{localStorage.setItem(SEEN_VER,APP_VER)}catch{}needNotes=false};
if(!hadSave)markVerSeen();else needNotes=seenVer!==APP_VER;   // nouveau visiteur : pas d'historique qu'il ne connaît pas

const ic=f=>`<img src="assets/${f}" alt="" class="cur-ic">`;
const CR=ic('credits.png'),AM=ic('upcreds.png'),HC=ic('hypercredits.png');
const Z=[0,0],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sumP=a=>a.reduce(add,Z),$=s=>document.querySelector(s),
fmt=n=>Math.round(n).toLocaleString((LANG_META[S.lang]||LANG_META.en).locale),esc=s=>s.replace(/[&<>\"']/g,c=>'&#'+c.charCodeAt(0)+';');
const def=()=>({tab:0,chars:[],ops:Object.fromEntries(Object.keys(OPS).map(k=>[k,{own:+!OPS[k].price,lvl:1,tgt:30,done:0,sk:[0,0,0,0],fav:0}])),act:SIM.act,hideOps:0,opsHideAsk:0,bpl:1,bps:0,bpr:0,bpc:null,cols:3,res:[0,0,0],inc:{ch:1,op:1},lang:detectLang()});
const LAST_SEEN='tab_last_seen';const lastSeen0=(()=>{try{return +localStorage.getItem(LAST_SEEN)||0}catch{return 0}})();   // lu AVANT toute sauvegarde ; clé hors de S (donc hors exports .zip)
let S;try{S={...def(),...JSON.parse(localStorage.getItem(KEY))}}catch{S=def()}
const fixS=()=>S.chars.forEach(c=>{if(c.fav===undefined)c.fav=1;if(!Array.isArray(c.mods)||c.mods.length!==MODS.length)c.mods=[0,0,0,0,0];const tg=Math.min(20,Math.max(c.tgt||20,c.lvl||1));if(!c.m3){const mt=Number.isFinite(c.mt)?Math.min(MODS.length,Math.max(0,Math.round(c.mt))):MODS.length;c.mods=MODS.map((m,i)=>c.mods[i]===1&&c.lvl>=m[0]?1:(i<mt&&m[0]<=tg?2:0));delete c.mt;c.m3=1}else{c.mods=MODS.map((m,i)=>{const v=c.mods[i];if(m[0]>tg)return 0;if(v===1)return c.lvl>=m[0]?1:2;return v===2?2:0})}});fixS();   // chars créés avant les favoris / modules à 3 états (0 = ignoré, 1 = acquis, 2 = à acheter)
const RES_MAX=999999999;   // plafond de saisie des ressources actuelles (évite débordements de mise en page et pertes de précision)
const clampRes=v=>Math.min(RES_MAX,Math.max(0,Math.floor(+v||0)));
const fixRes=()=>{S.res=Array.isArray(S.res)&&S.res.length===3?S.res.map(clampRes):[0,0,0]};fixRes();
const fixInc=()=>{const i=S.inc||{};S.inc={ch:i.ch===0?0:1,op:i.op===0?0:1}};fixInc();   // dépenses incluses dans le pronostic (1 = oui) ; anciennes sauvegardes : tout inclus
const fixLang=()=>{if(!LANG_META.hasOwnProperty(S.lang))S.lang=detectLang()};fixLang();   // langue invalide ou absente : langue du navigateur
const fixStats=()=>{delete S.lg;delete S.stats};fixStats();   // anciennes sauvegardes : retire la Ligue et les anciennes stats (durée de match désormais fixe)
const fixHide=()=>{S.hideOps=+S.hideOps===1?1:0;S.opsHideAsk=+S.opsHideAsk===1?1:0};fixHide();   // masquage de l'onglet Opérateurs : 0 ou 1
const newId=()=>{let i=Date.now();while(S.chars.some(c=>c.id===i))i++;return i};
const touchSeen=()=>{try{localStorage.setItem(LAST_SEEN,String(Date.now()))}catch{}};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}touchSeen()};
if(lastSeen0&&Date.now()-lastSeen0>=3600000){S.tab=0;save()}   // retour sur le Hangar après 1 h d'absence
const go=()=>{save();render()};
let D={lvl:1,tgt:20,mods:[2,2,2,2,2],img:null,ind:'',cls:''};
let P=null;   // brouillon d'un char de la boutique en cours de configuration (non sauvegardé)
let UI={m:null,t:{h:false,o:false,a:false,c:false,f:false},f:{h:{o:false,ind:[],cls:[]},c:{o:false,ind:[],cls:[]}}};   // état d'affichage (fenêtre ouverte / sections dépliées), non sauvegardé

/* row : accepte [Crédits, Crédits d'amél., Hypercrédits] ; les HC ne s'affichent que s'ils sont > 0 */
const row=(l,v,b)=>{const p=[];if(v[0]||(!v[1]&&!v[2]))p.push(fmt(v[0])+' '+CR);if(v[1])p.push(fmt(v[1])+' '+AM);if(v[2])p.push(fmt(v[2])+' '+HC);return `<div class="flex justify-between gap-2 ${b?'text-mand font-bold':''}"><span>${l}</span><span class="text-right">${p.join(' · ')}</span></div>`};
const kv=(l,v)=>`<div class="flex justify-between"><span>${l}</span><b class="text-mand">${v}</b></div>`;
const netLine=(l,x,u)=>x>=0?kv(l,fmt(x)+' '+u):`<div class="flex justify-between"><span>${l}</span><b class="text-emerald-400">${t('surplus_of')} +${fmt(-x)} ${u}</b></div>`;
const hm=m=>{const x=Math.round(m);return `${Math.floor(x/60)} ${t('unit_h')} ${String(x%60).padStart(2,'0')} ${t('unit_min')}`};
const slider=(max,v,cb)=>`<div class="flex items-center gap-2"><input type="range" min="1" max="${max}" value="${v}" oninput="this.nextElementSibling.textContent=this.value" onchange="setTimeout(()=>{${cb}},0)"><b class="text-mand w-8 text-right">${v}</b></div>`;
const boxes=(L,lvl,ck,cb,p)=>`<div class="grid gap-1" style="grid-template-columns:repeat(${L.length},1fr)">${L.map((m,i)=>{const d=lvl<m[0];return `<label class="text-center text-xs ${d?'opacity-40':''}"><input type="checkbox" ${ck[i]&&!d?'checked':''} ${d?'disabled':''} onchange="${cb(i)}"><br>${p}${i+1}<br>${t('lvl_s')} ${m[0]}</label>`}).join('')}</div>`;
const nextMod=(v,canOwn)=>v===0?2:(v===2?(canOwn?1:0):0);
const modBoxes=(lvl,tgt,mods,cb)=>`<div class="space-y-1.5"><div class="grid gap-1.5" style="grid-template-columns:repeat(${MODS.length},1fr)">${MODS.map((m,i)=>{const dis=tgt<m[0],st=dis?0:(mods[i]===1&&lvl<m[0]?2:(mods[i]||0)),cls=st===1?'m-own':st===2?'m-plan':'m-off',lbl=st===1?t('mod_owned'):st===2?t('mod_planned'):t('mod_ignored');return `<button type="button" class="mod-chip bev ${cls}" ${dis?'disabled':`onclick="${cb(i)}"`} aria-label="${t('module')} ${i+1} (${lbl})"><span class="mc-id">M${i+1}</span><span class="mc-lv">${t('lvl_s')} ${m[0]}</span><span class="mc-st">${lbl}</span></button>`}).join('')}</div><div class="mod-leg">${t('mod_legend')}</div></div>`;
const dBoxes=()=>modBoxes(D.lvl,tgtC(D),D.mods,i=>`dMod(${i})`);

/* ---- Calculs de base ---- */
const is100=c=>c.lvl>=20&&MODS.every((m,i)=>c.mods[i]===1);
const hangarList=()=>{const favs=S.chars.filter(c=>c.fav);return favs.length?favs:S.chars.filter(c=>!is100(c))};
/* Niveau visé d'un char (1-20, défaut 20) : coûts des niveaux du niveau actuel jusqu'au niveau visé. Modules : uniquement ceux à l'état 2 (à acheter) */
const tgtC=c=>Math.min(20,Math.max(c.tgt||20,c.lvl));
const lvlToT=c=>sumP(LEVEL_COSTS.slice(c.lvl-1,tgtC(c)-1));
const modToT=c=>{const tg=tgtC(c);return MODS.reduce((s,m,i)=>c.mods[i]===2&&m[0]<=tg?s+m[1]:s,0)};
function hangar(){let L=Z,M=Z;hangarList().forEach(c=>{L=add(L,lvlToT(c));M=add(M,[modToT(c),0])});return{L,M,T:add(L,M)}}
/* Opérateurs pris en compte : favoris s'il y en a au moins un, sinon tous.
   - acquis (owned) : progression seule (aptitudes en Crédits, récompenses de niveaux, matchs)
   - non acquis (locked) : uniquement le prix de déblocage en Hypercrédits */
const opList=()=>{const f=Object.keys(OPS).filter(k=>S.ops[k].fav);return f.length?f:Object.keys(OPS)};
const owned=()=>opList().filter(k=>S.ops[k].own);
const locked=()=>opList().filter(k=>!S.ops[k].own);
const opHC=()=>locked().reduce((t,k)=>t+OPS[k].price,0);
const tgtOf=p=>Math.max(p.tgt||30,p.lvl);
const skLeft=p=>OP_SKILLS.reduce((t,a,i)=>p.sk[i]||a[0]>tgtOf(p)?t:t+a[1],0);
function opRem(p){const l=p.lvl,t=tgtOf(p);if(l>=t)return{g:Z,a:Z,m:0};const cur=Math.max(0,OP_MATCHES[l-1]-(p.done||0));return{g:sumP(OP_REWARDS.slice(l,t)),a:[skLeft(p),0],m:cur+OP_MATCHES.slice(l,t-1).reduce((x,y)=>x+y,0)}}
const opNeed=()=>[owned().reduce((t,k)=>t+skLeft(S.ops[k]),0),0,opHC()];   // [Crédits aptitudes, Amél., Hypercrédits de déblocage]
const isOp100=p=>p.own&&p.lvl>=30&&OP_SKILLS.every((_,i)=>p.sk[i]);
const opsAllMax=()=>opList().every(k=>isOp100(S.ops[k]));
const canHideOps=()=>{const ow=Object.keys(OPS).filter(k=>S.ops[k]&&S.ops[k].own);return ow.length>0&&ow.every(k=>isOp100(S.ops[k]))};   // tous les opérateurs DÉBLOQUÉS sont maximisés (sans filtre favoris)
const bpSum=(f,t=S.bps)=>BP_REWARDS.filter(f).reduce((s,r)=>{const m=t&&r[4]?2:1;return[s[0]+r[1]*m,s[1]+r[2]*m,s[2]+r[3]*m]},[0,0,0]);
const withV2=(s,t)=>t===2?s.map((x,i)=>x+BP_V2[i]):s;
const bpRest=()=>bpSum(r=>r[0]>S.bpl);
const bpGot=()=>withV2(bpSum(r=>r[0]<=S.bpl),S.bps);

/* ---- Rythme de jeu & quota de farm ---- */
const matchMin=()=>SIM.min+SIM.extra;   // durée du match (fixe) + temps hors combat : non paramétrables
const crDay=()=>Math.min(DAILY_CAP,S.act*CR_PER_FIGHT);
const capHit=()=>S.act*CR_PER_FIGHT>=DAILY_CAP;


/* ---- Battle Pass : réinitialisation le 1er jeudi du mois à 9h UTC+0 + rectification manuelle ---- */
const MAXD=3650,MAXACT=99;
const bpFull=()=>withV2(bpSum(()=>true,S.bpr),S.bpr);
const firstThuUTC=(y,m)=>{const dow=new Date(Date.UTC(y,m,1)).getUTCDay();return Date.UTC(y,m,1+(4-dow+7)%7,9,0)};
const nextMonthFirstThu=ts=>{const d=new Date(ts);return firstThuUTC(d.getUTCFullYear(),d.getUTCMonth()+1)};
const nextThuReset=from=>{const d=new Date(from);let y=d.getUTCFullYear(),m=d.getUTCMonth(),t=firstThuUTC(y,m);if(t<=from)t=firstThuUTC(y,m+1);return t};
function checkBpReset(now=Date.now(),doRender=false){let ch=false;const l=Math.max(1,Math.min(BP_MAX,Math.floor(+S.bpl||1)));if(S.bpl!==l){S.bpl=l;ch=true}if(!S.bpc||!(S.bpc.next>0)){S.bpc={next:nextThuReset(now)};ch=true}else if(now>=S.bpc.next){let nxt=nextMonthFirstThu(S.bpc.next);while(nxt<=now)nxt=nextMonthFirstThu(nxt);S.bpl=1;S.bps=S.bpr||0;S.bpc={next:nxt};ch=true}if(ch){save();if(doRender)render()}return ch}
checkBpReset();
const nextReset=from=>(S.bpc?.next>from)?S.bpc.next:nextThuReset(from);
const resetDays=now=>{const a=[];let r=nextReset(now);while((r-now)/864e5<=MAXD+35){a.push(Math.max(1,Math.ceil((r-now)/864e5)));r=nextMonthFirstThu(r)}return a};
function bpcSetRemaining(){const d=Math.max(0,+$('#bpcD').value||0),h=Math.max(0,+$('#bpcH').value||0);if(d===0&&h===0){S.bpl=1;S.bps=S.bpr||0;S.bpc={next:nextThuReset(Date.now())}}else S.bpc={next:Date.now()+(d*24+h)*3600000};go()}

/* ---- Battle Pass : simulation jour par jour (paliers 1..BP_MAX, missions quotidiennes/de saison, VIP) ---- */
const add3=(a,c)=>[a[0]+c[0],a[1]+c[1],a[2]+c[2]];
const grantTier=(rw,vip,cum,vip1)=>{if(!rw)return[cum,vip1];const v=[rw[1],rw[2],rw[3]];cum=add3(cum,v);if(vip&&rw[4]){cum=add3(cum,v);vip1=add3(vip1,v)}return[cum,vip1]};
function bpRun(rs){
const cumArr=new Array(MAXD+1),vip1Arr=new Array(MAXD+1),vip2Arr=new Array(MAXD+1),kArr=new Array(MAXD+1),stArr=new Array(MAXD+1);
let tier=S.bpl,xp=0,seasonStock=0,vip=S.bps,cum=[0,0,0],vip1=[0,0,0],vip2=[0,0,0],k=0,ri=0;
cumArr[0]=[0,0,0];vip1Arr[0]=[0,0,0];vip2Arr[0]=[0,0,0];kArr[0]=0;stArr[0]={tier,xp,ss:seasonStock,vip,cum,vip1,vip2,k};
for(let t=1;t<=MAXD;t++){
while(ri<rs.length&&rs[ri]===t){tier=1;xp=0;seasonStock=0;vip=S.bpr;[cum,vip1]=grantTier(BP_REWARDS.find(r=>r[0]===1),vip,cum,vip1);if(vip===2){cum=add3(cum,BP_V2);vip2=add3(vip2,BP_V2)}k++;ri++}
const daily=Math.min(S.act,BP_DAILY_MISSION_MATCHES)*(BP_DAILY_MISSION_XP*BP_DAILY_MISSION_COUNT/BP_DAILY_MISSION_MATCHES);
const seasonAdd=vip?BP_SEASON_MISSION_XP*BP_SEASON_MISSION_COUNT_VIP:BP_SEASON_MISSION_XP*BP_SEASON_MISSION_COUNT_F2P;
seasonStock+=seasonAdd;
const rate=vip?BP_SEASON_RATE_VIP:BP_SEASON_RATE_F2P;
const consumed=Math.min(seasonStock,S.act*rate);
seasonStock-=consumed;
let gain=daily+consumed;
if(vip===2)gain*=BP_VIP2_BONUS;
xp+=gain;
while(tier<BP_MAX&&xp>=BP_XP_REQ[tier]){xp-=BP_XP_REQ[tier];tier++;[cum,vip1]=grantTier(BP_REWARDS.find(r=>r[0]===tier),vip,cum,vip1)}
cumArr[t]=cum;vip1Arr[t]=vip1;vip2Arr[t]=vip2;kArr[t]=k;stArr[t]={tier,xp,ss:seasonStock,vip,cum,vip1,vip2,k}}
return{cumArr,vip1Arr,vip2Arr,kArr,stArr}}

/* ---- Bilan : simulation jour par jour jusqu'à couvrir les dépenses (Crédits, Crédits d'amél. ET Hypercrédits) ---- */
const perms=a=>a.length<=1?[a]:a.flatMap((v,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[v,...p]));
function calc(){
const allMax=opsAllMax(),h=hangar(),dop=allMax?[0,0,0]:opNeed(),dcx=S.inc.ch?h.T:Z,dpx=(!allMax&&S.inc.op)?dop:[0,0,0],need=[dcx[0]+dpx[0],dcx[1]+dpx[1],dpx[2]],f=S.act,b=crDay(),res=S.res;
const ownKeys=allMax?[]:owned();
const rs=resetDays(Date.now()),sim=bpRun(rs);
function runOrder(keys){
const stp=[];keys.forEach(key=>{const p=S.ops[key],t=tgtOf(p);for(let lv=p.lvl;lv<t;lv++){const m=lv===p.lvl?Math.max(0,OP_MATCHES[lv-1]-(p.done||0)):OP_MATCHES[lv-1];stp.push([m,OP_REWARDS[lv]||Z])}});
let acc=0;const stc=stp.map(([m,r])=>(acc+=m,[acc,r]));
const opN=n=>{let c=0,a=0;for(const s of stc){if(s[0]>n)break;c+=s[1][0];a+=s[1][1]}return[c,a]};
const opAt=t=>opN(f*t);
const dR=[null,null,null];
for(let t=0;t<=MAXD;t++){
const bpT=sim.cumArr[t],o=opAt(t),ok=[res[0]+b*t+o[0]+bpT[0]>=need[0],res[1]+o[1]+bpT[1]>=need[1],res[2]+bpT[2]>=need[2]];
for(let i=0;i<3;i++)if(dR[i]===null&&ok[i])dR[i]=t;
if(dR.every(x=>x!==null))break}
const D=dR.every(x=>x!==null)?Math.max(...dR):null;
const Dd=D===null?MAXD:D;
let farm=b*Dd,op=opAt(Dd),bpFull=sim.cumArr[Dd],bpVip1=sim.vip1Arr[Dd],bpVip2=sim.vip2Arr[Dd],k=sim.kArr[Dd];
let mS=0;
if(D>=1){
let{tier,xp,ss,vip,cum,vip1,vip2,k:kk}=sim.stArr[D-1];
const n0=(D-1)*f,f0=(D-1)*b;
const chk=m=>{const n=n0+m,fm=f0+Math.min(DAILY_CAP,m*CR_PER_FIGHT),o=opN(n);
return{fm,o,hit:res[0]+fm+o[0]+cum[0]>=need[0]&&res[1]+o[1]+cum[1]>=need[1]&&res[2]+cum[2]>=need[2]}};
if(rs.includes(D)){tier=1;xp=0;ss=0;vip=S.bpr;[cum,vip1]=grantTier(BP_REWARDS.find(x=>x[0]===1),vip,cum,vip1);if(vip===2){cum=add3(cum,BP_V2);vip2=add3(vip2,BP_V2)}kk++}
ss+=vip?BP_SEASON_MISSION_XP*BP_SEASON_MISSION_COUNT_VIP:BP_SEASON_MISSION_XP*BP_SEASON_MISSION_COUNT_F2P;
const rate=vip?BP_SEASON_RATE_VIP:BP_SEASON_RATE_F2P;
let m=0,r=chk(0);
while(!r.hit&&m<f){
m++;
let g=m<=BP_DAILY_MISSION_MATCHES?BP_DAILY_MISSION_XP*BP_DAILY_MISSION_COUNT/BP_DAILY_MISSION_MATCHES:0;
const c=Math.min(ss,rate);ss-=c;g+=c;
if(vip===2)g*=BP_VIP2_BONUS;
xp+=g;
while(tier<BP_MAX&&xp>=BP_XP_REQ[tier]){xp-=BP_XP_REQ[tier];tier++;[cum,vip1]=grantTier(BP_REWARDS.find(x=>x[0]===tier),vip,cum,vip1)}
r=chk(m)}
mS=m;
farm=r.fm;op=r.o;bpFull=cum;bpVip1=vip1;bpVip2=vip2;k=kk}
const bp=[bpFull[0]-bpVip1[0]-bpVip2[0],bpFull[1]-bpVip1[1]-bpVip2[1],bpFull[2]-bpVip1[2]-bpVip2[2]];
const tot=[farm+bpFull[0]+op[0],bpFull[1]+op[1],bpFull[2]];
const surplus=tot.map((x,i)=>Math.max(0,res[i]+x-need[i]));
const Mtot=D===null?null:(D===0?0:(D-1)*f+mS);
return{op,bp,bpVip1,bpVip2,k,D,Dd,dR,Mtot,surplus,farm,tot}}
let best=runOrder(ownKeys),bestFirst=null;
if(!allMax){
const activeOwned=Object.keys(OPS).filter(k=>S.ops[k].own&&S.ops[k].lvl<tgtOf(S.ops[k]));
if(activeOwned.length){
bestFirst=activeOwned[0];
const rest=ownKeys.filter(k=>!activeOwned.includes(k));
let bestM=Infinity;
for(const ord of perms(activeOwned)){
const alt=runOrder([...ord,...rest]);
const score=alt.Mtot===null?Infinity:alt.Mtot;
if(score<bestM){bestM=score;best=alt;bestFirst=ord[0]}}}}
const left=[Math.max(0,need[0]-res[0]),Math.max(0,need[1]-res[1]),Math.max(0,need[2]-res[2])];
return{need,inc:S.inc,dc:h.T,dop,allMax,res,left,...best,b,bestOp:bestFirst?opName(bestFirst):null}}

/* ---- Fenêtre modale (bulles du Hangar & édition combats) ---- */
const openM=(t,id)=>{if(t==='p')P={key:id,lvl:1,tgt:20,mods:[2,2,2,2,2]};UI.m=t==='c'?{t:'c',id}:t==='p'?{t:'p'}:t==='i'?{t:'i'}:t==='u'?{t:'u'}:{t:'a'};render()};
const closeM=()=>{if(UI.m&&UI.m.t==='u'&&UI.m.auto)markVerSeen();UI.m=null;P=null;render()};
/* ---- Tableaux de nivellement (dépliables) ---- */
const toggleT=k=>{UI.t[k]=!UI.t[k];render()};
const lvlTbl=(head,rows)=>`<div class="overflow-x-auto"><table class="lvl-tbl"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const pair=v=>`${fmt(v[0])} ${CR}`+(v[1]?` · ${fmt(v[1])} ${AM}`:'');
const foldable=(k,title,html)=>`<button class="btn bev w-full" onclick="toggleT('${k}')">${UI.t[k]?'▲ '+t('hide_table'):'▼ '+title}</button>${UI.t[k]?`<section class="card bev p-3 space-y-3">${html}</section>`:''}`;
const totRow=cells=>cells.map(c=>`<b class="text-mand">${c}</b>`);
function tblChars(){
const lv=LEVEL_COSTS.map((c,i)=>[`${i+1} → ${i+2}`,`${fmt(c[0])} ${CR}`,`${fmt(c[1])} ${AM}`,pair(sumP(LEVEL_COSTS.slice(i)))]);
const tot=sumP(LEVEL_COSTS);lv.push(totRow([t('total'),`${fmt(tot[0])} ${CR}`,`${fmt(tot[1])} ${AM}`,'—']));
const md=MODS.map((m,i)=>[`${t('module')} ${i+1}`,`${t('lvl_s')} ${m[0]}`,`${fmt(m[1])} ${CR}`]);
md.push(totRow([t('total'),'—',`${fmt(MODS.reduce((t,m)=>t+m[1],0))} ${CR}`]));
return `<h2 class="text-mand text-sm">${t('lvl_chars')}</h2>${lvlTbl([t('level'),CR,AM,t('rest_to20')],lv)}
<h2 class="text-mand text-sm">${t('modules')}</h2>${lvlTbl([t('module'),t('req_level'),t('cost')],md)}`}
function tblOps(){
const lv=OP_MATCHES.map((m,i)=>[`${i+1} → ${i+2}`,fmt(m),fmt(OP_MATCHES.slice(i).reduce((a,b)=>a+b,0)),pair(OP_REWARDS[i+1]||[0,0])]);
const sumM=OP_MATCHES.reduce((a,b)=>a+b,0);lv.push(totRow([t('total'),fmt(sumM),'—',pair(sumP(OP_REWARDS.slice(1,30)))]));
const sk=OP_SKILLS.map((a,i)=>[`A${i+1}`,`${t('lvl_s')} ${a[0]}`,`${fmt(a[1])} ${CR}`]);
sk.push(totRow([t('total'),'—',`${fmt(OP_SKILLS.reduce((t,a)=>t+a[1],0))} ${CR}`]));
return `<h2 class="text-mand text-sm">${t('combats_lvl')}</h2>${lvlTbl([t('level'),t('matches'),t('remaining'),t('rewards')],lv)}
<h2 class="text-mand text-sm">${t('skills')}</h2>${lvlTbl([t('skill'),t('req_level'),t('cost')],sk)}`}
function vHangar(){return vHangar0()+foldable('h',t('lvl_table'),tblChars())}
function vOps(){return vOps0()+foldable('o',t('lvl_table'),tblOps())}

function renderModal(){const m=$('#modal');
if(!UI.m){m.className='';m.innerHTML='';m.onclick=null;return}
let body;
if(UI.m.t==='a')body=addForm();
else if(UI.m.t==='i')body=aboutHtml();
else if(UI.m.t==='n')body=infoHtml(UI.m.k);
else if(UI.m.t==='d')body=doneForm(UI.m.k);
else if(UI.m.t==='r')body=resForm(UI.m.i);
else if(UI.m.t==='u')body=notesHtml();
else if(UI.m.t==='h')body=hideAskHtml();
else if(UI.m.t==='p'){if(!P){UI.m=null;m.className='';m.innerHTML='';return}body=pCard()}
else{const c=byId(UI.m.id);if(!c){UI.m=null;m.className='';m.innerHTML='';return}body=charCard(c)}
m.className='open';
let down=false;m.onpointerdown=e=>{down=e.target===m};m.onclick=e=>{const ok=down&&e.target===m&&UI.m&&UI.m.t!=='h';down=false;if(ok)closeM()};
m.innerHTML=`<div>${UI.m.t!=='c'?body:body.replace('</section>','<button class="btn bev w-full mt-2" onclick="closeM()">'+t('close')+'</button></section>')}</div>`;
if(UI.m.t==='d'||UI.m.t==='r'){const inp=$(UI.m.t==='d'?'#doneIn':'#resInp');if(inp)inp.focus()}}

/* ---- Onglet 1 : Mon Hangar ---- */
const catOf=c=>c.key&&CHARS.find(x=>x[0]===c.key);
const cName=c=>{const x=catOf(c);return x?(S.lang==='fr'?(x[1]||x[0]):x[0]):c.name};
const cInd=c=>{const x=catOf(c);return x?x[2]:c.ind};
const cCls=c=>{const x=catOf(c);return x?x[3]:c.cls};
const cImg=c=>{const x=catOf(c);return c.img||(x?`assets/${x[0]}.webp`:DEFAULT_CHAR_IMG)};
const GRID=()=>`<div class="grid gap-3" style="grid-template-columns:repeat(${S.cols||3},minmax(0,1fr))">`;
const STAR=f=>`<svg viewBox="0 0 24 24" class="w-5 h-5" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26"/></svg>`;
const TRASH='<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
const LINK_SVG='<svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const wikiBtn=c=>{const x=catOf(c);return x?`<a class="btn bev text-xs inline-flex items-center gap-1" href="${wikiUrl(x,S.lang)}" target="_blank" rel="noopener noreferrer">${LINK_SVG}Wiki</a>`:''};
const bub=(c,a='',lvl=1,tag='button')=>{const im=cImg(c);return `<${tag} class="bubble${im?' has-img':''}${cCls(c)?' k-'+cCls(c):''}" ${a}>${im?`<i class="art" style="background-image:url(${im})"></i>`:''}<b>${esc(cName(c))}</b>${lvl?`<small>${t('lvl_s')} ${c.lvl}</small>`:''}${lvl&&c.fav&&tag==='button'?'<span class="fav-b">★</span>':''}</${tag}>`};
/* ---- Filtres Industriel / Classe ---- */
const SLID='<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>';
const fOn=k=>UI.f[k].ind.length+UI.f[k].cls.length>0;
const fPass=(k,c)=>{const f=UI.f[k];return(!f.ind.length||f.ind.includes(cInd(c)))&&(!f.cls.length||f.cls.includes(cCls(c)))};
const fBtn=k=>`<button class="${fOn(k)?'text-mand':'text-mag'} px-2" onclick="fOpen('${k}')" aria-label="${t('filters')}" aria-expanded="${UI.f[k].o}">${SLID}</button>`;
const filtHtml=k=>{const f=UI.f[k],chip=(t,v,l,col)=>`<button class="btn bev text-xs" ${f[t].includes(v)?'style="background:#ff8a1f;color:#070e3a" ':''}onclick="fTog('${k}','${t}','${v}')">${col?`<span style="color:${col}">●</span> `:''}${l}</button>`;
return `<div class="space-y-2 border-t border-mag/40 pt-2"><div class="text-xs">${t('industry')}</div><div class="flex flex-wrap gap-2">${Object.entries(INDUSTRIES).map(([v,l])=>chip('ind',v,t('ind_'+v,l))).join('')}</div><div class="text-xs">${t('class')}</div><div class="flex flex-wrap gap-2">${Object.entries(CLASSES).map(([v,[l,c]])=>chip('cls',v,t('cls_'+v,l),c)).join('')}</div></div>`};
function fOpen(k){UI.f[k].o=!UI.f[k].o;render()}
function fTog(k,t,v){const a=UI.f[k][t],i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);render()}
function vHangar0(){const h=hangar(),shop=CHARS.filter(x=>!S.chars.some(c=>c.key===x[0]));return `<section class="card bev p-3 space-y-1"><h2 class="text-mand text-sm">${t('total')}</h2>${row(t('levels'),h.L)}${row(t('modules'),h.M)}${row(t('total_full'),h.T,1)}</section>
<section id="hangarZone" class="card bev p-3 space-y-2"><div class="flex justify-between items-center"><h2 class="text-mand text-sm">${t('my_hangar')}</h2><span class="flex items-center">${infoBtn('info_hangar')}${fBtn('h')}</span></div>${UI.f.h.o?filtHtml('h'):''}${GRID()}${S.chars.filter(c=>fPass('h',c)).map(c=>bub(c,`data-drag="${c.id}" data-from="h" onclick="hClick(${c.id})" oncontextmenu="return false"`)).join('')}</div></section>`
+`<div id="shopZone" class="space-y-3"><div class="flex items-center gap-1"><button class="btn bev flex-1" onclick="toggleT('c')">${UI.t.c?'▲':'▼'} ${t('chars')}</button>${infoBtn('info_shop')}</div>${UI.t.c?`<section class="card bev p-3 space-y-2"><div class="flex justify-end">${fBtn('c')}</div>${UI.f.c.o?filtHtml('c'):''}${GRID()}${shop.filter(x=>fPass('c',{key:x[0]})).map(x=>bub({key:x[0]},`data-drag="${esc(x[0])}" data-from="s" onclick="shopClick(this.dataset.drag)" oncontextmenu="return false"`,0)).join('')}<button class="bubble add" onclick="openM('a')" aria-label="${t('create_char')}"><span class="pl">+</span><b>${t('create_char')}</b></button></div></section>`:''}</div>`}
function addCat(key,to,open,cfg){const x=CHARS.find(x=>x[0]===key);if(!x||S.chars.some(c=>c.key===key))return;const n={id:newId(),key,name:x[1]||x[0],lvl:cfg?cfg.lvl:1,tgt:cfg?tgtC(cfg):20,mods:cfg?[...cfg.mods]:[2,2,2,2,2],m3:1,img:null,fav:0},ti=to==null?-1:S.chars.findIndex(c=>c.id===to);S.chars.splice(ti<0?S.chars.length:ti,0,n);P=null;UI.m=open?{t:'c',id:n.id}:null;go()}
function pCard(){const c={key:P.key,lvl:P.lvl,mods:P.mods,fav:0},tg=tgtC(P),nx=P.lvl<tg?LEVEL_COSTS[P.lvl-1]:Z,md=modToT(P),lvlRest=lvlToT(P);
return `<section class="card bev p-3 space-y-2 relative"><button class="absolute text-mag font-bold px-2 text-lg" style="top:6px;right:8px" onclick="closeM()" aria-label="${t('close')}">✕</button><h2 class="text-mand text-sm pr-8">${t('add_to_hangar')}</h2><div class="flex justify-center"><div class="wide-wrap" style="width:min(100%,26rem)">${bub(c,'',1,'div')}</div></div><div class="flex justify-between items-center gap-2"><b class="ttl text-sm">${esc(cName(c))}</b>${wikiBtn(c)}</div>${dualSlider('p',P.lvl,tg,20,'p')}${modBoxes(P.lvl,tg,P.mods,i=>`pMod(${i})`)}<div class="text-sm">${row(t('next_level'),nx)}${row(t('rest_to20').replace('20',tg),lvlRest)}${row(t('modules_left'),[md,0])}${row(t('total_full'),add(lvlRest,[md,0]),1)}</div><button class="btn bev w-full" onclick="pAdd()">${t('add')}</button></section>`}
function pMod(i){if(!P||tgtC(P)<MODS[i][0])return;P.mods[i]=nextMod(P.mods[i],P.lvl>=MODS[i][0]);render()}
function pAdd(){if(P)addCat(P.key,null,false,P)}
function moveChar(id,to){const a=S.chars,i=a.findIndex(c=>c.id===id),ti=to==null?-1:a.findIndex(c=>c.id===to);if(i<0)return;const[c]=a.splice(i,1);a.splice(ti<0?a.length:ti,0,c);go()}
function toggleFav(id){const a=S.chars,i=a.findIndex(c=>c.id===id);if(i<0)return;const c=a[i];c.fav=c.fav?0:1;a.splice(i,1);let j;if(c.fav){j=a.findIndex(x=>!x.fav);if(j<0)j=a.length}else j=a.reduce((m,x,k)=>x.fav?k+1:m,0);a.splice(j,0,c);go()}
/* ---- Glisser-déposer boutique → hangar ---- */
let DRG=null,DRGEND=0,CLK=null;
const recent=()=>Date.now()-DRGEND<400;
function shopClick(k){if(!recent())openM('p',k)}
function hClick(id){if(recent())return;if(CLK&&CLK.id===id){clearTimeout(CLK.t);CLK=null;toggleFav(id);return}CLK={id,t:setTimeout(()=>{CLK=null;openM('c',id)},260)}}
document.addEventListener('touchmove',e=>{if(DRG&&DRG.on)e.preventDefault()},{passive:false});
document.addEventListener('pointerdown',e=>{const el=e.target.closest&&e.target.closest('[data-drag]');if(!el||DRG||(e.pointerType==='mouse'&&e.button!==0))return;
DRG={el,key:el.dataset.drag,from:el.dataset.from,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,on:false,id:e.pointerId,touch:e.pointerType!=='mouse',g:null,raf:0,t:0};
if(DRG.touch)DRG.t=setTimeout(dragStart,220)});
document.addEventListener('pointermove',e=>{if(!DRG||e.pointerId!==DRG.id)return;DRG.x=e.clientX;DRG.y=e.clientY;
if(!DRG.on){const d=Math.hypot(DRG.x-DRG.x0,DRG.y-DRG.y0);if(!DRG.touch&&d>5)dragStart();else if(DRG.touch&&d>10)dragEnd(false);return}
dragMove()});
document.addEventListener('pointerup',e=>{if(DRG&&e.pointerId===DRG.id)dragEnd(true)});
document.addEventListener('pointercancel',e=>{if(DRG&&e.pointerId===DRG.id)dragEnd(false)});
function dragStart(){if(!DRG||DRG.on)return;DRG.on=true;clearTimeout(DRG.t);const g=DRG.el.cloneNode(true);g.removeAttribute('data-drag');g.classList.add('drag-ghost');const r=DRG.el.getBoundingClientRect();DRG.w=r.width;DRG.h=r.height;g.style.width=r.width+'px';g.style.height=r.height+'px';document.body.appendChild(g);DRG.g=g;DRG.el.classList.add('drag-src');document.body.classList.add('dragging');if(navigator.vibrate)navigator.vibrate(15);dragMove();DRG.raf=requestAnimationFrame(dragLoop)}
function dragMove(){if(!DRG||!DRG.g)return;DRG.g.style.transform=`translate3d(${DRG.x-DRG.w/2}px,${DRG.y-DRG.h/2-(DRG.touch?40:0)}px,0)`;document.querySelectorAll('.drop-on').forEach(e=>e.classList.remove('drop-on'));const t=document.elementFromPoint(DRG.x,DRG.y);if(!t)return;const tile=t.closest('[data-from="h"]'),hz=t.closest('#hangarZone'),sz=t.closest('#shopZone');const z=DRG.from==='s'?(tile||hz):(tile&&tile!==DRG.el)?tile:(!tile&&hz)?hz:(sz||null);if(z)z.classList.add('drop-on')}
function dragLoop(){if(!DRG||!DRG.on)return;if(DRG.y<80)scrollBy(0,-14);else if(DRG.y>innerHeight-120)scrollBy(0,14);dragMove();DRG.raf=requestAnimationFrame(dragLoop)}
function dragEnd(drop){const d=DRG;if(!d)return;DRG=null;clearTimeout(d.t);cancelAnimationFrame(d.raf);if(d.g)d.g.remove();d.el.classList.remove('drag-src');document.body.classList.remove('dragging');document.querySelectorAll('.drop-on').forEach(e=>e.classList.remove('drop-on'));
if(d.on)DRGEND=Date.now();
if(drop&&d.on){const t=document.elementFromPoint(d.x,d.y);if(!t)return;const tile=t.closest('[data-from="h"]'),hz=t.closest('#hangarZone');
if(d.from==='s'){if(tile)addCat(d.key,+tile.dataset.drag,true);else if(hz)addCat(d.key,null,true)}
else if(tile&&tile!==d.el)moveChar(+d.key,+tile.dataset.drag);else if(!tile&&hz)moveChar(+d.key,null);else if(!tile&&t.closest('#shopZone'))delChar(+d.key)}}
const dTagBtn=(t,v,l,col)=>`<button class="btn bev text-xs" data-t="${t}" data-v="${v}" ${D[t]===v?'style="background:#ff8a1f;color:#070e3a" ':''}onclick="dTag('${t}','${v}')">${col?`<span style="color:${col}">●</span> `:''}${l}</button>`;
function dTag(t,v){D[t]=D[t]===v?'':v;document.querySelectorAll(`#dtags [data-t="${t}"]`).forEach(b=>{const on=b.dataset.v===D[t];b.style.background=on?'#ff8a1f':'';b.style.color=on?'#070e3a':''})}
function addForm(){return `<section class="card bev p-3 space-y-2 relative"><button class="absolute text-mag font-bold px-2 text-lg" style="top:6px;right:8px" onclick="closeM()" aria-label="${t('close')}">✕</button><h2 class="text-mand text-sm pr-8">${t('add_char_title')}</h2><input id="cn" type="text" placeholder="${t('char_name')}" maxlength="30">${dualSlider('d',D.lvl,tgtC(D),20,'d')}<div id="dm">${dBoxes()}</div><div id="dtags" class="space-y-2"><div class="text-xs">${t('industry')}</div><div class="tags">${Object.entries(INDUSTRIES).map(([v,l])=>dTagBtn('ind',v,t('ind_'+v,l))).join('')}</div><div class="text-xs">${t('class')}</div><div class="tags">${Object.entries(CLASSES).map(([v,[l,c]])=>dTagBtn('cls',v,t('cls_'+v,l),c)).join('')}</div></div><button class="btn bev w-full" onclick="addChar()">${t('add')}</button>
<button class="btn bev w-full" onclick="pickImg(d=>{D.img=d;const e=$('#dimg');if(e)e.innerHTML=previewImg(d)})">${t('import_img')}</button><div id="dimg">${D.img?previewImg(D.img):''}</div></section>`}
function previewImg(d){return `<img class="crop-16x10" src="${d}" alt="">`}
function toCrop(f,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const W=480,H=300,w=im.width,h=im.height;let sx=0,sy=0,sw=w,sh=h;
if(w/h>1.6){sw=h*1.6;sx=(w-sw)/2}else{sh=w/1.6;sy=(h-sh)/2}
const cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.getContext('2d').drawImage(im,sx,sy,sw,sh,0,0,W,H);cb(cv.toDataURL('image/jpeg',0.8))};im.src=r.result};r.readAsDataURL(f)}
function pickImg(cb){const i=document.createElement('input');i.type='file';i.accept='image/*';i.style.display='none';document.body.appendChild(i);
i.onchange=()=>{const f=i.files[0];i.remove();if(f)toCrop(f,cb)};i.click()}
function charCard(c){const wide=!!cImg(c),tg=tgtC(c),nx=c.lvl<tg?LEVEL_COSTS[c.lvl-1]:Z,md=modToT(c),lvlRest=lvlToT(c);
return `<section class="card bev p-3 space-y-2 relative"><button class="absolute flex ${c.fav?'text-mand':'text-mag'}" style="top:-2px;right:-2px;padding:12px;z-index:2;touch-action:manipulation" onclick="toggleFav(${c.id})" aria-label="${t('fav')}" aria-pressed="${!!c.fav}">${STAR(c.fav)}</button><div class="flex justify-center"><div class="relative${wide?' wide-wrap':''}" style="width:${wide?'min(100%,26rem)':'7rem'}">${bub(c,'',1,'div')}${c.img?`<button class="absolute text-mag font-bold px-2" style="${wide?'left:6px;top:6px':'left:100%;top:-8px'}" onclick="rmImg(${c.id})" aria-label="${t('remove_img')}">✕</button>`:''}</div></div>${c.img||c.key?'':`<div class="flex justify-center"><button class="btn bev text-xs" onclick="pickImg(d=>{byId(${c.id}).img=d;go()})">${t('import')}</button></div>`}<div class="flex justify-between items-center gap-2"><b class="ttl text-sm">${esc(cName(c))}</b><span class="flex items-center gap-1 shrink-0">${wikiBtn(c)}<button onclick="delChar(${c.id})" class="text-mag px-2" aria-label="${t('delete_char')}">${TRASH}</button></span></div>${dualSlider(c.id,c.lvl,tg,20,'c')}${modBoxes(c.lvl,tg,c.mods,i=>`cMod(${c.id},${i})`)}<div class="text-sm">${row(t('next_level'),nx)}${row(t('rest_to20').replace('20',tg),lvlRest)}${row(t('modules_left'),[md,0])}${row(t('total_full'),add(lvlRest,[md,0]),1)}</div></section>`}
const byId=id=>S.chars.find(c=>c.id===id);
function dMod(i){if(tgtC(D)<MODS[i][0])return;D.mods[i]=nextMod(D.mods[i],D.lvl>=MODS[i][0]);$('#dm').innerHTML=dBoxes()}
function addChar(){S.chars.push({id:newId(),name:($('#cn').value.trim()||t('char')+' '+(S.chars.length+1)).slice(0,30),lvl:D.lvl,tgt:tgtC(D),mods:[...D.mods],m3:1,img:D.img,ind:D.ind||null,cls:D.cls||null,fav:0});D={lvl:1,tgt:20,mods:[2,2,2,2,2],img:null,ind:'',cls:''};UI.m=null;go()}
function cLvl(id,v){const c=byId(id),tg=tgtC(c);c.lvl=v;MODS.forEach((m,i)=>{if(m[0]>tg)c.mods[i]=0;else if(v<m[0]&&c.mods[i]===1)c.mods[i]=2});go()}
function cMod(id,i){const c=byId(id);if(!c||tgtC(c)<MODS[i][0])return;c.mods[i]=nextMod(c.mods[i],c.lvl>=MODS[i][0]);go()}
function rmImg(id){if(confirm(t(byId(id)?.key?'confirm_rm_img_key':'confirm_rm_img'))){byId(id).img=null;go()}}
function delChar(id){if(confirm(t(byId(id)?.key?'confirm_rm_char_key':'confirm_del_char'))){S.chars=S.chars.filter(c=>c.id!==id);UI.m=null;go()}}

/* ---- Onglet 2 : Opérateurs ---- */
function opSum(){const t=owned().reduce((t,k)=>{const r=opRem(S.ops[k]);return{g:add(t.g,r.g),a:add(t.a,r.a),m:t.m+r.m}},{g:Z,a:Z,m:0});return{...t,h:opHC()}}
function vOps0(){const o=opSum();return `<section class="card bev p-3 space-y-1">${hdr(t('total'),'info_op_total')}${row(t('op_rewards_left'),o.g)}${row(t('skills_cost_left'),o.a)}${o.h?row(t('unlock_ops'),[0,0,o.h]):''}${netLine(t('net_rewards_left'),o.a[0]-o.g[0],CR)}${kv(t('matches_left'),fmt(o.m))}${kv(t('est_time'),hm(o.m*matchMin()))}</section>`+Object.entries(OPS).map(([k,o])=>{const p=S.ops[k],r=opRem(p),m=r.m,tg=tgtOf(p),inL=opList().includes(k);
const body=p.own?`${dualSlider(k,p.lvl,tg)}${boxes(OP_SKILLS,p.lvl,p.sk,i=>`oSk('${k}',${i},this.checked)`,'A')}<div class="text-sm">${kv(tp('matches_to',tg),fmt(m))}${kvDone(k,p)}${row(t('op_rewards_left'),r.g)}${row(t('skills_cost_left'),r.a)}</div>${inL?'':'<p class="text-xs opacity-60">'+t('excl_fav')+'</p>'}`:`<p class="text-sm opacity-60">${tp(inL?'not_owned':'not_owned_x',o.price,HC)}</p>`;
return `<section class="card bev op-card p-3 space-y-2${p.own?'':' op-off'}"><div class="op-bg" aria-hidden="true"><img src="assets/${k}.png" alt="" onerror="this.parentNode.remove()"></div><div class="flex items-center gap-2"><b class="ttl">${opName(k)}</b><div class="ml-auto text-right">${o.price?`<label class="text-xs"><input type="checkbox" ${p.own?'checked':''} onchange="oOwn('${k}',this.checked)"> ${t('owned')} (${o.price} ${HC})</label>`:'<span class="text-xs text-mand font-bold">'+t('free')+'</span>'}</div><button class="${p.fav?'text-mand':'text-mag'}" onclick="oFav('${k}')" aria-label="${t('fav')}" aria-pressed="${!!p.fav}">${STAR(p.fav)}</button></div>${body}</section>`}).join('')}
function oFav(k){S.ops[k].fav=S.ops[k].fav?0:1;go()}
function oOwn(k,v){S.ops[k].own=+v;go()}
function oLvl(k,v){const p=S.ops[k];if(v!==p.lvl)p.done=0;p.lvl=v;if(tgtOf(p)<v)p.tgt=v;OP_SKILLS.forEach((a,i)=>{if(v<a[0])p.sk[i]=0});go()}
function oTgt(k,v){const p=S.ops[k];p.tgt=Math.max(v,p.lvl);go()}
function opDone(k){const p=S.ops[k];if(!p||OP_MATCHES[p.lvl-1]==null)return;UI.m={t:'d',k};render()}
function doneForm(k){const p=S.ops[k],max=p?OP_MATCHES[p.lvl-1]:null;if(max==null){UI.m=null;return ''}const cur=Math.min(p.done||0,max);
return `<section class="card bev p-3 space-y-3 relative"><button type="button" class="absolute text-mag font-bold px-2 text-lg" style="top:6px;right:8px" onclick="closeM()" aria-label="${t('close')}">✕</button><h2 class="text-mand text-sm pr-8">${esc(opName(k))}</h2><p class="text-sm">${tp('done_prompt',p.lvl,max)}</p><input id="doneIn" type="number" min="0" max="${max}" inputmode="numeric" value="" placeholder="${cur}" class="text-center text-lg font-bold" onkeydown="if(event.key==='Enter'){event.preventDefault();doneSave('${k}')}else if(event.key==='Escape'){closeM()}"><div class="flex gap-2"><button type="button" class="btn bev flex-1" onclick="closeM()">✕</button><button type="button" class="btn bev flex-1" style="background:#ff8a1f;color:#070e3a" onclick="doneSave('${k}')">OK</button></div></section>`}
function doneSave(k){const p=S.ops[k],max=p?OP_MATCHES[p.lvl-1]:null;if(max==null){closeM();return}const raw=$('#doneIn')?.value??'';if(raw.trim()!=='')p.done=Math.min(max,Math.max(0,parseInt(raw,10)||0));UI.m=null;go()}
const kvDone=(k,p)=>p.lvl>=30?kv(t('done'),t('max_level')):`<div class="flex justify-between items-center"><span>${tp('done_lvl',p.lvl)}</span><span class="flex items-center gap-1"><b class="text-mand">${Math.min(p.done||0,OP_MATCHES[p.lvl-1])} / ${OP_MATCHES[p.lvl-1]}</b><button class="text-xs opacity-60 px-1" onclick="opDone('${k}')" aria-label="${t('edit_done')}">✎</button></span></div>`;
function dualSlider(k,lvl,tgt,max=30,kind='o'){const c=kind!=='o',dv=c?`<b class="text-mand text-right text-sm shrink-0" style="min-width:5.5rem"><span class="dv">${lvl} → ${tgt}</span> <small>${t('lvl_s')}</small></b>`:`<b class="text-mand w-16 text-right text-sm dv">${lvl} → ${tgt}</b>`;
return `<div class="flex items-center gap-2"><div class="dual${c?' lv':''}" data-k="${k}" data-max="${max}" data-kind="${kind}" style="--a:${(lvl-1)/(max-1)*100}%;--b:${(tgt-1)/(max-1)*100}%"><div class="dual-track"></div><div class="dual-fill"></div><input class="da" type="range" min="1" max="${max}" value="${lvl}" oninput="dualIn(this)" onchange="const d=this.closest('.dual');setTimeout(()=>dualCommit(d),0)"><input class="db" type="range" min="1" max="${max}" value="${tgt}" oninput="dualIn(this)" onchange="const d=this.closest('.dual');setTimeout(()=>dualCommit(d),0)"></div>${dv}${c?'':infoBtn('info_op_card')}</div>`}
let DUAL=null;
document.addEventListener('pointerdown',e=>{const d=e.target.closest&&e.target.closest('.dual');if(!d)return;const a=d.querySelector('.da'),b=d.querySelector('.db');DUAL={d,tied:a.value===b.value,x0:+a.value}},true);
const dualEnd=()=>{if(!DUAL)return;const d=DUAL.d;DUAL=null;setTimeout(()=>dualCommit(d),0)};
document.addEventListener('pointerup',dualEnd);document.addEventListener('pointercancel',dualEnd);
function dualIn(el){const d=el.closest('.dual'),a=d.querySelector('.da'),b=d.querySelector('.db'),w=el===a?0:1,v=+el.value;let x,y;
if(DUAL&&DUAL.d===d&&DUAL.tied){const T=DUAL.x0;if(v<T){x=v;y=T}else if(v>T){x=T;y=v}else{x=y=T}}
else{x=+a.value;y=+b.value;if(w===0&&x>y)y=x;if(w===1&&y<x)x=y}
a.value=x;b.value=y;d.style.setProperty('--a',(x-1)/(+d.dataset.max-1)*100+'%');d.style.setProperty('--b',(y-1)/(+d.dataset.max-1)*100+'%');d.parentNode.querySelector('.dv').textContent=x+' → '+y}
function dualCommit(d){const x=+d.querySelector('.da').value,y=Math.max(+d.querySelector('.db').value,x);
if(d.dataset.kind==='p'){if(!P||(x===P.lvl&&y===tgtC(P)))return;P.lvl=x;P.tgt=y;MODS.forEach((m,i)=>{if(m[0]>y)P.mods[i]=0;else if(x<m[0]&&P.mods[i]===1)P.mods[i]=2});render();return}
if(d.dataset.kind==='d'){if(x===D.lvl&&y===tgtC(D))return;D.lvl=x;D.tgt=y;MODS.forEach((m,i)=>{if(m[0]>y)D.mods[i]=0;else if(x<m[0]&&D.mods[i]===1)D.mods[i]=2});const dm=$('#dm');if(dm)dm.innerHTML=dBoxes();return}
if(d.dataset.kind==='c'){const c=byId(+d.dataset.k);if(!c)return;if(x===c.lvl&&y===tgtC(c))return;c.lvl=x;c.tgt=y;MODS.forEach((m,i)=>{if(m[0]>y)c.mods[i]=0;else if(x<m[0]&&c.mods[i]===1)c.mods[i]=2});go();return}
const p=S.ops[d.dataset.k];if(!p)return;
if(x===p.lvl&&y===tgtOf(p))return;
if(x!==p.lvl)p.done=0;p.lvl=x;p.tgt=y;OP_SKILLS.forEach((k,i)=>{if(x<k[0])p.sk[i]=0});go()}
function oSk(k,i,v){S.ops[k].sk[i]=+v;go()}


/* ---- Ressources actuelles ---- */
const resCard=()=>`<section class="card bev p-3 space-y-2">${hdr(t('current_res'),'info_res')}<div class="grid grid-cols-3 gap-2">${[[0,CR,t('cur_cr')],[1,AM,t('cur_up')],[2,HC,t('cur_hc')]].map(([i,icn,n])=>`<button type="button" class="text-xs flex flex-col gap-1 text-left min-w-0" style="touch-action:manipulation" onclick="resEdit(${i})" aria-label="${n}"><span class="text-base">${icn}</span><span style="display:block;width:100%;min-height:2.4rem;background:#070e3a;border:1px solid #b02bd6;padding:.4rem;color:#fff;font-size:16px;white-space:nowrap;overflow:hidden">${fmt(S.res[i])}</span></button>`).join('')}</div></section>`;
function resEdit(i){UI.m={t:'r',i};render()}
function resForm(i){const icn=[CR,AM,HC][i],n=[t('cur_cr'),t('cur_up'),t('cur_hc')][i];
return `<section class="card bev p-3 space-y-3 relative"><button type="button" class="absolute text-mag font-bold px-2 text-lg" style="top:6px;right:8px" onclick="closeM()" aria-label="${t('close')}">✕</button><h2 class="text-mand text-sm pr-8">${n}</h2><p class="text-sm">${fmt(S.res[i])} ${icn}</p><input id="resInp" type="number" min="0" max="${RES_MAX}" inputmode="numeric" value="" placeholder="${S.res[i]}" class="text-center text-lg font-bold" onkeydown="if(event.key==='Enter'){event.preventDefault();resSave(${i})}else if(event.key==='Escape'){closeM()}"><div class="flex gap-2"><button type="button" class="btn bev flex-1" onclick="closeM()">✕</button><button type="button" class="btn bev flex-1" style="background:#ff8a1f;color:#070e3a" onclick="resSave(${i})">OK</button></div></section>`}
function resSave(i){const raw=$('#resInp')?.value??'';if(raw.trim()!=='')S.res[i]=clampRes(raw);UI.m=null;go()}

/* ---- Onglet 3 : Récompenses ---- */
const CYC='<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>';
function statsHtml(){const mm=matchMin();
return `<section id="statsBlock" class="card bev p-3 space-y-2">${hdr(t('match_stats'),'info_stats')}
<div class="flex items-center gap-2 text-xs"><span class="w-28">${t('matches_day')}</span><input id="actS" type="range" min="1" max="${MAXACT}" value="${S.act}" oninput="actSync(this.value)"><b id="actV" class="text-mand w-12 text-right">${S.act}</b></div>
<div class="flex items-center gap-2 text-xs"><span class="w-28">${t('play_time_day')}</span><input id="timeS" type="range" min="${mm}" max="${MAXACT*mm}" step="${mm}" value="${S.act*mm}" oninput="timeSync(this.value)"><b id="timeV" class="text-mand w-20 text-right">${hm(S.act*mm)}</b></div>
<div id="crp" class="text-sm text-right"></div></section>`}

function vEval(){const ms=Math.max(0,nextReset(Date.now())-Date.now()),nr=`${Math.floor(ms/864e5)}${t('unit_d')} ${Math.floor(ms%864e5/36e5)}${t('unit_h')}`;
const vip=(n,l)=>`<div class="flex items-center gap-2"><label class="flex items-center gap-2 text-sm flex-1"><input type="checkbox" ${S.bps===n?'checked':''} onchange="bpStd(${n},this.checked)"> ${l}</label><button class="cycle-btn ${S.bpr===n?'on':''}" onclick="bpRec(${n})" aria-pressed="${S.bpr===n}" aria-label="${t('recurrence')} ${l}" title="${t('recurrence')}">${CYC}</button></div>`;
return `<section class="card bev p-3 space-y-1">${hdr(t('farm_est'),'info_farm')}<div id="net" class="text-sm space-y-1"></div></section>`+resCard()
+`<section class="card bev p-3 space-y-2"><div class="flex justify-between items-center"><h2 class="text-mand text-sm">${t('battle_pass')}</h2><span class="flex items-center gap-1">${infoBtn('info_bp')}<span class="text-xs text-mand font-bold">${nr}</span></span></div>${bpSlider()}${vip(1,t('bp_vip1'))}${vip(2,t('bp_vip2'))}<div id="bpr" class="text-sm space-y-1"></div></section>`
+statsHtml()}
function applyAct(n){S.act=Math.max(1,Math.min(MAXACT,Math.round(n)||1));save();const mm=matchMin(),a=$('#actS'),t=$('#timeS'),av=$('#actV'),tv=$('#timeV');if(a)a.value=S.act;if(t)t.value=S.act*mm;if(av)av.textContent=S.act;if(tv)tv.textContent=hm(S.act*mm);upd3()}
function actSync(v){applyAct(+v)}
function timeSync(v){applyAct((+v)/matchMin())}
function bpRec(n){S.bpr=S.bpr===n?0:n;go()}
function bpSlider(){return `<div class="flex items-center gap-2"><input type="range" min="1" max="${BP_MAX}" value="${S.bpl}" oninput="this.nextElementSibling.textContent=this.value" onchange="setTimeout(()=>bpLvl(+this.value),0)"><b class="text-mand w-8 text-right">${S.bpl}</b></div>`}
function bpLvl(v){S.bpl=Math.max(1,Math.min(BP_MAX,v));go()}
function bpStd(n,ck){S.bps=ck?n:0;go()}
const bpLine=(l,v,b)=>{const p=[];if(v[0]||(!v[1]&&!v[2]))p.push(fmt(v[0])+' '+CR);if(v[1])p.push(fmt(v[1])+' '+AM);if(v[2])p.push(fmt(v[2])+' '+HC);return `<div class="flex justify-between gap-2 ${b?'text-mand font-bold':''}"><span>${l}</span><span class="text-right">${p.join(' · ')}</span></div>`};
const parts=v=>{const p=[];if(v[0]||(!v[1]&&!v[2]))p.push(fmt(v[0])+' '+CR);if(v[1])p.push(fmt(v[1])+' '+AM);if(v[2])p.push(fmt(v[2])+' '+HC);return p.join(' · ')};
const expRow=(l,v,on,k)=>`<div class="flex justify-between gap-2 items-center ${on?'':'opacity-50'}"><label class="flex items-center gap-2"><input type="checkbox" ${on?'checked':''} onchange="incTog('${k}',this.checked)"><span>${l}</span></label><span class="text-right ${on?'':'line-through'}">${parts(v)}</span></div>`;
function incTog(k,v){S.inc[k]=v?1:0;save();upd3()}
function upd3(){const e=$('#net');if(!e)return;const c=calc();
const cp=$('#crp');if(cp)cp.innerHTML=`<b class="text-mand">${fmt(crDay())} ${CR} / j</b>`;
$('#bpr').innerHTML=bpLine(t('already'),bpGot())+bpLine(t('bp_left'),bpRest(),1);
const sep='<hr class="border-mag/40 my-1">';
const bpL=t('battle_pass')+(c.k?' '+tp('bp_done',c.k):'');
const ICO=[CR,AM,HC];
const dd=i=>c.need[i]===0?'—':c.dR[i]===null?t('gt10y'):`${c.dR[i]} ${t('unit_d')}`;
const dRow=`<div class="text-xs">${t('time_per_res')}</div><div class="flex justify-around gap-2 text-center">${[0,1,2].map(i=>`<div class="flex-1"><b class="text-mand">${dd(i)}</b><div>${ICO[i]}</div></div>`).join('')}</div>`;
const ex=c.surplus.map((x,i)=>x>0?fmt(x)+' '+ICO[i]:null).filter(Boolean);
const exLine=(c.D!==null&&ex.length)?`<div class="flex justify-between gap-2 text-emerald-400 font-bold"><span>${t('est_surplus')}</span><span class="text-right">${ex.join(' · ')}</span></div>`:'';
const hasRes=!!(c.res[0]||c.res[1]||c.res[2]);
const showOpRow=!c.allMax&&(c.op[0]||c.op[1]);
const det=(hasRes?row(t('current_res'),c.res)+row(t('left_to_farm'),c.left,1)+sep:'')
+row(t('daily_cr'),[c.farm,0])+row(bpL,c.bp)+((c.bpVip1[0]||c.bpVip1[1]||c.bpVip1[2])?row(t('bp_vip1_row'),c.bpVip1):'')+((c.bpVip2[0]||c.bpVip2[1]||c.bpVip2[2])?row(t('bp_vip2_row'),c.bpVip2):'')+(showOpRow?row(t('reward_op'),c.op):'')+row(t('reward_total'),c.tot,1)+exLine;
const tipLine=c.bestOp?`<div class="flex justify-between gap-2 text-xs text-emerald-400"><span>${t('tip_title')}</span><b class="text-right">${tp('tip_play',esc(c.bestOp)).replace(/\s*[:：]\s*$/,'')}</b></div>`:'';
e.innerHTML=expRow(t('exp_chars'),c.dc,c.inc.ch,'ch')+(c.allMax?'':expRow(t('exp_ops'),c.dop,c.inc.op,'op'))+row(t('exp_total'),c.need,1)
+`<button class="btn bev w-full text-xs" onclick="toggleT('f')">${UI.t.f?'▲ '+t('hide_details'):'▼ '+t('details_est')}</button>`
+(UI.t.f?`<div class="space-y-1 border-t border-mag/40 pt-2">${det}</div>`:'')
+sep+kv(t('est_time'),c.D===null?t('more10y'):`${c.D} ${t('unit_d')} (${hm(c.Mtot*matchMin())})`)+tipLine
+sep+dRow}

const GEAR='<svg viewBox="0 0 24 24" class="w-7 h-7" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="6.5" stroke-width="2.4"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><g stroke-width="3.4"><line x1="12" y1="1.8" x2="12" y2="5.4"/><line x1="12" y1="1.8" x2="12" y2="5.4" transform="rotate(45 12 12)"/><line x1="12" y1="1.8" x2="12" y2="5.4" transform="rotate(90 12 12)"/><line x1="12" y1="1.8" x2="12" y2="5.4" transform="rotate(135 12 12)"/><line x1="12" y1="1.8" x2="12" y2="5.4" transform="rotate(180 12 12)"/><line x1="12" y1="1.8" x2="12" y2="5.4" transform="rotate(225 12 12)"/><line x1="12" y1="1.8" x2="12" y2="5.4" transform="rotate(270 12 12)"/><line x1="12" y1="1.8" x2="12" y2="5.4" transform="rotate(315 12 12)"/></g></svg>';
const TABS=[['assets/tanks.png','tab_hangar'],['assets/iconhank.png','tab_ops'],['assets/trophy.png','tab_rewards']];   // indices conservés : 0 Hangar, 1 Opérateurs, 2 Récompenses ; 3 = Paramètres (bouton #setBtn de l'en-tête)
function render(){checkBpReset();
if(S.hideOps===1&&S.tab===1)S.tab=0;
if(!(S.tab>=0&&S.tab<=3))S.tab=0;
const maxed=canHideOps();if(!maxed&&S.opsHideAsk){S.opsHideAsk=0;save()}
if(!UI.m&&maxed&&!S.hideOps&&!S.opsHideAsk)UI.m={t:'h'};
const nv=$('#nav');nv.className='fixed bottom-0 inset-x-0 grid '+(S.hideOps===1?'grid-cols-2':'grid-cols-3')+' bg-royal border-t-2 border-mag';
nv.innerHTML=TABS.map((tb,i)=>[tb,i]).filter(([,i])=>!(i===1&&S.hideOps===1)).map(([tb,i])=>`<button onclick="S.tab=${i};UI.m=null;go()" class="py-2 ttl text-[9px] flex flex-col items-center justify-start gap-1 min-w-0 ${S.tab===i?'text-mand bg-night':'opacity-70'}"><span class="w-7 h-7 flex items-center justify-center"><img src="${tb[0]}" alt="" class="w-7 h-7 object-contain"></span><span class="leading-none">${t(tb[1])}</span></button>`).join('');
const sb=$('#setBtn');if(sb){sb.innerHTML=GEAR;sb.className='p-1 '+(S.tab===3?'text-mand':'opacity-70');sb.setAttribute('aria-label',t('tab_settings'));sb.title=t('tab_settings')}
document.documentElement.lang=S.lang;const ib=$('#infoBtn');if(ib){ib.setAttribute('aria-label',t('about_title'));ib.title=t('about_title')}
$('#app').innerHTML=[vHangar,vOps,vEval,vSet][S.tab]();[,,upd3][S.tab]?.();renderModal()}
function ioHtml(){return `<section class="card bev p-3 space-y-2">${hdr(t('backup'),'info_save')}<div class="flex gap-2"><button class="btn bev" onclick="expZip()">${t('export')}</button><button class="btn bev" onclick="pickFile('.zip',impZip)">${t('import')}</button></div></section>`}
function bpSetHtml(){const ms=Math.max(0,nextReset(Date.now())-Date.now()),dd=Math.floor(ms/864e5),hh=Math.floor(ms%864e5/36e5);
return `<section class="card bev p-3 space-y-2"><h2 class="text-mand text-sm">${t('battle_pass')}</h2>
<p class="text-xs opacity-70">${t('bp_set_desc')}</p>
<div class="flex gap-2"><label class="text-xs flex-1 flex justify-between items-center gap-2"><span>${t('days_left')}</span><input id="bpcD" type="number" step="1" min="0" max="45" value="${dd}" style="width:5rem" onchange="bpcSetRemaining()"></label><label class="text-xs flex-1 flex justify-between items-center gap-2"><span>${t('hours_left')}</span><input id="bpcH" type="number" step="1" min="0" max="23" value="${hh}" style="width:5rem" onchange="bpcSetRemaining()"></label></div></section>`}
function dispHtml(){return `<section class="card bev p-3 space-y-2"><h2 class="text-mand text-sm">${t('icons_panel')}</h2><div class="text-xs">${t('icons_per_row')}</div><div class="grid grid-cols-5 gap-2">${[5,4,3,2,1].map(n=>`<button class="btn bev" ${S.cols===n?'style="background:#ff8a1f;color:#070e3a" ':''}aria-pressed="${S.cols===n}" onclick="setCols(${n})">${n}</button>`).join('')}</div></section>`}
function setCols(n){S.cols=n;go()}
/* ---- Boutons d'information contextuels (icône « i » identique au bouton À propos) ---- */
const INFO_SVG='<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><line x1="12" y1="11" x2="12" y2="17"/><circle cx="12" cy="7.5" r=".6" fill="currentColor"/></svg>';
const infoBtn=key=>`<button type="button" class="text-mand opacity-80 p-1 shrink-0" onclick="event.stopPropagation();showInfo('${key}')" aria-label="${esc(t(key+'_t'))}" title="${esc(t(key+'_t'))}">${INFO_SVG}</button>`;
const hdr=(title,key)=>`<div class="flex justify-between items-center"><h2 class="text-mand text-sm">${title}</h2>${infoBtn(key)}</div>`;
const showInfo=key=>{UI.m={t:'n',k:key};render()};
function infoHtml(k){return `<section class="card bev p-3 space-y-2 relative"><button class="absolute text-mag font-bold px-2 text-lg" style="top:6px;right:8px" onclick="closeM()" aria-label="${t('close')}">✕</button><h2 class="text-mand text-sm pr-8">${t(k+'_t')}</h2><p class="text-sm">${t(k+'_b')}</p></section>`}
function aboutHtml(){return `<section class="card bev p-3 space-y-2 relative"><button class="absolute text-mag font-bold px-2 text-lg" style="top:6px;right:8px" onclick="closeM()" aria-label="${t('close')}">✕</button><h2 class="text-mand text-sm pr-8">${t('about_title')}</h2>
<p class="text-xs font-bold">${t('about_copy')}</p>
<p class="text-xs opacity-80 leading-relaxed">${t('about_desc')}</p>
<p class="text-xs text-mand font-bold text-right">— Kayden</p>
<div class="flex justify-center gap-3 pt-1"><a class="w-11 h-11 inline-flex items-center justify-center bg-night border border-mag bev" href="https://youtube.com/@kayden-x4x" target="_blank" rel="noopener noreferrer" aria-label="${t('contact_yt')}" title="${t('contact_yt')}"><svg viewBox="0 0 24 24" class="w-6 h-6" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#ff0000"/><polygon points="10 8.8 16 12 10 15.2" fill="#fff"/></svg></a><a class="w-11 h-11 inline-flex items-center justify-center bg-night border border-mag bev text-mand" href="mailto:kayden-tank-a-boom.customer234@aleeas.com" aria-label="${t('contact_mail')}" title="${t('contact_mail')}"><svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg></a></div>
<button type="button" class="w-full text-xs opacity-60 underline pt-1" onclick="openM('u')">${t('notes_btn')}</button></section>`}
function notesHtml(){return `<section class="card bev p-3 space-y-2 relative"><button class="absolute text-mag font-bold px-2 text-lg" style="top:6px;right:8px" onclick="closeM()" aria-label="${t('close')}">✕</button><h2 class="text-mand text-sm pr-8">${t('notes_title')}</h2><ul class="list-disc pl-4 text-sm space-y-1">${t('notes_body').split('\n').map(l=>`<li>${l}</li>`).join('')}</ul>${UI.m&&UI.m.auto?`<button class="btn bev w-full" onclick="closeM()">${t('close')}</button>`:`<button class="btn bev w-full" onclick="openM('i')">${t('back')}</button>`}</section>`}
/* ---- Masquage de l'onglet Opérateurs ---- */
function hideAskHtml(){return `<section class="card bev p-3 space-y-3"><h2 class="text-mand text-sm">${t('tab_ops')}</h2><p class="text-sm">${t('hide_ops_ask')}</p><div class="flex gap-2"><button type="button" class="btn bev flex-1" onclick="hideAsk(0)">${t('no')}</button><button type="button" class="btn bev flex-1" style="background:#ff8a1f;color:#070e3a" onclick="hideAsk(1)">${t('yes')}</button></div></section>`}
function hideAsk(y){if(y){S.hideOps=1;if(S.tab===1)S.tab=0}else S.opsHideAsk=1;UI.m=null;go()}
function setHideOps(v){S.hideOps=v?1:0;if(!v)S.opsHideAsk=1;if(S.hideOps&&S.tab===1)S.tab=0;go()}
function opsTabHtml(){if(!canHideOps()&&!S.hideOps)return '';return `<section class="card bev p-3 space-y-2"><h2 class="text-mand text-sm">${t('tab_ops')}</h2><label class="flex items-center gap-2 text-sm"><input type="checkbox" ${S.hideOps?'checked':''} onchange="setHideOps(this.checked)"> ${t('hide_ops_opt')}</label></section>`}
function langHtml(){return `<section class="card bev p-3 space-y-2"><h2 class="text-mand text-sm">${t('language')}</h2><select onchange="setLang(this.value)" aria-label="${t('language')}">${Object.entries(LANG_META).map(([c,m])=>`<option value="${c}"${S.lang===c?' selected':''}>${m.name}</option>`).join('')}</select></section>`}
function setLang(v){if(LANG_META.hasOwnProperty(v)){S.lang=v;go()}}
function vSet(){return `<h1 class="ttl text-mand text-sm">${t('tab_settings')}</h1>${langHtml()}${dispHtml()}${opsTabHtml()}${bpSetHtml()}${ioHtml()}`}
function download(b,n){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function pickFile(acc,cb){const i=document.createElement('input');i.type='file';i.accept=acc;i.style.display='none';document.body.appendChild(i);i.onchange=()=>{const f=i.files[0];i.remove();if(f)cb(f)};i.click()}
async function expZip(){if(typeof JSZip==='undefined'){alert(t('zip_missing'));return}try{const z=new JSZip();const chars=S.chars.map(({img,...r})=>{if(!img)return r;const f=`images/${r.id}.jpg`;z.file(f,img.split(',')[1],{base64:true});return{...r,imgFile:f}});z.file('data.json',JSON.stringify({...S,chars}));download(await z.generateAsync({type:'blob'}),'tank-a-boom-sauvegarde.zip')}catch(e){alert(t('export_fail')+e.message)}}
async function impZip(f){if(typeof JSZip==='undefined'){alert(t('zip_missing'));return}try{const z=await JSZip.loadAsync(f);const df=z.file('data.json');if(!df)throw new Error('data.json absent');const o=JSON.parse(await df.async('string'));if(!Array.isArray(o.chars))throw new Error('format invalide');
o.chars=await Promise.all(o.chars.map(async c=>{const{imgFile,...r}=c;if(imgFile&&z.file(imgFile)){return{...r,img:'data:image/jpeg;base64,'+await z.file(imgFile).async('base64')}}return{...r,img:r.img||null}}));
S={...def(),...o};fixS();fixRes();fixInc();fixLang();fixStats();fixHide();checkBpReset();go();alert(t('import_ok'))}catch(e){alert(t('import_fail')+e.message)}}
setInterval(()=>checkBpReset(Date.now(),true),15000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)touchSeen();else checkBpReset(Date.now(),true)});
addEventListener('pagehide',touchSeen);
if(needNotes)UI.m={t:'u',auto:1};   // avant le premier rendu : passe devant l'invite de masquage de l'onglet Opérateurs
render();
/* ---- Cache des images : service worker (sw.js), nécessite HTTPS (GitHub Pages) ---- */
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
