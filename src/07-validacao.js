/* ===== 1.33 · validação congelada, modelo × mercado, holdout, qualidade dos alertas e confiabilidade ===== */
/* --- regras congeladas: cada mudança nas regras de uma estratégia abre uma versão nova e o teste recomeça do zero --- */
const ruleOf=st=>JSON.stringify({c:st.condicoes||[],r:st.resultado||null,o:+st.odd_media||null,f:+st.forca_min||0,d:st.dep||null,j:st.janela||null,cp:st.copas??null,p:st.prob||null});
function hashS(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)}
const stHash=st=>hashS(ruleOf(st));
let frzT=null;const frzLater=()=>{clearTimeout(frzT);frzT=setTimeout(()=>frzSync(false),800)};
function frzSync(quiet){try{const F=LS.get('rt_frz',{}),ch=[];let dirty=false;
 strats.filter(s=>s.resultado).forEach(st=>{const h=stHash(st),o=F[st.id];
  if(!o){F[st.id]={h,v:1,t:day(),hist:[]};dirty=true;return}
  if(o.h!==h){o.hist=(o.hist||[]).concat([{v:o.v,h:o.h,t:o.t,ate:day()}]).slice(-20);o.h=h;o.v++;o.t=day();dirty=true;if(st.ativo)ch.push(st.nome+' (regras rev. '+o.v+')')}});
 if(dirty)LS.set('rt_frz',F);if(ch.length&&!quiet)toast('Regras mudaram: o teste de validação recomeçou para '+ch.join(', '));return F}catch(e){logErr('regras congeladas',e);return{}}}
/* entradas que contam no teste da versão atual */
function fwdEntries(st,F){F=F||LS.get('rt_frz',{})[st.id];if(!F)return[];const H=hist(),out=[];
 for(const k in H){const e=H[k];if(e.s!==st.id||!e.r||e.r==='v')continue;if(e.hv?(e.hv!==F.h&&!(F.hs||[]).includes(e.hv)):e.d<F.t)continue;if(!contaNaValidacao(e,st))continue;/* 1.62: oportunidades secundárias (perderam o jogo para outra estratégia) também medem a estratégia, mesmo as de jogos fora do limite do dia */out.push([k,e])}return out}
const mci=a=>{const n=a.length;if(!n)return null;const m=a.reduce((x,y)=>x+y,0)/n;if(n<2)return{m,lo:null,hi:null,n};const sd=Math.sqrt(a.reduce((x,y)=>x+(y-m)*(y-m),0)/(n-1)),h=1.96*sd/Math.sqrt(n);return{m,lo:m-h,hi:m+h,n}};
/* resultado por entrada em unidades (back: 1 = valor apostado; lay: 1 = responsabilidade) e CLV do sinal */
function fwdStats(st){const F=LS.get('rt_frz',{})[st.id];if(!F)return null;const E=fwdEntries(st,F),B=bets(),C=bkCfg(),lay=isLay(st),d0=lay?+C.lay||5:+C.stake||2,U=[],CL=[],NR=[];let g=0,yr=0,nY=0;
 E.forEach(([k,e])=>{if(e.r==='g')g++;const b=B.find(x=>x.k===k&&betDone(x)&&x.res!=='v');if(b&&+b.st>0){U.push(betPL(b)/+b.st);nY++;yr+=betPL(b)}else{const q=sigPL(k,e,B);if(q&&q.src==='odd do mercado antes do jogo')U.push(q.pl/d0)}
  let c=b?clvBet(b):null;if(c==null){const co=closeOdd(fidOfK(k),st),o=e.oe>1?+e.oe:null;if(co&&o)c=(lay?co/o-1:o/co-1)*100}if(c!=null)CL.push(c);
  const od=b&&+b.oi>1?+b.oi:e.oe>1?+e.oe:null,q=od?neededAt(st,od):null;if(q!=null)NR.push(q)});
 /* 1.55: com 10+ odds reais de entrada, o acerto necessário passa a ser o das suas odds (não o da odd padrão da estratégia) */
 const n=E.length,nec0=needed(st),nec=NR.length>=10?NR.reduce((a,b)=>a+b,0)/NR.length:nec0,bt=fwdBt(st);return{F,n,g,acc:n?g/n*100:null,w:wil(g,n),nec,necReal:NR.length>=10,u:mci(U),clv:mci(CL),nY,yr,bt}}
/* acerto da estratégia no período recente do backtest (o que ela "prometia"); null sem backtest */
var _fwB={};function fwdBt(st){try{if(typeof revRecs!=='function'||!btRecs||!btRecs.length)return null;const key=(typeof btKey!=='undefined'?btKey:'')+'|'+btRecs.length+'|'+JSON.stringify([st.condicoes,st.forca_min,st.resultado]);const c=_fwB[st.id];if(c&&c.k===key)return c.v;
 let v=null;const R=revRecs(st);if(R){const o=revEval(st,st.condicoes||[],R.te);if(o.n>=30)v=o.acc}_fwB[st.id]={k:key,v};return v}catch(e){_ce(e);return null}}
const FWDN=()=>Math.max(30,+cfg.fwdN||150);
function fwdVerdict(S){const N=FWDN();if(!S||!S.n)return['Sem entradas ainda','',0];
 if(S.n>=60&&((S.u&&S.u.hi!=null&&S.u.hi<0)||(S.nec!=null&&S.w&&S.w[1]<S.nec)))return['Reprovada','bad',3];
 const ok=S.n>=N&&S.u&&S.u.lo>0&&S.clv&&S.clv.n>=30&&S.clv.lo>0&&S.nec!=null&&S.w[0]>=S.nec;if(ok)return['Aprovada','ok',2];
 /* 1.55: acerto real claramente abaixo do que o backtest prometia (mesmo no melhor caso da faixa) */
 if(S.n>=60&&S.bt!=null&&S.w&&S.w[1]<S.bt)return['Abaixo do backtest','wa',1];
 return['Em teste · '+S.n+' de '+N,S.n>=N?'wa':'',1]}
