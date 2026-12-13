/* ===== previsões guardadas de forma enxuta (só o que o app usa) ===== */
function slimPred(p){if(!p||!p.teams)return p||{};
 const T=t=>t?{id:t.id,name:t.name,last_5:t.last_5?{goals:t.last_5.goals}:undefined,league:t.league?{form:t.league.form,fixtures:t.league.fixtures,goals:t.league.goals?{for:{average:t.league.goals.for?.average},against:{average:t.league.goals.against?.average}}:undefined,failed_to_score:t.league.failed_to_score,clean_sheet:t.league.clean_sheet}:undefined}:t;
 return{predictions:p.predictions?{percent:p.predictions.percent,under_over:p.predictions.under_over}:undefined,teams:{home:T(p.teams.home),away:T(p.teams.away)},
  h2h:(p.h2h||[]).map(f=>({fixture:{status:{short:f.fixture?.status?.short}},goals:f.goals,score:{halftime:f.score?.halftime}}))}}

/* ===== prévia de amanhã ===== */
const tmrDay=()=>ymd(new Date(Date.now()+864e5)),yDay=()=>ymd(new Date(Date.now()-864e5)),TMK=()=>'rt_tmr_'+tmrDay()+sfx();
let tmrSigs=[],tmrBusy=false,tmrTxt='';
const slimFx=f=>({fixture:{id:f.fixture.id,timestamp:f.fixture.timestamp,status:{short:'NS'}},league:{id:f.league.id,name:f.league.name,country:f.league.country,season:f.league.season,label:f.league.label,flag:f.league.flag||null},teams:{home:{id:f.teams.home.id,name:f.teams.home.name},away:{id:f.teams.away.id,name:f.teams.away.name}},_cup:!!f._cup});
function tmrBuild(){const c=LS.get(TMK(),null);tmrSigs=[];if(!c||!c.fx)return;const act=strats.filter(s=>s.ativo&&!s.sombra);
 c.fx.forEach(f=>{const x=c.x[f.fixture.id];if(!x)return;const v=unpackV(x),cx=c.ctx[f.fixture.id]||null;
  pickHits(act.filter(st=>okSt(st,v)),v).keep.forEach(st=>{if(!st.sombra)tmrSigs.push({k:'t'+f.fixture.id+':'+st.id,f,st,v,ctx:cx,prev:true})})});
 try{tmrSigs.forEach(x=>{if(x.fz==null)x.fz=forca(x)});tmrSigs=capSigs(tmrSigs,false,tmrDay()).keep}catch(e){_ce(e)}
 tmrSigs.forEach(s=>s.fz=forca(s))}
function tmrMsg(t){tmrTxt=t;if(viewDay===tmrDay())tmrBarUI()}
function tmrBarUI(){const el=$('#tmrBar');if(!el)return;const on=viewDay===tmrDay();el.hidden=!on;if(!on)return;const c=LS.get(TMK(),null);
 const est=Math.min(+cfg.maxPre||90,90);
 $('#tmrTx').innerHTML=tmrBusy?esc(tmrTxt||'Calculando a prévia…'):c?'<b>Prévia</b> calculada às '+new Date(c.t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' com os dados de hoje · '+c.fx.length+' de '+c.n+' jogos analisados. Os sinais podem mudar na análise de amanhã.':
  demo()?'A prévia de amanhã precisa da chave da API.':isPro()?'A prévia de amanhã ainda não foi calculada (ela roda sozinha depois da 2ª análise).':'A prévia de amanhã ainda não foi calculada. Custa 1 requisição por jogo (até '+est+' hoje).';
 const b=$('#tmrGo');b.hidden=demo();b.disabled=tmrBusy||busy;b.textContent=tmrBusy?'Calculando…':c?'Atualizar prévia':'Calcular prévia'}
async function tmrRun(manual){if(tmrBusy||busy||demo())return;const D=tmrDay();tmrBusy=true;tmrMsg('Buscando os jogos de amanhã…');
 try{const fx0=await api('fixtures?date='+D+'&timezone='+TZ()+'');
  const pool=fx0.filter(f=>{const l=lgOf(f.league);if(l){f.league.label=l.pais+' · '+l.nome;f._t=l.tier;f._o=l.ord;f._cup=!!l.cup}return!!l&&f.fixture.status.short==='NS'}).sort((a,b)=>a._t-b._t||a._o-b._o||a.fixture.timestamp-b.fixture.timestamp);
  const cap=isPro()?(+cfg.maxPre||400):Math.min(+cfg.maxPre||90,Math.max(0,(+cfg.limite||100)-rc()-reserva()-10));
  const todo=pool.slice(0,cap),out={t:Date.now(),n:pool.length,fx:[],x:{},ctx:{}},tp={};let i=0;
  for(const f of todo){i++;tmrMsg('Prevendo amanhã: '+i+' de '+todo.length+' jogos…');if(!budgetOk(2))break;let p;try{p=(await api('predictions?fixture='+f.fixture.id))[0]||{}}catch(e){break}
   out.fx.push(slimFx(f));tp[f.fixture.id]=slimPred(p);out.x[f.fixture.id]=Object.assign(metrics(p),f._cup?minCopa(p):{_cup:0});out.ctx[f.fixture.id]={h:altCtx(p.teams?.home),a:altCtx(p.teams?.away)}}
  /* as previsões de amanhã ficam guardadas para a análise de amanhã não baixar tudo de novo */
  try{const ck='rt_pre_'+D+sfx(),c0=LS.get(ck,{fx:null,pred:{}});Object.assign(c0.pred,tp);LS.set(ck,c0)}catch(e){logErr('amanhã',e)}
  const lgs=[...new Map(out.fx.filter(f=>!f._cup).map(f=>[f.league.id,f.league.season||new Date().getFullYear()])).entries()];
  if(lgs.length){tmrMsg('Calculando força dos times…');const L=await lgModels(lgs);out.fx.forEach(f=>applyModel(out.x[f.fixture.id],L.out[f.league.id],f.teams.home.id,f.teams.away.id,true))}
  if(lgs.length&&isPro()&&LS.get('rt_tab_blocked','')!==day()){tmrMsg('Buscando tabelas…');try{const tb=await tables(new Map(lgs));out.fx.forEach(f=>{const t=tb.out[f.league.id];if(!t)return;const ch=ctx(t,f.teams.home.id),ca=ctx(t,f.teams.away.id),v=out.x[f.fixture.id],o=out.ctx[f.fixture.id];
    out.ctx[f.fixture.id]={h:cxMerge(o.h,ch),a:cxMerge(o.a,ca)};v.h_posicao=ch?.rank??null;v.a_posicao=ca?.rank??null;v.h_sem_objetivo=ch?.so??null;v.a_sem_objetivo=ca?.so??null;v.dif_posicao=ch&&ca?Math.abs(ch.rank-ca.rank):null})}catch(e){_ce(e)}}
  const lazyS=strats.filter(s=>s.ativo&&s.condicoes.some(x=>LAZY.has(x.m)));
  if(isPro()&&lazyS.length)for(const f of out.fx){const v=out.x[f.fixture.id];if(!lazyS.some(s=>s.condicoes.filter(x=>!LAZY.has(x.m)).every(x=>test(x,v))))continue;
   tmrMsg('Buscando quem marca primeiro: '+f.teams.home.name+'…');try{const o=await firstPct(f);if(o.blocked)break;v.h_marcou_primeiro_casa_pct=o.pct}catch(e){break}}
  for(const id in out.x)out.x[id]=packV(out.x[id]);
  Object.keys(localStorage).filter(k=>/^rt_tmr_\d/.test(k)&&k.slice(7,17)<D).forEach(k=>localStorage.removeItem(k));
  LS.set(TMK(),out);LS.set('rt_tmr_done',day());tmrBuild();
  if(manual)toast(tmrSigs.length+(tmrSigs.length===1?' sinal previsto':' sinais previstos')+' para amanhã');
  else if(tmrSigs.length)deskNotify('Prévia de amanhã',tmrSigs.length+(tmrSigs.length===1?' sinal previsto':' sinais previstos')+' em '+new Set(tmrSigs.map(s=>s.f.fixture.id)).size+' jogos.')}
 catch(e){if(manual)toast('Não consegui calcular a prévia: '+e.message)}finally{tmrBusy=false;tmrMsg('');render()}}

try{tmrBuild()}catch(e){_ce(e)}
/* atualização automática */
function updUI(u){if(!DESK)return;u=u||{};const bar=$('#updBar');if(!bar)return;bar.hidden=u.state!=='ready';{const b=$('#bAj');if(b)b.classList.toggle('has-upd',u.state==='ready'||u.state==='available'||u.state==='downloading')}
 if(u.state==='ready')$('#updTx').innerHTML='<b>Versão '+esc(u.ver)+' pronta.</b> Reinicie para atualizar — leva alguns segundos e seus dados continuam iguais.';
 const st=$('#updSt');if(st)st.textContent='Versão atual '+(u.cur||'')+' · '+({checking:'procurando…',downloading:'baixando a '+u.ver+' ('+(u.pct||0)+'%)',ready:'versão '+u.ver+' pronta para instalar',none:'você está na versão mais recente',error:'não consegui verificar ('+(u.err||'')+')',idle:'ainda não verificado'}[u.state]||'');
 const b=$('#updChk');if(b)b.disabled=u.state==='checking'||u.state==='downloading'}
if(DESK&&window.radar.onUpd){window.radar.onUpd(updUI);try{updUI(window.radar.updGet())}catch(e){_ce(e)}
 $('#updGo').addEventListener('click',()=>{const b=$('#updGo');b.disabled=true;b.textContent='Instalando…';window.radar.updInstall()});
 $('#updChk').addEventListener('click',()=>window.radar.updCheck())}
/* ===== resultado em % da banca ===== */
function histVal(e){const st=strats.find(s=>s.id===e.s);if(!st||isLay(st))return null;const fj=fairOf({st,v:e.v||{}}),o=e.oe!=null?e.oe:oddOfEntry({s:e.s,d:e.d,fid:e.fid});if(!fj||!(o>1))return null;return isLay(st)?o<=fj:o>=fj}
let vF=LS.get('rt_vf',false);
const fNames=()=>filt.map(id=>(strats.find(x=>x.id===id)||{}).nome||id).join(' + ');
const hsig=e=>e.d+'|'+e.s+'|'+(e.fid??e.j??'');
const plTxt=x=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(2).replace('.',',')+'%';
function plUI(A){const el=$('#plBox');if(!el)return;const days=[...new Set(A.filter(e=>!e.sh).map(e=>e.d))].sort();
 if(!days.length){['kPr','kDp','kMd'].forEach(id=>{const b=$('#'+id);if(b){b.textContent='—';b.className=''}});el.innerHTML='<p class="note" style="margin:0">Nenhum resultado conferido no período'+(stF.length?' para '+(stF.length>1?'estas estratégias':'esta estratégia'):'')+'.</p>';return}
 const keyset=new Set(A.map(hsig));const bsel=lgF!=='all'||vF?'none':stF.length?stF:'all',R=days.map(d=>({d,...dayPL(d,e=>keyset.has(hsig(e)),bsel)}));
 let cum=0;const pts=R.map(r=>{cum+=r.pl;return[r.d,cum]}),pos=R.filter(r=>r.pl>0).length,best=R.slice().sort((a,b)=>b.pl-a.pl)[0],worst=R.slice().sort((a,b)=>a.pl-b.pl)[0],C=bkCfg();
 const dd=d=>new Date(d+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
 {const K=(id,v,c)=>{const b=$('#'+id);if(b){b.textContent=v;b.className=c||''}};K('kPr',plTxt(cum),cum>0?'pos':cum<0?'neg':'');{const H=hist(),B=bets(),nx=Object.entries(H).filter(([k,e])=>inPer(e.d)&&(!stF.length||stF.includes(e.s))&&noRealOdd(k,e,B)).length;const nR=R.reduce((a,r)=>a+r.n,0),nA=A.filter(e=>!e.sh&&e.r&&e.r!=='v').length;$('#kPrl').textContent=(nx?'':'em % da banca · ')+R.length+(R.length===1?' dia':' dias')+(nA&&nR<nA?' · '+nR+' de '+nA+' sinais':'')+(nx?' ('+nx+' sem odd real)':'');$('#kPrl').title='Em % da banca. Sinais sem odd real do mercado ficam fora do resultado (contam no acerto).'}K('kDp',pos+' de '+R.length);$('#kDpl').textContent=Math.round(pos/R.length*100)+'% dos dias';K('kMd',plTxt(cum/R.length),cum>0?'pos':cum<0?'neg':'')}
 /* curva desde o primeiro dia: começa em 0% na véspera; "Pior dia" só quando houve dia negativo */
 const P=[['início',0]].concat(pts.map(([d,v])=>[dd(d),v])),lab=[dd(R[0].d),dd(R[R.length-1].d)],sh=worst.pl<0&&worst.d!==best.d;
 el.innerHTML='<div class="pl-bw"><span>Melhor dia <b class="'+(best.pl>=0?'pos':'neg')+'">'+plTxt(best.pl)+'</b> '+dd(best.d)+'</span>'+(sh?'<span>Pior dia <b class="neg">'+plTxt(worst.pl)+'</b> '+dd(worst.d)+'</span>':'')+'</div>'+
  '<div class="pl-ch">'+svgMulti([{nome:'Acumulado',col:cum>=0?'#2bff88':'#ff5d6c',fill:1,dots:1,pts:P}],(t,dc)=>(t>0?'+':t<0?'−':'')+Math.abs(t).toFixed(dc).replace('.',',')+'%',null,null,R.length===1?['início',dd(R[0].d)]:lab)+'</div>'}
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
  if(n&&!document.querySelector('.more[open]'))render()}catch(e){_ce(e)}finally{calBusy=false}}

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
async function teamMin(tid,lid,season){const k='tst:'+tid+':'+lid+':'+season;if(tstMem[k])return tstMem[k];let c=null;try{c=await idb.get(k)}catch(e){_ce(e)}
 if(c&&Date.now()-c.t<7*864e5){tstMem[k]=c;return c}
 if(demo()||!isPro()||LS.get('rt_tst_blocked','')===day()||!budgetOk(3))return c||null;
 try{const r=await api('teams/statistics?league='+lid+'&season='+season+'&team='+tid),G=r&&r.goals;if(!G)return c||null;
  const sum=(M,keys)=>keys.reduce((a,q)=>a+(+(M&&M[q]&&M[q].total)||0),0),K1=['0-15','16-30','31-45'],K75=['76-90','91-105'],ALL=['0-15','16-30','31-45','46-60','61-75','76-90','91-105','106-120'];
  const tot=sum(G.for?.minute,ALL)+sum(G.against?.minute,ALL);
  c={t:Date.now(),n:tot,p1t:tot?(sum(G.for?.minute,K1)+sum(G.against?.minute,K1))/tot*100:null,p75:tot?(sum(G.for?.minute,K75)+sum(G.against?.minute,K75))/tot*100:null};
  tstMem[k]=c;try{await idb.set(k,c)}catch(e){_ce(e)}return c}
 catch(e){if(planBlocked(e))LS.set('rt_tst_blocked',day());return c||null}}
async function minMetrics(rows){let used=0;const R=rows.filter(r=>!r.f._cup);
 for(const r of R){const lid=r.f.league.id,S=r.f.league.season||new Date().getFullYear();const before=rc();
  const h=await teamMin(r.f.teams.home.id,lid,S),a=await teamMin(r.f.teams.away.id,lid,S);used+=rc()-before;
  if(h&&h.n>=8){r.v.h_gols_pos75_pct=r1(h.p75)}if(a&&a.n>=8){r.v.a_gols_pos75_pct=r1(a.p75)}
  if(h&&a&&h.n>=8&&a.n>=8){r.v.gols_1t_pct=r1((h.p1t+a.p1t)/2);r.v.gols_pos75_pct=r1((h.p75+a.p75)/2)}}
 return used}

/* entradas de hoje seguem o modo sombra atual da estratégia */
function syncSh(){try{const d=day(),fix=o=>{let ch=false;for(const k in o){const e=o[k];if(!e||e.d!==d)continue;const st=strats.find(x=>x.id===e.s);if(!st||e.alt)continue;const want=!!st.sombra||!!e.cr||!!e.cap||!!e.alt;if(!!e.sh!==want){if(want)e.sh=true;else delete e.sh;ch=true}}return ch};
 const p=LS.get(PK(),{}),h=hist();if(fix(p))LS.set(PK(),p);if(fix(h))LS.set(HK(),h)}catch(e){_ce(e)}}
syncSh();
/* 1.64: oportunidades secundárias já guardadas (1.62/1.63, fora da conta) passam a contar quando o jogo teve sinal no dia. Uma vez só */
if(!LS.get('rt_mig26',false)){try{const pend=LS.get(PK(),{}),h0=hist(),all=[...Object.entries(pend),...Object.entries(h0)],fidOf=(k,e)=>String(e.fid??String(k).split(':')[0]),
  shown=new Set(all.filter(([k,e])=>e&&!e.sh&&!e.alt).map(([k,e])=>e.d+'|'+fidOf(k,e)));let a=false,b=false;
  [[pend,0],[h0,1]].forEach(([o,t])=>Object.entries(o).forEach(([k,e])=>{if(!e||!e.alt||!e.sh)return;const st=strats.find(x=>x.id===e.s);if(st&&st.sombra)return;if(shown.has(e.d+'|'+fidOf(k,e))){delete e.sh;delete e.cr;t?b=true:a=true}}));
  if(a)LS.set(PK(),pend);if(b)LS.set(HK(),h0)}catch(e){_ce(e)}LS.set('rt_mig26',true)}
/* Lay 1x0 com as saídas novas: os sinais de hoje já conferidos voltam para a fila e são conferidos de novo (1 consulta por lote de 20 jogos) */
{const ids=LS.get('rt_relay10',null);if(Array.isArray(ids)){try{const h=hist(),p=LS.get(PK(),{}),d=day();let n=0;
 Object.entries(h).forEach(([k,e])=>{if(!ids.includes(e.s)||e.d!==d||!e.auto||!e.fid)return;const st=strats.find(x=>x.id===e.s);const q=Object.assign({},e,{rule:st.resultado});['r','auto','motivo','placar','pl','oe'].forEach(f=>delete q[f]);p[k]=q;delete h[k];n++});
 if(n){LS.set(HK(),h);LS.set(PK(),p)}}catch(e){_ce(e)}LS.set('rt_relay10',null);localStorage.removeItem('rt_relay10')}}
