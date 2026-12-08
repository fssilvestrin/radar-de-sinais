/* ===== 1.49 · Revisão com dados: propostas por estratégia, aprovadas uma a uma =====
   Como decide: escolhe a mudança no período mais antigo do backtest (70%) e só propõe se ela também
   melhorar no período mais recente (30%, o teste cronológico) e passar nele (acerto ≥ necessário com 30+ sinais).
   Nada muda sem o botão Aplicar. (var/function: este arquivo é lido depois da primeira montagem da tela) */
var REV={k:'',L:null,at:0,run:0},revBusy=false,revShowDis=false;
/* 1.51: critérios. Folga = acerto − acerto necessário (com a odd de cada jogo quando o app tem). Meta de dia cheio 15–20 jogos; teto 30 */
var REV_FOLGA=5,REV_META=[15,20],REV_VOLX=1.5;
function revRecs(st){if(!btRecs||!btRecs.length)return null;btFill();const B=btView(cfg.modelo==='dc'?'dc':'s').filter(x=>x.res&&x.res[st.id]&&x.x);if(B.length<80)return null;
 const S=B.slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);S.forEach(x=>bvx(x));const cut=S[Math.floor(S.length*.7)].d;
 return{S,cut,tr:S.filter(x=>x.d<cut),te:S.filter(x=>x.d>=cut),d0:S[0].d,d1:S[S.length-1].d}}
function revOk(c,v){return v[c.m]==null&&LAZY.has(c.m)?true:test(c,v)}
/* acerto necessário com a odd do jogo (back: odd do mercado; lay: odd do placar e a perda de saída da estratégia) */
function neededAt(st,o){if(!(o>1))return null;const c=(+cfg.comissao||0)/100;if(isLay(st)){const p=layLossReal(st)??layLoss(st);return p/((1-c)/(o-1)+p)*100}const L=backLoss(st);return L/((o-1)*(1-c)+L)*100}
function revOdd(st,x){if(!x.fid||typeof oddsMem==='undefined'||!oddsMem)return null;const o=oddsMem.get(+x.fid),k=mktKey(st),v=o&&k?+o[k]:0;return v>1?v:null}
/* valores do jogo para a estratégia: com a probabilidade do modelo ML fora da amostra quando os filtros usam */
function revUsesMl(C){return(C||[]).some(c=>c.m==='ml_prob'||c.m==='ml_valor')}
function ownV(x){const v=unpackV(x.x);if(x.fid&&typeof oddsMemAt!=='undefined'&&oddsMemAt){const m=favOf(oddsMem.get(+x.fid));if(m!=null)v.merc_casa=m}return v}
function revV(st,x,ml,own){/* jogos conferidos ficam guardados: nada é pendurado neles (só os do backtest guardam os valores lidos) */const v=own?ownV(x):bvx(x);if(!ml)return v;let p=typeof mlOosP==='function'?mlOosP(st.id,x.fid):null;
 /* jogos conferidos de verdade não estão no treino: valem com o modelo final; no backtest, só a previsão fora da amostra */
 if(p==null&&own&&typeof mlProb==='function')p=mlProb(st,v);return Object.assign(Object.create(v),{ml_prob:p})}
function revMask(st,conds,R){const C=btConds(conds),fz=+st.forca_min||0,st2=fz?Object.assign({},st,{condicoes:conds}):null,ml=revUsesMl(C),m=new Uint8Array(R.length);
 for(let i=0;i<R.length;i++){const v=revV(st,R[i],ml);if(!C.every(c=>revOk(c,v)))continue;if(fz&&(forca({st:st2,v})??0)<fz)continue;m[i]=1}return m}
function revStats(st,R,m){const n0=needed(st);let n=0,g=0,ns=0,no=0;for(let i=0;i<R.length;i++){if(!m[i])continue;const x=R[i];n++;if(x.res[st.id]==='g')g++;const o=revOdd(st,x),q=o?neededAt(st,o):null;if(q!=null){ns+=q;no++}else ns+=n0??0}
 const acc=n?g/n*100:null,nec=n&&n0!=null?ns/n:n0,w=n?wil(g,n):null;return{n,g,acc,nec,lo:w?w[0]:null,nOdd:no,folga:acc!=null&&nec!=null?acc-nec:null}}