function fwdUI(){const el=$('#fwdBox');if(!el)return;if(Date.now()-closeAt>120e3)closeLoad().then(()=>{if(location.hash==='#desempenho'||location.hash==='#analises')fwdUI()});
 const F=frzSync(true),act=strats.filter(s=>s.ativo&&!s.sombra&&s.resultado),nSh=strats.filter(s=>s.ativo&&s.sombra&&s.resultado).length,N=FWDN();if(!act.length){el.innerHTML='<p class="dim" style="margin:0">Nenhuma estratégia ativa.</p>';return}
 const f2=x=>x==null?'—':pctBR(x*100,1),ci=o=>o&&o.lo!=null?'<small class="ci">'+pctBR(o.lo*100,0)+' a '+pctBR(o.hi*100,0)+'</small>':'',ciC=o=>o&&o.lo!=null?'<small class="ci">'+pctBR(o.lo,1)+' a '+pctBR(o.hi,1)+'</small>':'';
 const rows=act.map(st=>{const S=fwdStats(st),[sit,cls]=fwdVerdict(S),o=F[st.id]||{},pg=Math.min(100,(S?S.n:0)/N*100);
  return '<tr><td><span class="nm"><i class="sw" style="background:'+scol(st)+'"></i>'+esc(st.nome)+(st.sombra?' <span class="tag">sombra</span>':'')+'</span><small class="dim fwv">regras rev. '+(o.v||1)+(o.mv?'.'+o.mv:'')+' · desde '+String(o.t||day()).split('-').reverse().join('/')+'</small></td>'+
   '<td class="num"><span class="fwp" title="'+(S?S.n:0)+' de '+N+' entradas"><i style="width:'+pg+'%"></i></span>'+(S?S.n:0)+'</td>'+
   '<td class="num">'+pc0(S&&S.acc)+(S&&S.n>=5?'<small class="ci">'+Math.round(S.w[0])+'–'+Math.round(S.w[1])+'%</small>':'')+'</td><td class="num" title="Acerto da estratégia no período recente do backtest: o que ela prometia">'+pc0(S&&S.bt)+'</td><td class="num"'+(S&&S.necReal?' title="Calculado com as odds em que você entrou"':'')+'>'+pc0(S&&S.nec)+(S&&S.necReal?'<small class="ci">nas suas odds</small>':'')+'</td>'+
   '<td class="num '+(S&&S.u?sgc(S.u.m):'')+'" title="Resultado médio por entrada: no back, em % do valor apostado; no lay, em % da responsabilidade. Usa a sua entrada quando existe, senão a odd do mercado antes do jogo.">'+(S&&S.u?f2(S.u.m)+ci(S.u):'—')+'</td>'+
   '<td class="num '+(S&&S.clv?sgc(S.clv.m):'')+'" title="Odd do sinal (ou a sua) comparada com a de fechamento">'+(S&&S.clv?pctBR(S.clv.m,1)+ciC(S.clv)+'<small class="dim"> '+S.clv.n+'</small>':'—')+'</td>'+
   '<td><span class="sit '+cls+'">'+esc(sit)+'</span></td></tr>'}).join('');
 el.innerHTML='<table class="pt fwt"><thead><tr><th>Estratégia</th><th class="num">Entradas</th><th class="num">Acerto</th><th class="num">Backtest</th><th class="num">Necessário</th><th class="num">Por entrada</th><th class="num">CLV</th><th>Situação</th></tr></thead><tbody>'+rows+'</tbody></table>'+
  '<p class="note" style="margin:10px 0 0">'+(nSh?'As '+nSh+' estratégias em sombra também são contadas (sem aviso), e aparecem aqui se você tirar da sombra. ':'')+'Conta só os sinais da versão atual das regras: mudar um filtro, a odd mínima, a força mínima ou a saída abre uma versão nova e o teste recomeça. <b>Aprovada</b> = '+N+'+ entradas, resultado por entrada e CLV com a faixa de 95% toda acima de zero, e acerto acima do necessário com margem. <b>Reprovada</b> = 60+ entradas com a faixa toda abaixo de zero ou o acerto abaixo do necessário com margem. <b>Abaixo do backtest</b> = 60+ entradas e o acerto real, mesmo no topo da faixa, abaixo do que o backtest prometia. Com 10+ odds reais de entrada, o necessário é calculado com as suas odds. Quando uma estratégia muda de situação, o app avisa (e no Telegram, se ligado). Embaixo de cada número, a faixa de 95%.</p>'+critHtml()}
/* critérios da versão final (os que não são por estratégia) */
function critHtml(){const M=(c=>c&&Date.now()-c.t<10*60e3&&c.hn===Object.keys(hist()).length?c:mktCalNow())(LS.get('rt_mcal',null)),Q=alqStats(30),D=downStats(30),hb=!!cfg.hbUrl&&DESK,row=(ok,t,d)=>'<li class="'+(ok===true?'on':ok===false?'off':'')+'"><b>'+t+'</b><span>'+d+'</span></li>';
 const mOk=M&&M.back&&M.back.n>=100?M.back.llB<=M.back.llK+1e-9:null;
 const aOk=Q.pre.n>=30?Q.pre.okC/Q.pre.nC>=.9:null,lOk=Q.lv.n>=15?Q.lv.ok2/Q.lv.n2>=.7:null;
 return '<h3 class="crit-h">Critérios da versão final</h3><ul class="crit">'+
  row(mOk,'Modelo não pior que o mercado',M&&M.back&&M.back.n?'Erro do modelo combinado '+M.back.llB.toFixed(3).replace('.',',')+' × mercado '+M.back.llK.toFixed(3).replace('.',',')+' ('+M.back.n+' sinais de back com odd). Peso do modelo: '+Math.round(M.back.w*100)+'%.':'Precisa de 100 sinais com odd de fechamento ou do mercado (Análises › Modelo × mercado).')+
  row(aOk,'Odd mínima disponível em 90% dos sinais',Q.pre.nC?Math.round(Q.pre.okC/Q.pre.nC*100)+'% no fechamento ('+Q.pre.nC+' sinais com odd de fechamento, últimos 30 dias).':'Precisa de odds de fechamento.')+
  row(lOk,'Aviso ao vivo ainda valendo na atualização seguinte',Q.lv.n2?Math.round(Q.lv.ok2/Q.lv.n2*100)+'% de '+Q.lv.n2+' avisos de odd boa.':'Ainda sem avisos de odd boa conferidos.')+
  row(hb&&D.miss===0?true:D.miss>0&&!hb?false:null,'Nenhuma queda sem aviso',(hb?'Aviso de queda ligado (Ajustes › Confiabilidade). ':'Ligue o aviso de queda em Ajustes › Confiabilidade. ')+(D.n?D.n+' parada(s) em 30 dias, '+fmtDur(D.ms)+' no total, '+D.games+' jogo(s) com sinal no período parado.':'Nenhuma parada registrada em 30 dias.'))+'</ul>'}