/* simulador de filtros */
let simSid=null,simVals=null,simBuilt=null;
function simInit(force){const ss=strats.filter(s=>s.resultado);if(!ss.length||!$('#simS'))return;if(!simSid||!ss.some(s=>s.id===simSid))simSid=ss[0].id;
 const st=strats.find(s=>s.id===simSid);if(force||!simVals||simVals.sid!==simSid)simVals={sid:simSid,c:JSON.parse(JSON.stringify(st.condicoes)),fz:st.forca_min??''};
 if(!force&&simBuilt===simSid&&$('#simF').children.length){simRun();return}simBuilt=simSid;
 $('#simS').innerHTML=ss.map(s=>'<option value="'+esc(s.id)+'"'+(s.id===simSid?' selected':'')+'>'+esc(s.nome)+(s.sombra?' (sombra)':'')+'</option>').join('');
 $('#simF').innerHTML='<div class="simr simh"><span>Filtro</span><span>Atual</span><span>Simular</span></div>'+simVals.c.map((c,i)=>{const cur=st.condicoes[i];
  const inp=c.op==='entre'?'<input type="number" step="any" data-sv="'+i+'" data-j="0" value="'+esc(c.v[0])+'"><input type="number" step="any" data-sv="'+i+'" data-j="1" value="'+esc(c.v[1])+'">':'<input type="number" step="any" data-sv="'+i+'" value="'+esc(c.v)+'">';
  return '<div class="simr"><span>'+esc(LBL[c.m]||c.m)+' <small class="dim">'+esc(c.op==='entre'?'entre':c.op[0]==='>'?'mín.':c.op[0]==='<'?'máx.':c.op)+(c.opcional?' · opc.':'')+'</small></span><span class="dim">'+esc(cur?cutTxt(cur):'—')+'</span><span class="simi">'+inp+'</span></div>'}).join('')+
  '<div class="simr"><span>Força mínima <small class="dim">0 a 100</small></span><span class="dim">'+(st.forca_min??'—')+'</span><span class="simi"><input type="number" min="0" max="100" step="5" id="simFz" value="'+esc(simVals.fz)+'" placeholder="—"></span></div>';
 simRun()}
function simEval(st,conds,fzMin,B,own){let n=0,g=0,rn=0,rp=0;const st2=Object.assign({},st,{condicoes:conds}),ml=revUsesMl(conds);
 B.forEach(x=>{const r=x.res&&x.res[st.id];if(!r||!x.x)return;const v=revV(st,x,ml,own);
  const ok=conds.every(c=>v[c.m]==null&&LAZY.has(c.m)?true:test(c,v))&&(!(+fzMin)||(forca({st:st2,v})??0)>=+fzMin);if(ok){n++;if(r==='g')g++;const q=roiOf(st,x,r);if(q!=null){rn++;rp+=q}}});return{n,g,rn,roi:rn?rp/rn*100:null}}
function simRun(){const st=strats.find(s=>s.id===simSid);if(!st||!simVals)return;const bt=simSrc==='bt'&&btRecs.length;if(bt)btFill();if(!bt&&Date.now()-oddsMemAt>5*60000)oddsLoad().then(()=>simRun());const B=(bt?btView(cfg.modelo==='dc'?'dc':'s'):baseF()).filter(x=>x.x&&!(bt&&btHoldOn()&&btHold(x))),nB=B.filter(x=>x.res&&x.res[st.id]).length,K=c=>bt?btConds(c):c;
 const a=simEval(st,K(st.condicoes),st.forca_min,B,!bt),b=simEval(st,K(simVals.c),simVals.fz,B,!bt),nec=needed(st);
 const col=(t,o,hi)=>{const acc=o.n?o.g/o.n*100:null,w=wil(o.g,o.n),[sit,cls]=verdict(o.n,o.g,nec);return '<div class="simc'+(hi?' hi':'')+'"><span class="eyebrow">'+t+'</span><b>'+pc0(acc)+'</b><small>'+o.n+' sinais · '+o.g+' Green'+(o.n>=5?' · margem '+Math.round(w[0])+'–'+Math.round(w[1])+'%':'')+'</small>'+(o.rn?'<small class="roi '+(o.roi>=0?'pos':'neg')+'">Lucro com odd real: '+(o.roi>0?'+':'')+o.roi.toFixed(1).replace('.',',')+'%'+(isLay(st)?' da responsabilidade':' por aposta')+' · '+o.rn+' jogos</small>':'')+'<span class="sit '+cls+'">'+sit+'</span></div>'};
 $('#simN').textContent=nB?nB+(bt?' jogos das temporadas passadas'+(btHoldOn()?' (1 em 5 fica separado para a validação no Backtest)':''):' jogos conferidos com números no período'):'';
 $('#simR').innerHTML=nB?'<div class="simcs">'+col('Filtros atuais',a)+col('Simulação',b,1)+'</div><p class="note" style="margin:0">Necessário: '+pc0(nec)+'. '+(b.n<a.n?'A simulação pega '+(a.n-b.n)+' sinais a menos.':b.n>a.n?'A simulação pega '+(b.n-a.n)+' sinais a mais.':'Mesma quantidade de sinais.')+' Jogos sem o dado de “marcou primeiro” contam como aprovados nesse filtro.</p>'
  :'<p class="note" style="margin:0">Ainda não há jogos conferidos com os números guardados neste período. O simulador usa os jogos analisados a partir desta versão (e os de hoje, quando terminarem).</p>'}