function revEval(st,conds,R){return revStats(st,R,revMask(st,conds,R))}
function revSub(a,b){const m=new Uint8Array(a.length);for(let i=0;i<a.length;i++)m[i]=a[i]&&!b[i]?1:0;return m}
function revPass(o){return!!o&&o.n>=30&&o.nec!=null&&o.acc>=o.nec}
/* passa no critério de qualidade: folga de 5+ pontos e, mesmo no pior caso da margem, acerto acima do necessário */
function revGood(o,min){return!!o&&o.n>=(min||30)&&o.folga!=null&&o.folga>=REV_FOLGA&&o.lo>=o.nec}
function revRound(t){const a=Math.abs(t);return a>=20?Math.round(t):a>=2?Math.round(t*10)/10:Math.round(t*100)/100}
var REV_OPS=new Set(['>=','>','<=','<']);
/* filtro que define a estratégia (o mercado dela): pode ser ajustado, nunca tirado */
function revDefines(st,c){return!!c&&(c.m===st.prob||isLay(st)&&/^p_placar_/.test(c.m))}
/* curva do limite: com os outros filtros fixos, quantos sinais, que acerto e que necessário cada valor do limite daria */
function revCurve(st,C,i,R,pre){const c=C[i],O=btConds(C.filter((_,j)=>j!==i)),fz=+st.forca_min||0,st2=fz?Object.assign({},st,{condicoes:C}):null,ml=revUsesMl(C),n0=needed(st)||0;
 /* buffers numéricos (sem um objeto por jogo: evita pausas de limpeza de memória) */
 const N0=R.length,VA=new Float64Array(N0),GR=new Uint8Array(N0),QN=new Float32Array(N0);let N=0,bn=0,bg=0,bs=0;
 for(const x of R){const v=revV(st,x,ml);if(!pre){if(!O.every(q=>revOk(q,v)))continue;if(fz&&(forca({st:st2,v})??0)<fz)continue}const val=v[c.m],gr=x.res[st.id]==='g'?1:0,o=revOdd(st,x),q=o?neededAt(st,o):n0;
  if(val==null){if(revOk(c,v)){bn++;bg+=gr;bs+=q}continue}VA[N]=+val;GR[N]=gr;QN[N]=q;N++}
 if(N<40)return null;const ix=new Uint32Array(N);for(let k=0;k<N;k++)ix[k]=k;ix.sort((a,b)=>VA[a]-VA[b]);
 const sv=new Float64Array(N),cg=new Float64Array(N+1),cs=new Float64Array(N+1);for(let k=0;k<N;k++){const j=ix[k];sv[k]=VA[j];cg[k+1]=cg[k]+GR[j];cs[k+1]=cs[k]+QN[j]}
 const up=c.op[0]==='>',qs=[];for(let q=.04;q<=.96;q+=.04)qs.push(revRound(sv[Math.min(N-1,Math.floor(q*N))]));if(typeof c.v==='number')qs.push(+c.v);
 const T=[...new Set(qs)].sort((a,b)=>a-b);
 const at=t=>{let lo=0,hi=N;const strict=c.op==='>'||c.op==='<=';while(lo<hi){const m=(lo+hi)>>1;if(strict?sv[m]<=t:sv[m]<t)lo=m+1;else hi=m}
  const n=(up?N-lo:lo)+bn,g=(up?cg[N]-cg[lo]:cg[lo])+bg,s=(up?cs[N]-cs[lo]:cs[lo])+bs,acc=n?g/n*100:null,nec=n?s/n:null,w=n?wil(g,n):null;return{t,n,g,acc,nec,lo:w?w[0]:null,folga:acc!=null?acc-nec:null}};
 return T.map(at)}
/* ---- volume: jogos diferentes com sinal num dia cheio (90% dos dias têm menos), no período recente do backtest ---- */
async function revVolume(){const B=btView(cfg.modelo==='dc'?'dc':'s').filter(x=>x.x);if(B.length<200)return null;const S=B.slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0),cut=S[Math.floor(S.length*.7)].d,Rr=S.filter(x=>x.d>=cut);
 const days=[...new Set(Rr.map(x=>x.d))],di=new Map(days.map((d,i)=>[d,i])),dx=Rr.map(x=>di.get(x.d)),act=strats.filter(s=>s.ativo&&!s.sombra&&s.resultado),M={};
 for(const st of act){await revYield();M[st.id]=revMask(st,st.condicoes||[],Rr)}
 const full=over=>{const cnt=new Array(days.length).fill(0);for(let i=0;i<Rr.length;i++){let any=false;for(const id in M){const m=over&&over[id]!==undefined?over[id]:M[id];if(m&&m[i]){any=true;break}}if(any)cnt[dx[i]]++}
  const a=cnt.filter(n=>n>0).sort((x,y)=>x-y);if(!a.length)return 0;return a[Math.min(a.length-1,Math.floor(a.length*.9))]};
 const V={R:Rr,M,days:days.length,now:full(null),full,
  with(st,conds){return full({[st.id]:conds?revMask(st,conds,Rr):null})},
  without(st){return full({[st.id]:null})},
  add(st){return full({[st.id]:revMask(st,st.condicoes||[],Rr)})}};
 return V}