const fmtDur=ms=>{const m=Math.round(ms/60000);return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min'};

/* --- modelo × mercado: o mercado de fechamento é o melhor previsor que existe; o app mede e mistura --- */
const W0=.35,N0=150;
const ovOf=st=>{const k=mktKey(st)||'';return /^cs/.test(k)?1.18:/^ht/.test(k)?1.06:1.05};
const lgt=p=>Math.log(p/(1-p)),sgm=x=>1/(1+Math.exp(-x)),clp=p=>Math.min(.995,Math.max(.005,p));
function fairModel(s){const st=s.st,v=s.v||{},pm=st.prob||(st.condicoes||[]).find(c=>/^p_placar/.test(c.m))?.m;if(!(pm&&v[pm]>0))return null;const p=Math.min(99,v[pm]*calibK(st));return 100/p}
const pModel=(st,v)=>{const f=fairModel({st,v});return f?1/f:null};
/* o evento previsto aconteceu? (back: o próprio Green; lay: o placar saiu) */
function evY(st,e){const r=st.resultado||{};if(r.tipo==='lay_placar'){const q=String(e.placar||'').split('x').map(Number);if(q.length<2||isNaN(q[0])||isNaN(q[1]))return null;return q[0]===r.placar[0]&&q[1]===r.placar[1]?1:0}return e.r==='g'?1:e.r==='r'?0:null}
let _mw={t:0,c:null};const mixCal=()=>{if(Date.now()-_mw.t>30e3)_mw={t:Date.now(),c:LS.get('rt_mcal',null)};return _mw.c};
const mixW=g=>{const c=mixCal();return c&&c[g]&&c[g].w!=null?c[g].w:W0};
function pMix(st,pm,odd){if(pm==null)return null;if(cfg.mixOn===false||!(odd>1))return pm;const w=mixW(isLay(st)?'lay':'back');return clp(sgm(w*lgt(clp(pm))+(1-w)*lgt(clp(1/(odd*ovOf(st))))))}
/* 1.81: com a exchange, a parte do mercado é a probabilidade dela (média de back e lay, sem a margem da casa) */
function pMixP(st,pm,pk){if(pm==null)return null;if(cfg.mixOn===false||!(pk>0&&pk<1))return pm;const w=mixW(isLay(st)?'lay':'back');return clp(sgm(w*lgt(clp(pm))+(1-w)*lgt(clp(pk))))}
function mktCalNow(){try{const H=hist(),G={back:[],lay:[]};
 for(const k in H){const e=H[k];if(!e.r||e.r==='v')continue;const st=strats.find(s=>s.id===e.s);if(!st)continue;const pm=e.pj!=null?e.pj/100:pModel(st,e.v);if(pm==null)continue;
  const c=closeOdd(fidOfK(k),st),o=c||(e.oe>1?+e.oe:null);if(!o)continue;const y=evY(st,e);if(y==null)continue;G[isLay(st)?'lay':'back'].push([clp(pm),clp(1/(o*ovOf(st))),y,c?1:0])}
 const out={t:Date.now(),hn:Object.keys(H).length};
 for(const g in G){const A=G[g],n=A.length;if(!n){out[g]={n:0,w:W0};continue}
  const pw=w=>A.map(([m,k])=>clp(sgm(w*lgt(m)+(1-w)*lgt(k)))),ll=w=>pw(w).reduce((s,p,i)=>s-(A[i][2]?Math.log(p):Math.log(1-p)),0)/n,br=w=>pw(w).reduce((s,p,i)=>s+(p-A[i][2])**2,0)/n;
  let bw=0,bl=1e9;for(let i=0;i<=20;i++){const w=i/20,l=ll(w);if(l<bl-1e-12){bl=l;bw=w}}
  const w=(n*bw+N0*W0)/(n+N0),bins=[];
  for(let i=0;i<5;i++){const q=A.filter(([m])=>m>=i/5&&m<(i+1)/5||i===4&&m>=1);if(q.length)bins.push([i,q.length,q.reduce((s,x)=>s+x[0],0)/q.length,q.reduce((s,x)=>s+x[1],0)/q.length,q.reduce((s,x)=>s+x[2],0)/q.length])}
  out[g]={n,nc:A.filter(x=>x[3]).length,wHat:bw,w,llM:ll(1),llK:ll(0),llB:ll(w),brM:br(1),brK:br(0),brB:br(w),bins}}
 LS.set('rt_mcal',out);_mw={t:0,c:null};return out}catch(e){logErr('modelo × mercado',e);return null}}
function mcUI(){const el=$('#mcB');if(!el)return;const go=()=>{const M=mktCalNow();if(!M)return;const G=[['back','Backs'],['lay','Lays (evento = o placar sair)']].filter(([g])=>M[g]&&M[g].n);
  if(!G.length){el.innerHTML='<p class="dim" style="margin:0">Ainda sem sinais conferidos com odd do mercado. A comparação começa assim que os sinais com odd de fechamento (ou a odd de antes do jogo) forem conferidos.</p>';return}
  const f=x=>x.toFixed(3).replace('.',','),bi=['0–20%','20–40%','40–60%','60–80%','80–100%'];
  el.innerHTML=G.map(([g,t])=>{const o=M[g],best=Math.min(o.llM,o.llK,o.llB);return '<h4 class="mc-h">'+t+' · '+o.n+' sinais <small class="dim">('+o.nc+' com odd de fechamento; o resto com a odd de antes do jogo)</small></h4>'+
   '<table class="pt"><thead><tr><th>Previsão</th><th class="num" title="Log-loss: quanto menor, melhor">Erro (log)</th><th class="num">Erro (Brier)</th></tr></thead><tbody>'+
   [['Só o modelo',o.llM,o.brM],['Só o mercado (sem a margem)',o.llK,o.brK],['Combinado · '+Math.round(o.w*100)+'% modelo',o.llB,o.brB]].map(([n,l,b])=>'<tr><td>'+n+'</td><td class="num'+(l===best?' pos':'')+'">'+f(l)+'</td><td class="num">'+f(b)+'</td></tr>').join('')+'</tbody></table>'+
   '<table class="pt" style="margin-top:8px"><thead><tr><th>Faixa do modelo</th><th class="num">Sinais</th><th class="num">Modelo dizia</th><th class="num">Mercado dizia</th><th class="num">Aconteceu</th></tr></thead><tbody>'+o.bins.map(b=>'<tr><td>'+bi[b[0]]+'</td><td class="num">'+b[1]+'</td><td class="num">'+Math.round(b[2]*100)+'%</td><td class="num">'+Math.round(b[3]*100)+'%</td><td class="num">'+Math.round(b[4]*100)+'%</td></tr>').join('')+'</tbody></table>'}).join('')+
   '<p class="note" style="margin:10px 0 0">A odd do mercado vem sem a margem da casa (estimada: 5% nos mercados de gols e resultado, 6% no 1º tempo, 18% no placar exato). O peso do modelo na mistura é o que errou menos nos seus sinais, puxado para 35% enquanto há poucos sinais (com 150 sinais, metade do peso vem dos dados). '+(cfg.mixOn===false?'<b>A mistura está desligada em Ajustes › Modelo</b>: a justa usa só o modelo.':'A justa do card, o “tem valor” e a stake pelo Kelly usam a previsão combinada; se o modelo não acrescenta nada, a justa fica igual ao mercado e não aparece valor.')+'</p>'};
 if(Date.now()-closeAt>120e3)closeLoad().then(go);else go()}

/* --- holdout: 1 em cada 5 jogos do histórico nunca entra no simulador de filtros --- */
const btHold=x=>{const id=+(x.fid||x.fo?.fixture?.id||0);return id>0&&(Math.imul(id,2654435761)>>>0)%5===0};
const btHoldOn=()=>cfg.btHold!==false;
function btHoldHtml(BR){const F0=LS.get('rt_bt_frz',null)||(()=>{const o={t:day()};LS.set('rt_bt_frz',o);return o})(),ss=strats.filter(s=>s.ativo&&!s.sombra&&s.resultado);if(!ss.length)return'';
 const cell=(P,nec)=>{const n=P.length,g=P.filter(x=>x.r==='g').length,w=wil(g,n);return '<td class="num">'+(n?Math.round(g/n*100)+'% <small class="dim">'+n+'</small>'+(n>=10?'<small class="ci">'+Math.round(w[0])+'–'+Math.round(w[1])+'%</small>':''):'—')+'</td>'},
  sit=(P,nec)=>{const n=P.length,g=P.filter(x=>x.r==='g').length,w=wil(g,n);if(n<30||nec==null)return'<span class="sit">Amostra pequena</span>';return w[1]<nec?'<span class="sit bad">Não se confirma</span>':w[0]>=nec?'<span class="sit ok">Confirma</span>':'<span class="sit wa">Inconclusivo</span>'};
 const R=ss.map(st=>{const P=btPass(st,BR),nec=needed(st),A=P.filter(x=>!btHold(x.x)),Hd=P.filter(x=>btHold(x.x)),Nw=P.filter(x=>x.d>F0.t);return{st,nec,A,Hd,Nw}});
 return '<h2>Validação fora da amostra</h2><p class="note lead">Para não se enganar ajustando filtros até o passado ficar bonito: 1 em cada 5 jogos baixados fica de fora do simulador de filtros (Estratégias). Se a estratégia só funciona nos jogos usados para ajustar, ela não se confirma nos separados. Jogos depois de '+F0.t.split('-').reverse().join('/')+' (temporadas baixadas depois disso) nunca foram vistos por ninguém.</p>'+
  '<div class="panel scroll"><table class="pt"><thead><tr><th>Estratégia</th><th class="num">Jogos de ajuste (80%)</th><th class="num">Separados (20%)</th><th class="num">Novos desde '+F0.t.split('-').reverse().join('/')+'</th><th class="num">Necessário</th><th>Nos separados</th></tr></thead><tbody>'+
  R.map(r=>'<tr><td>'+esc(r.st.nome)+'</td>'+cell(r.A)+cell(r.Hd)+cell(r.Nw)+'<td class="num">'+pc0(r.nec)+'</td><td>'+sit(r.Hd,r.nec)+'</td></tr>').join('')+'</tbody></table></div>'+
  '<p class="note">As 6 estratégias atuais foram escolhidas olhando todos os jogos baixados até a versão 1.31, então os separados só ficam limpos para os ajustes feitos daqui em diante. A prova de verdade continua sendo a coluna “Novos” e o teste congelado no Desempenho.</p>'+corrBtHtml(BR,ss)}
/* --- correlação: estratégias que ganham e perdem nos mesmos dias não diversificam --- */
function corrMat(ids,ser){const D=[...new Set(ids.flatMap(id=>Object.keys(ser[id]||{})))];if(D.length<10)return null;const v=id=>D.map(d=>(ser[id]||{})[d]||0);
 const M={};ids.forEach(a=>{const A=v(a),ma=A.reduce((x,y)=>x+y,0)/A.length;M[a]={};ids.forEach(b=>{const Bv=v(b),mb=Bv.reduce((x,y)=>x+y,0)/Bv.length;let c=0,sa=0,sb=0;for(let i=0;i<A.length;i++){c+=(A[i]-ma)*(Bv[i]-mb);sa+=(A[i]-ma)**2;sb+=(Bv[i]-mb)**2}M[a][b]=sa&&sb?c/Math.sqrt(sa*sb):null})});return{M,n:D.length}}
function corrTable(ids,C,nm){return '<table class="pt mxt crt"><thead><tr><th></th>'+ids.map(id=>'<th class="num">'+esc(nm(id))+'</th>').join('')+'</tr></thead><tbody>'+ids.map(a=>'<tr><td>'+esc(nm(a))+'</td>'+ids.map(b=>{const x=C.M[a][b];if(a===b)return'<td class="num dim">—</td>';return '<td class="num'+(x!=null&&x>=.3?' neg':x!=null&&x<=.05?' pos':'')+'">'+(x==null?'—':x.toFixed(2).replace('.',','))+'</td>'}).join('')+'</tr>').join('')+'</tbody></table>'}
function corrBtHtml(BR,ss){const ser={};ss.forEach(st=>{const s=ser[st.id]={};btPass(st,BR).forEach(x=>{const u=btUnit(st,x.r,x.pl);if(u!=null)s[x.d]=(s[x.d]||0)+u})});const ids=ss.map(s=>s.id).filter(id=>Object.keys(ser[id]||{}).length>=10),C=ids.length>=2?corrMat(ids,ser):null;if(!C)return'';
 return '<h2>Correlação entre as estratégias</h2><p class="note lead">Resultado de cada dia de uma estratégia contra o de outra, nos '+C.n.toLocaleString('pt-BR')+' dias do histórico. Perto de 0 = independentes (diversificam). 0,3 ou mais (vermelho) = ganham e perdem juntas: conte as duas como uma só no risco.</p><div class="panel scroll">'+corrTable(ids,C,id=>(strats.find(s=>s.id===id)||{}).nome||id)+'</div>'}
function corrUI(){const el=$('#crB');if(!el)return;const H=hist(),B=bets(),ser={};
 for(const k in H){const e=H[k];if(!e.r||e.r==='v'||e.sh||!inPer(e.d))continue;const q=sigPL(k,e,B);if(!q)continue;const s=ser[e.s]=ser[e.s]||{};s[e.d]=(s[e.d]||0)+q.pl}
 const ids=Object.keys(ser).filter(id=>Object.keys(ser[id]).length>=5),C=ids.length>=2?corrMat(ids,ser):null;
 if(!C){el.innerHTML='<p class="dim" style="margin:0">Precisa de duas estratégias com resultados em 10+ dias no período. Com o histórico baixado, a aba Backtest mostra a mesma tabela com muito mais dias.</p>';return}
 el.innerHTML=corrTable(ids,C,id=>(strats.find(s=>s.id===id)||{}).nome||id)+'<p class="note" style="margin:10px 0 0">'+C.n+' dias com sinal no período. Vermelho = 0,3 ou mais: as duas tendem a ganhar e perder nos mesmos dias. O limite por cenário (Minha banca › Gestão de risco) existe por isso.</p>'}

/* --- qualidade dos alertas: a odd mínima existia quando o aviso chegou? você seguiu? quanto custaram os que pulou? --- */
function alqLog(k,o,lo,mn,lay){try{const Q=LS.get('rt_alq',{}),now=Date.now(),fid=fidOfK(k),age=LVO[fid]?Math.round((now-LVO[fid].t)/1000):null;
 (Q[k]=Q[k]||{d:day(),a:[]}).a.push([now,+lo,age,null,mn||null,lay?1:0]);Q[k].a=Q[k].a.slice(-6);
 const lim=ymd(new Date(now-90*864e5));for(const x in Q)if(Q[x].d<lim)delete Q[x];LS.set('rt_alq',Q)}catch(e){logErr('qualidade dos alertas',e)}}
/* na atualização seguinte do ao vivo: a odd do aviso ainda estava lá? */
function alqCheck(){try{const Q=LS.get('rt_alq',{}),now=Date.now();let ch=false;
 for(const k in Q){const fid=fidOfK(k),o=LVO[fid];Q[k].a.forEach(a=>{if(a[3]!=null||now-a[0]<20e3)return;const lv=LV[fid];
  if(lv&&(FIN.includes(lv.st)||VOID.includes(lv.st))||now-a[0]>20*60e3){a[3]=0;ch=true;return}
  if(!o||o.t<=a[0])return;const s=(sigs||[]).find(x=>x.k===k);const cur=s?lvOdd(s):null,lay=!!a[5],mn=a[4];
  a[3]=cur&&(lay?cur<=a[1]*1.03&&(!mn||cur<=mn):cur>=a[1]*.97&&(!mn||cur>=mn))?1:0;ch=true})}
 if(ch)LS.set('rt_alq',Q)}catch(e){logErr('qualidade dos alertas',e)}}
function alqStats(days,sid){const lim=ymd(new Date(Date.now()-(days-1)*864e5)),H=hist(),B=bets(),Q=LS.get('rt_alq',{}),r={pre:{n:0,okA:0,nA:0,okC:0,nC:0,seg:0,miss:0,missPl:0,missOk:0,missOkPl:0},lv:{n:0,n2:0,ok2:0,age:[],tta:[]}};
 for(const k in H){const e=H[k];if(e.sh||!e.r||e.r==='v'||e.d<lim)continue;if(sid&&e.s!==sid)continue;const st=strats.find(s=>s.id===e.s);if(!st)continue;const lay=isLay(st),mn=+st.odd_media>1?+st.odd_media:null,P=r.pre;P.n++;
  const meets=o=>mn?(lay?o<=mn*1.001:o>=mn*.999):true;if(e.oe>1){P.nA++;if(meets(+e.oe))P.okA++}const c=closeOdd(fidOfK(k),st);let okc=null;if(c){P.nC++;okc=meets(c);if(okc)P.okC++}
  const fol=B.some(b=>b.k===k)||lvEntered(k)==='e';if(fol)P.seg++;else{const q=sigPL(k,e,B);P.miss++;if(q){P.missPl+=q.pl;if(okc!==false){P.missOk++;P.missOkPl+=q.pl}}}}
 for(const k in Q){if(Q[k].d<lim)continue;if(sid&&String(k).split(':')[1]!==sid)continue;Q[k].a.forEach(a=>{r.lv.n++;if(a[2]!=null)r.lv.age.push(a[2]);if(a[3]!=null){r.lv.n2++;if(a[3])r.lv.ok2++}});
  const b=B.find(x=>x.k===k);if(b&&b.t&&Q[k].a[0]&&b.t>=Q[k].a[0][0])r.lv.tta.push((b.t-Q[k].a[0][0])/1000)}
 return r}
function alqUI(){const el=$('#alqBox');if(!el)return;if(Date.now()-closeAt>120e3)closeLoad().then(()=>{if(location.hash==='#desempenho'||location.hash==='#analises')alqUI()});
 const days=perF()==='all'?3650:perF()==='mes'?31:+perF(),ids=strats.filter(s=>s.ativo&&!s.sombra&&s.resultado).map(s=>s.id).filter(id=>!stF.length||stF.includes(id));
 const R=ids.map(id=>[id,alqStats(days,id)]).filter(([,x])=>x.pre.n||x.lv.n);if(!R.length){el.innerHTML='<p class="dim" style="margin:0">Sem sinais conferidos no período.</p>';return}
 const pc=(a,b)=>b?Math.round(a/b*100)+'%':'—',md=a=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y);return s[s.length>>1]},sec=x=>x==null?'—':x<90?Math.round(x)+' s':Math.round(x/60)+' min',f=x=>pctBR(x,2);
 el.innerHTML='<table class="pt"><thead><tr><th>Estratégia</th><th class="num">Sinais</th><th class="num" title="Sinais em que a odd do mercado antes do jogo já respeitava a odd mínima (ou a máxima do lay)">Odd ok no sinal</th><th class="num" title="Sinais em que a odd de fechamento (perto do apito) respeitava a odd mínima">Odd ok no apito</th><th class="num">Seguidos</th><th class="num" title="Resultado (em % da banca) dos sinais que você não seguiu; entre parênteses, só os que estavam dentro da odd mínima">Pulados deram</th><th class="num" title="Avisos de odd boa ao vivo">Avisos ao vivo</th><th class="num" title="O aviso ainda valia na atualização seguinte do ao vivo">Ainda valiam</th><th class="num" title="Idade da odd quando o aviso saiu (mediana)">Idade do dado</th><th class="num" title="Tempo entre o aviso e a entrada anotada (mediana)">Até entrar</th></tr></thead><tbody>'+
  R.map(([id,x])=>{const P=x.pre,L=x.lv;return '<tr><td>'+esc((strats.find(s=>s.id===id)||{}).nome||id)+'</td><td class="num">'+P.n+'</td><td class="num">'+pc(P.okA,P.nA)+'</td><td class="num'+(P.nC>=10&&P.okC/P.nC<.9?' neg':'')+'">'+pc(P.okC,P.nC)+'</td><td class="num">'+pc(P.seg,P.n)+'</td>'+
   '<td class="num '+(P.missPl>0?'neg':P.missPl<0?'pos':'')+'">'+(P.miss?f(P.missPl)+' <small class="dim">('+f(P.missOkPl)+')</small>':'—')+'</td><td class="num">'+(L.n||'—')+'</td><td class="num'+(L.n2>=5&&L.ok2/L.n2<.7?' neg':'')+'">'+pc(L.ok2,L.n2)+'</td><td class="num">'+sec(md(L.age))+'</td><td class="num">'+sec(md(L.tta))+'</td></tr>'}).join('')+'</tbody></table>'+
  '<p class="note" style="margin:10px 0 0"><b>Odd ok no apito</b> abaixo de 90% = a odd mínima está alta demais para o que o mercado paga nesses jogos: o sinal chega, mas não dá para entrar. <b>Pulados deram</b> positivo = você deixou de ganhar com os sinais que não seguiu (vermelho); negativo = pular foi bom. <b>Ainda valiam</b> baixo = o aviso ao vivo chega atrasado para a velocidade do mercado; aí o ao vivo serve para informar, não para entrar.</p>'}

