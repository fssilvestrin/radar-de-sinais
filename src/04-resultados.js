/* histórico, status e conferência */
/* 1.70: status único de cada registro de sinal. As marcas antigas (sh, alt, cap, cr, nh) continuam gravadas por compatibilidade,
   mas toda decisão de "conta ou não" e "aparece ou não" passa por estas funções. */
function estado(e){if(!e)return null;if(e.nh)return'nao_chegou';if(e.cap)return'limite';if(e.alt)return e.sh?'secundaria_fora':'secundaria';if(e.cr)return'saiu_da_regra';if(e.sh)return'sombra';return'sinal'}
/* conta no dia, no Desempenho, no Histórico e na Banca de sinais */
function contaNoDia(e){const s=estado(e);return s==='sinal'||s==='secundaria'}
/* mede a estratégia na Validação: o que conta + secundárias fora do limite do dia; estratégia em sombra mede tudo menos "não chegou" */
function contaNaValidacao(e,st){const s=estado(e);if(s==='nao_chegou')return false;return contaNoDia(e)||s==='secundaria_fora'||!!(st&&st.sombra)}
/* aparece no card: sinal principal (inclui "não chegou na odd") ou secundária */
function noCardPrincipal(e){const s=estado(e);return s==='sinal'||s==='nao_chegou'&&!e.alt}
function noCardSecundaria(e){const s=estado(e);return s==='secundaria'||s==='nao_chegou'&&!!e.alt}
const HK=()=>'rt_hist'+sfx(),PK=()=>'rt_pend'+sfx(),SK=()=>'rt_stat'+sfx(),hist=()=>LS.get(HK(),{}),stats=()=>LS.get(SK(),{});
const isLay=st=>st?.resultado?.tipo==='lay_placar';
const snap=s=>({s:s.st.id,n:s.st.nome,mk:s.st.mercado,d:day(),ts:s.f.fixture.timestamp,lg:lgName(s.f),hn:s.f.teams.home.name,an:s.f.teams.away.name,j:s.f.teams.home.name+' x '+s.f.teams.away.name,v:s.v,fz:s.fz??forca(s),hv:stHash(s.st),pj:(f=>f?+(100/f).toFixed(2):null)(fairModel(s))});
function mark(k,r){const h=hist(),s=sigs.find(x=>x.k===k),pend=LS.get(PK(),{});
 /* 1.58: Green/Red à mão só depois que o jogo começou (um clique errado antes fixava um resultado falso) */
 {const ts=(s&&s.f&&s.f.fixture.timestamp)||(pend[k]&&pend[k].ts)||(h[k]&&h[k].ts)||null;if(ts&&ts>Date.now()/1000){toast('O jogo ainda não começou: marque o resultado depois do apito');return}}
 if(h[k])h[k]=Object.assign(h[k],{r,auto:false});else if(pend[k]){h[k]=Object.assign({},pend[k],{r,auto:false});delete h[k].rule;delete pend[k];LS.set(PK(),pend)}else if(s)h[k]=Object.assign(snap(s),{r,auto:false});else return;
 if(h[k]&&h[k].oe==null)h[k].oe=oddOfEntry({s:h[k].s,d:h[k].d,fid:h[k].fid??+String(k).split(':')[0]});
 LS.set(HK(),h);betsSync();render();toast('Marcado como '+(r==='g'?'Green':'Red'))}
/* SUSP (suspenso) pode voltar: fica na fila como jogo em andamento, não como anulado */
const FIN=['FT','AET','PEN'],VOID=['PST','CANC','ABD','AWD','WO'],LIVE=['1H','HT','2H','ET','BT','P','INT','SUSP','LIVE'];
const TIPOS=['btts','over_ht','over_ft','lay_placar','casa_vence','under_ft','btts_nao','over_2t'];
function goalsOf(x){const hid=x.teams?.home?.id,t=e=>(e.time?.elapsed||0)+(e.time?.extra||0)/100;
 const ev=(x.events||[]).filter(e=>e.type==='Goal'&&e.detail!=='Missed Penalty').sort((a,b)=>t(a)-t(b));
 const build=flip=>ev.map(e=>{let sd=e.team?.id===hid?'h':'a';if(flip&&e.detail==='Own Goal')sd=sd==='h'?'a':'h';return{sd,min:e.time?.elapsed||0}});
 const fh=x.goals?.home,fa=x.goals?.away,ok=g=>g.filter(q=>q.sd==='h').length===fh&&g.filter(q=>q.sd==='a').length===fa;
 let g=build(false);if(fh!=null&&!ok(g)&&ok(build(true)))g=build(true);return g}