/* julga uma mudança de filtros: o que entra a mais e o que sai, no período recente; e a direção no antigo */
function revJudge(st,C,C2,R,V){const m0=revMask(st,C,R.te),m1=revMask(st,C2,R.te),te0=revStats(st,R.te,m0),te1=revStats(st,R.te,m1),add=revStats(st,R.te,revSub(m1,m0)),rem=revStats(st,R.te,revSub(m0,m1));
 if(!revGood(te1))return null;const f0=te0.folga??-99,f1=te1.folga;
 if(add.n){/* afrouxar: os jogos a mais precisam ser bons sozinhos, sem baixar a folga e sem inchar a estratégia */
  if(add.n<15||!(add.folga>=REV_FOLGA)||add.lo<add.nec)return null;if(f1<f0-1)return null;if(te0.n&&te1.n>te0.n*REV_VOLX)return null}
 if(rem.n&&!add.n){/* apertar: os que saem precisam ser piores e a folga tem de subir de verdade */if(f1-f0<3)return null;
  /* 1.52: com o dia cheio dentro da meta, não corta jogos que ainda são bons sozinhos (folga de 5+ no pior caso) */if((!V||V.now<=REV_META[1])&&rem.n>=15&&rem.folga!=null&&rem.folga>=REV_FOLGA&&rem.lo>=rem.nec)return null;if(rem.acc!=null&&te1.acc!=null&&rem.acc>=te1.acc)return null}
 if(!add.n&&!rem.n)return null;
 const tr0=revEval(st,C,R.tr),tr1=revEval(st,C2,R.tr);if(tr1.n<30||(tr1.folga??-99)<(tr0.folga??-99)-1)return null;
 let v0=null,v1=null;if(V&&!st.sombra&&st.ativo){v0=V.now;v1=V.with(st,C2);if(add.n&&v1>REV_META[1]&&v1>v0)return null}
 return{bef:te0,aft:te1,add,rem,f0,f1,v0,v1,gain:(f1-f0)+Math.min(2,(te1.n-te0.n)/Math.max(1,te0.n))}}
/* devolve a vez para a tela a cada ~25 ms (a revisão roda em segundo plano) */
var _ry=0;async function revYield(){if(performance.now()-_ry>25){await new Promise(r=>setTimeout(r,0));_ry=performance.now()}}
async function revStrat(st,out,V){const R=revRecs(st);const nec=needed(st);if(!R||nec==null)return null;const C=st.condicoes||[],cur={tr:revEval(st,C,R.tr),te:revEval(st,C,R.te)};
 const mo=Math.max(1,(new Date(R.d1)-new Date(R.cut))/(30.4*864e5)),cand=[];
 const tryC=async(kind,C2,extra)=>{await revYield();const J=revJudge(st,C,C2,R,V);if(!J)return;cand.push(Object.assign({kind,st:st.id,conds:C2,mo},J,extra))};
 /* 1) tirar um filtro (nunca o que define a estratégia) */
 for(let i=0;i<C.length;i++){const c=C[i];if(c.m==='api_over'||revDefines(st,c))continue;await tryC('rm',C.filter((_,j)=>j!==i),{ci:i,c})}
 /* 2) ajustar o limite (curva acerto × sinais; o limite é escolhido no período antigo pela maior folga) */
 for(let i=0;i<C.length;i++){const c=C[i];if(!REV_OPS.has(c.op)||typeof c.v!=='number'||MKTM.has(c.m)||c.m==='ml_valor')continue;await revYield();const cv=revCurve(st,C,i,R.tr);if(!cv)continue;const cu=cv.find(p=>p.t===+c.v);if(!cu||!cu.n)continue;
  const ok=cv.filter(p=>p.t!==+c.v&&p.n>=Math.max(40,cu.n*.5)&&p.n<=cu.n*REV_VOLX&&p.folga!=null&&p.folga>=REV_FOLGA&&p.lo>=p.nec).sort((a,b)=>b.folga-a.folga||b.n-a.n);
  for(const best of ok.slice(0,12)){const C2=C.map((q,j)=>j===i?Object.assign({},q,{v:best.t}):q),k0=cand.length;await tryC('thr',C2,{ci:i,c,nv:best.t,curve:cv,nec:cu.nec});if(cand.length>k0)break}}
 /* 3) acrescentar um filtro novo (xG, forma, casa/fora, Elo): sempre aperta, então precisa subir a folga */
 {const have=new Set(C.map(c=>c.m)),M=Object.keys(NEWM).concat(['elo_dif']).filter(m=>!MKTM.has(m)&&!MLM.has(m)&&m!=='xg_cob_pct'&&m!=='merc_casa'&&m!=='p_over05'&&!have.has(m));const K=btConds(C),fz=+st.forca_min||0,ml=revUsesMl(C),bests=[];
  const base=R.tr.filter(x=>{const v=revV(st,x,ml);return K.every(c=>revOk(c,v))&&(!fz||(forca({st,v})??0)>=fz)});
  for(const m of M)for(const op of ['>=','<=']){await revYield();const C2=C.concat([{m,op,v:0}]),cv=revCurve(st,C2,C2.length-1,base,true);if(!cv)continue;
   cv.forEach(p=>{if(p.n<Math.max(40,cur.tr.n*.5)||p.n>=cur.tr.n||!(p.folga>=REV_FOLGA)||p.lo<p.nec)return;bests.push({m,op,t:p.t,f:p.folga})})}
  bests.sort((a,b)=>b.f-a.f);const seen=new Set();for(const b of bests){if(seen.has(b.m))continue;seen.add(b.m);if(seen.size>4)break;await tryC('add',C.concat([{m:b.m,op:b.op,v:b.t}]),{c:{m:b.m,op:b.op,v:b.t}})}}
 /* 4) filtro do modelo ML (só onde o modelo passou no teste) */
 if(typeof mlRevCands==='function')for(const x of mlRevCands(st,C,R,cur))await tryC('ml',x.conds,{c:x.c});
 cand.sort((a,b)=>b.gain-a.gain);const used=new Set(),L=cand.filter(p=>{if(p.ci==null)return true;if(used.has(p.ci))return false;used.add(p.ci);return true});
 if(L.length){L[0].more=L.length>1;out.push(L[0])}
 return{R,cur,mo,nec:cur.te.nec??nec}}