/* --- ao vivo calibrado: o modelo ao vivo só passa a ajustar a justa depois de conferido em 60+ jogos gravados --- */
const LVN=60;
function lvCalNow(){try{const L=LS.get('rt_lvlog',{}),H=hist(),C=LS.get('rt_lvcal',null)||{done:{},g:{},ng:0,bins:[]},by={},today=day();
 for(const k in H){const e=H[k];if(!e.r||e.r==='v')continue;(by[fidOfK(k)]=by[fidOfK(k)]||[]).push([k,e])}let ch=false;
 for(const fid in L){if(C.done[fid])continue;const log=L[fid],ks=by[fid];if(!ks||!log||log.d>=today||!log.s||log.s.length<3)continue;
  let used=false;ks.forEach(([k,e])=>{const st=strats.find(s=>s.id===e.s);if(!st||!e.v)return;const y=evY(st,e);if(y==null)return;const g=isLay(st)?'lay':'back',G=C.g[g]=C.g[g]||{n:0,sp:0,sy:0,b1:0,b0:0,bins:[0,0,0,0,0,0,0,0,0,0].map(()=>[0,0,0])},p0=pPre(st,e.v);let lastEl=-99;
   log.s.forEach(q=>{const el=+q[1]||0;if(el-lastEl<8)return;const lv={st:el<45?'1H':el===45?'HT':'2H',el,H:q[2],A:q[3],S:q[4]!=null?{h:{xg:q[4]},a:{xg:q[5]}}:null,red:{h:Math.floor((q[7]||0)/10),a:(q[7]||0)%10}};
    const p=pLive(st,e.v,lv);if(p==null||p<=0||p>=1)return;lastEl=el;used=true;G.n++;G.sp+=p;G.sy+=y;G.b1+=(p-y)**2;if(p0!=null)G.b0+=(p0-y)**2;const b=G.bins[Math.min(9,Math.floor(p*10))];b[0]++;b[1]+=p;b[2]+=y})});
  C.done[fid]=1;if(used)C.ng++;ch=true}
 const dk=Object.keys(C.done);if(dk.length>4000)dk.slice(0,dk.length-3000).forEach(x=>delete C.done[x]);
 if(ch){C.t=Date.now();LS.set('rt_lvcal',C);_lvc={t:0,c:null}}return C}catch(e){logErr('calibragem ao vivo',e);return null}}
