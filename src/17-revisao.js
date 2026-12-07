/* ===== 1.49 · Revisão com dados: propostas por estratégia, aprovadas uma a uma =====
   Como decide: escolhe a mudança no período mais antigo do backtest (70%) e só propõe se ela também
   melhorar no período mais recente (30%, o teste cronológico) e passar nele (acerto ≥ necessário com 30+ sinais).
   Nada muda sem o botão Aplicar. (var/function: este arquivo é lido depois da primeira montagem da tela) */
var REV={k:'',L:null,at:0,run:0},revBusy=false,revShowDis=false;
function revRecs(st){if(!btRecs||!btRecs.length)return null;btFill();const B=btView(cfg.modelo==='dc'?'dc':'s').filter(x=>x.res&&x.res[st.id]&&x.x);if(B.length<80)return null;
 const S=B.slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);S.forEach(x=>bvx(x));const cut=S[Math.floor(S.length*.7)].d;
 return{S,cut,tr:S.filter(x=>x.d<cut),te:S.filter(x=>x.d>=cut),d0:S[0].d,d1:S[S.length-1].d}}
function revOk(c,v){return v[c.m]==null&&LAZY.has(c.m)?true:test(c,v)}
function revEval(st,conds,R){const C=btConds(conds),fz=+st.forca_min||0,st2=fz?Object.assign({},st,{condicoes:conds}):null;let n=0,g=0;
 for(const x of R){const v=x._v;if(!C.every(c=>revOk(c,v)))continue;if(fz&&(forca({st:st2,v})??0)<fz)continue;n++;if(x.res[st.id]==='g')g++}return{n,g,acc:n?g/n*100:null}}
/* "saldo" em entradas: quanto o acerto passa do necessário, vezes o número de sinais (só para comparar versões) */
function revU(o,nec){return o&&o.n&&nec?o.n*(o.acc/nec-1):0}
function revPass(o,nec){return!!o&&o.n>=30&&nec!=null&&o.acc>=nec}
function revRound(t){const a=Math.abs(t);return a>=20?Math.round(t):a>=2?Math.round(t*10)/10:Math.round(t*100)/100}
var REV_OPS=new Set(['>=','>','<=','<']);
/* curva do limite: com os outros filtros fixos, quantos sinais e que acerto cada valor do limite daria */
function revCurve(st,C,i,R,pre){const c=C[i],O=btConds(C.filter((_,j)=>j!==i)),fz=+st.forca_min||0,st2=fz?Object.assign({},st,{condicoes:C}):null,P=[];let bn=0,bg=0;
 /* pre: jogos que já passam nos outros filtros (calculado uma vez para os filtros novos) */
 for(const x of R){const v=x._v;if(!pre){if(!O.every(q=>revOk(q,v)))continue;if(fz&&(forca({st:st2,v})??0)<fz)continue}const val=v[c.m],gr=x.res[st.id]==='g'?1:0;
  if(val==null){if(revOk(c,v)){bn++;bg+=gr}continue}P.push([+val,gr])}
 if(P.length<40)return null;P.sort((a,b)=>a[0]-b[0]);const N=P.length,cg=[0];P.forEach((p,k)=>cg.push(cg[k]+p[1]));
 const up=c.op[0]==='>',qs=[];for(let q=.04;q<=.96;q+=.04)qs.push(revRound(P[Math.min(N-1,Math.floor(q*N))][0]));qs.push(+c.v);
 const T=[...new Set(qs)].sort((a,b)=>a-b);
 const at=t=>{let lo=0,hi=N;/* primeiro índice com valor ≥ t (ou > t) */const strict=c.op==='>'||c.op==='<=';while(lo<hi){const m=(lo+hi)>>1;if(strict?P[m][0]<=t:P[m][0]<t)lo=m+1;else hi=m}
  const n=up?N-lo:lo,g=up?cg[N]-cg[lo]:cg[lo];return{t,n:n+bn,g:g+bg,acc:n+bn?(g+bg)/(n+bn)*100:null}};
 return T.map(at)}