/* 1.77: Lay 0x3 · trading. ctx = {o: odd de entrada, o02: odd do 0x2 antes do jogo, v: métricas}. Resultado em % da responsabilidade:
   green cheio (sem pl), 0x0 no intervalo = parcial% do green, gol da zebra = −(odd do 0x3 ÷ odd do 0x2 − 1) stake */
function trParm(rule,ctx){const v=(ctx&&ctx.v)||{};let o=ctx&&ctx.o>1?+ctx.o:(v.p_placar_03>0?100/v.p_placar_03:30);o=Math.max(3,Math.min(500,o));
 let R=ctx&&ctx.o02>1?o/ctx.o02:(v.razao_03_02>0?+v.razao_03_02:2.4);R=Math.max(1,R);const P=+((rule.trading||{}).parcial??50);
 return{o,R,part:+(P/(o-1)).toFixed(3),red:-+((R-1)*100/(o-1)).toFixed(3)}}
function trJudge(rule,x,approx,ctx,st,fin,H,A,ht){const T=trParm(rule,ctx),all=goalsOf(x),sem=!all.length&&H+A>0,g=all.filter(z=>z.min<=45),aft=['HT','2H','ET','BT','P',...FIN].includes(st),pc=v=>String(Math.abs(+v.toFixed(2))).replace('.',',');
 const G=m=>({r:'g',m}),R=m=>({r:'r',m:m+' · Saída na odd do 0x2 ('+'−'+pc(T.R-1)+' stake)',pl:T.red}),PA=m=>({r:'g',m:m+' · Saída com green parcial (+'+pc(T.part)+'%)',pl:T.part});
 if(!sem&&g.length)return g[0].sd==='h'?G("Mandante marcou primeiro ("+g[0].min+"')"):R("Zebra marcou primeiro ("+g[0].min+"')");
 if(!sem){if(!aft)return null;return PA('0x0 no intervalo')}
 /* sem os lances: vale o placar */
 if(st==='1H'){if(H>0&&A===0)return G('Mandante marcou primeiro');if(A>0&&H===0)return R('Zebra marcou primeiro');return null}
 if(!aft)return null;const a=ht?.home,b=ht?.away;
 if(a==null){if(fin&&H+A===0)return PA('0x0 no intervalo');return null}
 if(a+b===0)return PA('0x0 no intervalo');if(a>0&&b===0)return G('Mandante marcou primeiro');if(b>0&&a===0)return R('Zebra marcou primeiro');
 if(!fin||!approx&&!x._noEv)return null;return G('Os dois marcaram no 1º tempo (sem lances na API, conferido como green)')}