/* 1.50: estratégias contra a zebra. '>=' = mandante favorito pelo mercado; '<=' = visitante favorito (mandante é a zebra) */
var REV_FAV={casa:'>=',e_casa:'>=',lay01:'>=',e_lay01:'>=',lay03:'>=',lay10:'<=',e_lay10:'<='};
function revFav(st,out,V){const op=REV_FAV[st.id];if(!op||(st.condicoes||[]).some(c=>c.m==='merc_casa'))return;const R=revRecs(st);if(!R||needed(st)==null)return;
 const C=st.condicoes||[],T=op==='>='?[45,50,55,60,65]:[30,35,40],def=op==='>='?50:35,ev=(t,S)=>revEval(st,C.concat([{m:'merc_casa',op,v:t}]),S);
 let best=null;T.forEach(t=>{const tr=ev(t,R.tr);if(tr.n<20)return;const f=tr.folga??-99;if(!best||f>best.f+.01||(Math.abs(f-best.f)<=.01&&t===def))best={t,f}});const t=best?best.t:def,C2=C.concat([{m:'merc_casa',op,v:t}]);
 const m0=revMask(st,C,R.te),m1=revMask(st,C2,R.te),bef=revStats(st,R.te,m0),aft=revStats(st,R.te,m1),rem=revStats(st,R.te,revSub(m0,m1));
 const real=R.te.filter((x,i)=>m0[i]&&x._v.merc_casa!=null).length;let v0=null,v1=null;if(V&&!st.sombra){v0=V.now;v1=V.with(st,C2)}
 out.push({kind:'fav',st:st.id,conds:C2,c:{m:'merc_casa',op,v:t},bef,aft,rem,f0:bef.folga,f1:aft.folga,v0,v1,gain:1e6,ok:revGood(aft),cut:bef.n-aft.n,real,tot:bef.n})}