let _lvc={t:0,c:null};const lvCalOf=()=>{if(Date.now()-_lvc.t>60e3)_lvc={t:Date.now(),c:LS.get('rt_lvcal',null)};return _lvc.c};
const lvCalOk=()=>{const C=lvCalOf();return!!C&&C.ng>=LVN};
function lvK2(g){const C=lvCalOf(),G=C&&C.g&&C.g[g];if(!C||C.ng<LVN||!G||G.n<100||!(G.sp>0))return 1;return Math.max(.7,Math.min(1.4,G.sy/G.sp))}
function pLiveC(st,v,lv){const p=pLive(st,v,lv);if(p==null||p<=0||p>=1)return p;return Math.min(.995,p*lvK2(isLay(st)?'lay':'back'))}
function lvCalUI(){const el=$('#lvcB');if(!el)return;const C=lvCalNow()||{ng:0,g:{}},G=[['back','Backs'],['lay','Lays (evento = o placar sair)']].filter(([g])=>C.g[g]&&C.g[g].n);
 const st='<p class="note lead" style="margin:0 0 10px">'+(C.ng>=LVN?'<b class="pos">Calibrado</b> com '+C.ng+' jogos gravados: a justa ao vivo já usa a correção abaixo.':'<b>Em teste</b>: '+C.ng+' de '+LVN+' jogos gravados conferidos. Até lá, a justa ao vivo e os avisos de odd boa são só informativos — entre pela regra pré-jogo.')+'</p>';
 if(!G.length){el.innerHTML=st+'<p class="dim" style="margin:0">Os jogos com sinal (inclusive sombra) têm o ao vivo gravado; quando terminam e são conferidos, entram aqui.</p>';return}
 el.innerHTML=st+G.map(([g,t])=>{const o=C.g[g],k=o.sp>0?o.sy/o.sp:null;return '<h4 class="mc-h">'+t+' · '+o.n+' momentos</h4><table class="pt"><thead><tr><th>Faixa prevista ao vivo</th><th class="num">Momentos</th><th class="num">Previsto</th><th class="num">Aconteceu</th></tr></thead><tbody>'+
  o.bins.map((b,i)=>b[0]?'<tr><td>'+i*10+'–'+(i+1)*10+'%</td><td class="num">'+b[0]+'</td><td class="num">'+Math.round(b[1]/b[0]*100)+'%</td><td class="num">'+Math.round(b[2]/b[0]*100)+'%</td></tr>':'').join('')+'</tbody></table>'+
  '<p class="note" style="margin:6px 0 12px">Erro (Brier) ao vivo '+(o.b1/o.n).toFixed(3).replace('.',',')+' × só o pré-jogo '+(o.b0/o.n).toFixed(3).replace('.',',')+(o.b1<o.b0?' — o ao vivo acrescenta informação.':' — o ao vivo ainda não melhora a previsão.')+(k?' Correção: ×'+k.toFixed(2).replace('.',',')+(C.ng>=LVN&&o.n>=100?' (em uso).':' (entra em uso com '+LVN+' jogos e 100 momentos).'):'')+'</p>'}).join('')}