function judge(rule,x,approx,ctx){
 const st=x.fixture?.status?.short,fin=FIN.includes(st),el=x.fixture?.status?.elapsed||0;
 if(VOID.includes(st))return{r:'v'};
 if(!rule||st==='NS'||st==='TBD')return null;
 const ft90=(st==='AET'||st==='PEN')&&x.score?.fulltime?.home!=null,H=ft90?x.score.fulltime.home:(x.goals?.home??0),A=ft90?x.score.fulltime.away:(x.goals?.away??0),ht=x.score?.halftime,fim='Final '+H+'x'+A+(ft90?' nos 90 min':'');
 /* 1.53: saída também em estratégia de back (Over 0.5 FT sai com −50% se estiver 0x0 aos 70') */
 if(rule.tipo!=='lay_placar'&&Array.isArray(rule.saidas)&&rule.saidas.length){const X=backExit(rule,x,approx,st,fin,el,H,A,ht);if(X===null)return null;if(X)return X}
 switch(rule.tipo){
  case'btts':if(H>0&&A>0)return{r:'g',m:'Ambas marcaram'};return fin?{r:'r',m:fim}:null;
  case'over_ft':if(H+A>rule.linha)return{r:'g',m:(H+A)+' gols'};return fin?{r:'r',m:fim}:null;
  case'casa_vence':return fin?(H>A?{r:'g',m:'Mandante venceu, '+H+'x'+A}:{r:'r',m:fim}):null;
  case'under_ft':if(H+A>rule.linha)return{r:'r',m:(H+A)+' gols'};return fin?{r:'g',m:fim}:null;
  case'btts_nao':if(H>0&&A>0)return{r:'r',m:'Ambas marcaram'};return fin?{r:'g',m:fim}:null;
  case'over_2t':{const hg=ht?.home!=null?ht.home+ht.away:null;if(hg==null)return fin?null:null;const after=['2H','ET','BT','P',...FIN].includes(st);
   if(after&&H+A-hg>rule.linha)return{r:'g',m:'Gol no 2º tempo'};return fin?{r:'r',m:'Sem gol no 2º tempo ('+fim+')'}:null}
  case'over_ht':{const done=fin||['HT','2H','ET','BT','P'].includes(st),g=st==='1H'||(st==='HT'&&ht?.home==null)?H+A:(ht?.home!=null?ht.home+ht.away:null);/* no intervalo, se a API ainda não preencheu o placar do 1º tempo, vale o placar do jogo */
   if(g!=null&&g>rule.linha)return{r:'g',m:'Gol no 1º tempo'};return done?{r:'r',m:'0x0 no intervalo'}:null}
  case'lay_placar':{if(rule.trading)return trJudge(rule,x,approx,ctx,st,fin,H,A,ht);const[ph,pa]=rule.placar,g=goalsOf(x),sem=!g.length&&H+A>0;
   if(Array.isArray(rule.saidas)&&rule.saidas.length){const lb=v=>(v>0?'+':'')+String(v).replace('.',',')+'%';
    const S=rule.saidas.slice().sort((a,b)=>(a.tipo==='ht'?45:+a.min)-(b.tipo==='ht'?45:+b.min));
    for(const e of S){const[eh,ea]=e.placar;let at=null;
     if(e.tipo==='ht'){if(!['HT','2H','ET','BT','P',...FIN].includes(st)||ht?.home==null)return fin?null:null;at=[ht.home,ht.away]}
     else{const m=+e.min;
      if(!sem){if(!fin&&el<m)return null;const q=g.filter(z=>z.min<=m);at=[q.filter(z=>z.sd==='h').length,q.filter(z=>z.sd==='a').length]}
      else if(!fin){if(el<m)return null;if(el<=m+20)at=[H,A]}
      else{if(H+A===0)at=[0,0];else if(!approx&&!x._noEv)return null;else if(H===eh&&A===ea)at=[H,A]}}
     if(at&&at[0]===eh&&at[1]===ea)return{r:e.res<0?'r':'g',m:'Saída '+(e.tipo==='ht'?'no intervalo':'aos '+e.min+"'")+' com '+eh+'x'+ea+' ('+lb(e.res)+')'+(sem&&fin?' · sem lances, pelo placar':''),pl:+e.res}}
    if(!fin)return null;if(H===ph&&A===pa)return{r:'r',m:'Terminou '+ph+'x'+pa,pl:-100};return{r:'g',m:fim}}
   if(rule.red_se_visitante_marcar_primeiro_ht){
    if(!sem&&g[0]&&g[0].sd==='a'&&g[0].min<=45)return{r:'r',m:"Visitante marcou primeiro no 1º tempo ("+g[0].min+"')"};
    if(ht?.home===0&&ht?.away>0&&['HT','2H','ET','BT','P',...FIN].includes(st))return{r:'r',m:'Visitante marcou primeiro no 1º tempo (0x'+ht.away+' no intervalo)'}}
   const mm=rule.red_se_placar_no_minuto;
   if(mm&&!sem&&(el>=mm||fin)){const q=g.filter(z=>z.min<=mm),a=q.filter(z=>z.sd==='h').length,b=q.filter(z=>z.sd==='a').length;
    if(a===ph&&b===pa)return{r:'r',m:ph+'x'+pa+" aos "+mm+"'"}}
   if(mm&&sem&&!fin&&el>=mm&&el<=mm+20&&H===ph&&A===pa)return{r:'r',m:ph+'x'+pa+" aos "+el+"' (placar ao vivo)"};
   if(ft90)g.splice(0,g.length,...g.filter(z=>z.min<=90));
   if(fin){if(H===ph&&A===pa)return{r:'r',m:'Terminou '+ph+'x'+pa};
    const hh=ht?.home??0,ha=ht?.away??0,amb=sem&&((mm&&H>=ph&&A>=pa&&hh<=ph&&ha<=pa)||(rule.red_se_visitante_marcar_primeiro_ht&&hh>0&&ha>0));
    if(amb&&!approx&&!x._noEv)return null;
    return{r:'g',m:fim+(amb?' (sem lances na API, conferido só pelo placar)':'')}}
   return null}}
 return null}