function trendHtml(e,col){if(e.length<2)return '<span class="dim">—</span>';const ds=[...new Set(e.map(x=>x.d))].sort();let g=0,n=0;const pts=[];
 ds.forEach(d=>{e.filter(x=>x.d===d).forEach(x=>{n++;if(x.r==='g')g++});pts.push(g/n*100)});const P=pts.slice(-14),W=84,H=24,X=i=>P.length<2?W/2:i/(P.length-1)*(W-4)+2,Y=v=>H-2-(v/100)*(H-4);
 const t=day(),a7=ymd(new Date(Date.now()-6*864e5)),b7=ymd(new Date(Date.now()-13*864e5)),c=e.filter(x=>x.d>=a7),p=e.filter(x=>x.d>=b7&&x.d<a7),ac=c.length?c.filter(x=>x.r==='g').length/c.length*100:null,ap=p.length?p.filter(x=>x.r==='g').length/p.length*100:null;
 let arr='';if(ac!=null&&ap!=null&&c.length>=3&&p.length>=3){const df=Math.round(ac-ap);arr=df>=5?'<b class="tr up" title="Últimos 7 dias '+Math.round(ac)+'% · 7 anteriores '+Math.round(ap)+'%">▲ '+df+'</b>':df<=-5?'<b class="tr dn" title="Últimos 7 dias '+Math.round(ac)+'% · 7 anteriores '+Math.round(ap)+'%">▼ '+(-df)+'</b>':'<b class="tr eq" title="Estável">= </b>'}
 return '<span class="spk"><svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><polyline fill="none" stroke="'+col+'" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" points="'+P.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ')+'"/><circle cx="'+X(P.length-1)+'" cy="'+Y(P[P.length-1])+'" r="2.2" fill="'+col+'"/></svg>'+arr+'</span>'}
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function repMonths(){const ms=[...new Set(Object.values(hist()).filter(e=>!e.sh&&e.d).map(e=>e.d.slice(0,7)))].sort().reverse(),cur=day().slice(0,7);if(!ms.includes(cur))ms.unshift(cur);return ms}
function repUI(){const el=$('#repM');if(!el)return;const v=el.value,ms=repMonths();el.innerHTML=ms.map(m=>'<option value="'+m+'">'+MESES[+m.slice(5)-1]+' de '+m.slice(0,4)+'</option>').join('');if(ms.includes(v))el.value=v}
function reportHtml(mo){const H=Object.entries(hist()).map(([k,e])=>Object.assign({_k:k},e)).filter(e=>e.d&&e.d.slice(0,7)===mo),A=H.filter(e=>!e.sh),g=A.filter(e=>e.r==='g').length,w=wil(g,A.length),N=LS.get(NK(),{});
 const e2=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),pc=(a,b)=>b?Math.round(a/b*100)+'%':'—';
 const sRows=strats.map(st=>{const e=H.filter(x=>stEntry(st,x)),n=e.length,gg=e.filter(x=>x.r==='g').length;if(!n)return'';const ww=wil(gg,n),nec=needed(st),[sit]=verdict(n,gg,nec);
  return '<tr><td>'+e2(st.nome)+(st.sombra?' <i>(sombra)</i>':'')+'</td><td>'+n+'</td><td>'+gg+'</td><td>'+(n-gg)+'</td><td><b>'+pc(gg,n)+'</b></td><td>'+(n>=5?Math.round(ww[0])+'–'+Math.round(ww[1])+'%':'—')+'</td><td>'+(nec==null?'—':Math.round(nec)+'%')+'</td><td>'+e2(sit)+'</td></tr>'}).join('');
 const L={};A.forEach(e=>{const k=e.lg||'Sem liga';(L[k]=L[k]||{n:0,g:0});L[k].n++;if(e.r==='g')L[k].g++});
 const lRows=Object.entries(L).sort((a,b)=>b[1].n-a[1].n).slice(0,15).map(([k,o])=>'<tr><td>'+e2(k)+'</td><td>'+o.n+'</td><td>'+o.g+'</td><td><b>'+pc(o.g,o.n)+'</b></td></tr>').join('');
 const F=[[0,39,'No limite (0–39)'],[40,69,'Média (40–69)'],[70,100,'Alta (70–100)']].map(([a,b,l])=>{const e=A.filter(x=>{const z=fzOf(x);return z!=null&&z>=a&&z<=b}),gg=e.filter(x=>x.r==='g').length;return '<tr><td>'+l+'</td><td>'+e.length+'</td><td><b>'+pc(gg,e.length)+'</b></td></tr>'}).join('');
 const D=[...new Set(A.map(e=>e.d))].sort().map(d=>{const e=A.filter(x=>x.d===d),gg=e.filter(x=>x.r==='g').length;return '<tr><td>'+new Date(d+'T12:00').toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'})+'</td><td>'+e.length+'</td><td>'+gg+'</td><td>'+(e.length-gg)+'</td><td><b>'+pc(gg,e.length)+'</b></td></tr>'}).join('');
 const NT=H.filter(e=>N[e._k]).map(e=>'<tr><td>'+brDate(e.d).slice(0,5)+'</td><td>'+e2((e.hn||'')+' x '+(e.an||''))+'</td><td>'+e2(e.n||'')+'</td><td>'+(e.r==='g'?'Green':'Red')+'</td><td>'+e2(N[e._k].t)+'</td></tr>').join('');
 const T=(t,h,b)=>b?'<h2>'+t+'</h2><table><thead><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+b+'</tbody></table>':'';
 const nome=MESES[+mo.slice(5)-1]+' de '+mo.slice(0,4);
 return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório '+nome+'</title><style>body{font:11pt/1.45 "Segoe UI",Inter,Arial,sans-serif;color:#111;margin:0;padding:8px 6px}h1{font-size:22pt;margin:0 0 2px;letter-spacing:-.02em}.sub{color:#666;margin:0 0 18px}'+
  '.k{display:flex;gap:10px;margin:0 0 8px}.k div{flex:1;border:1px solid #ddd;border-radius:8px;padding:10px 12px}.k b{display:block;font-size:20pt}.k span{font-size:9pt;color:#666;text-transform:uppercase;letter-spacing:.06em}'+
  'h2{font-size:13pt;margin:22px 0 8px;border-bottom:2px solid #0e9f5a;padding-bottom:4px}table{width:100%;border-collapse:collapse;font-size:10pt;page-break-inside:auto}tr{page-break-inside:avoid}th{text-align:left;font-size:8.5pt;text-transform:uppercase;letter-spacing:.05em;color:#555;border-bottom:1px solid #bbb;padding:6px}td{padding:6px;border-bottom:1px solid #eee}td i{color:#888}.f{margin-top:26px;font-size:8.5pt;color:#888}</style></head><body>'+
  '<h1>Radar de Sinais</h1><p class="sub">Relatório de '+nome+' · gerado em '+new Date().toLocaleString('pt-BR')+'</p>'+
  '<div class="k"><div><span>Sinais</span><b>'+A.length+'</b></div><div><span>Green</span><b>'+g+'</b></div><div><span>Red</span><b>'+(A.length-g)+'</b></div><div><span>Acerto</span><b>'+pc(g,A.length)+'</b>'+(A.length>=5?'<span>margem '+Math.round(w[0])+'–'+Math.round(w[1])+'%</span>':'')+'</div></div>'+
  (A.length?'':'<p>Nenhum resultado conferido neste mês.</p>')+
  T('Por estratégia',['Estratégia','Sinais','Green','Red','Acerto','Margem','Necessário','Situação'],sRows)+T('Por liga ou copa',['Liga ou copa','Sinais','Green','Acerto'],lRows)+T('Por força do sinal',['Força','Sinais','Acerto'],A.length?F:'')+
  T('Dia a dia',['Dia','Sinais','Green','Red','Acerto'],D)+T('Anotações',['Dia','Jogo','Estratégia','Resultado','Anotação'],NT)+
  '<p class="f">Estratégias em sombra aparecem na tabela por estratégia, mas ficam fora dos totais. Dados: API-Football; probabilidades por Poisson — referência, não garantia.</p></body></html>'}
function renderDes(all){
 const lgsH={};all.forEach(e=>{const k=e.lg||'Sem liga';lgsH[k]=(lgsH[k]||0)+1});
 if(lgF!=='all'&&lgF!=='cups'&&lgF!=='ligas'&&!lgsH[lgF])lgF='all';
 const nC=all.filter(e=>isCupLabel(e.lg)).length;
 $('#lgF').innerHTML='<option value="all">Todas ('+all.length+')</option>'+(nC?'<option value="ligas">Só ligas ('+(all.length-nC)+')</option><option value="cups">Só copas ('+nC+')</option>':'')+
  Object.entries(lgsH).sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<option value="'+esc(k)+'">'+esc(k)+' ('+n+')</option>').join('');
 $('#lgF').value=lgF;$('#perF').value=perF();
 {stF=stF.filter(id=>strats.some(x=>x.id===id));const AL=histLg(all).filter(e=>inPer(e.d)),cnt=id=>AL.filter(e=>e.s===id).length;
  $('#stFm').innerHTML='<label class="mo"><input type="checkbox" data-stf="all"'+(stF.length?'':' checked')+'><span>Todas</span><em>'+AL.filter(e=>!e.sh).length+'</em></label>'+strats.map(x=>'<label class="mo"><input type="checkbox" data-stf="'+esc(x.id)+'"'+(stF.includes(x.id)?' checked':'')+'><i class="sw" style="background:'+scol(x)+'"></i><span>'+esc(x.nome)+(x.sombra?' <small>sombra</small>':x.ativo?'':' <small>desligada</small>')+'</span><em>'+cnt(x.id)+'</em></label>').join('');
  $('#stFs').textContent=!stF.length?'Todas':stF.length===1?(strats.find(x=>x.id===stF[0])||{}).nome:stF.length+' estratégias';$('#vF').setAttribute('aria-pressed',String(!!vF))}
 const AA=histF(all),A=AA.filter(contaNoDia),B=baseF(),gA=A.filter(x=>x.r==='g').length,wA=wil(gA,A.length);
 setNum($('#kA'),rate(gA,A.length));{const n=A.length;$('#kSn').textContent=n;$('#kSnl').textContent=n?(n===1?'sinal conferido':'sinais conferidos'):'nenhum no período'}$('#kAt').textContent='Acerto'+(stF.length?' · '+stF.map(id=>(strats.find(x=>x.id===id)||{}).nome||id).join(' + '):'');$('#kAl').textContent=A.length?gA+' Green · '+(A.length-gA)+' Red'+(A.length>=5?' · margem '+Math.round(wA[0])+'–'+Math.round(wA[1])+'%':''):'nenhum resultado no período';
 setNum($('#kBn'),String(B.length));
 let ok=0,ev=0;
 const PR=strats.map((s,i)=>({s,i})).filter(o=>!stF.length||stF.includes(o.s.id)).map(({s,i})=>{const e=AA.filter(x=>stEntry(s,x)),n=e.length,gg=e.filter(x=>x.r==='g').length,acc=n?gg/n*100:null,w=wil(gg,n);
  const bb=B.filter(x=>x.res&&x.res[s.id]),bg=bb.filter(x=>x.res[s.id]==='g').length,base=bb.length?bg/bb.length*100:null,nec=needed(s);
  const van=acc!=null&&base!=null?acc-base:null,cl=e.map(x=>sigCLV(x._k,x)).filter(x=>x!=null),clv=cl.length?cl.reduce((a,b)=>a+b,0)/cl.length:null,[sit,cls]=verdict(n,gg,nec,clv,cl.length);if(n>=10&&nec!=null&&!s.sombra){ev++;if(cls==='ok')ok++}
  let rs=0,cur=0;e.slice().sort((a,b)=>(a.d+(a.ts||'')).localeCompare(b.d+(b.ts||''))).forEach(x=>{if(x.r==='r'){cur++;if(cur>rs)rs=cur}else if(x.r==='g')cur=0});
  const kk=s.ativo&&!s.sombra?0:s.ativo?1:2;return{kk,html:'<tr'+(kk?' class="mute"':'')+'><td data-l="Estratégia"><span class="nm"><i class="sw" style="background:'+COLORS[i%COLORS.length]+';color:'+COLORS[i%COLORS.length]+'"></i>'+esc(s.nome)+(s.ativo?(s.sombra?' <span class="tag">sombra</span>':''):' <span class="dim">· desligada</span>')+(+s.forca_min?' <span class="tag">força '+(+s.forca_min)+'+</span>':'')+'</span></td>'+
   '<td class="num" data-l="Sinais">'+n+(n?' <small class="dim">'+gg+'G '+(n-gg)+'R</small>':'')+'</td><td class="num big" data-l="Acerto">'+pc0(acc)+(n>=5?'<small class="ci">'+Math.round(w[0])+'–'+Math.round(w[1])+'%</small>':'')+'</td>'+
   '<td class="num '+(van==null?'':van>=3?'pos':van<=-3?'neg':'')+'" data-l="Vantagem">'+(van==null?'—':(van>0?'+':'')+Math.round(van)+' pts')+(base!=null?'<small class="ci">base '+Math.round(base)+'%</small>':'')+'</td><td class="num" data-l="Necessário">'+pc0(nec)+'</td><td class="num '+(clv==null?'dim':clv>=0?'pos':'neg')+'" data-l="Odd × fechamento" title="'+(cl.length?'Média de '+cl.length+' sinais: a primeira odd vista contra a de fechamento. Positivo = o sinal pega odd melhor que o mercado no fechamento.':'Ainda sem odd de fechamento registrada')+'">'+(clv==null?'—':(clv>0?'+':'')+clv.toFixed(1).replace('.',',')+'%')+(cl.length&&cl.length<30?' <small class="dim">'+cl.length+'</small>':'')+'</td><td class="num'+(rs>=3?' neg':'')+'" data-l="Pior sequência de Red">'+(n?rs:'—')+'</td><td data-l="Tendência">'+trendHtml(e,COLORS[i%COLORS.length])+'</td><td data-l="Situação"><span class="sit '+cls+'" title="Acima do necessário exige 50+ sinais, margem acima do necessário com a correção por '+nTests()+' estratégias testadas ao mesmo tempo e, com 30+ odds de fechamento, não perder para o fechamento em média.">'+sit+'</span></td></tr>'}}).sort((a,b)=>a.kk-b.kk);
 {/* sombra e desligadas recolhidas por padrão: a tabela mostra primeiro o que está operando */const sh=LS.get('rt_pshow',false),nk=PR.filter(r=>r.kk).length;
  $('#perf').innerHTML=PR.map((r,j)=>(r.kk&&(!j||!PR[j-1].kk)?'<tr class="psep"><td colspan="9"><button type="button" class="pstg" data-pshow="1" aria-expanded="'+sh+'">Em teste (sombra) e desligadas <em>'+nk+'</em> <span>'+(sh?'esconder':'mostrar')+'</span></button></td></tr>':'')+(r.kk&&!sh?'':r.html)).join('')}
 $('#kOk').textContent=ev?ok+' de '+ev:'—';$('#kOkl').textContent=ev?'confirmadas pela margem de erro (10+ sinais)':'nenhuma com 10+ sinais ainda';
 /* acerto por força */
 {const FX=[[0,39,'No limite','0–39'],[40,69,'Média','40–69'],[70,100,'Alta','70–100']],ss=strats.filter(s=>A.some(e=>e.s===s.id));
  $('#fzH').innerHTML='<tr><th>Força</th>'+ss.map(s=>'<th class="num">'+esc(s.nome)+'</th>').join('')+'<th class="num">Todas</th></tr>';
  const rowsF=FX.map(([a,b,l,r])=>{const inF=e=>{const z=fzOf(e);return z!=null&&z>=a&&z<=b};
   return '<tr><td><span class="nm">'+l+' <small class="dim">'+r+'</small></span></td>'+ss.map(s=>{const e=A.filter(x=>x.s===s.id&&inF(x));return cellAcc(e.filter(x=>x.r==='g').length,e.length,needed(s))}).join('')+
    (()=>{const e=A.filter(inF);return cellAcc(e.filter(x=>x.r==='g').length,e.length,null)})()+'</tr>'});
  $('#fzB').innerHTML=A.length?rowsF.join(''):'<tr><td colspan="9" class="dim">Nenhum resultado no período.</td></tr>'}
 /* estratégia x liga */
 {const P=all.filter(e=>inPer(e.d)),ss=strats.filter(s=>P.some(e=>e.s===s.id)),L={};P.forEach(e=>{const k=e.lg||'Sem liga';L[k]=(L[k]||0)+1});
  const lgs=Object.entries(L).sort((a,b)=>b[1]-a[1]).slice(0,30).map(x=>x[0]);
  $('#mxH').innerHTML='<tr><th>Liga ou copa</th>'+ss.map(s=>'<th class="num">'+esc(s.nome)+'</th>').join('')+'<th class="num">Todas</th></tr>';
  $('#mxB').innerHTML=lgs.length?lgs.map(lg=>'<tr><td>'+(isCupLabel(lg)?'<span class="cupb">Copa</span>':'')+esc(lg)+'</td>'+ss.map(s=>{const e=P.filter(x=>x.s===s.id&&(x.lg||'Sem liga')===lg);return cellAcc(e.filter(x=>x.r==='g').length,e.length,needed(s))}).join('')+
   (()=>{const e=P.filter(x=>(x.lg||'Sem liga')===lg);return cellAcc(e.filter(x=>x.r==='g').length,e.length,null)})()+'</tr>').join(''):'<tr><td colspan="9" class="dim">Nenhum resultado no período.</td></tr>'}
 /* importância dos filtros: só com a tela de Análises aberta, fora do redesenho (o cálculo usa o backtest inteiro) */
 try{advUI()}catch(e){_ce(e)}if(cfg.avancado&&location.hash==='#analises'){clearTimeout(fiUI._t);fiUI._t=setTimeout(()=>{try{fiUI()}catch(e){logErr('importância dos filtros',e)}try{mlUI()}catch(e){logErr('modelo ML',e)}},60)}
 /* quase-sinais */
 {const R=[];strats.forEach(s=>{const sg=A.filter(x=>x.s===s.id),sgA=sg.length?sg.filter(x=>x.r==='g').length/sg.length*100:null,by={};
   B.forEach(x=>{const m=x.nm&&x.nm[s.id];if(!m||!x.res||!x.res[s.id])return;(by[m]=by[m]||{n:0,g:0});by[m].n++;if(x.res[s.id]==='g')by[m].g++});
   Object.entries(by).forEach(([m,o])=>R.push({s,m,n:o.n,g:o.g,sgA,sgN:sg.length}))});
  R.sort((a,b)=>a.s.nome.localeCompare(b.s.nome)||b.n-a.n);
  $('#nmB').closest('table').querySelector('thead').hidden=!R.length;
  $('#nmB').innerHTML=R.length?R.map(r=>{const acc=r.g/r.n*100;let lt,cls;
   if(r.n<15){lt='Poucos jogos ainda';cls=''}else if(r.sgA==null){lt='Sem sinais para comparar';cls=''}else if(acc>=r.sgA-2){lt='Filtro pode estar rígido demais';cls='wa'}else if(acc<=r.sgA-10){lt='Filtro está ajudando';cls='ok'}else{lt='Diferença pequena';cls=''}
   return '<tr><td><span class="nm">'+esc(r.s.nome)+'</span></td><td>'+esc(LBL[r.m]||r.m)+'</td><td class="num">'+r.n+'</td><td class="num big">'+Math.round(acc)+'%</td><td class="num">'+pc0(r.sgA)+(r.sgN?' <small class="dim">n='+r.sgN+'</small>':'')+'</td><td><span class="sit '+cls+'">'+lt+'</span></td></tr>'}).join('')
   :'<tr><td colspan="6" class="dim">Ainda sem quase-sinais conferidos. O registro começa nas análises a partir desta versão; os números aparecem quando esses jogos terminarem.</td></tr>'}
 const dias=[...new Set(A.map(e=>e.d))].sort().reverse().slice(0,30);
 $('#dias').innerHTML=dias.length?dias.map(d=>{const es=A.filter(e=>e.d===d),g2=es.filter(e=>e.r==='g').length;
  return '<tr class="clk" data-day="'+d+'" title="Ver os sinais deste dia"><td>'+esc(new Date(d+'T12:00').toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'}))+' <span class="go">ver sinais →</span></td><td class="num">'+es.length+'</td><td class="num pos">'+g2+'</td><td class="num neg">'+(es.length-g2)+'</td><td class="num"><span class="dbar"><i class="'+(g2/es.length>=.6?'g':g2/es.length<.4?'r':'')+'" style="width:'+Math.round(g2/es.length*100)+'%"></i></span><span class="dpc">'+rate(g2,es.length)+'</span></td>'+(q=>'<td class="num '+(q.n?q.pl>0?'pos':q.pl<0?'neg':'':'')+'">'+(q.n?plTxt(q.pl):'—')+'</td>')(dayPL(d,(S=>e=>S.has(hsig(e)))(new Set(es.map(hsig))),lgF!=='all'||vF?'none':stF.length?stF:'all'))+'</tr>'}).join('')+
  '<tr class="tot"><td>Total</td><td class="num">'+A.length+'</td><td class="num pos">'+gA+'</td><td class="num neg">'+(A.length-gA)+'</td><td class="num">'+rate(gA,A.length)+'</td>'+(t=>'<td class="num '+(t>0?'pos':t<0?'neg':'')+'">'+plTxt(t)+'</td>')((S=>dias.reduce((a,d)=>a+dayPL(d,e=>S.has(hsig(e)),lgF!=='all'||vF?'none':stF.length?stF:'all').pl,0))(new Set(A.map(hsig))))+'</tr>'
  :'<tr><td colspan="6" class="dim">Nenhum resultado conferido no período.</td></tr>';
 simInit();trUI();repUI();plUI(AA);youUI();alarmUI();fwdUI();try{hitUI()}catch(e){_ce(e)}alqUI();
 drawChart();
}

/* gráfico: acerto acumulado por estratégia */
function drawChart(){
 const svg=$('#chart'),W=svg.clientWidth,H=svg.clientHeight,all=histF(Object.values(hist())).filter(e=>!e.sh);/* mesmo filtro da tabela: sem sombra e sem cortadas */
 const days=[...new Set(all.map(e=>e.d))].sort().slice(-30);
 const series=strats.map((s,i)=>{let g=0,n=0;const pts=[];days.forEach((d,j)=>{all.filter(e=>e.s===s.id&&e.d===d).forEach(e=>{n++;if(e.r==='g')g++});if(n)pts.push([j,g/n*100])});return{s,c:COLORS[i%COLORS.length],pts,g,n}}).filter(x=>x.n);
 const empty=days.length<2||!series.length;$('#chartEmpty').hidden=!empty;$('#fig').hidden=empty;
 $('#legend').innerHTML=series.map(x=>'<span><i style="background:'+x.c+'"></i>'+esc(x.s.nome)+' <b>'+Math.round(x.g/x.n*100)+'%</b></span>').join('');$('#legend').hidden=empty;
 if(empty||!W)return;
 const narrow=W<520,L=narrow?30:38,Rp=narrow?8:16,T=10,B=26,X=j=>L+(days.length===1?0:j/(days.length-1))*(W-L-Rp),Y=v=>T+(1-v/100)*(H-T-B);
 let o='';[0,25,50,75,100].forEach(v=>{o+='<line x1="'+L+'" x2="'+(W-Rp)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="var(--line2)"/><text x="'+(L-8)+'" y="'+(Y(v)+4)+'" fill="var(--dim)" font-size="11" text-anchor="end">'+v+'%</text>'});
 const lab=narrow?[0,days.length-1]:[0,Math.floor((days.length-1)/2),days.length-1];
 [...new Set(lab)].forEach(j=>{o+='<text x="'+X(j)+'" y="'+(H-6)+'" fill="var(--dim)" font-size="11" text-anchor="'+(j===0?'start':j===days.length-1?'end':'middle')+'">'+esc(days[j].slice(8)+'/'+days[j].slice(5,7))+'</text>'});
 series.forEach(x=>{o+='<polyline fill="none" stroke="'+x.c+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="'+x.pts.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')+'"/>';
  const lp=x.pts[x.pts.length-1];o+='<circle cx="'+X(lp[0])+'" cy="'+Y(lp[1])+'" r="3.5" fill="'+x.c+'" stroke="var(--s1)" stroke-width="2"/>'});
 svg.innerHTML=o}
const chartRO=new ResizeObserver(()=>drawChart());chartRO.observe($('#chart'));
const xBtn='<button type="button" class="mx" data-close aria-label="Fechar aviso" title="Fechar">×</button>';
function showErr(m,notes){const dis=new Set(LS.get('rt_dismiss',[]));
 $('#err').innerHTML=(m?'<div class="err msg"><span>'+esc(m)+'</span>'+xBtn+'</div>':'')+(notes||[]).filter(n=>!dis.has(n)).map(n=>'<div class="warn msg" data-note="'+esc(n)+'"><span>'+esc(n)+'</span>'+xBtn+'</div>').join('')}

function prog(p,t){const el=$('#prog');if(!el)return;if(p==null){el.hidden=true;return}el.hidden=false;el.querySelector('b').style.width=Math.max(2,Math.round(p*100))+'%';el.querySelector('span').textContent=t||''}
async function run(refetch){if(busy)return;busy=true;showErr('');$('#bRun').disabled=$('#bRe').disabled=true;try{await stAccWarm()}catch(e){_ce(e)}
 const key='rt_pre_'+day()+sfx();const c=LS.get(key,{fx:null,pred:{}});let used=0,warn='';
 try{
  const ls=leagueSet();if(!ls.size){rows=[];sigs=[];render();$('#info').textContent='Nenhuma liga escolhida em Ajustes.';return}
  sigs.forEach(x=>delete x.fz);
  if(demo())c.fx=DEMO.fixtures();
  else if(!c.fx||refetch){$('#info').textContent='Buscando jogos do dia…';c.fx=await api('fixtures?date='+day()+'&timezone='+TZ()+'');used++;LS.set(key,c)}
  const now=Date.now()/1000;
  const pool=c.fx.filter(f=>{const l=lgOf(f.league);if(l){f.league.label=l.pais+' · '+l.nome;f._t=l.tier;f._o=l.ord;f._cup=!!l.cup}return!!l}).sort((a,b)=>a.fixture.timestamp-b.fixture.timestamp);
  const cand=pool.filter(f=>!c.pred[f.fixture.id]&&(demo()||f.fixture.status.short==='NS'&&f.fixture.timestamp>now-300));
  const vaga=Math.max(0,(+cfg.maxPre||90)-Object.keys(c.pred).length);
  const todo=cand.slice().sort((a,b)=>a._t-b._t||a._o-b._o||a.fixture.timestamp-b.fixture.timestamp).slice(0,vaga);
  const capNote=cand.length>todo.length?(todo.length?'Hoje há '+cand.length+' jogos novos nas suas ligas e analisei '+todo.length+', por causa do limite de '+(+cfg.maxPre||90)+' jogos por dia (1ªs divisões primeiro). ':'Hoje há '+cand.length+(cand.length===1?' jogo novo':' jogos novos')+' nas suas ligas, mas o limite de '+(+cfg.maxPre||90)+' jogos por dia já foi atingido. ')+'Para analisar mais, aumente “Máx. de jogos por dia” em Ajustes'+(isPro()?'.':' (até 90 cabe no plano grátis).'):'';
  let n=0;
  const partial=()=>{const a0=strats.filter(s=>s.ativo);rows=pool.filter(f=>c.pred[f.fixture.id]).map(f=>{const p=c.pred[f.fixture.id];return{f,v:Object.assign(metrics(p),f._cup?minCopa(p):{_cup:0}),ctx:{h:altCtx(p?.teams?.home),a:altCtx(p?.teams?.away)},nm:{}}});
   rows.forEach(r=>{const pk=pickHits(a0.filter(s=>okSt(s,r.v)),r.v);r.hits=pk.keep;r.corr=pk.drop});sigs=rows.flatMap(r=>r.hits.filter(st=>!st.sombra).map(st=>({k:r.f.fixture.id+':'+st.id,f:r.f,st,v:r.v,ctx:r.ctx})));sigs.forEach(x=>x.fz=forca(x));sigs=capSigs(sigs,false).keep;render()};
  for(const f of todo){++n;prog((n-1)/todo.length,'Analisando '+n+' de '+todo.length+' jogos'+(todo.length-n>RPM?' · cerca de '+Math.ceil((todo.length-n)/RPM)+' min':''));$('#info').textContent='';if(n>1&&n%6===1)partial();
   try{c.pred[f.fixture.id]=demo()?DEMO.pred(f):slimPred((await api('predictions?fixture='+f.fixture.id))[0]||{});used+=demo()?0:1;if(!demo())LS.set(key,c)}
   catch(e){warn+=e.message+' Analisei '+(n-1)+' de '+todo.length+'. ';break}}
  const act=strats.filter(s=>s.ativo);
  rows=pool.filter(f=>c.pred[f.fixture.id]).map(f=>{const p=c.pred[f.fixture.id];return{f,v:Object.assign(metrics(p),f._cup?minCopa(p):{_cup:0},{_fid:f.fixture.id}),ctx:{h:altCtx(p?.teams?.home),a:altCtx(p?.teams?.away)}}});
  if(!demo()){const lgs=[...new Map(rows.filter(r=>!r.f._cup).map(r=>[r.f.league.id,r.f.league.season||new Date().getFullYear()])).entries()];
   if(lgs.length){$('#info').textContent='Calculando força dos times nas ligas…';const L=await lgModels(lgs);used+=L.used;rows.forEach(r=>applyModel(r.v,L.out[r.f.league.id],r.f.teams.home.id,r.f.teams.away.id,true));
    /* xG: só para jogos que já passam nos outros filtros de alguma estratégia que usa xG (20 jogos por requisição) */
    const XGM=new Set(['h_xg_pro_casa','h_xg_contra_casa','a_xg_pro_fora','a_xg_contra_fora','xg_jogo','xg_cob_pct']),xs=act.filter(s=>s.condicoes.some(c=>XGM.has(c.m)));
    if(xs.length){const cand=rows.filter(r=>{const m=L.out[r.f.league.id];return m&&m.acc&&xs.some(s=>s.condicoes.filter(c=>!XGM.has(c.m)&&!LAZY.has(c.m)).every(c=>test(c,r.v)))});
     const ids=cand.flatMap(r=>xgNeedIds(L.out[r.f.league.id].acc,r.f.teams.home.id,r.f.teams.away.id));
     if(ids.length){$('#info').textContent='Buscando o xG dos últimos jogos…';try{used+=await xgFetch(ids,30)}catch(e){_ce(e)}cand.forEach(r=>Object.assign(r.v,L.out[r.f.league.id].acc.q(r.f.teams.home.id,r.f.teams.away.id)))}}}
   if(isPro()&&rows.length){$('#info').textContent='Buscando em que minuto saem os gols de cada time…';used+=await minMetrics(rows)}}
  const notes=capNote?[capNote]:[],plan=[];const tabBlocked=!demo()&&LS.get('rt_tab_blocked','')===day();
  const TABM=new Set(['h_posicao','a_posicao','h_sem_objetivo','a_sem_objetivo','dif_posicao']),needAll=act.some(s=>s.condicoes.some(x=>TABM.has(x.m)));
  const tabRows=(needAll?rows:rows.filter(r=>act.some(s=>s.condicoes.filter(x=>!TABM.has(x.m)&&!LAZY.has(x.m)).every(x=>test(x,r.v))))).filter(r=>!r.f._cup);
  const NOTE_TAB='A tabela de classificação da temporada atual não vem no plano grátis da API (ele só libera temporadas antigas). No lugar da posição, cada time mostra o aproveitamento e os últimos 5 jogos (V/E/D).';
  if(tabBlocked)plan.push('tab');
  if(tabRows.length&&!tabBlocked){$('#info').textContent='Buscando tabelas de classificação…';
   const lgs=new Map(tabRows.map(r=>[r.f.league.id,r.f.league.season||new Date().getFullYear()]));const tb=await tables(lgs);used+=tb.used;
   if(tb.err){if(/Free plans?|plano gr[aá]tis|do not have access/i.test(tb.err)){LS.set('rt_tab_blocked',day());plan.push('tab')}else warn+='Não consegui buscar alguma tabela ('+tb.err+'). '}
   rows.forEach(r=>{if(!tb.out[r.f.league.id])return;const t=tb.out[r.f.league.id],ch=ctx(t,r.f.teams.home.id),ca=ctx(t,r.f.teams.away.id);r.ctx={h:cxMerge(r.ctx.h,ch),a:cxMerge(r.ctx.a,ca)};
    r.v.h_posicao=ch?.rank??null;r.v.a_posicao=ca?.rank??null;r.v.h_sem_objetivo=ch?.so??null;r.v.a_sem_objetivo=ca?.so??null;r.v.dif_posicao=ch&&ca?Math.abs(ch.rank-ca.rank):null})}
  const lazyS=act.filter(s=>s.condicoes.some(x=>LAZY.has(x.m)));
  for(const r of rows){if(!lazyS.some(s=>s.condicoes.filter(x=>!LAZY.has(x.m)).every(x=>test(x,r.v))))continue;
   $('#info').textContent='Buscando quem marca primeiro: '+r.f.teams.home.name+'…';
   try{const o=await firstPct(r.f);used+=o.used;if(o.blocked){plan.push('first');break}r.v.h_marcou_primeiro_casa_pct=o.pct}catch(e){warn+='Não consegui calcular “mandante marcou primeiro” ('+e.message+'). Sem esse dado o Lay 0x3 não gera sinal — se quiser, marque essa condição como "opcional": true nos filtros.';break}}
  if(skipLazy()&&!plan.includes('first'))plan.push('first');
  if(plan.length)notes.push('Plano grátis da API: '+[plan.includes('tab')?'sem tabela de classificação (no lugar, aproveitamento e últimos 5 jogos)':'',plan.includes('first')?'Lay 0x3 sem o filtro “mandante marcou primeiro”':''].filter(Boolean).join(' e ')+'. Se mudar de plano, volta sozinho.');
  showErr(warn,notes);
  rows.forEach(r=>{const pk=pickHits(act.filter(s=>okSt(s,r.v)),r.v);r.hits=pk.keep;r.corr=pk.drop;r.nm={};act.forEach(s=>{if(r.hits.includes(s)||r.corr.some(q=>q.st===s))return;const fl=s.condicoes.filter(c=>!test(c,r.v));if(fl.length===1)r.nm[s.id]=fl[0].m})});
  sigs=rows.flatMap(r=>r.hits.filter(st=>!st.sombra).map(st=>({k:r.f.fixture.id+':'+st.id,f:r.f,st,v:r.v,ctx:r.ctx})));sigs.forEach(x=>x.fz=forca(x));
  /* 1.51: limite diário de jogos com sinal (corte duro): os de fora viram sombra no dia */
  const CAP=capSigs(sigs,true);sigs=CAP.keep;{const cn=capNoteTxt(CAP);if(cn){notes.push(cn);showErr(warn,notes)}}
  {const reg=LS.get(GK(),{}),bs=LS.get(BK2(),{});rows.forEach(r=>{const f=r.f,id=f.fixture.id;if(bs[id])return;reg[id]=Object.assign(reg[id]||{d:day(),ts:f.fixture.timestamp,lg:lgName(f),hid:f.teams.home.id,aid:f.teams.away.id},{nm:r.nm||{},x:packV(r.v)})});LS.set(GK(),reg)}
  {const pend=LS.get(PK(),{}),h0=hist(),hid=new Set(LS.get('rt_hide_'+day(),[]));
   sigs.forEach(s=>{if(s.st.resultado&&!h0[s.k]&&!pend[s.k]&&!hid.has(s.k))pend[s.k]=Object.assign(snap(s),{fid:s.f.fixture.id,hid:s.f.teams.home.id,aid:s.f.teams.away.id,rule:s.st.resultado})});
   CAP.cut.forEach(s=>{if(!s.st.resultado)return;const e=pend[s.k]||h0[s.k];if(e){if(!e.cap){e.sh=true;e.cap=true;if(h0[s.k])LS.set(HK(),h0)}return}if(hid.has(s.k))return;pend[s.k]=Object.assign(snap(s),{fid:s.f.fixture.id,hid:s.f.teams.home.id,aid:s.f.teams.away.id,rule:s.st.resultado,sh:true,cap:true})});
   /* 1.62: a estratégia que perdeu o jogo para outra fica guardada como oportunidade secundária: confere o resultado e aparece no cartão.
      1.64: conta no Hoje e no Desempenho como os outros sinais sempre que o jogo aparece nos cards (jogo cortado pelo limite do dia fica de fora) */
   const shownF=new Set(sigs.map(x=>String(x.f.fixture.id)));
   rows.forEach(r=>(r.corr||[]).forEach(({st,por})=>{if(st.sombra||!st.resultado)return;const x={k:r.f.fixture.id+':'+st.id,f:r.f,st,v:r.v,ctx:r.ctx};if(h0[x.k]||pend[x.k]||hid.has(x.k))return;try{x.fz=forca(x)}catch(e){_ce(e)}pend[x.k]=Object.assign(snap(x),{fid:r.f.fixture.id,hid:r.f.teams.home.id,aid:r.f.teams.away.id,rule:st.resultado,alt:true,por:por?por.id:null},shownF.has(String(r.f.fixture.id))?{}:{sh:true})}));
   rows.forEach(r=>r.hits.filter(st=>st.sombra&&st.resultado).forEach(st=>{const x={k:r.f.fixture.id+':'+st.id,f:r.f,st,v:r.v};if(!h0[x.k]&&!pend[x.k])pend[x.k]=Object.assign(snap(x),{fid:r.f.fixture.id,hid:r.f.teams.home.id,aid:r.f.teams.away.id,rule:st.resultado,sh:true})}));
   LS.set(PK(),pend)}
  /* o dia conta exatamente os sinais que o app mostra: entradas de hoje de jogos já analisados que deixaram de passar
     (regra de uma entrada por aposta, força mínima, copas, filtro mudado) saem da conta e ficam guardadas como teste; se voltarem a passar, voltam */
  {const pend=LS.get(PK(),{}),h0=hist(),d0=day(),fids=new Set(rows.map(r=>String(r.f.fixture.id))),keep=new Set(sigs.map(x=>x.k)),keepF=new Set(sigs.map(x=>String(x.f.fixture.id))),altK=new Map();rows.forEach(r=>(r.corr||[]).forEach(({st,por})=>altK.set(r.f.fixture.id+':'+st.id,por?por.id:null)));let cp=false,ch=false;
   /* posição, aproveitamento e forma ficam guardados para os dias anteriores */
   const cx1=c=>c?{rank:c.rank||null,tone:c.tone||'none',lab:c.lab||'',ap:c.ap??null,fm:c.fm||''}:null;
   sigs.forEach(x=>{if(!x.ctx||(!x.ctx.h&&!x.ctx.a))return;const v={h:cx1(x.ctx.h),a:cx1(x.ctx.a)},js=JSON.stringify(v);[[pend,0],[h0,1]].forEach(([o,t])=>{const e=o[x.k];if(e&&JSON.stringify(e.cx)!==js){e.cx=v;t?ch=true:cp=true}})});
   [[pend,0],[h0,1]].forEach(([o,t])=>Object.entries(o).forEach(([k,e])=>{if(!e||e.d!==d0)return;const fid=String(e.fid??k.split(':')[0]);if(!fids.has(fid))return;
    const st=strats.find(x=>x.id===e.s);
    /* 1.51: jogo que estava fora do limite e foi liberado (teto maior ou vaga aberta) volta a ser sinal */
    if(e.cap){if(keep.has(k)){delete e.cap;if(!st||!st.sombra)delete e.sh;t?ch=true:cp=true}return}
    /* 1.62: alternativa que passou a ser entrada (segunda entrada liberada ou a outra saiu) volta a ser sinal */
    if(e.alt){if(keep.has(k)){delete e.alt;delete e.por;delete e.cr;if(!st||!st.sombra)delete e.sh;t?ch=true:cp=true;return}
     /* 1.64: conta quando o jogo está nos cards; jogo fora do limite do dia, estratégia em sombra ou que deixou de passar ficam de fora */
     const want=!!(st&&st.sombra)||!keepF.has(fid)||!altK.has(k);if(!!e.sh!==want){if(want)e.sh=true;else delete e.sh;t?ch=true:cp=true}if(e.cr){delete e.cr;t?ch=true:cp=true}return}
    if(e.sh&&!e.cr)return;/* sombra de verdade */
    if(!keep.has(k)&&!e.cr){if(st&&st.sombra)return;const q=altK.get(k);if(q!==undefined){e.alt=true;e.por=q;if(keepF.has(fid))delete e.sh;else e.sh=true}else{e.sh=true;e.cr=true}t?ch=true:cp=true}
    else if(keep.has(k)&&e.cr){delete e.cr;if(!st||!st.sombra)delete e.sh;t?ch=true:cp=true}}));
   if(cp)LS.set(PK(),pend);if(ch)LS.set(HK(),h0)}
  if(demo()){await fetchOdds(sigs);for(const id of new Set(sigs.map(x=>x.f.fixture.id))){await fetchInj(id);await fetchTop(sigs.find(x=>x.f.fixture.id===id).f)}}
  filt=filt.filter(id=>act.some(s=>s.id===id));
  render();
  prog(null);$('#info').textContent='';if(!demo())toast(used?'Análise concluída · '+used+(used===1?' requisição usada':' requisições usadas'):'Tudo já estava analisado — nenhuma requisição gasta');
  if(!demo()){try{await settle(false)}catch(e){logErr('conferência',e)}
   try{if(await fetchOdds(sigs))render()}catch(e){_ce(e)}
   tgTick();liveTick(false);
   const sent=new Set(LS.get('rt_sent_'+day(),[])),fresh=sigs.filter(s=>!sent.has(s.k));
   if(cfg.tgLista&&fresh.length&&await telegram('Radar de Sinais — '+fresh.length+' sinal(is) novo(s)\n\n'+fresh.map(line).join('\n')))LS.set('rt_sent_'+day(),[...sent,...fresh.map(s=>s.k)])}
  return true;
 }catch(e){showErr(warn+e.message);$('#info').textContent='';return false}
 finally{busy=false;prog(null);$('#bRun').disabled=$('#bRe').disabled=false;meter()}}

/* ajustes */
function fill(){try{$('#fCom').value=cfg.comissao;$('#fCopaFz').value=cfg.copaFz??40;$('#fCorr').checked=cfg.corrOn!==false;$('#fUm').checked=cfg.umPorJogo!==false;$('#fMov').checked=!!cfg.movCancel;par2UI()}catch(e){_ce(e)}$('#fKey').value=cfg.key;$('#fMax').value=cfg.maxPre;$('#fCap').value=capMax();$('#fAdv').checked=!!cfg.avancado;try{aaUI()}catch(e){_ce(e)}$('#fLim').value=cfg.limite;planUI();$('#fModelo').value=cfg.modelo||'simples';$('#fOddsAll').checked=cfg.oddsAll!==false;$('#fTgT').value=cfg.tgToken;$('#fTgC').value=cfg.tgChat;$('#fTgA').checked=!!cfg.tgAntes;$('#fTgM').value=cfg.tgMin;$('#fTgL').checked=!!cfg.tgLista;$('#fLive').checked=!!cfg.liveOn;$('#fLiveM').value=cfg.liveMin;$('#fCom').value=cfg.comissao;$('#fOdds').checked=!!cfg.oddsOn;$('#fTgR').checked=!!cfg.tgResumo;$('#fTgV').checked=!!cfg.tgSoValor;$('#fTgS').checked=cfg.tgSaida!==false;if($('#fMob')){$('#fMob').checked=!!cfg.mobOn;mobUI()}$('#fQOn').checked=!!cfg.qOn;$('#fQDe').value=cfg.qDe||'23:30';$('#fQAte').value=cfg.qAte||'08:00';$('#fLvOn').checked=cfg.lvOn!==false;$('#fLvMin').value=cfg.lvMin||1;$('#fLvCap').value=cfg.lvCap||4000;$('#fTgLvOdd').checked=cfg.tgLvOdd!==false;$('#fTgLvSt').checked=cfg.tgLvSt!==false;$('#fTgLvPr').checked=cfg.tgLvPr!==false;$('#fTgHot').checked=cfg.tgHot!==false;$('#fHotXg').value=cfg.hotXg??.45;$('#fHotSog').value=cfg.hotSog??3;{const mk=LS.get('rt_lvmk',[]);$('#lvMk').textContent=mk.length?'Mercados ao vivo vistos: '+mk.slice(0,30).join(' · '):''};$('#fTgE').checked=cfg.tgResEdit!==false;$('#fTgRm').checked=!!cfg.tgResMsg;$('#fTgP').checked=cfg.tgPerdeu!==false;$('#fMix').checked=cfg.mixOn!==false;$('#fBtHold').checked=cfg.btHold!==false;$('#fFwdN').value=FWDN();if(DESK){$('#fNoSleep').checked=cfg.noSleep!==false;$('#fHb').value=cfg.hbUrl||'';hbUI()}bkUI();if(DESK){$('#fSom').checked=cfg.somOn!==false;$('#fAg2').checked=!!cfg.ag2On;$('#fAg2H').value=cfg.ag2Hora||'15:00'}if(DESK){$('#fAgOn').checked=!!cfg.agOn;$('#fAgH').value=cfg.agHora||'10:00';$('#fNt').checked=!!cfg.ntOn;$('#fNtH').checked=cfg.ntHit!==false;$('#fNtS').checked=cfg.ntSai!==false;try{$('#fAuto').checked=!!window.radar.prefs().autostart}catch(e){_ce(e)}}
 const ls=leagueSet();
 $('#lgs').innerHTML='<div class="lgr lgh2"><span>País</span><span>1ª divisão</span><span>2ª divisão</span></div>'+CAT.map(([k,pais])=>{const a=LEAGUES.find(l=>l.key===k+'1'),b=LEAGUES.find(l=>l.key===k+'2');
  return '<div class="lgr"><span class="pa">'+esc(pais)+'</span>'+[a,b].map(l=>'<label class="lc"><input type="checkbox" data-lg="'+l.key+'"'+(ls.has(l.key)?' checked':'')+'><span>'+esc(l.nome)+'</span></label>').join('')+'</div>'}).join('');
 $('#extras').innerHTML=LEAGUES.filter(l=>l.extra).map(l=>'<label class="lc"><input type="checkbox" data-lg="'+l.key+'"'+(ls.has(l.key)?' checked':'')+'><span>'+esc(l.nome)+' <small class="dim">'+esc(l.pais)+'</small></span></label>').join('');
 $('#cups').innerHTML=LEAGUES.filter(l=>l.cup).map(l=>'<label class="lc"><input type="checkbox" data-lg="'+l.key+'"'+(ls.has(l.key)?' checked':'')+'><span>'+esc(l.nome)+' <small class="dim">'+esc(l.pais)+'</small></span></label>').join('');
 stratsUI()}
/* força mínima sugerida: o corte que mais aumenta o lucro, cortando só faixas que deram prejuízo */
function fzSuggest(st){let P=null,src='',un='';
 if(btRecs.length){const c=Object.assign({},st,{forca_min:0}),b=btPass(c,btRecs).map(x=>({fz:x.fz,u:btUnit(st,x.r,x.pl)})).filter(x=>x.u!=null&&x.fz!=null);if(b.length>=100){P=b;src='no backtest';un=' un.'}}
 if(!P){const H=Object.entries(hist()).filter(([k,e])=>e.s===st.id&&e.r&&e.fz!=null).map(([k,e])=>{const q=sigPL(k,e);return q?{fz:e.fz,u:q.pl}:null}).filter(Boolean);if(H.length>=30){P=H;src='nos seus jogos conferidos';un='% da banca'}}
 if(!P)return null;const sc=un===' un.'?1:isLay(st)?(+bkCfg().lay||5):(+bkCfg().stake||2),tot=P.reduce((a,x)=>a+x.u,0);let best={t:0,keep:tot,n:P.length,ex:0,exn:0};
 for(let t=10;t<=70;t+=10){const K=P.filter(x=>x.fz>=t),E=P.filter(x=>x.fz<t);if(K.length<Math.max(20,P.length*.3)||E.length<10)continue;const ks=K.reduce((a,x)=>a+x.u,0);/* só corta faixa que perdeu de forma clara: pior que −3% por sinal */if(tot-ks< -0.03*E.length*sc&&ks>best.keep)best={t,keep:ks,n:K.length,ex:tot-ks,exn:E.length}}
 return Object.assign(best,{src,un,N:P.length,tot})}
let fzSugBusy=false;
async function fzSugUI(){if(fzSugBusy)return;fzSugBusy=true;try{if(!btRecs.length&&!demo()){try{await btLoad(false)}catch(e){_ce(e)}}
 const nb=x=>(x>0?'+':'')+x.toFixed(1).replace('.',',');
 strats.forEach((st,i)=>{const b=$('#fzs'+i);if(!b)return;const q=fzSuggest(st);if(!q){b.hidden=false;b.className='fzs none';b.textContent='';b.dataset.v='';b.title='Ainda sem dados para sugerir (precisa do backtest baixado ou de 30+ sinais conferidos)';return}const cur=+st.forca_min||0;b.hidden=false;
  if(q.t===0){b.textContent='sem corte';b.className='fzs ok';b.dataset.v='';b.title='Nenhuma faixa de força deu prejuízo '+q.src+' ('+q.N+' sinais). Não precisa de força mínima.'}
  else{b.textContent=cur===q.t?'✓ '+q.t:'Sugerido '+q.t;b.className='fzs'+(cur===q.t?' ok':'');b.dataset.v=q.t;
   b.title=q.src.charAt(0).toUpperCase()+q.src.slice(1)+' ('+q.N+' sinais): os '+q.exn+' sinais com força abaixo de '+q.t+' deram '+nb(q.ex)+q.un+'. Com o corte ficam '+q.n+' sinais e '+nb(q.keep)+q.un+' (antes '+nb(q.tot)+q.un+').'+(cur===q.t?' Já em uso.':' Clique para usar.')}})}
 finally{fzSugBusy=false}}
/* 1.62: pares que podem ter segunda entrada no mesmo jogo (medidos no backtest) */
function par2UI(){const el=$('#par2');if(!el)return;const nm=id=>(strats.find(x=>x.id===id)||{}).nome,on=cfg.umPorJogo!==false;
 /* 1.68: os pares das v2 aparecem junto, com o backtest medido na versão original */
 const V=id=>[id].concat(strats.filter(x=>x.base===id).map(x=>x.id)),L=[];PAR2.forEach(p=>V(p.l).forEach(l=>V(p.w).forEach(w=>{if(nm(l)&&nm(w))L.push({l,w,bt:p.bt+(l!==p.l||w!==p.w?' (medido na versão original)':'')})})));
 (cfg.par2||[]).forEach(k=>{const [l,w]=k.split('>');if(nm(l)&&nm(w)&&!L.some(p=>p.l===l&&p.w===w))L.push({l,w,bt:''})});
 el.innerHTML='<div class="p2-h"><b>Segunda entrada no mesmo jogo</b><small>Com “Uma entrada por jogo” ligado, estes pares podem entrar juntos (no máximo 2 entradas por jogo; o jogo conta uma vaga só no limite do dia, mas as duas somam na exposição do dia). Lucro da segunda entrada no backtest: 2022–24 / 2025–26, nos jogos em que ela perdia para a primeira. Todos os da lista somaram lucro sem piorar a pior sequência de perdas.</small></div>'+
  L.map(p=>{const k=p.l+'>'+p.w;return '<label class="chk p2-r'+(on?'':' off')+'"><input type="checkbox" data-p2="'+esc(k)+'"'+((cfg.par2||[]).includes(k)?' checked':'')+(on?'':' disabled')+'><span>'+esc(nm(p.l))+' <i>junto com</i> '+esc(nm(p.w))+'<small>'+esc(p.bt)+'</small></span></label>'}).join('')}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.p2==null)return;const k=t.dataset.p2,a=new Set(cfg.par2||[]);t.checked?a.add(k):a.delete(k);cfg.par2=[...a];LS.set('rt_cfg',cfg);toast(t.checked?'Segunda entrada liberada para este par':'Segunda entrada desligada para este par');rows.length&&setup()});
function stratsUI(){$('#fCom').value=cfg.comissao;$('#fCopaFz').value=cfg.copaFz??40;$('#fCorr').checked=cfg.corrOn!==false;$('#fUm').checked=cfg.umPorJogo!==false;$('#fMov').checked=!!cfg.movCancel;try{par2UI()}catch(e){_ce(e)}
 {const card=(s,i)=>{const lay=isLay(s),r=s.resultado||{},S=Array.isArray(r.saidas)?r.saidas:[],F=LS.get('rt_frz',{})[s.id];
   const conds=(s.condicoes||[]).map(c=>'<li><span>'+esc(LBL[c.m]||c.m)+'</span><b>'+esc(cutTxt(c))+'</b>'+(c.opcional?'<em>opcional</em>':'')+'</li>').join('');
   const regra=[s.janela?'Entrada do minuto '+s.janela[0]+' ao '+s.janela[1]:'',s.dep==='h'?'depende do mandante':s.dep==='a'?'depende do visitante':'',s.copas===false?'sem copas':'com copas'].filter(Boolean).join(' · ');
   const op=stOpen===s.id||edI===i,D=msStratD({st:s}),lim=+s.odd_media>1?+s.odd_media:(lay?layOdd(s):null),pc=x=>x==null?'—':Math.round(x)+'%',uu=D&&D.u!=null?(D.u>0?'+':D.u<0?'−':'')+Math.abs(D.u).toFixed(1).replace('.',',')+'%':'—';
   const head='<div class="str-top"><label class="chk tg" title="Ligar ou desligar"><input type="checkbox" data-si="'+i+'"'+(s.ativo?' checked':'')+'><span class="sw" style="background:'+COLORS[i%COLORS.length]+'"></span></label>'+
    '<button type="button" class="str-h" data-stx="'+esc(s.id)+'" aria-expanded="'+op+'"><span class="str-n"><i style="background:'+COLORS[i%COLORS.length]+'"></i><span><b>'+esc(s.nome)+'</b><small>'+esc(s.mercado||'')+' · '+NIVEIS[nivOf(s)]+(F?' · versão '+F.v:'')+'</small></span></span>'+
    '<span class="str-c"><small>Entrada</small><b>'+(lim?(lay?'≤ ':'≥ ')+oddBR(lim):'—')+'</b></span><span class="str-c"><small>Acerto 90 dias</small><b>'+pc(D&&D.acc)+'</b><em>'+(D&&D.nec!=null?'precisa '+Math.round(D.nec)+'%':'')+'</em></span><span class="str-c"><small>Por entrada</small><b class="'+(D&&D.u>0?'pos':D&&D.u<0?'neg':'')+'">'+uu+'</b><em>'+(D?D.n+(D.n===1?' sinal':' sinais'):'')+'</em></span>'+
    '<svg class="str-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div>';
   if(!op)return '<article class="stc str'+(s.ativo?'':' off')+(s.sombra?' sh':'')+'" style="--sc:'+COLORS[i%COLORS.length]+'">'+head+'</article>';
   return '<article class="stc str open'+(s.ativo?'':' off')+(s.sombra?' sh':'')+'" style="--sc:'+COLORS[i%COLORS.length]+'">'+head+'<header class="stc-h str-act"><span class="sbtns"><button type="button" class="sm ghost" data-ed="'+i+'" title="Editar os filtros desta estratégia">Editar</button><button type="button" class="sm ghost" data-dup="'+i+'">Duplicar</button>'+(DEF_STRATS.some(d=>d.id===s.id)?'':'<button type="button" class="sm ghost" data-sdel="'+i+'">Excluir</button>')+'</span></header>'+
    '<div class="stc-b"><div class="stc-c"><h5>Sinal quando</h5><ul class="stc-l">'+(conds||'<li class="dim">Sem filtros</li>')+'</ul>'+(regra?'<p class="stc-r">'+esc(regra)+'</p>':'')+'</div>'+
    '<div class="stc-p"><h5>Entrada e saída</h5>'+(lay?'<label class="mini" title="Odd máxima para layar esse placar">Odd máxima do lay <input type="number" min="1.01" step="0.1" data-sx="'+i+'" data-k="odd_media" value="'+esc(s.odd_media??'')+'" placeholder="'+layOdd(s)+'"></label>'+(S.length?S.map((e,j)=>'<label class="mini" title="Resultado da saída em % da responsabilidade (negativo = perda)">Se '+e.placar.join('x')+(e.tipo==='ht'?' no intervalo':' aos '+e.min+"'")+', sair com <input type="number" step="1" data-sxo="'+i+':'+j+'" value="'+esc(e.res)+'"> %</label>').join(''):'<label class="mini" title="Quanto da responsabilidade você perde quando sai no Red">Perda na saída <input type="number" min="0" max="100" step="1" data-sx="'+i+'" data-k="perda_saida" value="'+esc(s.perda_saida??50)+'"> %</label>'):'<label class="mini" title="Só entrar com odd igual ou acima desta">Odd mínima <input type="number" min="1.01" step="0.01" data-sx="'+i+'" data-k="odd_media" value="'+esc(s.odd_media??'')+'"></label>'+S.map((e,j)=>'<label class="mini" title="Resultado da saída em % da entrada (negativo = perda)">Se '+e.placar.join('x')+(e.tipo==='ht'?' no intervalo':' aos '+e.min+"'")+', sair com <input type="number" step="1" data-sxo="'+i+':'+j+'" value="'+esc(e.res)+'"> %</label>').join(''))+
    '<label class="mini fmin">Força mínima <input type="number" min="0" max="100" step="5" data-sx="'+i+'" data-k="forca_min" value="'+esc(s.forca_min??'')+'" placeholder="—"></label><button type="button" class="fzs" id="fzs'+i+'" data-fzs="'+i+'" hidden></button>'+
    '<div class="stc-o"><label class="mini msh" title="Desmarque para esta estratégia não gerar sinal em jogos de copa"><input type="checkbox" data-scp="'+i+'"'+(s.copas!==false?' checked':'')+'> Copas</label><label class="mini msh" title="Analisa e confere, mas não mostra nem avisa"><input type="checkbox" data-ss="'+i+'"'+(s.sombra?' checked':'')+'> Sombra</label><label class="mini msh" title="Ordem na seleção do dia: principais primeiro, depois secundárias, e a reserva só completa o dia">Nível <select data-snv="'+i+'">'+Object.entries(NIVEIS).map(([k,v])=>'<option value="'+k+'"'+(nivOf(s)===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div></div></div>'+
    stQual(s)+(s.nota?'<p class="stc-n">'+esc(s.nota)+'</p>':'')+'<div class="sed" id="sed'+i+'"></div></article>'};
  const A=[],Z=[];strats.map((s,i)=>[s,i]).sort((a,b)=>SEL_NIV[nivOf(a[0])]-SEL_NIV[nivOf(b[0])]||a[1]-b[1]).forEach(([s,i])=>(s.ativo&&!s.sombra?A:Z).push(card(s,i)));
  $('#sl').innerHTML='<div class="stc-g">'+(A.join('')||'<p class="dim">Nenhuma estratégia ligada e fora da sombra.</p>')+'</div>'+(Z.length?'<details class="stc-z"'+(edI!=null&&strats[edI]&&!(strats[edI].ativo&&!strats[edI].sombra)?' open':'')+'><summary>Em sombra ou desligadas <em>'+Z.length+'</em></summary><div class="stc-g">'+Z.join('')+'</div></details>':'')}
 $('#fJs').value=JSON.stringify(strats,null,1);$('#iJs').textContent='';edRender();fzSugUI();revUI();
 $('#gl').innerHTML='<p>Cada condição: <code>{"m": métrica, "op": operador, "v": valor}</code>. Operadores: '+OPS.map(o=>'<code>'+esc(o)+'</code>').join(' ')+' (<code>entre</code> usa <code>[min, max]</code>). <code>"opcional": true</code> ignora a condição quando faltar dado. <code>"prob"</code> define a métrica usada na odd justa.</p><p><code>"resultado"</code> define como o app confere Green/Red: <code>{"tipo":"btts"}</code>, <code>{"tipo":"over_ht","linha":0.5}</code>, <code>{"tipo":"over_ft","linha":2.5}</code> ou <code>{"tipo":"lay_placar","placar":[0,1]}</code> — no lay, Red se terminar nesse placar, e ainda <code>"red_se_placar_no_minuto":70</code> e/ou <code>"red_se_visitante_marcar_primeiro_ht":true</code>. Sem <code>resultado</code>, a marcação fica manual.</p>'+Object.entries(METRICS).map(([k,d])=>'<div><code>'+esc(k)+'</code> — '+esc(d)+'</div>').join('')}
let secK=null;
/* 1.34: Ajustes em 4 grupos em vez de 11 abas */
const SHG={'Regras de entrada':'Geral','Ajuste automático':'Dados e modelo','Programa':'Geral','Celular':'Geral','Histórico':'Geral','Dados':'Dados e modelo','Ligas':'Dados e modelo','Modelo':'Dados e modelo','Telegram':'Avisos','Ao vivo':'Avisos','Backup':'Segurança','Confiabilidade':'Segurança','Diagnóstico':'Segurança'};
function shnav(){const secs=$$('#ov .sh-body .sec').filter(x=>!x.hidden),nm=x=>x.querySelector('h4')?.textContent.replace(' automático','')||'',gr=x=>SHG[nm(x)]||'Geral';
 if(!secs.length)return;const G=[...new Set(secs.map(gr))];if(!G.includes(secK))secK=G[0];secs.forEach(x=>x.classList.toggle('off',gr(x)!==secK));
 $('#shnav').innerHTML=G.map(g=>'<button type="button" data-sk="'+esc(g)+'" aria-pressed="'+(g===secK)+'">'+esc(g)+'</button>').join('');$('#ov .sheet').scrollTop=0}
/* índice da página de Análises */
const open=()=>{fill();shnav();$('#ov').classList.add('on');setTimeout(()=>$('#bX').focus(),50)},close=()=>$('#ov').classList.remove('on');
/* editor de estratégias sem JSON */
let edI=null,edDraft=null,stSel=LS.get('rt_stsel',null),stOpen=LS.get('rt_stopen',null);
const OPL={'>=':'mínimo (≥)','<=':'máximo (≤)','>':'maior que','<':'menor que','==':'igual a','!=':'diferente de','entre':'entre'};
function edRender(){$$('.sed').forEach(x=>x.innerHTML='');if(edI==null||!edDraft)return;const el=$('#sed'+edI);if(!el)return;const d=edDraft;
 const mopts=sel=>Object.keys(METRICS).map(k=>'<option value="'+k+'"'+(k===sel?' selected':'')+' title="'+esc(METRICS[k])+'">'+esc(LBL[k]||k)+'</option>').join('');
 el.innerHTML='<div class="edw"><div class="two"><div class="fld"><label>Nome</label><input data-ef="nome" value="'+esc(d.nome)+'"></div><div class="fld"><label>Mercado</label><input data-ef="mercado" value="'+esc(d.mercado||'')+'"></div></div>'+
  '<div class="edh"><span>Métrica</span><span>Regra</span><span>Valor</span><span>Opcional</span><span></span></div>'+
  d.condicoes.map((c,i)=>'<div class="edr"><select data-ci="'+i+'" data-cf="m" aria-label="Métrica">'+mopts(c.m)+'</select><select data-ci="'+i+'" data-cf="op" aria-label="Regra">'+OPS.map(o=>'<option value="'+esc(o)+'"'+(o===c.op?' selected':'')+'>'+OPL[o]+'</option>').join('')+'</select>'+
   (c.op==='entre'?'<span class="edv"><input type="number" step="any" data-ci="'+i+'" data-cf="v0" value="'+esc(c.v?.[0]??'')+'" aria-label="De"><input type="number" step="any" data-ci="'+i+'" data-cf="v1" value="'+esc(c.v?.[1]??'')+'" aria-label="Até"></span>':'<span class="edv"><input type="number" step="any" data-ci="'+i+'" data-cf="v" value="'+esc(c.v??'')+'" aria-label="Valor"></span>')+
   '<label class="edo"><input type="checkbox" data-ci="'+i+'" data-cf="opc"'+(c.opcional?' checked':'')+'><span class="sr">Opcional</span></label><button type="button" class="sm ghost" data-eddel="'+i+'" aria-label="Remover filtro" title="Remover filtro">×</button></div>').join('')+
  '<p class="edinfo" id="edInfo">'+esc(METRICS[d.condicoes[0]?.m]||'')+'</p>'+
  '<div class="row-btn"><button type="button" class="sm" data-edadd="1">+ Adicionar filtro</button><span class="sp"></span><button type="button" class="sm ghost" data-edcancel="1">Cancelar</button><button type="button" class="sm pri" data-edsave="1">Salvar estratégia</button></div><p class="info" id="edMsg"></p></div>'}
function edField(t){if(edI==null||!edDraft)return;if(t.dataset.ef){edDraft[t.dataset.ef]=t.value;return}const i=t.dataset.ci;if(i==null)return;const c=edDraft.condicoes[+i],f=t.dataset.cf;
 if(f==='m'){c.m=t.value;const p=$('#edInfo');if(p)p.textContent=METRICS[c.m]||''}
 else if(f==='op'){const was=c.op==='entre';c.op=t.value;if(c.op==='entre'&&!was)c.v=[typeof c.v==='number'?c.v:0,typeof c.v==='number'?c.v:0];else if(c.op!=='entre'&&was)c.v=Array.isArray(c.v)?c.v[0]:0;if((c.op==='entre')!==was)edRender()}
 else if(f==='opc'){if(t.checked)c.opcional=true;else delete c.opcional}
 else{const v=parseFloat(String(t.value).replace(',','.'));if(!isFinite(v))return;if(f==='v')c.v=v;else{if(!Array.isArray(c.v))c.v=[0,0];c.v[f==='v0'?0:1]=v}}}
function validate(a){if(!Array.isArray(a))return'O JSON precisa ser uma lista [ … ].';
 for(const s of a){if(!s.id||!s.nome)return'Toda estratégia precisa de "id" e "nome".';if(!Array.isArray(s.condicoes)||!s.condicoes.length)return'"'+s.nome+'": falta "condicoes".';
  for(const c of s.condicoes){if(!METRICS[c.m])return'"'+s.nome+'": métrica desconhecida "'+c.m+'".';if(!OPS.includes(c.op))return'"'+s.nome+'": operador inválido "'+c.op+'".'}
  /* filtros contraditórios: valor vazio, "entre" invertido ou mínimo acima do máximo na mesma métrica */
  {const lo={},hi={},nm=m=>(typeof LBL!=='undefined'&&LBL[m])||m;for(const c of s.condicoes){const num=x=>x===''||x==null?NaN:Number(x),v=c.op==='entre'?(Array.isArray(c.v)?c.v.map(num):[NaN,NaN]):[num(c.v)];if(v.some(x=>!isFinite(x)))return'"'+s.nome+'": o filtro "'+nm(c.m)+'" está sem valor.';
   if(c.op==='entre'&&v[0]>v[1])return'"'+s.nome+'": em "'+nm(c.m)+'", o primeiro valor do "entre" é maior que o segundo.';
   const L=c.op==='entre'?v[0]:c.op==='>='||c.op==='>'||c.op==='=='?v[0]:null,H=c.op==='entre'?v[1]:c.op==='<='||c.op==='<'||c.op==='=='?v[0]:null;
   if(L!=null)lo[c.m]=Math.max(lo[c.m]??-Infinity,L);if(H!=null)hi[c.m]=Math.min(hi[c.m]??Infinity,H);
   if(lo[c.m]!=null&&hi[c.m]!=null&&lo[c.m]>hi[c.m])return'"'+s.nome+'": os filtros de "'+nm(c.m)+'" se contradizem (mínimo '+lo[c.m]+' acima do máximo '+hi[c.m]+'). Nenhum jogo passaria.'}}
  if(s.prob&&!METRICS[s.prob])return'"'+s.nome+'": "prob" desconhecida.';if(s.resultado&&!TIPOS.includes(s.resultado.tipo))return'"'+s.nome+'": tipo de resultado inválido.';if(s.resultado?.tipo==='lay_placar'&&!(Array.isArray(s.resultado.placar)&&s.resultado.placar.length===2))return'"'+s.nome+'": "placar" deve ser [casa, fora].';if(s.resultado?.saidas&&!(Array.isArray(s.resultado.saidas)&&s.resultado.saidas.every(e=>(e.tipo==='ht'||e.tipo==='min'&&+e.min>0)&&Array.isArray(e.placar)&&e.placar.length===2&&isFinite(+e.res))))return'"'+s.nome+'": "saidas" inválidas (cada uma: {tipo: "ht" ou "min", min, placar: [casa, fora], res: %}).';s.mercado=s.mercado||s.nome;s.ativo=s.ativo!==false}return''}
const refresh=()=>{if(rows.length||demo())run(false);else render()};

/* eventos */
$('#bRun').addEventListener('click',()=>run(false));$('#bRe').addEventListener('click',()=>run(true));
$('#bCk').addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;showErr('');try{await settle(true)}catch(er){showErr(er.message)}b.disabled=false;meter()});
$('#bCsvH').addEventListener('click',exportHist);$('#perF').addEventListener('change',e=>{LS.set('rt_per',e.target.value);render()});
$('#diagCp')&&$('#diagCp').addEventListener('click',()=>{const t='Radar '+(DESK?window.radar.info().version:'')+'\n'+$('#diagSp').textContent+'\n'+ERRS.slice(0,30).map(x=>new Date(x.t).toISOString()+' · '+x.onde+' · '+x.msg).join('\n');navigator.clipboard.writeText(t).then(()=>toast('Diagnóstico copiado'),()=>toast('Não deu para copiar'))});
$('#hbTest')&&$('#hbTest').addEventListener('click',()=>{const u=$('#fHb').value.trim();if(!/^https:\/\/[^\s]+$/.test(u)){toast('Cole o endereço de ping (começa com https://)');return}cfg.hbUrl=u;LS.set('rt_cfg',cfg);hbPing(true)});
$('#bFocus')&&$('#bFocus').addEventListener('click',()=>focusSet(!document.documentElement.classList.contains('focus')));
$('#liqGo')&&$('#liqGo').addEventListener('click',()=>{const L=liqAudit();$('#liqL').innerHTML=L.length?L.slice(0,40).map(([a,b])=>'<li><b>'+esc(a)+'</b><span>'+esc(b)+'</span></li>').join(''):'<li class="pos">Tudo certo: a banca bate com o histórico.</li>'});
$('#diagClr')&&$('#diagClr').addEventListener('click',()=>{ERRS.length=0;localStorage.removeItem('rt_errlog');diagUI()});
$('#bkPick').addEventListener('click',()=>bkState==='paused'?bkResume():bkChoose());$('#bkDl').addEventListener('click',bkDownload);$('#bkFile').addEventListener('change',e=>{const f=e.target.files?.[0];if(f)bkPick(f);e.target.value=''});$('#lgF').addEventListener('change',e=>{lgF=e.target.value;LS.set('rt_lgf',lgF);render()});$('#stFm').addEventListener('change',e=>{const id=e.target.dataset.stf;if(!id)return;if(id==='all')stF=[];else stF=e.target.checked?[...new Set(stF.concat(id))]:stF.filter(x=>x!==id);LS.set('rt_stf2',stF);render();const d=$('#stFd');if(d)d.open=true});
document.addEventListener('click',e=>{const d=$('#stFd');if(d&&d.open&&!e.target.closest('#stFd'))d.open=false});$('#vF').addEventListener('click',()=>{vF=!vF;LS.set('rt_vf',vF);render()});$('#bCsvJ').addEventListener('click',exportGames);
$('#bAj').addEventListener('click',open);$('#bKey').addEventListener('click',open);$('#bX').addEventListener('click',close);
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')close()});document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
$('#sl').addEventListener('input',e=>edField(e.target));
$('#fCopaFz').addEventListener('change',e=>{cfg.copaFz=Math.max(0,Math.min(100,parseFloat(String(e.target.value).replace(',','.'))||0));LS.set('rt_cfg',cfg);toast('Força mínima nas copas: '+cfg.copaFz+' · vale na próxima análise');refresh()});
$('#fMob')&&$('#fMob').addEventListener('change',e=>{cfg.mobOn=e.target.checked;LS.set('rt_cfg',cfg);mobInit();setTimeout(mobUI,300);mobT=0;mobPush()});
$('#mobNew')&&$('#mobNew').addEventListener('click',()=>{if(!window.radar.mobNewTok)return;window.radar.mobNewTok();mobInit();setTimeout(mobUI,300);toast('Link novo gerado; o antigo parou de funcionar')});
$('#fMov').addEventListener('change',e=>{cfg.movCancel=e.target.checked;LS.set('rt_cfg',cfg);render()});
$('#fUm').addEventListener('change',e=>{cfg.umPorJogo=e.target.checked;LS.set('rt_cfg',cfg);toast(cfg.umPorJogo?'Uma entrada por jogo':'Uma entrada por tipo de aposta');try{par2UI()}catch(e){_ce(e)}rows.length&&setup()});
$('#fCorr').addEventListener('change',e=>{cfg.corrOn=e.target.checked;LS.set('rt_cfg',cfg);toast(cfg.corrOn?'Uma entrada por tipo de aposta em cada jogo':'Todas as estratégias que passarem viram sinal');refresh()});
$('#fCom').addEventListener('change',e=>{cfg.comissao=Math.max(0,parseFloat(String(e.target.value).replace(',','.'))||0);LS.set('rt_cfg',cfg);toast('Comissão salva');render()});
$('#sl').addEventListener('change',e=>{if(e.target.closest('.sed')){edField(e.target);return}
 {const t=e.target;if(t.dataset.sxo){const[a,b]=t.dataset.sxo.split(':').map(Number),st=strats[a],v=parseFloat(String(t.value).replace(',','.'));if(st&&isFinite(v)&&st.resultado?.saidas?.[b]){st.resultado.saidas[b].res=v;LS.set('rt_strats2',strats);$('#fJs').value=JSON.stringify(strats,null,1);toast(st.nome+': saída salva');btKey='';simInit(true);render()}return}
  if(t.dataset.sx!=null){const st=strats[+t.dataset.sx],v=parseFloat(String(t.value).replace(',','.'));if(isFinite(v))st[t.dataset.k]=v;else if(t.dataset.k==='forca_min'||t.dataset.k==='odd_media')delete st[t.dataset.k];LS.set('rt_strats2',strats);$('#fJs').value=JSON.stringify(strats,null,1);toast(st.nome+': salvo');simInit(true);render();return}
  if(t.dataset.scp!=null){const st=strats[+t.dataset.scp];if(t.checked)delete st.copas;else st.copas=false;LS.set('rt_strats2',strats);$('#fJs').value=JSON.stringify(strats,null,1);toast(st.nome+(t.checked?' vale também em copas':' não gera mais sinal em copas'));refresh();return}
  if(t.dataset.snv!=null){const st=strats[+t.dataset.snv];if(st&&NIVEIS[t.value]){st.nivel=t.value;LS.set('rt_strats2',strats);$('#fJs').value=JSON.stringify(strats,null,1);toast(st.nome+': '+NIVEIS[t.value].toLowerCase());refresh();setup()}return}
  if(t.dataset.ss!=null){const st=strats[+t.dataset.ss];st.sombra=t.checked;LS.set('rt_strats2',strats);syncSh();$('#fJs').value=JSON.stringify(strats,null,1);toast(st.nome+(t.checked?' em modo sombra':' fora do modo sombra'));refresh();setup();return}}const i=e.target.dataset.si;if(i!=null){strats[i].ativo=e.target.checked;LS.set('rt_strats2',strats);$('#fJs').value=JSON.stringify(strats,null,1);refresh();setup()}});
$('#simSrc').addEventListener('change',e=>{simSrc=e.target.value;simRun()});
$('#btS').addEventListener('change',e=>{const y=+e.target.dataset.bts;if(!y)return;const S=new Set(btSel());e.target.checked?S.add(y):S.delete(y);LS.set('rt_bt_seasons',[...S].sort());btUI()});
$('#btExp').addEventListener('click',btExport);
$('#btRun').addEventListener('click',btRun);
$('#btEv').addEventListener('click',e=>{if(e.target.id==='btEvGo')btEvRun();if(e.target.id==='btXgGo')xgRunBt()});
$('#dTabs').addEventListener('click',e=>{const b=e.target.closest('[data-dt]');if(!b)return;const d=b.dataset.dt;goDay(d==='t'?day():d==='n'?tmrDay():yDay());if(d==='n'&&!LS.get(TMK(),null)&&isPro()&&!tmrBusy)tmrRun(true)});
$('#tmrGo').addEventListener('click',()=>tmrRun(true));
document.addEventListener('click',e=>{const b=e.target.closest('[data-ent]');if(!b)return;const k=b.dataset.ent,s=(sigs||[]).find(x=>x.k===k);if(!s)return;
 const lo=lvOdd(s),m=mktOf(s),o=lo||(m&&m.o>1?m.o:null);if(!o){bkFromSignal(k);return}
 const xw=expWarn(s.st,stakeOf(s,o)),bt=enterBet(k,o,'1 clique');if(!bt)return;render();
 undoToast('Anotado: '+s.st.nome+' a '+oddBR(o)+' · '+String(bt.st).replace('.',',')+'%'+(xw.length?' · ⚠️ '+xw[0]:''),()=>{LS.set(BTK,bets().filter(x=>x.id!==bt.id));const F=tgFind(k);if(F&&F.G.ans){delete F.G.ans[k];tgSaveFound(F)}render()})});
['kOn','kFrac','kCapB','kCapL','expDia','expCen'].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener('change',()=>{cfg[id]=id==='kOn'?el.checked:+el.value;LS.set('rt_cfg',cfg);riskUI();render()})});
document.addEventListener('click',e=>{if(e.target.closest('#smGo'))simBank()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-sombra]');if(!b)return;const st=strats.find(x=>x.id===b.dataset.sombra);if(!st)return;st.sombra=true;LS.set('rt_strats2',strats);toast(st.nome+' agora é sombra');render();alarmUI()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-bet]');if(!b)return;const d=b.closest('details');if(d)d.open=false;bkFromSignal(b.dataset.bet)});
{const svC=()=>{const C=bkCfg(),n=id=>{const v=parseFloat(String($(id).value).replace(',','.'));return isFinite(v)&&v>0?v:null};C.valor=n('#bkV')||0;C.stake=n('#bkStk')||2;C.lay=n('#bkLay')||5;LS.set(BCK,C);bankUI()};
 ['#bkV','#bkStk','#bkLay'].forEach(id=>$(id).addEventListener('change',svC))}
$('#bkMoney').addEventListener('click',e=>{const b=e.target.closest('[data-bkshow]');if(!b)return;const C=bkCfg();C.show=b.dataset.bkshow==='1';LS.set(BCK,C);bankUI()});
$('#bkPerC').addEventListener('click',e=>{const b=e.target.closest('[data-bp]');if(!b)return;bkPer=b.dataset.bp;bankUI()});
$('#bkS').addEventListener('change',()=>{const st=strats.find(s=>s.id===$('#bkS').value);if(st){const t=isLay(st)?'lay':'back';if($('#bkT').value!==t){$('#bkT').value=t;$('#bkSt').value=t==='lay'?bkCfg().lay:bkCfg().stake}}bkHint()});
$('#bkT').addEventListener('change',()=>{$('#bkSt').value=$('#bkT').value==='lay'?bkCfg().lay:bkCfg().stake;bkHint()});
$('#bkJ').addEventListener('change',()=>{const v=$('#bkJ').value.trim(),m=sigs.filter(s=>s.f.teams.home.name+' x '+s.f.teams.away.name===v);$('#bkJ').dataset.k=m.length===1?m[0].k:'';if(m.length===1&&!$('#bkS').value){$('#bkS').value=m[0].st.id;$('#bkS').dispatchEvent(new Event('change'))}});
['#bkOi','#bkOo','#bkSt','#bkR'].forEach(id=>{$(id).addEventListener('input',bkHint);$(id).addEventListener('change',bkHint)});
/* 1.56: preencher a odd de saída marca "Saí antes do fim" */
$('#bkOo').addEventListener('input',()=>{const v=parseFloat(String($('#bkOo').value).replace(',','.'));if(v>1&&$('#bkR').value!=='s'){$('#bkR').value='s';bkHint()}});
$('#bkBody').addEventListener('keydown',e=>{const t=e.target;if(!t.dataset||t.dataset.bki==null)return;if(e.key==='Enter'){e.preventDefault();const b=t.closest('tr').querySelector('[data-bkis]');if(b)bkInlSave(b.dataset.bkis)}else if(e.key==='Escape'){bkInl=null;bankUI()}});
$('#bkBody').addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.bki==='oo'){const v=parseFloat(String(t.value).replace(',','.'));const s=t.closest('tr').querySelector('[data-bki="res"]');if(s&&v>1)s.value='s'}});
$('#bkAdd').addEventListener('click',bkSave);
$('#bkCx').addEventListener('click',()=>{bkEdit=null;bkFormFill(null)});
$('#bkBody').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.bkall){bkAll=!bkAll;bankUI();return}
 if(t.dataset.bkedit){bkInl=t.dataset.bkedit;bankUI();setTimeout(()=>{const q=document.querySelector('#bkBody [data-bki="oo"]');if(q)q.focus()},0);return}
 if(t.dataset.bkis){bkInlSave(t.dataset.bkis);return}
 if(t.dataset.bkic){bkInl=null;bankUI();return}
 if(t.dataset.bkdel){if(bkDelArm!==t.dataset.bkdel){bkDelArm=t.dataset.bkdel;bankUI();setTimeout(()=>{if(bkDelArm===t.dataset.bkdel){bkDelArm=null;bankUI()}},4000);return}LS.set(BTK,bets().filter(x=>x.id!==bkDelArm));bkDelArm=null;toast('Entrada apagada');bankUI();return}
 if(t.dataset.bkodd){const st=strats.find(s=>s.id===t.dataset.bkodd);if(!st)return;st.odd_media=+t.dataset.v;LS.set('rt_strats2',strats);toast(st.nome+': odd média agora é '+oddBR(st.odd_media));bankUI();render()}});