function revRun(){if(revBusy)return;revBusy=true;const k=revKey(),run=++REV.run;$('#revB')&&revUI();
 (async()=>{const L=[],info={};let V=null;try{
  await new Promise(r=>setTimeout(r,0));try{V=await revVolume()}catch(e){logErr('revisão: volume',e)}
  for(const st of strats.filter(s=>s.resultado&&s.ativo)){await new Promise(r=>setTimeout(r,0));if(REV.run!==run)return;const r=await revStrat(st,L,V);if(r)info[st.id]=r;await revYield();revFav(st,L,V)}
  const act=strats.filter(s=>s.resultado&&s.ativo&&!s.sombra&&info[s.id]);
  /* estratégias em sombra: ligar só se passar com folga e couber na meta do dia; desligar se reprovou com segurança; o Lay 0x3 sempre ganha uma decisão */
  for(const st of strats.filter(s=>s.resultado&&s.ativo&&s.sombra)){const I=info[st.id];if(!I)continue;await revYield();const te=I.cur.te,v1=V?V.add(st):null;
   if(revGood(te)&&(!V||v1<=REV_META[1]))L.push({kind:'on',st:st.id,bef:te,nec:te.nec,mo:I.mo,v0:V&&V.now,v1,gain:te.folga});
   else if(te.n>=30&&wil(te.g,te.n)[1]<te.nec)L.push({kind:'off',st:st.id,bef:te,nec:te.nec,mo:I.mo,gain:0});
   else if(st.id==='lay03')L.push({kind:'keep',st:st.id,bef:te,nec:te.nec,mo:I.mo,why:revGood(te)?'meta':'folga',v0:V&&V.now,v1,gain:0})}
  /* ligada com folga curta: sem um ajuste que resolva, vai para sombra */
  for(const st of act){const te=info[st.id].cur.te;if(te.n>=30&&te.nec!=null&&!revGood(te)){await revYield();L.push({kind:'weak',st:st.id,bef:te,nec:te.nec,mo:info[st.id].mo,v0:V&&V.now,v1:V?V.without(st):null,gain:0})}}
  /* menos estratégias e mais fortes: mesmas apostas em duas estratégias e as que nunca chegam na amostra */
  const pass={};for(const st of act){await revYield();const R=info[st.id].R,m=revMask(st,st.condicoes||[],R.S),S=new Set();R.S.forEach((x,i)=>{if(m[i])S.add(x.fid||x.d+':'+x.h+':'+x.a)});pass[st.id]=S}
  const done=new Set();
  for(let a=0;a<act.length;a++)for(let b=a+1;b<act.length;b++){const A=act[a],B=act[b];if(mktKey(A)!==mktKey(B)||!pass[A.id].size||!pass[B.id].size)continue;
   let ov=0;pass[A.id].forEach(x=>{if(pass[B.id].has(x))ov++});const sm=Math.min(pass[A.id].size,pass[B.id].size),r=ov/sm;if(r<.6)continue;
   const fA=info[A.id].cur.te.folga??-99,fB=info[B.id].cur.te.folga??-99,weak=fA<fB?A:B,strong=weak===A?B:A;if(done.has(weak.id))continue;done.add(weak.id);
   L.push({kind:'merge',st:weak.id,with:strong.id,ov:Math.round(r*100),bef:info[weak.id].cur.te,oth:info[strong.id].cur.te,nec:info[weak.id].cur.te.nec,mo:info[weak.id].mo,v0:V&&V.now,v1:V?V.without(weak):null,gain:0})}
  act.forEach(st=>{if(done.has(st.id))return;const I=info[st.id],rate=I.cur.te.n/I.mo;if(rate>=4)return;L.push({kind:'few',st:st.id,bef:I.cur.te,nec:I.cur.te.nec,mo:I.mo,rate,gain:0})});
  /* acima da meta do dia cheio: corta primeiro a estratégia de menor folga entre as que ainda não têm sugestão */
  if(V&&V.now>REV_META[1]){const has=new Set(L.map(p=>p.st)),c=act.filter(s=>!has.has(s.id)).map(st=>({st,f:info[st.id].cur.te.folga??-99,v1:V.without(st)})).filter(x=>x.v1<V.now).sort((a,b)=>a.f-b.f)[0];
   if(c)L.push({kind:'cut',st:c.st.id,bef:info[c.st.id].cur.te,nec:info[c.st.id].cur.te.nec,mo:info[c.st.id].mo,v0:V.now,v1:c.v1,gain:0})}
  {const PR={fav:-1,weak:0,rm:1,thr:1,add:1,ml:1,merge:2,cut:2,few:3,on:4,off:4,keep:5},seen=new Set();L.sort((a,b)=>PR[a.kind]-PR[b.kind]||b.gain-a.gain);
   /* sugestão de filtro que resolve a folga curta tem prioridade sobre mandar para sombra */
   const L2=[];L.forEach(p=>{if(seen.has(p.st))return;if(p.kind==='weak'){const fix=L.find(q=>q.st===p.st&&['rm','thr','add','ml','fav'].includes(q.kind)&&revGood(q.aft));if(fix){seen.add(p.st);L2.push(fix);return}}seen.add(p.st);L2.push(p)});L.length=0;L.push(...L2)}
  if(REV.run!==run)return;REV={k,L,at:Date.now(),run,vol:V?{now:V.now,days:V.days}:null,real:volReal()}}catch(e){logErr('revisão',e);REV={k,L:[],at:Date.now(),run,err:String(e&&e.message||e)}}finally{revBusy=false;if($('#revB'))revUI()}})()}
function revKey(){return btKey+'|'+btRecs.length+'|'+cfg.modelo+'|'+cfg.comissao+'|'+(typeof oddsMem!=='undefined'&&oddsMem?oddsMem.size:0)+'|'+(typeof mlVer==='function'?mlVer():'')+'|'+JSON.stringify(strats.map(s=>[s.id,s.ativo,s.sombra,s.condicoes,s.forca_min,s.odd_media]))}
function revPKey(p){return p.st+'|'+p.kind+'|'+JSON.stringify(p.conds||p.with||'')}
function revStat(o){if(!o||!o.n)return'<b>—</b><small>sem sinais</small>';return'<b class="'+(revGood(o)?'pos':o.folga!=null&&o.folga>=0?'wa':'neg')+'">'+Math.round(o.acc)+'%</b><small>'+o.n+' sinais</small>'}
const revPts=x=>x==null?'—':(x>0?'+':'')+(Math.round(x*10)/10).toString().replace('.',',');
function revCurveSvg(p){const cv=p.curve.filter(x=>x.acc!=null),W=260,H=86,pad=4,mx=Math.max(...cv.map(x=>x.n)),nn=cv.map(x=>x.nec).filter(x=>x!=null),necL=nn.length?nn.reduce((a,b)=>a+b,0)/nn.length:p.nec,lo=Math.max(0,Math.min(necL,...cv.map(x=>x.acc))-4),hi=Math.min(100,Math.max(necL+REV_FOLGA,...cv.map(x=>x.acc))+4);
 const X=n=>pad+(1-n/mx)*(W-2*pad),Y=a=>H-pad-(a-lo)/(hi-lo||1)*(H-2*pad),pts=cv.slice().sort((a,b)=>b.n-a.n);
 const cu=cv.find(x=>x.t===+p.c.v),nw=cv.find(x=>x.t===p.nv);
 return'<svg class="rv-cv" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Acerto × número de sinais para cada valor do limite"><line class="nec" x1="0" x2="'+W+'" y1="'+Y(necL).toFixed(1)+'" y2="'+Y(necL).toFixed(1)+'"/><line class="fg" x1="0" x2="'+W+'" y1="'+Y(necL+REV_FOLGA).toFixed(1)+'" y2="'+Y(necL+REV_FOLGA).toFixed(1)+'"/><polyline points="'+pts.map(x=>X(x.n).toFixed(1)+','+Y(x.acc).toFixed(1)).join(' ')+'"/>'+
  (cu?'<circle class="cu" cx="'+X(cu.n).toFixed(1)+'" cy="'+Y(cu.acc).toFixed(1)+'" r="4"><title>Hoje: '+fmt(cu.t,p.c.m)+' · '+Math.round(cu.acc)+'% em '+cu.n+'</title></circle>':'')+
  (nw?'<circle class="nw" cx="'+X(nw.n).toFixed(1)+'" cy="'+Y(nw.acc).toFixed(1)+'" r="4.5"><title>Proposta: '+fmt(nw.t,p.c.m)+' · '+Math.round(nw.acc)+'% em '+nw.n+'</title></circle>':'')+'</svg>'}