/* saídas de uma estratégia de back. Devolve o resultado da saída, null (ainda não dá para saber) ou false (nenhuma saída aconteceu) */
function backExit(rule,x,approx,st,fin,el,H,A,ht){const g=goalsOf(x),sem=!g.length&&H+A>0,lb=v=>(v>0?'+':'')+String(v).replace('.',',')+'%',aft=['HT','2H','ET','BT','P',...FIN].includes(st);
 const S=rule.saidas.slice().sort((a,b)=>(a.tipo==='ht'?45:+a.min)-(b.tipo==='ht'?45:+b.min));
 for(const e of S){const[eh,ea]=e.placar;let at=null;
  if(e.tipo==='ht'){if(!aft||ht?.home==null){if(H>eh||A>ea)continue;return null}at=[ht.home,ht.away]}
  else{const m=+e.min;
   if(!sem){const q=g.filter(z=>z.min<=m),c=[q.filter(z=>z.sd==='h').length,q.filter(z=>z.sd==='a').length];if(c[0]>eh||c[1]>ea)continue;if(!fin&&el<m)return null;at=c}
   else if(H>eh||A>ea){/* sem os lances: o placar já passou do da saída; só sabemos se foi antes do minuto pelo intervalo ou pelo relógio */
    if(!fin&&el<m)continue;if(ht?.home!=null&&aft&&(ht.home>eh||ht.away>ea))continue;if(!fin)return null;if(!approx&&!x._noEv)return null;continue}
   else{if(!fin&&el<m)return null;at=[H,A]}}
  if(at&&at[0]===eh&&at[1]===ea)return{r:e.res<0?'r':'g',m:'Saída '+(e.tipo==='ht'?'no intervalo':'aos '+e.min+"'")+' com '+eh+'x'+ea+' ('+lb(e.res)+')'+(sem&&fin?' · sem lances, pelo placar':''),pl:+e.res}}
 return false}