function revStrat(st,nec,out){const R=revRecs(st);if(!R||nec==null)return;const C=st.condicoes||[],cur={tr:revEval(st,C,R.tr),te:revEval(st,C,R.te)};
 const mo=Math.max(1,(new Date(R.d1)-new Date(R.cut))/(30.4*864e5)),cand=[];
 const tryC=(kind,C2,extra)=>{const tr=revEval(st,C2,R.tr);if(revU(tr,nec)<=revU(cur.tr,nec))return;const te=revEval(st,C2,R.te);
  if(!revPass(te,nec)||revU(te,nec)<=revU(cur.te,nec)+.5)return;
  /* mudança que corta sinais só vale se o acerto subir de verdade no período recente (3+ pontos) */if(te.n<cur.te.n&&te.acc-cur.te.acc<3)return;cand.push(Object.assign({kind,st:st.id,conds:C2,bef:cur.te,aft:te,gain:revU(te,nec)-revU(cur.te,nec),mo},extra))};
 /* 1) tirar um filtro que corta jogos bons */
 C.forEach((c,i)=>{if(c.m==='api_over')return;const C2=C.filter((_,j)=>j!==i);const tr=revEval(st,C2,R.tr);if(tr.n<=cur.tr.n)return;tryC('rm',C2,{ci:i,c})});
 /* 2) ajustar o limite de um filtro (curva acerto × sinais) */
 C.forEach((c,i)=>{if(!REV_OPS.has(c.op)||typeof c.v!=='number'||MKTM.has(c.m))return;const cv=revCurve(st,C,i,R.tr);if(!cv)return;const cu=cv.find(p=>p.t===+c.v);if(!cu)return;
  const minN=Math.max(40,cu.n*.6),best=cv.filter(p=>p.t!==+c.v&&p.n>=minN).sort((a,b)=>revU(b,nec)-revU(a,nec))[0];if(!best)return;
  const C2=C.map((q,j)=>j===i?Object.assign({},q,{v:best.t}):q);tryC('thr',C2,{ci:i,c,nv:best.t,curve:cv,nec})});
 /* 3) acrescentar um filtro novo (xG, forma, casa/fora) */
 {const have=new Set(C.map(c=>c.m)),M=Object.keys(NEWM).filter(m=>!MKTM.has(m)&&m!=='xg_cob_pct'&&m!=='merc_casa'&&!have.has(m));let best=null;
  const K=btConds(C),fz=+st.forca_min||0,base=R.tr.filter(x=>K.every(c=>revOk(c,x._v))&&(!fz||(forca({st,v:x._v})??0)>=fz));
  M.forEach(m=>['>=','<='].forEach(op=>{const C2=C.concat([{m,op,v:0}]),cv=revCurve(st,C2,C2.length-1,base,true);if(!cv)return;
   cv.forEach(p=>{if(p.n<Math.max(40,cur.tr.n*.6)||p.n>=cur.tr.n)return;const u=revU(p,nec);if(u>revU(cur.tr,nec)&&(!best||u>best.u))best={m,op,t:p.t,u}})}));
  if(best)tryC('add',C.concat([{m:best.m,op:best.op,v:best.t}]),{c:{m:best.m,op:best.op,v:best.t}})}
 /* uma proposta por filtro (tirar ou mudar o limite do mesmo filtro): fica a melhor */
 cand.sort((a,b)=>b.gain-a.gain);const used=new Set();cand.filter(p=>{if(p.ci==null)return true;if(used.has(p.ci))return false;used.add(p.ci);return true}).slice(0,1).forEach(p=>{p.more=cand.length>1;out.push(p)});
 return{R,cur,mo}}