$('#btBody').addEventListener('click',e=>{const tr=e.target.closest('[data-btst]');if(!tr)return;btSt=tr.dataset.btst;btListN=30;btPage();const hd=$('.bt-dh');if(hd)hd.scrollIntoView({behavior:'smooth',block:'start'})});
$('#btM').addEventListener('change',e=>{btModel=e.target.value;btUI()});
$('#calM').addEventListener('change',e=>{calSel=e.target.value;calUI()});
document.addEventListener('click',e=>{if(e.target.id==='planChk')planCheck(true)});
$('#bJs').addEventListener('click',()=>{let a;try{a=JSON.parse($('#fJs').value)}catch(e){$('#iJs').textContent='JSON inválido: '+e.message;return}
 const m=validate(a);if(m){$('#iJs').textContent=m;return}strats=a;LS.set('rt_strats2',strats);stratsUI();$('#iJs').textContent='Salvo.';refresh();setup()});
$('#bJsR').addEventListener('click',()=>{strats=strat169(strat168(strat153(JSON.parse(JSON.stringify(DEF_STRATS)))));LS.set('rt_strats2',strats);stratsUI();$('#iJs').textContent='Padrão restaurado.';refresh();setup()});
$('#bClr').addEventListener('click',e=>{const b=e.currentTarget;if(b.dataset.c){LS.set(HK(),{});b.textContent='Apagar histórico';delete b.dataset.c;render();toast('Histórico apagado')}else{b.dataset.c=1;b.textContent='Toque de novo para confirmar'}});
$('#bSv').addEventListener('click',()=>{const was=demo(),oldKey=cfg.key;let oldLg=cfg.leagues;const oldMax=cfg.maxPre;cfg.key=$('#fKey').value.trim();cfg.maxPre=Math.max(1,+$('#fMax').value||90);const oldCap=capMax();cfg.capJogos=Math.max(25,Math.min(30,Math.round(+$('#fCap').value||30)));cfg.avancado=$('#fAdv').checked;cfg.limite=Math.max(1,+$('#fLim').value||100);
 cfg.leagues=$$('#lgs input[data-lg]:checked,#extras input[data-lg]:checked,#cups input[data-lg]:checked').map(i=>i.dataset.lg).join(',');cfg.tgToken=$('#fTgT').value.trim();cfg.tgChat=$('#fTgC').value.trim();cfg.tgAntes=$('#fTgA').checked;cfg.tgMin=Math.max(1,Math.min(120,parseInt($('#fTgM').value,10)||10));cfg.tgLista=$('#fTgL').checked;cfg.liveOn=$('#fLive').checked;cfg.liveMin=Math.max(1,Math.min(60,parseInt($('#fLiveM').value,10)||10));cfg.oddsOn=$('#fOdds').checked;cfg.modelo=$('#fModelo').value;cfg.oddsAll=$('#fOddsAll').checked;cfg.tgResumo=$('#fTgR').checked;cfg.tgSoValor=$('#fTgV').checked;cfg.tgBtn=false;cfg.tgSaida=$('#fTgS').checked;cfg.qOn=$('#fQOn').checked;cfg.qDe=$('#fQDe').value||'23:30';cfg.qAte=$('#fQAte').value||'08:00';cfg.lvOn=$('#fLvOn').checked;cfg.lvMin=Math.max(1,Math.min(10,+$('#fLvMin').value||1));cfg.lvCap=Math.max(500,Math.min(7500,+$('#fLvCap').value||4000));cfg.tgLvOdd=$('#fTgLvOdd').checked;cfg.tgLvSt=$('#fTgLvSt').checked;cfg.tgLvPr=$('#fTgLvPr').checked;cfg.tgHot=$('#fTgHot').checked;cfg.hotXg=Math.max(.1,Math.min(2,+String($('#fHotXg').value).replace(',','.')||.45));cfg.hotSog=Math.max(1,Math.min(10,Math.round(+$('#fHotSog').value||3)));cfg.tgResEdit=$('#fTgE').checked;cfg.tgResMsg=$('#fTgRm').checked;cfg.tgPerdeu=$('#fTgP').checked;cfg.mixOn=$('#fMix').checked;cfg.btHold=$('#fBtHold').checked;cfg.fwdN=Math.max(30,Math.min(1000,+$('#fFwdN').value||150));_mw={t:0,c:null};if(DESK){cfg.noSleep=$('#fNoSleep').checked;{const u=$('#fHb').value.trim();cfg.hbUrl=/^https:\/\/[^\s]+$/.test(u)?u:'';if(u&&!cfg.hbUrl)toast('O endereço do aviso de queda precisa começar com https://')}pwrOn=null;pwrSync()}if(DESK){cfg.somOn=$('#fSom').checked;cfg.ag2On=$('#fAg2').checked;cfg.ag2Hora=/^\d\d:\d\d$/.test($('#fAg2H').value)?$('#fAg2H').value:'15:00'}if(DESK){cfg.agOn=$('#fAgOn').checked;cfg.agHora=/^\d\d:\d\d$/.test($('#fAgH').value)?$('#fAgH').value:'10:00';cfg.ntOn=$('#fNt').checked;cfg.ntHit=$('#fNtH').checked;cfg.ntSai=$('#fNtS').checked;window.radar.setPrefs({autostart:$('#fAuto').checked})}
 LS.set('rt_cfg',cfg);close();toast('Ajustes salvos');setup();if(cfg.key&&cfg.key!==oldKey){LS.set('rt_plan',null);planCheck(true)}
 if(was!==demo()){rows=[];sigs=[];render();if(demo())run(false)}else if(oldLg!==cfg.leagues||oldMax!==cfg.maxPre||oldCap!==capMax())refresh();else render()});