/* --- confiabilidade: aviso de queda, período parado, computador acordado e falhas da API --- */
const ALIVE='rt_alive';
function aliveTick(){try{const now=Date.now(),a=+localStorage.getItem(ALIVE)||0;if(a&&now-a>10*60e3)downGap(a,now);localStorage.setItem(ALIVE,String(now));pwrSync();hbPing()}catch(e){logErr('confiabilidade',e)}}
function downGap(a,b){const P=LS.get(PK(),{}),H=hist(),ks=new Set(),add=(k,e)=>{if(e&&!e.sh&&e.ts&&e.ts*1000>=a-150*60e3&&e.ts*1000<=b)ks.add(k)};for(const k in P)add(k,P[k]);for(const k in H)add(k,H[k]);
 const D=LS.get('rt_down',[]),lim=Date.now()-60*864e5;D.push({a,b,g:ks.size});LS.set('rt_down',D.filter(x=>x.b>=lim).slice(-200));
 const t=x=>new Date(x).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}),txt='⚠️ O Radar ficou parado de '+t(a)+' a '+t(b)+' ('+fmtDur(b-a)+').'+(ks.size?' '+ks.size+' sinal(is) com jogo nesse período: confira se algum aviso ficou para trás.':'')+' Provável: computador suspenso, desligado ou sem internet.';
 logErr('confiabilidade','parado '+fmtDur(b-a));if(tgOk()&&!demo())tgCall('sendMessage',{chat_id:cfg.tgChat,text:txt}).catch(()=>{});setTimeout(()=>toast(txt.slice(0,110)),1500)}