/* 1.50: estratégias contra a zebra. '>=' = mandante favorito pelo mercado; '<=' = visitante favorito (mandante é a zebra) */
var REV_FAV={casa:'>=',e_casa:'>=',lay01:'>=',e_lay01:'>=',lay03:'>=',lay10:'<=',e_lay10:'<='};
function revFav(st,nec,out){const op=REV_FAV[st.id];if(!op||(st.condicoes||[]).some(c=>c.m==='merc_casa'))return;const R=revRecs(st);if(!R||nec==null)return;
 const C=st.condicoes||[],T=op==='>='?[45,50,55,60,65]:[30,35,40],def=op==='>='?50:35,ev=(t,S)=>revEval(st,C.concat([{m:'merc_casa',op,v:t}]),S);
 let best=null;T.forEach(t=>{const tr=ev(t,R.tr);if(tr.n<20)return;const u=revU(tr,nec);if(!best||u>best.u+.01||(Math.abs(u-best.u)<=.01&&t===def))best={t,u}});const t=best?best.t:def;
 const bef=revEval(st,C,R.te),aft=ev(t,R.te),pass=R.te.filter(x=>{const v=x._v;return btConds(C).every(c=>revOk(c,v))}),real=pass.filter(x=>x._v.merc_casa!=null).length;
 out.push({kind:'fav',st:st.id,conds:C.concat([{m:'merc_casa',op,v:t}]),c:{m:'merc_casa',op,v:t},bef,aft,nec,gain:1e6,ok:revPass(aft,nec),cut:bef.n-aft.n,real,tot:pass.length})}
function revRun(){if(revBusy)return;revBusy=true;const k=revKey(),run=++REV.run;$('#revB')&&revUI();
 (async()=>{const L=[],info={};try{
  for(const st of strats.filter(s=>s.resultado&&s.ativo)){await new Promise(r=>setTimeout(r,0));if(REV.run!==run)return;const nec=needed(st);const r=revStrat(st,nec,L);if(r)info[st.id]=Object.assign(r,{nec});revFav(st,nec,L)}
  /* estratégias em sombra: ligar se passou, desligar se reprovou; o Lay 0x3 sempre ganha uma decisão */
  strats.filter(s=>s.resultado&&s.ativo&&s.sombra).forEach(st=>{const I=info[st.id];if(!I)return;const te=I.cur.te,nec=I.nec;
   if(revPass(te,nec)&&revU(te,nec)>0)L.push({kind:'on',st:st.id,bef:te,nec,mo:I.mo,gain:revU(te,nec)});
   else if(te.n>=30&&wil(te.g,te.n)[1]<nec)L.push({kind:'off',st:st.id,bef:te,nec,mo:I.mo,gain:0});
   else if(st.id==='lay03')L.push({kind:'keep',st:st.id,bef:te,nec,mo:I.mo,gain:0})});
  /* menos estratégias e mais fortes: mesmas apostas em duas estratégias e as que nunca chegam na amostra */
  const act=strats.filter(s=>s.resultado&&s.ativo&&!s.sombra&&info[s.id]),pass={};
  act.forEach(st=>{const C=btConds(st.condicoes),fz=+st.forca_min||0,st2=fz?st:null,S=new Set();info[st.id].R.S.forEach(x=>{const v=x._v;if(!C.every(c=>revOk(c,v)))return;if(fz&&(forca({st:st2,v})??0)<fz)return;S.add(x.fid||x.d+':'+x.h+':'+x.a)});pass[st.id]=S});
  const done=new Set();
  for(let a=0;a<act.length;a++)for(let b=a+1;b<act.length;b++){const A=act[a],B=act[b];if(mktKey(A)!==mktKey(B)||!pass[A.id].size||!pass[B.id].size)continue;
   let ov=0;pass[A.id].forEach(x=>{if(pass[B.id].has(x))ov++});const sm=Math.min(pass[A.id].size,pass[B.id].size),r=ov/sm;if(r<.6)continue;
   const uA=revU(info[A.id].cur.te,info[A.id].nec),uB=revU(info[B.id].cur.te,info[B.id].nec),weak=uA<uB?A:B,strong=weak===A?B:A;if(done.has(weak.id))continue;done.add(weak.id);
   L.push({kind:'merge',st:weak.id,with:strong.id,ov:Math.round(r*100),bef:info[weak.id].cur.te,oth:info[strong.id].cur.te,nec:info[weak.id].nec,mo:info[weak.id].mo,gain:0})}
  act.forEach(st=>{if(done.has(st.id))return;const I=info[st.id],rate=I.cur.te.n/I.mo;if(rate>=4)return;
   L.push({kind:'few',st:st.id,bef:I.cur.te,nec:I.nec,mo:I.mo,rate,gain:0})});
  {const PR={fav:-1,rm:0,thr:0,add:0,merge:1,few:2,on:3,off:3,keep:4},seen=new Set();L.sort((a,b)=>PR[a.kind]-PR[b.kind]||b.gain-a.gain);const L2=[];L.forEach(p=>{if(seen.has(p.st))return;seen.add(p.st);L2.push(p)});L.length=0;L.push(...L2)}
  if(REV.run!==run)return;REV={k,L,at:Date.now(),run}}catch(e){logErr('revisão',e);REV={k,L:[],at:Date.now(),run,err:String(e&&e.message||e)}}finally{revBusy=false;if($('#revB'))revUI()}})()}