const GK=()=>'rt_games'+sfx(),BK2=()=>'rt_base'+sfx();
function applyFixtures(map){
 const pend=LS.get(PK(),{}),h=hist(),stm=stats(),reg=LS.get(GK(),{}),base=LS.get(BK2(),{});let n=0;const newK=[],voidK=[];
 map.forEach((x,id)=>{const old=stm[id];stm[id]={s:x.fixture?.status?.short,e:x.fixture?.status?.elapsed,h:x.goals?.home,a:x.goals?.away,t:Date.now()};if(Array.isArray(x.events))stm[id].gl=goalsOf(x).map(q=>[q.min,q.sd]);else if(old&&old.gl&&old.h===stm[id].h&&old.a===stm[id].a)stm[id].gl=old.gl});
 for(const[k,p]of Object.entries(pend)){const x=map.get(p.fid);if(!x)continue;
  const rule=(strats.find(s=>s.id===p.s)||{}).resultado||p.rule,res=judge(rule,x,false,rule&&rule.trading?trCtx(p):null);if(!res)continue;
  delete pend[k];if(res.r==='v'){voidK.push(k);continue}
  h[k]=Object.assign({},p,{r:res.r,auto:true,motivo:res.m,placar:(x.goals?.home??'')+'x'+(x.goals?.away??''),pl:res.pl??null,oe:oddOfEntry(p),o0:oddFirst(p),bk:oddBk(p),ob:oddFirstBk(p),rv:143});if(Array.isArray(x.events))h[k].gl=goalsOf(x).map(q=>[q.min,q.sd]);{const st0=strats.find(q=>q.id===p.s);if(st0)h[k].mv=mvOf(p.fid,p.d,st0)}if(FIN.includes(x.fixture?.status?.short)&&p.hid&&p.aid)eloLive(p.hid,p.aid,x.goals?.home,x.goals?.away);delete h[k].rule;n++;if(!p.sh)newK.push(k)}
 map.forEach((x,id)=>{const g=reg[id];if(!g)return;const st=x.fixture?.status?.short;
  if(VOID.includes(st)){delete reg[id];return}if(!FIN.includes(st))return;
  const res={},rp={};strats.forEach(s=>{if(!s.resultado)return;const q=judge(s.resultado,x,true,s.resultado.trading?{v:g.x?unpackV(g.x):null}:null);if(q&&q.r!=='v'){res[s.id]=q.r;if(q.pl!=null&&g.nm&&g.nm[s.id])rp[s.id]=q.pl}});const qn=g.nm&&Object.keys(g.nm).length;base[id]=Object.assign({fid:+id,d:g.d,lg:g.lg,res,nm:g.nm||{},x:g.x},qn?{ts:g.ts||null,j:g.j||null,nv:g.nv||{},rp}:{},{sc:[x.goals?.home??null,x.goals?.away??null,x.score?.halftime?.home??null,x.score?.halftime?.away??null]});delete reg[id]});
 {const lim=ymd(new Date(Date.now()-180*864e5)),lv=ymd(new Date(Date.now()-120*864e5));for(const k in base){if(base[k].d<lim)delete base[k];else if(base[k].d<lv&&base[k].x)delete base[k].x}
  try{let sz=JSON.stringify(base).length;if(sz>3.5e6){const ks=Object.keys(base).filter(k=>base[k].x).sort((a,b)=>base[a].d<base[b].d?-1:1);for(const k of ks){if(sz<=3e6)break;sz-=JSON.stringify(base[k].x).length+6;delete base[k].x}}}catch(e){_ce(e)}}
 if(voidK.length){const B=bets();let ch=false;B.forEach(b=>{if(b.k&&voidK.includes(b.k)&&b.res==='a'){b.res='v';b.nota=((b.nota||'')+' · jogo adiado/cancelado').replace(/^ · /,'');ch=true}});if(ch)LS.set(BTK,B)}
 LS.set(PK(),pend);LS.set(HK(),h);LS.set(SK(),stm);LS.set(GK(),reg);LS.set(BK2(),base);/* 1.67: entradas da Banca fecham junto com a conferência */try{betsSync()}catch(e){_ce(e)}if(newK.length)tgResults(newK).catch(e=>logErr('telegram resultado',e));return n}
async function settle(manual){
 const pend=LS.get(PK(),{}),h=hist(),reg=LS.get(GK(),{}),now=Date.now()/1000;
 /* sinais atrasados (PC desligado por dias) continuam na fila e são conferidos; só saem depois de 14 dias sem resultado, com aviso */
 for(const k in pend)if(h[k])delete pend[k];
 {const old=Object.keys(pend).filter(k=>pend[k].ts<now-14*86400);if(old.length){old.forEach(k=>delete pend[k]);logErr('conferência',old.length+' sinal(is) sem resultado depois de 14 dias foram descartados');toast(old.length+' sinal(is) antigo(s) ficaram sem resultado e saíram da fila')}}
 for(const k in reg)if(reg[k].ts<now-4*86400)delete reg[k];
 LS.set(PK(),pend);LS.set(GK(),reg);
 const due=Object.values(pend).filter(p=>p.ts<now-45*60).map(p=>({fid:p.fid,hid:p.hid,aid:p.aid,d:p.d}));
 Object.entries(reg).forEach(([fid,g])=>{if(g.ts<now-125*60)due.push({fid:+fid,hid:g.hid,aid:g.aid,d:g.d})});
 const ids=[...new Set(due.map(d=>d.fid))];
 if(!ids.length){if(manual)toast('Nenhum jogo para conferir agora');return 0}
 const map=new Map();
 if(demo())due.forEach(d=>{if(!map.has(d.fid))map.set(d.fid,DEMO.result(d))});
 else{const want=new Set(ids);let viaIds=false;
  if(isPro()&&LS.get('rt_ids_blk','')!==day()){try{for(let i=0;i<ids.length;i+=20)(await api('fixtures?ids='+ids.slice(i,i+20).join('-'),false,'Resultados')).forEach(x=>map.set(x.fixture.id,x));viaIds=true}catch(e){if(planBlocked(e))LS.set('rt_ids_blk',day());else throw e}}
  if(!viaIds){const dates=[...new Set(due.map(d=>d.d||day()))].sort();
  for(const d of dates)(await api('fixtures?date='+d+'&timezone='+TZ()+'',false,'Resultados')).forEach(x=>{if(want.has(x.fixture.id))map.set(x.fixture.id,x)})}
  liveLast=Date.now();LS.set('rt_live_at',Date.now());
  /* lays que só dá para decidir com os lances: busca o jogo sozinho (1 requisição cada) */
  const amb=[...new Set(Object.values(pend).filter(p=>{const x=map.get(p.fid),rule=(strats.find(s=>s.id===p.s)||{}).resultado||p.rule;return x&&rule&&(rule.tipo==='lay_placar'||Array.isArray(rule.saidas)&&rule.saidas.length)&&FIN.includes(x.fixture?.status?.short)&&judge(rule,x)===null}).map(p=>p.fid))];
  let noEv=LS.get('rt_evblk','')===day();
  for(const fid of amb){if(noEv||!budgetOk(1)){noEv=true;break}
   try{const r=await api('fixtures?id='+fid,false,'Resultados');if(r&&r[0])map.set(fid,r[0])}catch(e){if(planBlocked(e)){LS.set('rt_evblk',day())}noEv=true;break}}
  if(noEv)amb.forEach(fid=>{const x=map.get(fid);if(x&&!Array.isArray(x.events))x._noEv=true})}
 const n=applyFixtures(map);render();
 if(manual||n)toast(n?n+' resultado(s) conferido(s)':'Os jogos com sinal ainda não terminaram');return n}