function revItem(p,i,dis){const st=strats.find(s=>s.id===p.st);if(!st)return'';const nm=esc(st.nome),L=c=>esc(LBL[c.m]||c.m);let t='',d='',aft=p.aft;
 if(p.kind==='rm'){t='Tirar o filtro “'+L(p.c)+'” <em>'+esc(cutTxt(p.c))+'</em>';d='Os jogos que ele barra acertam bem acima do necessário: sem ele, entram mais jogos bons sem baixar a folga.'}
 else if(p.kind==='thr'){t=L(p.c)+': '+esc(cutTxt(p.c))+' → <b>'+esc(cutTxt(Object.assign({},p.c,{v:p.nv})))+'</b>';d='Limite escolhido pela maior folga na curva de acerto × sinais do período antigo e conferido no recente.'}
 else if(p.kind==='add'){t='Acrescentar “'+L(p.c)+'” <em>'+esc(cutTxt(p.c))+'</em>';d='Filtro novo (xG, forma, casa/fora ou Elo): tira os jogos de pior acerto e sobe a folga.'}
 else if(p.kind==='ml'){t='Acrescentar “'+L(p.c)+'” <em>'+esc(cutTxt(p.c))+'</em>';d='Filtro do modelo ML (aprendido no backtest, testado em jogos que ele não viu): tira os jogos de pior acerto.'}
 else if(p.kind==='fav'){const fv=p.c.op==='>=';t='Acrescentar “Mandante pelo mercado” <em>'+esc(cutTxt(p.c))+'</em>';
  d='Só entra com '+(fv?'o mandante favorito':'o visitante favorito (mandante é a zebra)')+' pela odd 1X2. No período recente tira '+p.cut+' jogo'+(p.cut===1?'':'s')+' em que '+(fv?'o mandante não era o favorito':'o visitante não era o favorito')+'. Odd 1X2 de verdade em '+p.real+' de '+p.tot+' jogos; no resto, conta a chance do modelo.'+(p.ok?'':' <b class="neg">Com a regra, a folga fica abaixo de '+REV_FOLGA+' pontos.</b>')}
 else if(p.kind==='on'){t='Tirar da sombra';d='Passou no teste cronológico com folga de '+REV_FOLGA+'+ pontos e cabe na meta do dia cheio.'}
 else if(p.kind==='off'){t='Desligar de vez';d='Mesmo no melhor caso da margem, o acerto fica abaixo do necessário no período recente.'}
 else if(p.kind==='keep'){t='Manter em sombra';d=p.why==='meta'?'Tem folga, mas ligar passaria a meta de '+REV_META[0]+'–'+REV_META[1]+' jogos num dia cheio. Continua conferindo sem avisar.':'Ainda sem a folga de '+REV_FOLGA+' pontos com segurança. Continua conferindo sem avisar.'}
 else if(p.kind==='weak'){t='Passar para sombra (folga curta)';d='A folga sobre o acerto necessário está abaixo de '+REV_FOLGA+' pontos (ou some no pior caso da margem) e nenhum ajuste de filtro resolveu. Fica conferindo sem avisar.'}
 else if(p.kind==='cut'){t='Passar para sombra (meta do dia)';d='O dia cheio está acima da meta de '+REV_META[0]+'–'+REV_META[1]+' jogos e esta é a estratégia de menor folga.'}
 else if(p.kind==='merge'){const o=strats.find(s=>s.id===p.with);t='Juntar com '+esc(o?o.nome:p.with)+': passar esta para sombra';d=p.ov+'% dos sinais desta também saem em '+esc(o?o.nome:p.with)+' (mesmo mercado), que tem mais folga.';aft=p.oth}
 else if(p.kind==='few'){t='Passar para sombra (quase não dá sinal)';d='Cerca de '+String(Math.round(p.rate*10)/10).replace('.',',')+' sinais por mês no backtest: levaria uns '+Math.ceil(50/Math.max(.1,p.rate))+' meses para ter amostra (50 sinais).'}
 const nec=p.bef&&p.bef.nec!=null?p.bef.nec:p.nec!=null?p.nec:needed(st),btn=p.kind==='keep'?'':'<button type="button" class="sm pri" data-rva="'+i+'">Aplicar</button>';
 const ln=[];if(p.f0!=null||p.f1!=null){ln.push('Folga: <b>'+revPts(p.f0)+' → '+revPts(p.f1)+' pts</b>')}else if(p.bef&&p.bef.folga!=null)ln.push('Folga: <b>'+revPts(p.bef.folga)+' pts</b>');
 if(p.add&&p.add.n)ln.push('Os '+p.add.n+' jogos a mais acertam <b>'+Math.round(p.add.acc)+'%</b> (precisa '+Math.round(p.add.nec)+'%)');
 if(p.rem&&p.rem.n)ln.push('Os '+p.rem.n+' jogos que saem acertavam <b>'+Math.round(p.rem.acc)+'%</b> (precisa '+Math.round(p.rem.nec)+'%)');
 if(p.v0!=null&&p.v1!=null&&p.v0!==p.v1)ln.push('Dia cheio: <b>'+p.v0+' → '+p.v1+' jogos</b>');
 const od=p.bef&&p.bef.n?Math.round(p.bef.nOdd/p.bef.n*100):0;
 return'<article class="rv'+(dis?' dis':'')+'"><div class="rv-h"><span class="stn" style="--sc:'+scol(st)+'"><i></i>'+nm+(st.sombra?' <small>sombra</small>':'')+'</span><span class="rv-k">'+({fav:'Favorito',rm:'Filtro',thr:'Limite',add:'Filtro novo',ml:'Modelo ML',on:'Sombra',off:'Desligar',keep:'Sombra',weak:'Folga',cut:'Meta do dia',merge:'Juntar',few:'Amostra'})[p.kind]+'</span></div>'+
  '<p class="rv-t">'+t+'</p><p class="rv-d">'+d+(p.more?' <span class="rv-more">Há outras mudanças possíveis: depois de aplicar esta, a próxima aparece aqui já calculada com ela.</span>':'')+'</p>'+
  (ln.length?'<ul class="rv-l">'+ln.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'')+
  '<div class="rv-n"><div><small>'+(p.kind==='merge'?'Esta':'Hoje')+' · período recente</small>'+revStat(p.bef)+'</div>'+(aft?'<div><small>'+(p.kind==='merge'?esc((strats.find(s=>s.id===p.with)||{}).nome||'Outra'):'Com a mudança')+'</small>'+revStat(aft)+'</div>':'')+'<div><small>Precisa</small><b>'+(nec!=null?Math.round(nec)+'%':'—')+'</b><small>'+(od?'odd real em '+od+'%':'odd média')+'</small></div>'+(p.kind==='thr'&&p.curve?'<figure class="rv-f">'+revCurveSvg(p)+'<figcaption>Cada ponto é um valor do limite: mais à esquerda, mais sinais; mais alto, mais acerto. Linha vermelha = acerto necessário; tracejada = necessário + '+REV_FOLGA+' pts. ○ hoje · ● proposta</figcaption></figure>':'')+'</div>'+
  '<div class="rv-b">'+btn+(dis?'<button type="button" class="sm ghost" data-rvu="'+i+'">Voltar para a lista</button>':'<button type="button" class="sm ghost" data-rvi="'+i+'">Ignorar</button>')+'</div></article>'}