function revKey(){return btKey+'|'+btRecs.length+'|'+cfg.modelo+'|'+cfg.comissao+'|'+JSON.stringify(strats.map(s=>[s.id,s.ativo,s.sombra,s.condicoes,s.forca_min,s.odd_media]))}
function revPKey(p){return p.st+'|'+p.kind+'|'+JSON.stringify(p.conds||p.with||'')}
function revStat(o,nec){if(!o||!o.n)return'<b>—</b><small>sem sinais</small>';return'<b class="'+(nec!=null&&o.acc>=nec?'pos':'neg')+'">'+Math.round(o.acc)+'%</b><small>'+o.n+' sinais</small>'}
function revCurveSvg(p){const cv=p.curve,W=260,H=86,pad=4,mx=Math.max(...cv.map(x=>x.n)),A=cv.filter(x=>x.acc!=null),lo=Math.max(0,Math.min(p.nec,...A.map(x=>x.acc))-4),hi=Math.min(100,Math.max(p.nec,...A.map(x=>x.acc))+4);
 const X=n=>pad+(1-n/mx)*(W-2*pad),Y=a=>H-pad-(a-lo)/(hi-lo||1)*(H-2*pad),pts=A.slice().sort((a,b)=>b.n-a.n);
 const cu=cv.find(x=>x.t===+p.c.v),nw=cv.find(x=>x.t===p.nv);
 return'<svg class="rv-cv" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Acerto × número de sinais para cada valor do limite"><line class="nec" x1="0" x2="'+W+'" y1="'+Y(p.nec).toFixed(1)+'" y2="'+Y(p.nec).toFixed(1)+'"/><polyline points="'+pts.map(x=>X(x.n).toFixed(1)+','+Y(x.acc).toFixed(1)).join(' ')+'"/>'+
  (cu&&cu.acc!=null?'<circle class="cu" cx="'+X(cu.n).toFixed(1)+'" cy="'+Y(cu.acc).toFixed(1)+'" r="4"><title>Hoje: '+fmt(cu.t,p.c.m)+' · '+Math.round(cu.acc)+'% em '+cu.n+'</title></circle>':'')+
  (nw&&nw.acc!=null?'<circle class="nw" cx="'+X(nw.n).toFixed(1)+'" cy="'+Y(nw.acc).toFixed(1)+'" r="4.5"><title>Proposta: '+fmt(nw.t,p.c.m)+' · '+Math.round(nw.acc)+'% em '+nw.n+'</title></circle>':'')+'</svg>'}