/* cache pesado da API: guarda só os números de cada jogo (para o simulador) e apaga os dias passados */
function prunePre(){try{const today=day(),keys=Object.keys(localStorage).filter(k=>/^rt_pre_\d{4}-\d\d-\d\d(_demo)?$/.test(k));if(!keys.length)return;
 const reg=LS.get('rt_games',{}),base=LS.get('rt_base',{});let ch=false;
 keys.forEach(k=>{const d=k.slice(7,17);if(d>=today)return;if(!k.endsWith('_demo')){const c=LS.get(k,null);
   if(c&&c.pred&&Array.isArray(c.fx))c.fx.forEach(f=>{const id=f.fixture.id,p=c.pred[id],t=base[id]||reg[id];if(!p||!t||t.x)return;try{const L=lgOf(f.league);t.x=packV(Object.assign(metrics(p),L&&L.cup?minCopa(p):{_cup:0}));ch=true}catch(e){_ce(e)}})}
  localStorage.removeItem(k)});
 if(ch){LS.set('rt_games',reg);LS.set('rt_base',base)}}catch(e){_ce(e)}}
prunePre();
/* chaves de um dia só (odds, tabelas, mensagens, avisos...): apaga as antigas; antes nunca eram apagadas */
function pruneDaily(){try{const now=Date.now(),cut=n=>ymd(new Date(now-n*864e5)),KEEP={hide:400,tgm:7,req:3,pre:99999,tmr:99999};let n=0;
 Object.keys(localStorage).forEach(k=>{const m=k.match(/^rt_([a-z0-9]+)_(?:_?demo)?_?(\d{4}-\d\d-\d\d)/);if(m){if(m[2]<cut(KEEP[m[1]]??14)){if(m[1]==='odds'){const h=hist();let ch=false;for(const q in h){const e=h[q];if(e&&e.d===m[2]&&e.oe==null){const o=oddOfEntry({s:e.s,d:e.d,fid:e.fid??+String(q).split(':')[0]});if(o>1){e.oe=o;ch=true}}}if(ch)LS.set(HK(),h)}localStorage.removeItem(k);n++}return}
  if(/^rt_tgat_\d+$/.test(k)){const t=+localStorage.getItem(k)||0;if(now-t>7*864e5){localStorage.removeItem(k);n++}}});return n}catch(e){logErr('limpeza',e);return 0}}