/* 1.52: Revisão, Importância dos filtros e Modelo ML ficam em "Avançado" (Ajustes); a seleção do dia e o ajuste automático usam tudo por trás */
function advUI(){const on=!!cfg.avancado,r=$('#revB');if(r)r.hidden=!on;{const js=$('#vEst details.js');if(js)js.hidden=!on}document.querySelectorAll('#ov .sh-body .sec').forEach(sec=>{const t=((sec.querySelector('h4')||{}).textContent||'').trim();if(['Diagnóstico','Confiabilidade','Modelo'].includes(t))sec.classList.toggle('adv-off',!on)});/* 1.61: Ajustes básicos por padrão; diagnóstico, confiabilidade e modelo no modo avançado *//* 1.61: editor JSON só no modo avançado */document.querySelectorAll('details.fold').forEach(d=>{const t=((d.querySelector('summary b')||{}).textContent||'').trim();if(t==='Modelo ML'||t==='Importância dos filtros')d.hidden=!on})}
function revUI(){const el=$('#revB');if(!el)return;advUI();if(!cfg.avancado)return;if(!REV)REV={k:'',L:null,at:0,run:0};const op=LS.get('rt_rev_open',true);el.classList.toggle('closed',!op);
 const head='<header class="rv-top"><button type="button" class="rv-tg" data-rvt aria-expanded="'+op+'" title="'+(op?'Recolher':'Expandir')+'"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="rv-hd"><h3>Revisão com dados</h3><p class="sub">Sugestões tiradas do backtest, com qualidade antes de quantidade: a mudança é escolhida no período mais antigo e só aparece se, no mais recente, a folga sobre o acerto necessário for de '+REV_FOLGA+' pontos ou mais e o dia cheio continuar na meta. Nada muda sem você aplicar.</p></div>';
 if(!btRecs||!btRecs.length){el.innerHTML=head+'</header><div class="rv-body"><p class="dim">Baixe o histórico na aba Backtest para a revisão rodar.</p></div>';return}
 const k=revKey();if(REV.k!==k&&!revBusy)setTimeout(revRun,0);
 if(!REV.L||REV.k!==k){el.innerHTML=head+'<span class="rv-c">revisando…</span></header><div class="rv-body"><p class="dim rv-wait">Revisando as estratégias no backtest…</p></div>';return}
 const D=new Set(LS.get('rt_revdis',[])),L=REV.L.map((p,i)=>({p,i,dis:D.has(revPKey(p))})),vis=L.filter(x=>!x.dis),hid=L.filter(x=>x.dis);
 const vo=REV.vol,vr=REV.real,volH='<div class="rv-vol"><span>Dia cheio no backtest: <b class="'+(vo&&vo.now>REV_META[1]?'neg':'pos')+'">'+(vo?vo.now+' jogos':'—')+'</b></span><span>Real (30 dias): <b>'+(vr?vr.p90+' jogos':'—')+'</b>'+(vr?' <small>máx. '+vr.max+'</small>':'')+'</span><span>Meta <b>'+REV_META[0]+'–'+REV_META[1]+'</b> · teto <b>'+capMax()+'</b> por dia</span><span>Folga mínima <b>'+REV_FOLGA+' pts</b></span></div>';
 el.innerHTML=head+'<span class="rv-c">'+(vis.length?vis.length+(vis.length===1?' sugestão':' sugestões'):'Nenhuma sugestão')+'</span></header><div class="rv-body">'+volH+
  (REV.err?'<p class="neg">Não consegui revisar: '+esc(REV.err)+'</p>':'')+(vis.length?'<div class="rv-g">'+vis.map(x=>revItem(x.p,x.i,false)).join('')+'</div>':'<p class="dim">Nenhuma mudança passou nos critérios (folga de '+REV_FOLGA+'+ pontos no período recente, meta do dia cheio). As estratégias estão no melhor ponto que os dados conseguem mostrar.</p>')+
  (hid.length?'<details class="rv-z"'+(revShowDis?' open':'')+'><summary>Ignoradas <em>'+hid.length+'</em></summary><div class="rv-g">'+hid.map(x=>revItem(x.p,x.i,true)).join('')+'</div></details>':'')+'</div>'}