function downStats(days){const lim=Date.now()-days*864e5,D=LS.get('rt_down',[]).filter(x=>x.b>=lim);return{n:D.length,ms:D.reduce((s,x)=>s+(x.b-x.a),0),games:D.reduce((s,x)=>s+(x.g||0),0),miss:D.filter(x=>x.g>0).length}}
/* mantém o computador acordado quando há jogo com sinal nas próximas 3 horas ou rolando */
let pwrOn=null;function pwrSync(){if(!DESK||!window.radar.pwrKeep)return;const now=Date.now()/1000,st=stats(),want=cfg.noSleep!==false&&!deskPaused&&(sigs||[]).some(s=>{const ko=s.f.fixture.timestamp,x=st[s.f.fixture.id];if(x&&(FIN.includes(x.s)||VOID.includes(x.s)))return false;return ko>now-150*60&&ko<now+3*3600});
 if(want!==pwrOn){pwrOn=want;try{window.radar.pwrKeep(want)}catch(e){_ce(e)}}}
/* aviso de queda: o app avisa um serviço gratuito (healthchecks.io) a cada 5 min; se parar de avisar, o serviço manda mensagem no seu Telegram */
let hbAt=0;function hbPing(force){if(!DESK||!window.radar.hbPing||!cfg.hbUrl||demo())return;if(!force&&Date.now()-hbAt<5*60e3)return;hbAt=Date.now();
 window.radar.hbPing(String(cfg.hbUrl)).then(ok=>{LS.set('rt_hb',{t:Date.now(),ok:!!ok});if(force)toast(ok?'Aviso de queda: sinal enviado':'Não consegui falar com o endereço do aviso de queda');hbUI()}).catch(()=>{})}