$('#bTg').addEventListener('click',async()=>{cfg.tgToken=$('#fTgT').value.trim();cfg.tgChat=$('#fTgC').value.trim();
 const r=await telegram('✅ Radar de Sinais conectado. Os avisos de jogo vão chegar aqui.',true);
 toast(r.ok?(r.unsure?'Enviado — confira no Telegram':'Mensagem enviada'):'Não foi: '+(r.why||'confira token e chat_id'))});
$('#list').addEventListener('toggle',e=>{const d=e.target;if(d.classList?.contains('msdt')){const id=d.dataset.msd;if(d.open){msdOpen.add(id);msdOpen.delete('!'+id)}else{msdOpen.delete(id);msdOpen.add('!'+id)}return}if(d.classList?.contains('lvd')){d.open?lvdOpen.add(d.dataset.lvd):lvdOpen.delete(d.dataset.lvd);return}if(d.classList?.contains('xd')||d.classList?.contains('xd2')){d.open?xdOpen.add(d.dataset.x):xdOpen.delete(d.dataset.x);return}if(d.classList?.contains('fimg')){fimOpen=d.open;return}if(d.classList?.contains('li')){d.open?openK.add(d.dataset.k):openK.delete(d.dataset.k)}},true);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(b.closest('.menu')){const m=b.closest('details.more');if(m)m.open=false}if(b.closest('.tools,#seg,.daynav'))animNext=true;
 if(d.close!=null){const box=b.closest('.msg');if(box?.dataset.note){const a=LS.get('rt_dismiss',[]);if(!a.includes(box.dataset.note)){a.push(box.dataset.note);LS.set('rt_dismiss',a.slice(-50))}}box?.remove();return}
 if(d.lgall!=null){$$('#lgs input[data-lg],#extras input[data-lg],#cups input[data-lg]').forEach(i=>i.checked=d.lgall==='1'||(d.lgall==='t1'&&(i.dataset.lg.endsWith('1')||i.dataset.lg.startsWith('CUP'))));return}
 if(d.v){view=d.v;LS.set('rt_view',view);render();return}
 if(d.msf){msSel=+d.msf||d.msf;LS.set('rt_mssel',msSel);render();const c=$('.ms-c');if(c)c.scrollTop=0;return}
 if(d.fav){e.preventDefault();favToggle(d.fav);render();return}
 /* aviso de escalação: abre o jogo na Mesa com "Escalação e calendário" aberto */
 if(d.xdgo){e.preventDefault();const id=+d.xdgo||d.xdgo;if(innerWidth>=900&&view!=='mesa'){view='mesa';LS.set('rt_view',view)}msSel=id;LS.set('rt_mssel',id);msdOpen.add('xd:'+id);msdOpen.delete('!xd:'+id);render();
  setTimeout(()=>{const x=document.querySelector('details.msdt[data-msd="xd:'+id+'"]');if(x){x.open=true;x.scrollIntoView({block:'center',behavior:'smooth'})}},60);return}
 if(d.stx){stOpen=stOpen===d.stx?null:d.stx;LS.set('rt_stopen',stOpen);stratsUI();return}
 if(d.msfim){msFim=!msFim;render();return}
 if(d.o){sortO=d.o;LS.set('rt_sort',sortO);render()}if(d.top){top10=!top10;LS.set('rt_top10',top10);render()}
 if(d.bkgo!=null){(bkState==='paused'?bkResume():bkChoose()).then(()=>{if(b.closest('#onb'))onbStep(3)});return}
 if(d.bknag!=null){LS.set('rt_bk_nag',true);bkUI();return}
 if(d.bkok!=null){bkRestore();return}if(d.bkno!=null){bkPending=null;['#bkInfo','#bkInfo2','#oInfo'].forEach(s=>{if($(s))$(s).innerHTML=''});return}
 if(d.onb){onbGo(d.onb);return}
 if(d.why){const w=[...document.querySelectorAll('.sg-why')].find(x=>x.dataset.wk===d.why);if(w){w.hidden=!w.hidden;if(w.hidden)whyOpen.delete(d.why);else whyOpen.add(d.why)}b.closest('details.more')?.removeAttribute('open');return}
 if(d.copy){copyTxt(sinalTxt(d.copy)).then(ok=>toast(ok?'Sinal copiado':'Não consegui copiar'));return}
 if(d.note){noteK=d.note;render();setTimeout(()=>{const t=$('#ntT');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}},50);return}
 if(d.ntc){noteK=null;render();return}
 if(d.nts||d.ntd){const k=d.nts||d.ntd,N=LS.get(NK(),{}),t=d.nts?String($('#ntT')?.value||'').trim():'';if(t)N[k]={t,d:viewDay};else delete N[k];LS.set(NK(),N);noteK=null;render();toast(t?'Anotação salva':'Anotação apagada');return}
 if(d.somtest){e.preventDefault();beep('kick',true);setTimeout(()=>beep('green',true),700);setTimeout(()=>beep('red',true),1400);return}
 if(d.helpx){$('#help').classList.remove('on');return}
 if(d.valf){valF=!valF;LS.set('rt_valf',valF);render();return}
 if(d.sk){secK=d.sk;shnav();return}
 if(d.stsel){stSel=d.stsel;LS.set('rt_stsel',stSel);edI=null;edDraft=null;stratsUI();const c=$('.stl-c');if(c)c.scrollTop=0;return}
 if(d.ed!=null){edI=+d.ed;edDraft=JSON.parse(JSON.stringify(strats[edI]));edRender();setTimeout(()=>$('#sed'+edI)?.scrollIntoView({block:'nearest',behavior:'smooth'}),30);return}
 if(d.edadd){edDraft.condicoes.push({m:'media_gols_esperada',op:'>=',v:2.5});edRender();return}
 if(d.eddel!=null){edDraft.condicoes.splice(+d.eddel,1);edRender();return}
 if(d.edcancel){edI=null;edDraft=null;edRender();return}
 if(d.pshow){LS.set('rt_pshow',!LS.get('rt_pshow',false));render();return}
 if(d.edsave){const m=validate([edDraft]);if(m){$('#edMsg').textContent=m;return}
  /* validação cronológica no backtest: ajusta nos 70% mais antigos e testa nos 30% mais recentes */
  const V=chronoVal(edDraft,edDraft.condicoes,edDraft.forca_min);
  if(V&&V.ver==='bad'&&edDraft.ativo&&!edDraft.sombra&&d.edsave==='1'){$('#edMsg').innerHTML='<b>Reprovada no teste cronológico:</b> '+esc(V.txt)+'. <span class="row-btn" style="margin-top:8px"><button type="button" class="sm pri" data-edsave="sombra">Salvar em sombra</button><button type="button" class="sm ghost" data-edsave="force">Salvar ativa mesmo assim</button></span>';return}
  if(d.edsave==='sombra')edDraft.sombra=true;edDraft.val=V?{ver:V.ver,txt:V.txt,t:Date.now()}:{ver:'sem',txt:'sem base de backtest para validar',t:Date.now()};
  strats[edI]=edDraft;LS.set('rt_strats2',strats);toast(edDraft.nome+' salva'+(V?' · teste cronológico: '+(V.ver==='ok'?'passou':V.ver==='bad'?'reprovou':'inconclusivo'):' · sem backtest para validar')+'. Vale a partir da próxima análise.');edI=null;edDraft=null;stratsUI();simInit(true);refresh();setup();return}
 if(d.btgl){b.disabled=true;b.textContent='Buscando…';btGlFetch();return}
 if(d.liverf){b.disabled=true;liveTick(true).finally(()=>{b.disabled=false});return}
 if(d.btgw){b.disabled=true;b.textContent='Buscando…';btGlFetch(true);return}
 if(d.btmore){btListN+=30;btPage();return}
 if(d.fzs!=null&&e.target.closest('[data-fzs]').dataset.v){const st=strats[+d.fzs],v=+e.target.closest('[data-fzs]').dataset.v;st.forca_min=v;LS.set('rt_strats2',strats);stratsUI();toast(st.nome+': força mínima '+v+' · vale na próxima análise');refresh();return}
 if(d.dup!=null){const o=JSON.parse(JSON.stringify(strats[+d.dup]));o.id=o.id+'_'+Date.now().toString(36).slice(-5);o.nome+=' (cópia)';o.sombra=true;strats.push(o);LS.set('rt_strats2',strats);stratsUI();toast('Cópia criada em modo sombra');return}
 if(d.sdel!=null){if(b.dataset.cf){strats.splice(+d.sdel,1);LS.set('rt_strats2',strats);edI=null;stratsUI();refresh();setup();toast('Estratégia excluída')}else{b.dataset.cf=1;b.textContent='Confirmar exclusão'}return}
 if(d.tr){trK=d.tr;render();setTimeout(()=>{const i=$('#trI');if(i)i.focus()},50);return}
 if(d.trc){trK=null;render();return}
 if(d.trs){const oi=parseFloat(String($('#trI').value).replace(',','.')),oo=parseFloat(String($('#trO').value).replace(',','.'));if(!(oi>1)){toast('Coloque a odd em que você fez o lay');return}
  const T=LS.get(TRK,{}),sid=d.trs.split(':')[1];T[d.trs]={s:sid,d:viewDay,oi,oo:oo>1?oo:null,p:oo>1?perdaDe(oi,oo):null};LS.set(TRK,T);trK=null;render();toast('Trade anotado');return}
 if(d.useperda){const st=strats.find(x=>x.id===d.useperda);if(st){st.perda_saida=+d.pv;LS.set('rt_strats2',strats);render();toast(st.nome+': perda na saída agora '+d.pv+'%')}return}
 if(d.c){compF=d.c;LS.set('rt_compf',compF);render();return}
 if(d.to!=null&&(b.id==='dPrev'||b.id==='dNext')){goDay(d.to);return}
 if(b.id==='dToday'){goDay(day());return}
 if(b.closest('.menu')){const m=b.closest('details.more');if(m)m.open=false}
 if(d.f){if(d.f==='all')filt=[];else filt=filt.includes(d.f)?filt.filter(x=>x!==d.f):filt.concat(d.f);render()}if(d.g)mark(d.g,'g');if(d.r)mark(d.r,'r');
 if(d.h){LS.set('rt_hide_'+day(),[...LS.get('rt_hide_'+day(),[]),d.h]);{const pd=LS.get(PK(),{});delete pd[d.h];LS.set(PK(),pd)}render();toast('Sinal oculto')}});