function revApply(i){const p=REV.L&&REV.L[i];if(!p)return;const st=strats.find(s=>s.id===p.st);if(!st)return;const old=JSON.stringify(strats);
 if(p.conds)st.condicoes=JSON.parse(JSON.stringify(p.conds));else if(p.kind==='on')st.sombra=false;else if(p.kind==='off')st.ativo=false;else if(p.kind==='merge'||p.kind==='few'||p.kind==='weak'||p.kind==='cut')st.sombra=true;else return;
 const fin=()=>{LS.set('rt_strats2',strats);try{syncSh()}catch(e){_ce(e)}stratsUI();refresh();setup()};fin();
 undoToast('Aplicado em '+st.nome,()=>{strats=JSON.parse(old);fin()})}
/* 1.50.3: tabelas mais largas que o painel mostram sombra na borda (há mais colunas) e fixam a primeira coluna */
function scrollHints(){document.querySelectorAll('.scroll').forEach(e=>{const w=e.scrollWidth>e.clientWidth+2;e.classList.toggle('sx-r',w&&e.scrollLeft+e.clientWidth<e.scrollWidth-2);e.classList.toggle('sx-l',w&&e.scrollLeft>2)})}
var _shR=0;document.addEventListener('scroll',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('scroll'))scrollHints()},true);addEventListener('resize',()=>{cancelAnimationFrame(_shR);_shR=requestAnimationFrame(scrollHints)});
try{new MutationObserver(()=>{cancelAnimationFrame(_shR);_shR=requestAnimationFrame(scrollHints)}).observe(document.body,{childList:true,subtree:true})}catch(e){_ce(e)}
document.addEventListener('click',e=>{const t=e.target.closest('[data-rva],[data-rvi],[data-rvu],[data-rvt],.rv-top');if(!t||!t.closest('#revB'))return;
 if(t.dataset.rvt!=null||t.classList.contains('rv-top')){LS.set('rt_rev_open',!LS.get('rt_rev_open',true));revUI();return}
 if(t.dataset.rva!=null){revApply(+t.dataset.rva);return}
 const p=REV.L&&REV.L[+(t.dataset.rvi??t.dataset.rvu)];if(!p)return;const D=new Set(LS.get('rt_revdis',[])),k=revPKey(p);if(t.dataset.rvi!=null)D.add(k);else D.delete(k);revShowDis=t.dataset.rvu!=null;LS.set('rt_revdis',[...D].slice(-200));revUI()});
