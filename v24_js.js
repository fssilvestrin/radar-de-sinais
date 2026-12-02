/* ===== calendário: descanso, jogos recentes e próximo compromisso (só jogos com sinal) ===== */
const CK=()=>'rt_cal_'+day()+sfx();
async function fetchCal(tid){const all=LS.get(CK(),{});if(all[tid])return all[tid];
 if(demo()){const now=Date.now()/1000,r=(tid*7)%5;all[tid]={last:[0,1,2,3,4].map(i=>({ts:now-86400*(3+r+i*4),c:i%2?'Copa':'Liga',fid:tid*100+i})),next:[{ts:now+86400*(2+r),c:r%2?'Champions League':'Liga'}]};LS.set(CK(),all);return all[tid]}
 if(!isPro()||LS.get('rt_cal_blocked','')===day()||!budgetOk(4))return null;
 try{const L=await api('fixtures?team='+tid+'&last=5'),N=await api('fixtures?team='+tid+'&next=3');
  const m=x=>({ts:x.fixture?.timestamp,c:x.league?.name||'',fid:x.fixture?.id});
  all[tid]={last:(L||[]).map(m).sort((a,b)=>b.ts-a.ts),next:(N||[]).map(m).sort((a,b)=>a.ts-b.ts)};LS.set(CK(),all);return all[tid]}
 catch(e){if(planBlocked(e))LS.set('rt_cal_blocked',day());return null}}
function calOf(f){const all=LS.get(CK(),{}),ko=f.fixture.timestamp,side=T=>{const c=all[T.id];if(!c)return null;
  const prev=c.last.filter(x=>x.ts&&x.ts<ko-3600),nx=c.next.filter(x=>x.ts>ko+3600&&x.fid!==f.fixture.id);
  return{t:T,rest:prev.length?Math.round((ko-prev[0].ts)/86400):null,n14:prev.filter(x=>x.ts>=ko-14*86400).length,next:nx[0]?{d:Math.round((nx[0].ts-ko)/86400),c:nx[0].c}:null}};
 const h=side(f.teams.home),a=side(f.teams.away);return h||a?{h,a}:null}
const bigComp=c=>/champions|europa|conference|libertadores|sudamericana|copa|cup|pokal|coppa|coupe|taça|beker|rey/i.test(c||'');
function calHtml(f){const C=calOf(f);if(!C)return'';const one=x=>{if(!x)return'';const tired=x.rest!=null&&x.rest<=3||x.n14>=4;
  return '<span><em>'+esc(x.t.name)+'</em> '+(x.rest!=null?'<b class="'+(tired?'wa':'')+'">'+x.rest+(x.rest===1?' dia':' dias')+' de descanso</b>':'')+(x.n14?' · '+x.n14+(x.n14===1?' jogo':' jogos')+' em 14 dias':'')+(x.next&&x.next.d<=4?' · <b class="'+(bigComp(x.next.c)?'wa':'')+'">'+esc(x.next.c)+' em '+x.next.d+(x.next.d===1?' dia':' dias')+'</b>':'')+'</span>'};
 return '<div class="calb"><b class="cal-h">Calendário</b>'+one(C.h)+one(C.a)+'</div>'}
function calTxt(f){const C=calOf(f);if(!C)return'';const one=x=>x?'\n'+x.t.name+': '+(x.rest!=null?x.rest+' dias de descanso':'')+(x.n14?', '+x.n14+' jogos em 14 dias':'')+(x.next&&x.next.d<=4?', '+x.next.c+' em '+x.next.d+' dias':''):'';return '\n\n📅 Calendário'+one(C.h)+one(C.a)}
let calBusy=false;
async function calTick(){if(calBusy||busy||!sigs.length)return;if(!demo()&&!isPro())return;calBusy=true;
 try{const now=Date.now()/1000,hid=new Set(LS.get('rt_hide_'+day(),[])),all=LS.get(CK(),{}),T=[];
  sigs.forEach(s=>{if(hid.has(s.k)||s.f.fixture.timestamp<now-600)return;[s.f.teams.home.id,s.f.teams.away.id].forEach(t=>{if(!all[t]&&!T.includes(t))T.push(t)})});
  let n=0;for(const t of T){if(n>=12||busy)break;if(!(await fetchCal(t))&&!demo())break;n++}
  if(n)render()}catch(e){}finally{calBusy=false}}