/* ===== programa de Windows: agenda, notificações, bandeja ===== */
let deskPaused=false,lastDay=day();
if(DESK){try{deskPaused=!!window.radar.prefs().paused}catch(e){_ce(e)}$$('[data-desk]').forEach(x=>x.hidden=false);$$('[data-web]').forEach(x=>x.hidden=true);
 try{$('#ver').textContent='v'+window.radar.info().version}catch(e){_ce(e)}}
const agMin=()=>{const m=/^(\d\d):(\d\d)$/.exec(cfg.agHora||'10:00');return m?+m[1]*60+ +m[2]:600};
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
function cloudUI(){if(!DESK||!$('#cloudP'))return;let p='';try{p=window.radar.info().cloudDir||''}catch(e){_ce(e)}$('#cloudP').textContent=p?'Copiando para: '+p:'Nenhuma pasta escolhida.';$('#cloudClr').hidden=!p;$('#cloudPick').textContent=p?'Trocar pasta':'Escolher pasta da nuvem'}
function sideStatus(){const el=$('#sst');if(!el)return;const it=[];
 if(DESK){const done=LS.get('rt_ag_done','')===day(),at=cfg.agHora||'10:00';
  const fails=LS.get('rt_ag_fail',0);
  it.push(demo()?['','Análise automática','precisa da chave da API']:!cfg.agOn?['','Análise automática','desligada']:fails&&!done?['wa','A análise falhou','nova tentativa em até 15 min']:done?['ok','Análise de hoje feita',cfg.ag2On&&LS.get('rt_ag2_done','')!==day()&&nowMin()<ag2Min()?'2ª análise às '+(cfg.ag2Hora||'15:00'):'próxima amanhã às '+at]:nowMin()>=agMin()?['ok','Análise automática','rodando agora']:['ok','Próxima análise','hoje às '+at]);
  it.push(deskPaused?['wa','Avisos pausados','retome pela bandeja']:[cfg.ntOn?'ok':'','Notificações',cfg.ntOn?'ligadas':'desligadas'])}
 it.push([!demo()&&tgOk()&&cfg.tgAntes&&!deskPaused?'ok':'','Telegram',tgOk()?(cfg.tgAntes?(deskPaused?'pausado':cfg.tgMin+' min antes do jogo'):'só teste'):'não configurado']);
 el.innerHTML=it.map(([c,t,s])=>'<div><i class="dot '+c+'"></i><span><b>'+esc(t)+'</b><small>'+esc(s)+'</small></span></div>').join('')}