pruneDaily();
/* ao vivo: atualiza placar e status dos jogos com sinal enquanto acontecem */
let liveLast=0;
async function liveTick(force){if(demo()||(!force&&busy)||!cfg.liveOn)return;lvLoad();
 const now=Date.now()/1000,stm=stats(),hid=new Set(LS.get('rt_hide_'+day(),[])),P=LS.get(PK(),{}),open=x=>!(x&&(FIN.includes(x.s)||VOID.includes(x.s)));
 /* jogos com sinal de hoje + os de ontem que ainda estão rolando depois da meia-noite */
 const items=sigs.filter(s=>!hid.has(s.k)).map(s=>({fid:s.f.fixture.id,ko:s.f.fixture.timestamp,st:s.st,d:day()}));
 /* + jogos de sombra (para gravar o ao vivo de todo jogo com sinal) */
 Object.values(P).forEach(p=>{if(!p.fid||(!p.sh&&p.d===day()))return;if(p.sh&&cfg.lvLogAll===false)return;const st=strats.find(x=>x.id===p.s);if(st&&!items.some(o=>o.fid===p.fid))items.push({fid:p.fid,ko:p.ts,st,d:p.d,sh:!!p.sh})});
 const act=items.filter(o=>now>=o.ko-120&&now<=o.ko+150*60&&open(stm[o.fid])),ids=[...new Set(act.map(o=>o.fid))];
 if(!ids.length)return;
const MKs=s=>{const a=[49,88,110,120];if(cfg.tgSaida&&tgOk())exitsOf(s.st).forEach(e=>{if(e.tipo==='ht')a.push(53);else if(+e.min>45){a.push(+e.min+12,+e.min+16)}else a.push(+e.min-4,+e.min+1)});return a.map(x=>x*60)},hot=act.some(o=>MKs(o).some(mk=>{const t=(o.ko+mk)*1000;return t>liveLast&&t<=Date.now()}));
 /* com os dados ao vivo ligados (plano Pro), atualiza a cada lvMin minutos enquanto houver jogo seu rolando; perto do teto do dia, espaça */
 const rolling=act.some(o=>now>=o.ko),cap=+cfg.lvCap||4000;let iv=+cfg.liveMin||10;
 if(lvOn()&&rolling&&rc()<cap)iv=Math.max(1,+cfg.lvMin||2)*(rc()>cap*.8?3:1);
 if(!force&&!hot&&Date.now()-liveLast<iv*60000)return;if(rc()>=cfg.limite-8)return;
 liveLast=Date.now();
 try{const map=new Map(),want=new Set(ids);let viaIds=false;
  if(isPro()&&LS.get('rt_ids_blk','')!==day()){try{for(let i=0;i<ids.length;i+=20)(await api('fixtures?ids='+ids.slice(i,i+20).join('-'),false,'Ao vivo')).forEach(x=>map.set(x.fixture.id,x));viaIds=true}catch(e){if(planBlocked(e))LS.set('rt_ids_blk',day());else throw e}}
  if(!viaIds)for(const d of [...new Set(act.map(o=>o.d))])(await api('fixtures?date='+d+'&timezone='+TZ()+'',false,'Ao vivo')).forEach(x=>{if(want.has(x.fixture.id))map.set(x.fixture.id,x)});
  map.forEach((x,fid)=>{LV[fid]=lvParse(x)});lvLog();{const d=day(),keep={};Object.keys(LV).forEach(fid=>{if(act.some(o=>o.fid==fid&&o.d===d))keep[fid]=LV[fid]});LS.set(lvK(),Object.assign(LS.get(lvK(),{}),keep))}
  if(lvOn()&&rc()<cap&&LS.get('rt_lvodds_blk','')!==day()){const inp=ids.filter(id=>LV[id]&&LIVE.includes(LV[id].st));
   if(inp.length){try{const resp=inp.length<=2?(await Promise.all(inp.map(id=>api('odds/live?fixture='+id)))).flat():(await api('odds/live')).filter(g=>inp.includes(g.fixture?.id));Object.assign(LVO,lvOddsParse(resp))}
    catch(e){if(planBlocked(e))LS.set('rt_lvodds_blk',day());logErr('odds ao vivo',e)}}}
  tgExits(map).catch(e=>logErr('telegram saída',e));if(typeof deskExits==='function')deskExits();const n=applyFixtures(map);alqCheck();lvAlerts().catch(e=>logErr('avisos ao vivo',e));LS.set('rt_live_at',Date.now());render();if(n)toast(n+' resultado(s) definido(s) ao vivo')}catch(e){logErr('ao vivo',e)}}