function revItem(p,i,dis){const st=strats.find(s=>s.id===p.st);if(!st)return'';const nm=esc(st.nome),L=c=>esc(LBL[c.m]||c.m);let t='',d='',aft=p.aft;
 if(p.kind==='rm'){t='Tirar o filtro “'+L(p.c)+'” <em>'+esc(cutTxt(p.c))+'</em>';d='Ele está barrando jogos que dariam Green: sem ele a estratégia ganha sinais e o acerto segue acima do necessário.'}
 else if(p.kind==='thr'){t=L(p.c)+': '+esc(cutTxt(p.c))+' → <b>'+esc(cutTxt(Object.assign({},p.c,{v:p.nv})))+'</b>';d='Limite escolhido pela curva de acerto × sinais no período antigo e conferido no recente.'}
 else if(p.kind==='add'){t='Acrescentar “'+L(p.c)+'” <em>'+esc(cutTxt(p.c))+'</em>';d='Filtro novo (xG, forma ou casa/fora) que melhora o acerto sem cortar demais os jogos.'}
 else if(p.kind==='fav'){const fv=p.c.op==='>=';t='Acrescentar “Mandante pelo mercado” <em>'+esc(cutTxt(p.c))+'</em>';
  d='Só entra com '+(fv?'o mandante favorito':'o visitante favorito (mandante é a zebra)')+' pela odd 1X2. No período recente tira '+p.cut+' jogo'+(p.cut===1?'':'s')+' em que '+(fv?'o mandante não era o favorito':'o visitante não era o favorito')+'. Odd 1X2 de verdade em '+p.real+' de '+p.tot+' jogos; no resto, conta a chance do modelo.'+(p.ok?'':' <b class="neg">Com a regra, não passa no teste cronológico.</b>')}
 else if(p.kind==='on'){t='Tirar da sombra';d='Passou no teste cronológico com folga: pode voltar a mostrar e avisar.'}
 else if(p.kind==='off'){t='Desligar de vez';d='Mesmo no melhor caso da margem, o acerto fica abaixo do necessário no período recente.'}
 else if(p.kind==='keep'){t='Manter em sombra';d='Ainda sem certeza: não passou no teste, mas também não reprovou com segurança. Continua conferindo sem avisar.'}
 else if(p.kind==='merge'){const o=strats.find(s=>s.id===p.with);t='Juntar com '+esc(o?o.nome:p.with)+': passar esta para sombra';d=p.ov+'% dos sinais desta também saem em '+esc(o?o.nome:p.with)+' (mesmo mercado), que vai melhor no período recente.';aft=p.oth}
 else if(p.kind==='few'){t='Passar para sombra (quase não dá sinal)';d='Cerca de '+String(Math.round(p.rate*10)/10).replace('.',',')+' sinais por mês no backtest: levaria uns '+Math.ceil(50/Math.max(.1,p.rate))+' meses para ter amostra (50 sinais).'}
 const nec=p.nec!=null?p.nec:needed(st),btn=p.kind==='keep'?'':'<button type="button" class="sm pri" data-rva="'+i+'">Aplicar</button>';
 return'<article class="rv'+(dis?' dis':'')+'"><div class="rv-h"><span class="stn" style="--sc:'+scol(st)+'"><i></i>'+nm+(st.sombra?' <small>sombra</small>':'')+'</span><span class="rv-k">'+({fav:'Favorito',rm:'Filtro',thr:'Limite',add:'Filtro novo',on:'Sombra',off:'Desligar',keep:'Sombra',merge:'Juntar',few:'Amostra'})[p.kind]+'</span></div>'+
  '<p class="rv-t">'+t+'</p><p class="rv-d">'+d+(p.more?' <span class="rv-more">Há outras mudanças possíveis: depois de aplicar esta, a próxima aparece aqui já calculada com ela.</span>':'')+'</p><div class="rv-n"><div><small>'+(p.kind==='merge'?'Esta':'Hoje')+' · período recente</small>'+revStat(p.bef,nec)+'</div>'+(aft?'<div><small>'+(p.kind==='merge'?esc((strats.find(s=>s.id===p.with)||{}).nome||'Outra'):'Com a mudança')+'</small>'+revStat(aft,nec)+'</div>':'')+'<div><small>Precisa</small><b>'+Math.round(nec)+'%</b><small>de acerto</small></div>'+(p.kind==='thr'?'<figure class="rv-f">'+revCurveSvg(p)+'<figcaption>Cada ponto é um valor do limite: mais à esquerda, mais sinais; mais alto, mais acerto. Tracejado = acerto necessário. ○ hoje · ● proposta</figcaption></figure>':'')+'</div>'+
  '<div class="rv-b">'+btn+(dis?'<button type="button" class="sm ghost" data-rvu="'+i+'">Voltar para a lista</button>':'<button type="button" class="sm ghost" data-rvi="'+i+'">Ignorar</button>')+'</div></article>'}