function miniTick(){if(!DESK)return;try{const hid=new Set(LS.get('rt_hide_'+day(),[])),stm=stats(),h=hist(),now=Date.now()/1000,G={};
 sigs.filter(s=>!hid.has(s.k)).forEach(s=>{const id=s.f.fixture.id,ko=s.f.fixture.timestamp,x=stm[id],live=x&&LIVE.includes(x.s)&&Date.now()-x.t<3600e3?{h:x.h,a:x.a,e:x.e,s:x.s}:null,fin=x&&(FIN.includes(x.s)||VOID.includes(x.s));
  if(fin||(!live&&(ko<now-115*60||ko>now+12*3600)))return;const g=G[id]=G[id]||{fid:id,ko,home:s.f.teams.home.name,away:s.f.teams.away.name,live,sigs:[]};
  const r=h[s.k]?.r;(g._ss=g._ss||[]).push(s);
  g.sigs.push({nome:s.st.nome,col:scol(s.st),res:r==='g'?'Green':r==='r'?'Red':'',cls:r==='g'?'g1':r==='r'?'r1':''})});
 /* Hot e chance de gol em 10': os mesmos números do app */
 Object.values(G).forEach(g=>{const gg={id:g.fid,f:g._ss[0].f,ss:g._ss};delete g._ss;if(!g.live)return;try{g.hot=!!hotOf(gg)}catch(e){g.hot=false}try{const p=g10Of(gg);g.p10=p==null?null:Math.round(p*100)}catch(e){g.p10=null}});
 const games=Object.values(G).sort((a,b)=>(b.live?1:0)-(a.live?1:0)||a.ko-b.ko);
 window.radar.miniData({theme:document.documentElement.classList.contains('light')?'light':'dark',games,msg:demo()?'Modo demonstração: coloque sua chave em Ajustes.':rows.length?'Nenhum sinal pela frente hoje.':'Aguardando a análise do dia…'})}catch(e){_ce(e)}}
function trayStatus(){if(!DESK)return;miniTick();const hid=new Set(LS.get('rt_hide_'+day(),[])),v=sigs.filter(s=>!hid.has(s.k)),now=Date.now()/1000,
  nx=v.filter(s=>s.f.fixture.timestamp>now).sort((a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp)[0];
 {const stm=stats();let st='idle',nl=0;v.forEach(s=>{const x=stm[s.f.fixture.id];if(!x||!LIVE.includes(x.s)||Date.now()-x.t>3600e3)return;nl++;if(st!=='alert')st='live';const p=s.st.resultado?.placar;if(isLay(s.st)&&p&&x.h===p[0]&&x.a===p[1]&&!hist()[s.k]?.r)st='alert'});
  if(trayStatus.last!==st){trayStatus.last=st;try{window.radar.trayState(st)}catch(e){_ce(e)}}trayStatus.nl=nl}
 try{window.radar.status('Radar de Sinais · '+(rows.length?v.length+(v.length===1?' sinal hoje':' sinais hoje'):'aguardando análise')+(nx?' · próximo '+hm(nx.f.fixture.timestamp):'')+(trayStatus.nl?' · '+trayStatus.nl+' ao vivo':'')+(trayStatus.last==='alert'?' · lay no placar!':'')+(deskPaused?' · avisos pausados':''))}catch(e){_ce(e)}}
function deskNotify(t,b,fid){if(DESK&&cfg.ntOn&&!deskPaused)try{window.radar.notify(t,b,fid||0)}catch(e){_ce(e)}}
async function autoRun(manual){if(busy||demo())return;const ok=await run(false);
 if(ok===false){const n=LS.get('rt_ag_fail',0)+1;LS.set('rt_ag_fail',n);if(!manual&&rc()<cfg.limite){LS.set('rt_ag_retry',Date.now()+15*60e3);LS.set('rt_ag_done','')}if(n===3)deskNotify('A análise automática está falhando','Tentei 3 vezes. '+String($('#err').innerText||'').slice(0,140)+' Continuo tentando a cada 15 minutos.');sideStatus();return}
 LS.set('rt_ag_fail',0);const hid=new Set(LS.get('rt_hide_'+day(),[])),v=sigs.filter(s=>!hid.has(s.k));
 const now=Date.now()/1000,nx=v.filter(s=>s.f.fixture.timestamp>now).sort((a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp)[0];
 if(v.length)deskNotify(v.length+(v.length===1?' sinal hoje':' sinais hoje'),rows.length+' jogos analisados'+(nx?' · primeiro às '+hm(nx.f.fixture.timestamp)+': '+nx.f.teams.home.name+' × '+nx.f.teams.away.name:''),nx?nx.f.fixture.id:0);
 else if(rows.length||manual)deskNotify('Análise concluída',rows.length?'Nenhum dos '+rows.length+' jogos de hoje passou nos filtros.':'Nenhum jogo das suas ligas hoje.');
 sideStatus();trayStatus()}
const ag2Min=()=>{const m=/^(\d\d):(\d\d)$/.exec(cfg.ag2Hora||'15:00');return m?+m[1]*60+ +m[2]:900};
async function autoRun2(){if(busy||demo())return;const before=new Set(sigs.map(s=>s.k)),ok=await run(true);if(!ok)return;
 const nw=sigs.filter(s=>!before.has(s.k));if(nw.length)deskNotify(nw.length+(nw.length===1?' sinal novo':' sinais novos')+' na 2ª análise',nw.slice(0,3).map(s=>s.f.teams.home.name+' × '+s.f.teams.away.name+' · '+hm(s.f.fixture.timestamp)).join('\n'),nw[0].f.fixture.id);sideStatus();trayStatus()}
function agTick(){if(!DESK)return;
 if(day()!==lastDay){lastDay=day();planCheck(false);LS.set('rt_ag_fail',0);prunePre();pruneDaily();rows=[];sigs=[];filt=[];showErr('');$('#info').textContent='';setup();render()}
 if(demo()||busy)return;const m=nowMin();
 if(cfg.agOn&&m>=agMin()&&LS.get('rt_ag_done','')!==day()&&Date.now()>=LS.get('rt_ag_retry',0)){LS.set('rt_ag_done',day());autoRun(false);return}
 if(cfg.ag2On&&ag2Min()>agMin()&&m>=ag2Min()&&LS.get('rt_ag_done','')===day()&&LS.get('rt_ag2_done','')!==day()){LS.set('rt_ag2_done',day());autoRun2();return}
 if(isPro()&&cfg.tmrOn!==false&&m>=ag2Min()+20&&LS.get('rt_tmr_done','')!==day()&&!tmrBusy){LS.set('rt_tmr_done',day());tmrRun(false);return}
 if(m>=23*60+40&&LS.get('rt_ag_set','')!==day()){LS.set('rt_ag_set',day());settle(false).then(()=>{render();meter()}).catch(()=>{})}}
function ntTick(){if(!DESK||demo()||!cfg.ntOn||deskPaused||!sigs.length)return;
 const k='rt_nt_'+day(),sent=new Set(LS.get(k,[])),hid=new Set(LS.get('rt_hide_'+day(),[])),now=Date.now()/1000,win=(+cfg.tgMin||10)*60;
 const due=sigs.filter(s=>!hid.has(s.k)&&!sent.has(s.k)&&s.f.fixture.timestamp-now<=win&&s.f.fixture.timestamp-now>-300),byF={};
 due.forEach(s=>(byF[s.f.fixture.id]=byF[s.f.fixture.id]||[]).push(s));
 Object.values(byF).forEach(list=>{const f=list[0].f,min=Math.max(0,Math.round((f.fixture.timestamp-now)/60));
  deskNotify(f.teams.home.name+' × '+f.teams.away.name,(min>0?'Começa em '+min+' min':'Começando agora')+' · '+list.map(s=>s.st.nome).join(' + ')+(list.map(s=>saidaFor(s.st)).filter(Boolean).length?'\n'+list.map(s=>saidaFor(s.st)).filter(Boolean).join(' · '):''),f.fixture.id);
  list.forEach(s=>sent.add(s.k))});
 if(due.length)LS.set(k,[...sent])}
if(DESK){
 window.radar.onCmd(async c=>{
  if(c==='analisar'){if(demo()){toast('Coloque sua chave da API em Ajustes');return}LS.set('rt_ag_done',day());autoRun(true)}
  else if(c==='conferir'){if(!demo()&&!busy){try{await settle(true)}catch(e){showErr(e.message)}render();meter()}}
  else if(c==='pausar'||c==='retomar'){deskPaused=c==='pausar';setup();trayStatus()}
  else if(c==='acordou'){aliveTick();agTick()}
  else if(c==='ajustes'){location.hash='#hoje';open()}
  else if(/^jogo:\d+$/.test(c)){goGame(+c.slice(5))}});
 $('#bkOpen').addEventListener('click',()=>window.radar.openBackups());
 $('#cloudPick').addEventListener('click',async()=>{let p=null;try{p=await window.radar.cloudPick()}catch(e){_ce(e)}if(p){bkWrite();toast('Cópia na nuvem ativada')}cloudUI()});
 $('#cloudClr').addEventListener('click',()=>{try{window.radar.cloudClear()}catch(e){_ce(e)}setTimeout(cloudUI,100);toast('Cópia na nuvem desligada')});
 $('#bkDl2').addEventListener('click',bkDownload);
 $('#bkFile2').addEventListener('change',e=>{const f=e.target.files[0];if(f)bkPick(f,'#bkInfo2');e.target.value=''});
 $('#oFile').addEventListener('change',e=>{const f=e.target.files[0];if(f)bkPick(f,'#oInfo');e.target.value=''});
 setInterval(()=>{agTick();ntTick();preTick();sumTick();trayStatus()},30000);
 setTimeout(()=>{agTick();trayStatus()},4000);
}

document.addEventListener('click',e=>{$$('details.more[open]').forEach(m=>{if(!m.contains(e.target))m.open=false});
 const tr=e.target.closest('tr[data-day]');if(tr){location.hash='#hoje';goDay(tr.dataset.day)}});
$('#simS').addEventListener('change',e=>{simSid=e.target.value;simVals=null;simInit(true)});
$('#simF').addEventListener('input',e=>{const t=e.target;if(!simVals)return;if(t.id==='simFz'){simVals.fz=t.value;simRun();return}const i=t.dataset.sv;if(i==null)return;const v=parseFloat(t.value);if(!isFinite(v))return;const c=simVals.c[+i];if(c.op==='entre')c.v[+t.dataset.j]=v;else c.v=v;simRun()});
$('#simApply').addEventListener('click',()=>{const st=strats.find(s=>s.id===simSid);if(!st||!simVals)return;st.condicoes=JSON.parse(JSON.stringify(simVals.c));const f=parseFloat(simVals.fz);if(isFinite(f)&&f>0)st.forca_min=f;else delete st.forca_min;LS.set('rt_strats2',strats);toast('Filtros de '+st.nome+' atualizados. Valem a partir da próxima análise.');stratsUI();simInit(true);render()});
$('#simReset').addEventListener('click',()=>{simVals=null;simInit(true)});
function setTheme(t){document.documentElement.classList.toggle('light',t==='light');LS.set('rt_theme',t);try{window.radar.setTheme(t)}catch(e){_ce(e)}drawChart();miniTick()}
$('#bTheme').addEventListener('click',()=>setTheme(document.documentElement.classList.contains('light')?'dark':'light'));
if(DESK){try{window.radar.setTheme(LS.get('rt_theme','dark'))}catch(e){_ce(e)}$('#bMini').addEventListener('click',()=>{try{window.radar.miniToggle()}catch(e){_ce(e)}setTimeout(miniTick,800)})}
$('#bRep').addEventListener('click',async e=>{const b=e.currentTarget,mo=$('#repM').value;if(!mo)return;b.disabled=true;b.textContent='Gerando…';
 try{const p=await window.radar.reportPdf(reportHtml(mo),'Radar-relatorio-'+mo+'.pdf');if(p)toast('Relatório salvo')}catch(er){toast('Não consegui gerar o PDF')}b.disabled=false;b.textContent='Gerar PDF'});
$('#q').addEventListener('input',e=>{qF=e.target.value.trim();render()});
document.addEventListener('keydown',e=>{const t=e.target,typing=/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName),ovOn=$('#ov').classList.contains('on')||$('#onb').classList.contains('on')||$('#help').classList.contains('on');
 if(e.key==='Escape'&&$('#help').classList.contains('on')){$('#help').classList.remove('on');return}
 if(e.key==='Escape'){if(typing&&t.id==='q'&&t.value){t.value='';qF='';render();return}if($('#ov').classList.contains('on')){close();return}$$('details.more[open]').forEach(m=>m.open=false);if(typing)t.blur();return}
 if(typing||ovOn||e.altKey||e.metaKey)return;
 if((e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='j'||e.key==='k')&&location.hash==='#hoje'&&view==='mesa'){const R=$$('.ms-row');if(R.length){let i=R.findIndex(r=>r.classList.contains('on'));i=Math.max(0,Math.min(R.length-1,i+((e.key==='ArrowDown'||e.key==='j')?1:-1)));const hb=R[i].querySelector('.ms-hit');hb.click();setTimeout(()=>{const q=$('.ms-row.on .ms-hit');if(q)q.focus()},0);e.preventDefault()}return}
 if((e.key==='/'&&!e.ctrlKey)||(e.ctrlKey&&e.key.toLowerCase()==='f')){e.preventDefault();if(location.hash&&location.hash!=='#hoje')location.hash='#hoje';$('#q').focus();$('#q').select();return}
 if(e.ctrlKey)return;
 if(e.key==='?'){$('#help').classList.add('on');return}
 if(e.key==='t'||e.key==='T'){$('#bTheme').click();return}
 if((e.key==='f'||e.key==='F')&&DESK){$('#bMini').click();return}
 const go={'1':'#hoje','2':'#desempenho','3':'#analises','4':'#historico','5':'#backtest','6':'#banca','7':'#estrategias'}[e.key];if(go){location.hash=go;return}
 if(location.hash&&location.hash!=='#hoje')return;
 if(e.key==='r'||e.key==='R'){if(isToday()&&!$('#bRun').disabled)$('#bRun').click();return}
 if(e.key==='ArrowLeft'&&!$('#dPrev').disabled){goDay($('#dPrev').dataset.to);return}
 if(e.key==='ArrowRight'&&!$('#dNext').disabled){goDay($('#dNext').dataset.to);return}});
$('#help').addEventListener('click',e=>{if(e.target.id==='help')$('#help').classList.remove('on')});
const ROUTES={'#hoje':'vHoje','#desempenho':'vDes','#analises':'vAna','#historico':'vHis','#backtest':'vBt','#banca':'vBk','#estrategias':'vEst'};
function route(){const h=ROUTES[location.hash]?location.hash:'#hoje',id=ROUTES[h];if(renderDes.dirty&&['#desempenho','#historico','#analises'].includes(h)){try{render()}catch(e){_ce(e)}}{const sc=$('#'+id);sc.classList.remove('enter');void sc.offsetWidth;sc.classList.add('enter')}if(h==='#hoje')animNext=true;Object.values(ROUTES).forEach(v=>$('#'+v).hidden=v!==id);
 {const hh=h;$$('.tabs a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')===hh))}$('#fbar').hidden=h==='#hoje'||h==='#backtest'||h==='#banca'||h==='#estrategias';$$('.subnav a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')===h));if(h!=='#hoje'&&h!=='#backtest'&&h!=='#banca'&&h!=='#estrategias'){const hr=$('#'+id+' .hero');if(hr)hr.after($('#fbar'))}
 if(h==='#historico')setTimeout(drawChart,30);if(h==='#analises'){calUI();entUI();mvUI();exUI();mcUI();lvCalUI();hotCalUI();corrUI();fwdUI();try{hitUI()}catch(e){_ce(e)}youUI();alqUI()}if(h==='#backtest')btUI();if(h==='#estrategias'){stratsUI();simSrcUI();simInit(true)}if(h==='#banca')bankUI();window.scrollTo(0,0);setTimeout(nilMark,60)}