/* ===== rotação: titulares que mudaram em relação ao último jogo ===== */
const PLK=()=>'rt_plu_'+day()+sfx();
async function prevXI(tid,fid){const P=LS.get(PLK(),{}),k=tid+':'+fid;if(P[k])return P[k];
 if(demo()){P[k]=[...Array(11)].map((_,i)=>i+(tid%3));LS.set(PLK(),P);return P[k]}
 if(!budgetOk(2))return null;
 try{const r=await api('fixtures/lineups?fixture='+fid),x=(r||[]).find(q=>q.team?.id===tid);if(!x)return null;P[k]=(x.startXI||[]).map(p=>p.player?.id).filter(Boolean);LS.set(PLK(),P);return P[k]}catch(e){return null}}
async function rotFor(fid){const lu=LS.get(LK(),{}),L=lu[fid];if(!L)return;const s=sigs.find(x=>x.f.fixture.id===fid);if(!s)return;let ch=false;
 for(const side of L){if(side.chg!=null||!side.t)continue;let c=LS.get(CK(),{})[side.t];if(!c)c=await fetchCal(side.t);
  const pf=c&&c.last.find(x=>x.ts<s.f.fixture.timestamp-3600&&x.fid&&x.fid!==fid);if(!pf){side.chg=-1;ch=true;continue}
  const px=await prevXI(side.t,pf.fid);if(!px||!px.length){side.chg=-1;ch=true;continue}
  const cur=side.xid&&side.xid.length?side.xid:(demo()?[...Array(11)].map((_,i)=>i+(side.t%5)):[]);side.chg=cur.filter(id=>!px.includes(id)).length;side.pc=pf.c;ch=true}
 if(ch){lu[fid]=L;LS.set(LK(),lu)}}
const rotTxt=x=>x&&x.chg>=0?(x.chg===0?'mesmo time do último jogo':x.chg+(x.chg===1?' mudança':' mudanças')+' em relação ao último jogo'):'';

/* ===== minuto dos gols (estatística da temporada na liga) ===== */
const tstMem={};
async function teamMin(tid,lid,season){const k='tst:'+tid+':'+lid+':'+season;if(tstMem[k])return tstMem[k];let c=null;try{c=await idb.get(k)}catch(e){}
 if(c&&Date.now()-c.t<7*864e5){tstMem[k]=c;return c}
 if(demo()||!isPro()||LS.get('rt_tst_blocked','')===day()||!budgetOk(3))return c||null;
 try{const r=await api('teams/statistics?league='+lid+'&season='+season+'&team='+tid),G=r&&r.goals;if(!G)return c||null;
  const sum=(M,keys)=>keys.reduce((a,q)=>a+(+(M&&M[q]&&M[q].total)||0),0),K1=['0-15','16-30','31-45'],K75=['76-90','91-105'],ALL=['0-15','16-30','31-45','46-60','61-75','76-90','91-105','106-120'];
  const tot=sum(G.for?.minute,ALL)+sum(G.against?.minute,ALL);
  c={t:Date.now(),n:tot,p1t:tot?(sum(G.for?.minute,K1)+sum(G.against?.minute,K1))/tot*100:null,p75:tot?(sum(G.for?.minute,K75)+sum(G.against?.minute,K75))/tot*100:null};
  tstMem[k]=c;try{await idb.set(k,c)}catch(e){}return c}
 catch(e){if(planBlocked(e))LS.set('rt_tst_blocked',day());return c||null}}
async function minMetrics(rows){let used=0;const R=rows.filter(r=>!r.f._cup);
 for(const r of R){const lid=r.f.league.id,S=r.f.league.season||new Date().getFullYear();const before=rc();
  const h=await teamMin(r.f.teams.home.id,lid,S),a=await teamMin(r.f.teams.away.id,lid,S);used+=rc()-before;
  if(h&&h.n>=8){r.v.h_gols_pos75_pct=r1(h.p75)}if(a&&a.n>=8){r.v.a_gols_pos75_pct=r1(a.p75)}
  if(h&&a&&h.n>=8&&a.n>=8){r.v.gols_1t_pct=r1((h.p1t+a.p1t)/2);r.v.gols_pos75_pct=r1((h.p75+a.p75)/2)}}
 return used}