function revUI(){const el=$('#revB');if(!el)return;if(!REV)REV={k:'',L:null,at:0,run:0};const op=LS.get('rt_rev_open',true);el.classList.toggle('closed',!op);
 const head='<header class="rv-top"><button type="button" class="rv-tg" data-rvt aria-expanded="'+op+'" title="'+(op?'Recolher':'Expandir')+'"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="rv-hd"><h3>Revisão com dados</h3><p class="sub">Sugestões tiradas do backtest: a mudança é escolhida no período mais antigo e só aparece aqui se também melhorar no mais recente. Nada muda sem você aplicar.</p></div>';
 if(!btRecs||!btRecs.length){el.innerHTML=head+'</header><div class="rv-body"><p class="dim">Baixe o histórico na aba Backtest para a revisão rodar.</p></div>';return}
 const k=revKey();if(REV.k!==k&&!revBusy)setTimeout(revRun,0);
 if(!REV.L||REV.k!==k){el.innerHTML=head+'<span class="rv-c">revisando…</span></header><div class="rv-body"><p class="dim rv-wait">Revisando as estratégias no backtest…</p></div>';return}
 const D=new Set(LS.get('rt_revdis',[])),L=REV.L.map((p,i)=>({p,i,dis:D.has(revPKey(p))})),vis=L.filter(x=>!x.dis),hid=L.filter(x=>x.dis);
 el.innerHTML=head+'<span class="rv-c">'+(vis.length?vis.length+(vis.length===1?' sugestão':' sugestões'):'Nenhuma sugestão')+'</span></header><div class="rv-body">'+
  (REV.err?'<p class="neg">Não consegui revisar: '+esc(REV.err)+'</p>':'')+(vis.length?'<div class="rv-g">'+vis.map(x=>revItem(x.p,x.i,false)).join('')+'</div>':'<p class="dim">Nenhuma mudança passou no teste cronológico. As estratégias estão no melhor ponto que os dados conseguem mostrar.</p>')+
  (hid.length?'<details class="rv-z"'+(revShowDis?' open':'')+'><summary>Ignoradas <em>'+hid.length+'</em></summary><div class="rv-g">'+hid.map(x=>revItem(x.p,x.i,true)).join('')+'</div></details>':'')+'</div>'}
function revApply(i){const p=REV.L&&REV.L[i];if(!p)return;const st=strats.find(s=>s.id===p.st);if(!st)return;const old=JSON.stringify(strats);
 if(p.conds)st.condicoes=JSON.parse(JSON.stringify(p.conds));else if(p.kind==='on')st.sombra=false;else if(p.kind==='off')st.ativo=false;else if(p.kind==='merge'||p.kind==='few')st.sombra=true;else return;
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