window.addEventListener('hashchange',route);
function onbStep(n){if(n===2&&DESK){$$('#onb [data-step]').forEach(x=>x.hidden=x.dataset.step!=='2d');$$('#onb .steps i').forEach((x,i)=>x.classList.toggle('on',i<2));return}$$('#onb [data-step]').forEach(x=>x.hidden=x.dataset.step!=String(n));$$('#onb .steps i').forEach((x,i)=>x.classList.toggle('on',i<n));if(n===2&&!fsOk())onbStep(3)}
function onbGo(a){if(a==='demo'){LS.set('rt_onb',true);$('#onb').classList.remove('on');return}
 if(a==='2'){const k=$('#oKey').value.trim();if(k){cfg.key=k;LS.set('rt_cfg',cfg)}onbStep(2);return}
 if(a==='3'){onbStep(3);return}
 if(a==='4'){onbStep(4);return}
 if(a==='fim'){const t=$('#oTgT').value.trim(),c=$('#oTgC').value.trim();if(t&&c){cfg.tgToken=t;cfg.tgChat=c;LS.set('rt_cfg',cfg)}LS.set('rt_onb',true);$('#onb').classList.remove('on');setup();rows=[];sigs=[];run(false)}}
function setup(){$('#demo').style.display=demo()?'flex':'none';meter();
 {const on=!demo()&&tgOk()&&cfg.tgAntes&&!deskPaused;$('#tgon').hidden=!on;if(on)$('#tgon').textContent='Telegram ativo · aviso '+cfg.tgMin+' min antes de cada jogo'+(DESK?'':' · deixe esta página aberta')}
 if(demo()&&!LS.get('rt_demo_seed5',false)){const h=hist();Object.keys(h).forEach(k=>{if(k.startsWith('demo-'))delete h[k]});Object.assign(h,DEMO.pastHist());LS.set(HK(),h);LS.set('rt_base_demo',DEMO.pastBase());LS.set('rt_demo_seed5',true)}
 $('#dt').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});$('#dtx').textContent=' · '+strats.filter(s=>s.ativo).length+' estratégias ativas · '+leagueSet().size+' ligas monitoradas';sideStatus();
 if(!demo()&&!rows.length&&!DESK)$('#info').textContent='Custa 1 requisição pela lista + 1 por jogo novo (até '+cfg.maxPre+') + 1 por liga (tabela).'}
if(cfg.key&&!LS.get('rt_onb',false))LS.set('rt_onb',true);
if(!LS.get('rt_onb',false)){$('#onb').classList.add('on');onbStep(1)}
window.__frz=frzLater;frzSync(true);document.documentElement.classList.remove('focus');
route();setup();render();bkInit();
setInterval(()=>{if(!busy&&!$('#ov').classList.contains('on')&&!document.querySelector('.more[open]')&&!document.activeElement?.closest?.('.trf,.sim,.ntf,.sed,.rep'))render()},60000);
let alarmAt=0,stwAt=0;setInterval(()=>{aliveTick();if(!busy){tgTick();liveTick(false);oddsCollect();calTick();planCheck(false);closeCollect();quietDigest().catch(()=>{});if(Date.now()-stwAt>30*60e3){const f=Date.now()-alarmAt>6*3600e3;stwAt=Date.now();setTimeout(()=>stWatchTick(f),f?4000:0)}if(Date.now()-alarmAt>6*3600e3){alarmAt=Date.now();alarmTick();closeLoad().then(()=>{mktCalNow();lvCalNow()})}}},30000);setTimeout(revalRemind,8000);setTimeout(()=>btRefreshCur(),90000);setInterval(()=>{if(!busy)btRefreshCur()},6*3600e3);setTimeout(()=>{if(!busy)mlMaybe()},150000);setInterval(()=>{if(!busy)mlMaybe()},6*3600e3);try{aaSt()}catch(e){_ce(e)}setTimeout(()=>{if(!busy)aaTick()},300000);setInterval(()=>{if(!busy)aaTick()},6*3600e3);setTimeout(aliveTick,5000);

try{if(!demo()){const p=planOf();if(!p||Date.now()-p.t>6*3600e3)setTimeout(()=>planCheck(false),1500)}}catch(e){_ce(e)}
if(demo()||LS.get('rt_pre_'+day(),null))run(false);
document.addEventListener('keydown',e=>{const t=e.target;if(e.ctrlKey||e.metaKey||e.altKey||t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;if(location.hash&&location.hash!=='#hoje')return;
 /* atalhos do Hoje: 1/2/3 = mesa/lista/cards · ↑/↓ = jogo anterior/próximo na Mesa · F = favoritar o jogo aberto */
 const V={'1':'mesa','2':'list','3':'cards'}[e.key];if(V){if(innerWidth<900&&V!=='cards')return;e.preventDefault();view=V;LS.set('rt_view',view);render();return}
 if(view!=='mesa')return;const R=[...document.querySelectorAll('.ms-l [data-msf]')];if(!R.length)return;const ids=R.map(x=>x.dataset.msf),i=ids.indexOf(String(msSel));
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const j=Math.max(0,Math.min(ids.length-1,(i<0?0:i+(e.key==='ArrowDown'?1:-1))));msSel=+ids[j]||ids[j];LS.set('rt_mssel',msSel);render();const r=document.querySelector('.ms-l [data-msf="'+ids[j]+'"]');if(r)r.scrollIntoView({block:'nearest'});return}
 if((e.key==='f'||e.key==='F')&&msSel!=null){e.preventDefault();favToggle(msSel);render()}});
/* erros não tratados vão para o registro de diagnóstico (Ajustes) */
window.addEventListener('error',e=>{try{logErr('tela',(e.error&&e.error.message)||e.message)}catch(_){}});
window.addEventListener('unhandledrejection',e=>{try{logErr('tarefa',e.reason&&e.reason.message||e.reason)}catch(_){}});

/* glossário: botão na barra lateral e tecla ? */
const GLOSS=[['Justa','A odd que o modelo considera correta para o mercado. Ao vivo, é recalculada com o placar, o minuto e o ritmo do jogo ("Justa ao vivo").'],
 ['Entrada','O limite de odd da estratégia: ≥ no back (entrar só a partir dela) e ≤ no lay (layar só até ela).'],
 ['Inicial','A primeira odd do mercado vista para o sinal. A seta mostra se o mercado subiu ou caiu desde então.'],
 ['Dentro / fora da entrada','Se a odd de agora (mercado antes do jogo ou ao vivo) está dentro do limite da Entrada. Nos lays, a referência é o preço de back das casas; o preço real de lay na exchange costuma ser um pouco maior.'],
 ['Força','De 0 a 100: o quanto o jogo passou com folga nos filtros da estratégia. Acima de 60 é folga boa.'],
 ['Hot','Jogo ao vivo com pressão acima dos limites (chutes e xG nos últimos 10 minutos). Borda dourada piscando.'],
 ['Folga','Quanto o acerto passa do acerto necessário, em pontos. A Revisão com dados só sugere mudanças que deixam pelo menos 5 pontos de folga, mesmo no pior caso da margem.'],
 ['Nível da estratégia','Ordem na seleção do dia: os jogos das principais entram primeiro; se o dia não chegar a 20, as secundárias completam, da maior para a menor vantagem; a reserva (Lay 0x3) só entra se ainda faltar. Dá para trocar o nível na tela de Estratégias.'],
 ['Dia cheio','Quantos jogos diferentes teriam sinal num dia de grade cheia (90% dos dias têm menos), medido no backtest. A meta é 15 a 20.'],
 ['Limite do dia','Teto de jogos com sinal por dia (Ajustes, padrão 30). Um jogo com várias estratégias conta 1. Acima dele, os de sinal mais fraco viram sombra no dia, sem aviso e com o resultado conferido.'],
 ['Prob. do modelo ML','Chance de a estratégia dar Green pelo modelo de aprendizado de máquina treinado no backtest. Só vale onde o modelo está ligado (Análises › Modelo ML).'],
 ["Gol em 10'","Estimativa do modelo ao vivo para sair gol nos próximos 10 minutos de bola rolando. Não aparece no intervalo."],
 ['Green / Red','Resultado do sinal conferido automaticamente pelo placar. Bolinha cinza = Green e Red no mesmo jogo sem odd real para somar.'],
 ['Sem odd real','Sinal sem odd do mercado registrada. Conta no acerto, mas fica fora do resultado em % da banca.'],
 ['Base e Vantagem','Base: acerto do mesmo mercado em todos os jogos analisados. Vantagem: acerto da estratégia menos a base.'],
 ['Fechamento','Primeira odd vista contra a odd de fechamento, só entre odds da mesma casa. Positivo em média = a estratégia pega preço melhor que o mercado no fim.'],
 ['Seq. Red','Maior sequência de Reds seguidos no período.'],
 ['Sombra','Estratégia em teste: gera e confere sinais, mas não avisa nem entra no resultado principal.'],
 ['Atalhos','1, 2, 3: Mesa, Lista, Cards · ↑ ↓: trocar de jogo na Mesa · F: favoritar · /: buscar · ?: este glossário']];
function glossOpen(){let d=$('#glossD');if(!d){d=document.createElement('dialog');d.id='glossD';d.className='gloss';document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-gx]'))d.close()})}
 d.innerHTML='<div class="gl-h"><h2>Glossário</h2><button type="button" class="iconb" data-gx="1" aria-label="Fechar">✕</button></div><dl>'+GLOSS.map(([t,x])=>'<dt>'+esc(t)+'</dt><dd>'+esc(x)+'</dd>').join('')+'</dl>';if(!d.open)d.showModal()}
document.addEventListener('keydown',e=>{const t=e.target;if(e.key!=='?'||t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;e.preventDefault();glossOpen()});
{const f=document.querySelector('.side-foot .sbtn');if(f&&!$('#bGloss')){const b=document.createElement('button');b.type='button';b.className='iconb';b.id='bGloss';b.title='Glossário (tecla ?)';b.innerHTML='<b class="gq">?</b><span>Glossário</span>';b.addEventListener('click',glossOpen);f.appendChild(b)}}

/* importância de cada filtro, medida no backtest (período mais recente), com barras */
let _fiC={k:'',h:''};
function fiUI(){const el=$('#fiB');if(!el)return;if(!btRecs||!btRecs.length){el.innerHTML='<p class="dim fi-empty">Para medir cada filtro, baixe o histórico em Laboratório → Backtest. A medição roda sozinha depois disso.</p>';return}
 const k=btKey+'|'+JSON.stringify(strats.map(s=>[s.id,s.ativo,s.condicoes,s.forca_min]));if(_fiC.k===k){if(el.innerHTML!==_fiC.h)el.innerHTML=_fiC.h;return}
 const SS=strats.filter(s=>s.ativo&&s.resultado),out=[];
 SS.forEach(st=>{const I=filterImpact(st);if(!I||!I.rows.length)return;const nec=I.nec,acc0=I.acc0,pos=x=>Math.max(0,Math.min(100,x)).toFixed(1)+'%';
  out.push('<article class="fi"><header><b>'+esc(st.nome)+'</b>'+(st.sombra?' <span class="tag">sombra</span>':'')+'<small>'+I.n0+' sinais no teste · acerto '+pc0(acc0)+(nec!=null?' · precisa '+Math.round(nec)+'%':'')+'</small></header>'+
   I.rows.map(r=>'<div class="fi-r '+r.ver+'"><span class="fi-n">'+esc(LBL[r.c.m]||r.c.m)+' <em>'+esc(cutTxt(r.c))+'</em></span><span class="fi-t" title="Barra: acerto dos jogos barrados só por este filtro. Linha cheia: acerto dos sinais. Linha tracejada: acerto necessário.">'+
    (r.acc!=null?'<i class="fi-b" style="width:'+pos(r.acc)+'"></i>':'')+(acc0!=null?'<u class="fi-s" style="left:'+pos(acc0)+'"></u>':'')+(nec!=null?'<u class="fi-x" style="left:'+pos(nec)+'"></u>':'')+'</span>'+
    '<span class="fi-v">'+(r.acc!=null?Math.round(r.acc)+'%':'—')+' <small>'+r.n+' jogos</small></span><span class="sit '+(r.ver==='ok'?'ok':r.ver==='bad'?'bad':'')+'">'+r.lt+'</span></div>').join('')+'</article>')});
 _fiC={k,h:out.length?out.join(''):'<p class="dim fi-empty">Ainda sem jogos suficientes no backtest para medir os filtros (são necessários 50 por estratégia).</p>'};el.innerHTML=_fiC.h}

/* qualidade da estratégia: teste cronológico, faixa de odd que lucra e o que cada filtro faz */
function stQual(s){try{const V=chronoVal(s),B=oddBand(s),I=filterImpact(s),cl=V?V.ver:(s.val&&s.val.ver)||'sem';
 const vt=V?V.txt:s.val?s.val.txt:'baixe o histórico no Backtest para validar';
 const vb='<div class="sq-i"><small>Teste cronológico</small><b class="'+(cl==='ok'?'pos':cl==='bad'?'neg':'')+'">'+(cl==='ok'?'Passou':cl==='bad'?'Reprovou':cl==='inc'?'Inconclusivo':'Sem dados')+'</b><em>'+esc(vt)+'</em></div>';
 const mx=B.bins?Math.max(...B.bins.map(b=>Math.abs(b.roi)),5):1;
 const bb='<div class="sq-i"><small>Faixa de odd que lucra</small>'+(B.best?'<b class="pos">'+oddBR(B.best.lo)+' a '+oddBR(B.best.hi)+'</b><em>'+(B.best.roi>0?'+':'')+B.best.roi.toFixed(1).replace('.',',')+'% por entrada em '+B.best.n+' entradas com odd real</em>':B.bins?'<b class="neg">Nenhuma</b><em>nenhuma faixa de odd deu lucro com 30+ entradas</em>':'<b>—</b><em>precisa de 40 entradas com odd real ('+(B.n||0)+' até agora)</em>')+
  (B.bins?'<span class="sq-bars" title="Lucro médio por faixa de odd">'+B.bins.map(b=>'<i class="'+(b.roi>=0?'p':'n')+'" style="height:'+Math.max(6,Math.abs(b.roi)/mx*100).toFixed(0)+'%" title="'+oddBR(b.lo)+'–'+oddBR(b.hi)+': '+(b.roi>0?'+':'')+b.roi.toFixed(1).replace('.',',')+'% em '+b.n+'"></i>').join('')+'</span>':'')+'</div>';
 const ok=I?I.rows.filter(r=>r.ver==='ok').length:0,bad=I?I.rows.filter(r=>r.ver==='bad'):[];
 const fb='<div class="sq-i"><small>Filtros</small>'+(I?'<b>'+ok+' de '+I.rows.length+' ajudam</b><em>'+(bad.length?'cortam jogos bons: '+esc(bad.map(r=>LBL[r.c.m]||r.c.m).join(', ')):'nenhum filtro cortando jogos bons')+' · detalhes em Análises</em>':'<b>—</b><em>baixe o histórico no Backtest para medir</em>')+'</div>';
 return '<div class="stc-q"><h5>Qualidade</h5><div class="sq">'+vb+bb+fb+'</div></div>'}catch(e){logErr('qualidade',e);return''}}