function hbUI(){const el=$('#hbSt');if(!el)return;const h=LS.get('rt_hb',null),D=downStats(30);el.innerHTML=(cfg.hbUrl?h?(h.ok?'<span class="pos">Funcionando</span> · último sinal às '+new Date(h.t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'<span class="neg">Falhou no último envio</span>'):'Aguardando o primeiro envio':'Desligado')+' · '+(D.n?D.n+' parada(s) em 30 dias ('+fmtDur(D.ms)+')':'nenhuma parada em 30 dias')}
/* API: quedas de internet seguidas e cota perto do fim também vão para o Telegram */
let apiFails=[];function apiNetFail(){const now=Date.now();apiFails=apiFails.filter(t=>now-t<15*60e3);apiFails.push(now);if(apiFails.length>=3)apiAlert('net')}
function quotaCheck(){if(demo())return;const L=+cfg.limite||100,n=rc();if(L>100&&n>=L*.9)apiAlert('quota')}

/* --- conferência da liquidação: a banca bate com o histórico? --- */
function liqAudit(){const H=hist(),B=bets(),out=[],seen={},now=Date.now();
 B.forEach(b=>{if(b.k){if(seen[b.k])out.push(['Entrada repetida',b.jogo+' · '+(b.snome||b.sid)]);seen[b.k]=1;const e=H[b.k];
   if(e&&e.r&&b.res==='a')out.push(['Em aberto com resultado no histórico',b.jogo+' · '+(b.snome||b.sid)+' · '+(e.r==='g'?'Green':'Red')]);
   else if(e&&e.r&&b.sync&&b.res!==e.r&&b.res!=='v'&&b.res!=='s')out.push(['Resultado diferente do histórico',b.jogo+' · banca '+b.res+' × histórico '+e.r])}
  if(b.res==='a'&&b.t&&now-b.t>3*864e5&&!(b.k&&LS.get(PK(),{})[b.k]))out.push(['Em aberto há mais de 3 dias',b.jogo+' · '+(b.snome||b.sid||'')]);
  if(betDone(b)&&b.res!=='v'&&!(+b.oi>1))out.push(['Entrada sem odd',b.jogo||'?'])});
 return out}

/* --- modo foco: Hoje só com o que decide a entrada --- */
function focusSet(on){document.documentElement.classList.toggle('focus',!!on);LS.set('rt_focus',!!on);const b=$('#bFocus');if(b)b.setAttribute('aria-pressed',on?'true':'false');if(on&&ROUTES[location.hash]&&!['#hoje','#desempenho','#banca'].includes(location.hash))location.hash='#hoje'}


/* 1.55 · aviso quando uma estratégia muda de situação na validação (Aprovada, Reprovada, Abaixo do backtest) */
function fwdWatch(){try{frzSync(true);const M=LS.get('rt_fwdv',{}),act=strats.filter(s=>s.ativo&&!s.sombra&&s.resultado);let ch=false;const msg=[];
 act.forEach(st=>{const F=LS.get('rt_frz',{})[st.id];if(!F)return;const S=fwdStats(st),[sit]=fwdVerdict(S),key=st.id+':'+F.v,big=['Aprovada','Reprovada','Abaixo do backtest'].includes(sit),old=M[key];
  if(old===undefined){M[key]=big?sit:'';ch=true;return}if(big&&old!==sit){msg.push(st.nome+': '+sit.toLowerCase()+' ('+S.n+' entradas, acerto '+Math.round(S.acc)+'%'+(S.bt!=null?', backtest '+Math.round(S.bt)+'%':'')+', precisa '+Math.round(S.nec)+'%)')}if((big?sit:'')!==old){M[key]=big?sit:'';ch=true}});
 if(ch)LS.set('rt_fwdv',M);if(msg.length){const t='📋 Validação das estratégias\n'+msg.join('\n');try{toast(msg[0].slice(0,120))}catch(e){_ce(e)}try{if(tgOk())telegram(t)}catch(e){_ce(e)}}}catch(e){_ce(e)}}
setTimeout(fwdWatch,180e3);setInterval(fwdWatch,30*60e3);

/* 1.58 · ajuste pequeno (o do ajuste automático, até 10% num limite) não zera a validação: vira versão menor (1.1, 1.2…)
   e os sinais da versão anterior continuam contando */
function frzMinor(){try{const F=LS.get('rt_frz',{});let ch=false;strats.filter(s=>s.resultado).forEach(st=>{const o=F[st.id],h=stHash(st);if(!o||o.h===h)return;o.hs=(o.hs||[]).concat([o.h]).slice(-20);o.h=h;o.mv=(o.mv||0)+1;ch=true});if(ch)LS.set('rt_frz',F)}catch(e){_ce(e)}}
