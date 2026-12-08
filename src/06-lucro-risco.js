/* ===== 1.32 · lucratividade, confiança, risco e rotina ===== */
/* odds de fechamento: uns 10 min antes do apito, para todo jogo com sinal (inclusive sombra) */
let CLOSE=new Map(),closeAt=0,clBusy=false;
async function closeLoad(){if(Date.now()-closeAt<120e3)return CLOSE;const M=new Map();for(let k=0;k<200;k++){const d=ymd(new Date(Date.now()-k*864e5));let db=null;try{db=await idb.get('close:'+d)}catch(e){_ce(e)}if(db)for(const id in db)if(!M.has(+id))M.set(+id,db[id])}CLOSE=M;closeAt=Date.now();return M}
async function closeCollect(){if(clBusy||demo()||!isPro()||cfg.closeOn===false)return;clBusy=true;
 try{const now=Date.now()/1000,P=LS.get(PK(),{}),k='close:'+day(),db=(await idb.get(k))||{};
  const ids=[...new Set(Object.values(P).filter(p=>p.fid&&p.ts>=now-3*60&&p.ts<=now+12*60).map(p=>+p.fid))].filter(id=>!db[id]);
  let n=0;for(const id of ids){if(!budgetOk(3)||n>=25)break;try{const m=parseOdds(await api('odds?fixture='+id,false,'Fechamento')),o={},b={};for(const q in m){o[q]=m[q].o;b[q]=m[q].bk}db[id]={t:Date.now(),o,b};n++}catch(e){if(planBlocked(e))break;logErr('odds de fechamento',e)}}
  if(n){await idb.set(k,db);closeAt=0}}catch(e){logErr('odds de fechamento',e)}finally{clBusy=false}}
const fidOfK=k=>+String(k).split(':')[0];
function closeBk(fid,st){const c=CLOSE.get(+fid),k=st&&mktKey(st);return c&&k&&c.b?c.b[k]||null:null}
function closeOdd(fid,st){const c=CLOSE.get(+fid),k=st&&mktKey(st);return c&&k&&c.o&&c.o[k]>1?+c.o[k]:null}
/* CLV: a sua odd contra a de fechamento. Back: entrou a 1,60 e fechou 1,50 = +6,7%. Lay: layou a 10 e fechou 12 = +20%. */
function clvBet(b){if(!b||!b.k||!(b.oi>1))return null;const st=strats.find(s=>s.id===b.sid);if(!st)return null;const c=closeOdd(fidOfK(b.k),st);if(!c)return null;return(b.tipo==='lay'?c/b.oi-1:b.oi/c-1)*100}
/* regra da estratégia: odd fora do limite ou entrada fora da janela */
function offRule(b){const st=strats.find(s=>s.id===b.sid);if(!st)return null;const mn=+st.odd_media>1?+st.odd_media:null,why=[];
 if(mn&&b.oi>1&&(b.tipo==='lay'?b.oi>mn*1.001:b.oi<mn*.999))why.push(b.tipo==='lay'?'odd acima da máxima':'odd abaixo da mínima');
 const J=st.janela;if(J&&b.snap&&!b.snap.pre&&b.snap.el!=null&&(b.snap.el<+J[0]||b.snap.el>+J[1]))why.push('fora da janela de entrada');return why}
/* você × sinal, CLV e disciplina, por estratégia (Desempenho) */
function youUI(){const el=$('#youBox');if(!el)return;if(Date.now()-closeAt>120e3){closeLoad().then(()=>{if(location.hash==='#desempenho'||location.hash==='#analises')youUI()});}
 const H=hist(),B=bets(),inP=d=>inPer(d),S={};const row=id=>S[id]=S[id]||{n:0,seg:0,plS:0,plY:0,nY:0,clv:[],off:0,plOff:0,gY:0};
 for(const k in H){const e=H[k];if(e.sh||!e.r||!inP(e.d))continue;if(stF.length&&!stF.includes(e.s))continue;const o=row(e.s);o.n++;const q=sigPL(k,e,[]);if(q)o.plS+=q.pl;if(B.some(b=>b.k===k))o.seg++}
 B.forEach(b=>{if(!betDone(b)||b.res==='v'||!inP(b.d))return;const id=b.sid||'?';if(stF.length&&!stF.includes(id))return;const o=row(id),pl=betPL(b);o.nY++;o.plY+=pl;if(b.res==='g')o.gY++;const c=clvBet(b);if(c!=null)o.clv.push(c);const w=offRule(b);if(w&&w.length){o.off++;o.plOff+=pl}});
 const ids=Object.keys(S).filter(id=>S[id].n||S[id].nY);if(!ids.length){el.innerHTML='<p class="dim" style="margin:0">Sem sinais nem entradas no período.</p>';return}
 const nm=id=>(strats.find(s=>s.id===id)||{}).nome||id,f=x=>pctBR(x,2),avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
 const T={n:0,seg:0,plS:0,plY:0,nY:0,clv:[],off:0,plOff:0};ids.forEach(id=>{const o=S[id];for(const k in T)Array.isArray(T[k])?T[k].push(...o[k]):T[k]+=o[k]});
 const tr=(lab,o,b)=>{const c=avg(o.clv),df=o.plY-o.plS;return '<tr'+(b?' class="tot"':'')+'><td>'+lab+'</td><td class="num">'+o.n+'</td><td class="num">'+(o.n?Math.round(o.seg/o.n*100)+'%':'—')+'</td><td class="num '+(o.plS>=0?'pos':'neg')+'">'+f(o.plS)+'</td><td class="num '+(o.plY>=0?'pos':'neg')+'">'+(o.nY?f(o.plY)+' <small class="dim">'+o.nY+'</small>':'—')+'</td>'+
  '<td class="num '+(df>=0?'pos':'neg')+'">'+(o.nY?f(df):'—')+'</td><td class="num '+(c==null?'':c>=0?'pos':'neg')+'" title="Média de '+o.clv.length+' entradas com odd de fechamento">'+(c==null?'—':pctBR(c,1))+'</td><td class="num'+(o.off?' neg':'')+'" title="Entradas fora da regra da estratégia (odd fora do limite ou fora da janela) e o resultado delas">'+(o.off?o.off+' · '+f(o.plOff):'0')+'</td></tr>'};
 el.innerHTML='<table class="pt"><thead><tr><th>Estratégia</th><th class="num">Sinais</th><th class="num">Seguidos</th><th class="num" title="Entrando em todos os sinais com a odd do mercado antes do jogo">Resultado do sinal</th><th class="num" title="Soma das suas entradas anotadas na Minha banca">Seu resultado</th><th class="num">Diferença</th><th class="num" title="Odd que você pegou comparada com a de fechamento (perto do apito). Positivo de forma consistente = você bate o mercado.">CLV médio</th><th class="num">Fora da regra</th></tr></thead><tbody>'+
  ids.map(id=>tr(esc(nm(id)),S[id])).join('')+tr('Total',T,1)+'</tbody></table><p class="note" style="margin:10px 0 0">Resultados em % da banca. <b>Diferença</b> = o que você fez menos o que o sinal fez: positivo quando você entra melhor que a odd de antes do jogo; negativo mostra vazamento (odd pior, entradas fora da regra, sinais pulados que deram green). <b>CLV</b> precisa de algumas semanas de odds de fechamento.</p>'}
/* alarme: estratégia ativa abaixo do necessário com confiança (90 dias, 30+ sinais) */
function alarmList(){const l0=ymd(new Date(Date.now()-90*864e5)),f0=faseIni(),lim=f0&&f0>l0?f0:l0,H=Object.values(hist()),out=[];
 strats.filter(s=>s.ativo&&!s.sombra).forEach(st=>{const e=H.filter(x=>x.s===st.id&&!x.sh&&x.r&&x.d>=lim),n=e.length,g=e.filter(x=>x.r==='g').length,nec=needed(st);if(n<30||nec==null)return;const w=wil(g,n);if(w[1]<nec)out.push({st,n,g,acc:g/n*100,w,nec,desde:lim})});return out}
function alarmUI(){const el=$('#alarmBox');if(!el)return;const L=alarmList();el.hidden=!L.length;el.innerHTML=L.map(a=>'<div class="alarm">'+ICO.down+'<b>'+esc(a.st.nome)+'</b> está abaixo do necessário com confiança: acerto '+Math.round(a.acc)+'% (margem '+Math.round(a.w[0])+'–'+Math.round(a.w[1])+'%) em '+a.n+' sinais desde '+a.desde.split('-').reverse().slice(0,2).join('/')+'; precisa de '+Math.round(a.nec)+'%. <button type="button" class="sm" data-sombra="'+esc(a.st.id)+'">Passar para sombra</button></div>').join('')}
async function alarmTick(){try{const L=alarmList(),A=LS.get('rt_alarm',{}),now=Date.now();for(const a of L){if(now-(A[a.st.id]||0)<7*864e5)continue;A[a.st.id]=now;const t='📉 '+a.st.nome+' abaixo do necessário: '+Math.round(a.acc)+'% em '+a.n+' sinais (margem '+Math.round(a.w[0])+'–'+Math.round(a.w[1])+'%), precisa de '+Math.round(a.nec)+'%. Sugestão: passar para sombra em Estratégias.';
  toast(t.slice(0,90));if(tgOk())await tgCall('sendMessage',{chat_id:cfg.tgChat,text:t})}LS.set('rt_alarm',A)}catch(e){logErr('alarme',e)}}
/* 1.49: aviso quando uma estratégia muda de situação (com os resultados reais de todo o histórico) e quando um filtro passa a cortar jogos bons no backtest */
const ST_ALERT={'Acima do necessário':'✅','Acima, mas perde no fechamento':'⚠️'};
function stSitAll(){const f0=faseIni(),H=Object.entries(hist()).filter(([k,x])=>!(f0&&x&&x.d<f0)),out={};strats.filter(s=>s.resultado).forEach(st=>{const e=H.filter(([k,x])=>stEntry(st,x)&&x.r),n=e.length,g=e.filter(([k,x])=>x.r==='g').length,nec=needed(st);
  const cl=e.map(([k,x])=>sigCLV(k,x)).filter(x=>x!=null),clv=cl.length?cl.reduce((a,b)=>a+b,0)/cl.length:null;out[st.id]={sit:verdict(n,g,nec,clv,cl.length)[0],n,g,nec,clv}});return out}
function stWatchList(withF){const prev=LS.get('rt_stsit',null),cur=stSitAll(),msgs=[];
 if(prev)strats.forEach(st=>{const c=cur[st.id],p=prev[st.id];if(!c||!p||c.sit===p)return;const ic=ST_ALERT[c.sit];if(!ic)return;
  const acc=c.n?Math.round(c.g/c.n*100):0;msgs.push(ic+' '+st.nome+(st.sombra?' (sombra)':'')+': agora “'+c.sit+'” · '+acc+'% em '+c.n+' sinais, precisa de '+Math.round(c.nec)+'%'+(c.sit==='Acima do necessário'?'':c.clv!=null?' · fechamento '+(c.clv>0?'+':'')+c.clv.toFixed(1).replace('.',',')+'%':'')+(c.sit==='Acima do necessário'&&st.sombra?'. Pode valer ligar em Estratégias.':'.'))});
 const S={};Object.entries(cur).forEach(([id,c])=>S[id]=c.sit);
 let fb=null;if(withF&&btRecs&&btRecs.length){const pf=LS.get('rt_fibad',null),F={};strats.filter(s=>s.ativo&&s.resultado).forEach(st=>{const I=filterImpact(st);if(!I)return;F[st.id]=I.rows.filter(r=>r.ver==='bad').map(r=>r.c.m+r.c.op+JSON.stringify(r.c.v));
   if(pf)I.rows.filter(r=>r.ver==='bad').forEach(r=>{const key=r.c.m+r.c.op+JSON.stringify(r.c.v);if(!(pf[st.id]||[]).includes(key))msgs.push('✂️ '+st.nome+': o filtro “'+(LBL[r.c.m]||r.c.m)+'” passou a cortar jogos bons (os barrados acertaram '+Math.round(r.acc)+'% em '+r.n+' jogos). A seleção do dia já leva isso em conta.')})});fb=F}
 return{msgs,S,fb}}
async function stWatchTick(withF){try{const{msgs,S,fb}=stWatchList(withF);LS.set('rt_stsit',S);if(fb)LS.set('rt_fibad',fb);
  for(const t of msgs){toast(t.slice(0,110));if(tgOk())await tgCall('sendMessage',{chat_id:cfg.tgChat,text:t})}}catch(e){logErr('aviso de situação',e)}}
/* revalidação no backtest: último ano contra o resto */
function btReval(){if(!btRecs||!btRecs.length)return'';const B=btView(cfg.modelo==='dc'?'dc':'s'),dmax=B.reduce((m,x)=>x.d>m?x.d:m,''),cut=ymd(new Date(new Date(dmax).getTime()-365*864e5)),out=[];
 strats.filter(s=>s.ativo&&!s.sombra&&s.resultado).forEach(st=>{let o=[0,0],r=[0,0];B.forEach(x=>{const q=x.res&&x.res[st.id];if(!q||!btRecPass(st,x,x.x))return;const a=x.d>=cut?r:o;a[1]++;if(q==='g')a[0]++});
  const nec=needed(st),wr=wil(r[0],r[1]),ra=r[1]?r[0]/r[1]*100:null,oa=o[1]?o[0]/o[1]*100:null;let sit='Amostra pequena',cl='';
  if(r[1]>=40&&nec!=null){if(wr[1]<nec){sit='Abaixo do necessário';cl='neg'}else if(ra<nec||(oa!=null&&ra<oa-5)){sit='Perdendo força';cl='warn'}else{sit='Segue valendo';cl='pos'}}
  out.push({st,o,r,ra,oa,wr,nec,sit,cl})});
 LS.set('rt_reval',{t:Date.now(),res:out.map(x=>({id:x.st.id,sit:x.sit}))});
 return '<h2>Revalidação</h2><p class="note lead">O último ano do backtest (desde '+cut.split('-').reverse().join('/')+') comparado com os anos anteriores. Liga e mercado mudam; uma estratégia que perde força aparece aqui antes de pesar na banca.</p><div class="panel scroll"><table class="pt"><thead><tr><th>Estratégia</th><th class="num">Antes</th><th class="num">Último ano</th><th class="num">Margem</th><th class="num">Necessário</th><th>Situação</th></tr></thead><tbody>'+
  out.map(x=>'<tr><td>'+esc(x.st.nome)+'</td><td class="num">'+(x.oa==null?'—':Math.round(x.oa)+'% <small class="dim">'+x.o[1]+'</small>')+'</td><td class="num">'+(x.ra==null?'—':Math.round(x.ra)+'% <small class="dim">'+x.r[1]+'</small>')+'</td><td class="num">'+(x.r[1]?Math.round(x.wr[0])+'–'+Math.round(x.wr[1])+'%':'—')+'</td><td class="num">'+(x.nec==null?'—':Math.round(x.nec)+'%')+'</td><td class="'+x.cl+'">'+x.sit+'</td></tr>').join('')+'</tbody></table></div>'}
function revalRemind(){try{const r=LS.get('rt_reval',null),k='rt_revrm_'+day();if(LS.get(k,false))return;if(!r||Date.now()-r.t>30*864e5){LS.set(k,true);avisoSet('reval','Faz mais de 30 dias sem revalidar as estratégias no Backtest.','Abrir o Backtest','#backtest')}}catch(e){_ce(e)}}
/* 1.61 · avisos que não somem em 7 s: ficam numa faixa no topo da tela Hoje até você abrir ou dispensar (dispensar vale para o dia) */
function avisoSet(id,txt,btn,href){const A=LS.get('rt_avisos',{});A[id]={t:Date.now(),txt,btn,href};LS.set('rt_avisos',A);try{avisosUI()}catch(e){_ce(e)}}
function avisoOff(id){const A=LS.get('rt_avisos',{});delete A[id];LS.set('rt_avisos',A);LS.set('rt_avoff_'+id,day());try{avisosUI()}catch(e){_ce(e)}}
function avisosUI(){const el=$('#avisos');if(!el)return;const A=LS.get('rt_avisos',{}),L=Object.entries(A).filter(([id])=>LS.get('rt_avoff_'+id,'')!==day());el.hidden=!L.length;
 el.innerHTML=L.map(([id,a])=>'<div class="aviso">'+ICO.warn+'<span>'+esc(a.txt)+'</span>'+(a.href?'<a class="sm" href="'+esc(a.href)+'" data-avgo="'+esc(id)+'">'+esc(a.btn||'Abrir')+'</a>':'')+'<button type="button" class="ib" data-avoff="'+esc(id)+'" aria-label="Dispensar por hoje" title="Dispensar por hoje">×</button></div>').join('')}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-avoff],[data-avgo]');if(!t)return;const id=t.dataset.avoff||t.dataset.avgo;if(t.dataset.avoff){e.preventDefault();avisoOff(id)}else avisoOff(id)});
/* movimento da odd: abertura → mais recente antes do jogo, gravado no resultado */
function mvOf(fid,d,st){try{const o=LS.get('rt_odds_'+d+sfx(),{})[fid],k=mktKey(st);if(!o||!o.m0||!o.m||!k||!o.m0[k]||!o.m[k])return null;const a=+o.m0[k].o,b=+o.m[k].o;if(!(a>1&&b>1))return null;return+((b-a)/a*100).toFixed(1)}catch(e){return null}}
function mvUI(){const el=$('#mvB');if(!el)return;const H=Object.values(hist()).filter(e=>e.r&&e.mv!=null&&inPer(e.d)),by={};
 if(H.length<5){el.innerHTML='<p class="dim" style="margin:0">Ainda poucos resultados com o movimento da odd registrado (começa a partir desta versão). Aqui vai aparecer se entrar quando a odd cai a favor acerta mais.</p>';return}
 H.forEach(e=>{const st=strats.find(s=>s.id===e.s);if(!st)return;const lay=isLay(st),fav=lay?e.mv>=3:e.mv<=-3,con=lay?e.mv<=-3:e.mv>=3,c=fav?'a favor':con?'contra':'estável',o=(by[st.nome]=by[st.nome]||{})[c]=(by[st.nome]||{})[c]||{n:0,g:0};o.n++;if(e.r==='g')o.g++});
 const C=['a favor','estável','contra'],cell=q=>q?'<td class="num'+(q.n>=5?'':' dim')+'">'+Math.round(q.g/q.n*100)+'% <small class="dim">'+q.n+'</small></td>':'<td class="num dim">—</td>';
 el.innerHTML='<table class="pt"><thead><tr><th>Estratégia</th>'+C.map(c=>'<th class="num">Odd '+c+'</th>').join('')+'</tr></thead><tbody>'+Object.entries(by).map(([n,o])=>'<tr><td>'+esc(n)+'</td>'+C.map(c=>cell(o[c])).join('')+'</tr>').join('')+'</tbody></table><p class="note" style="margin:10px 0 0">A favor = a odd caiu 3%+ desde a abertura num back (ou subiu num lay). Se "contra" acertar bem menos, ligue em Estratégias a regra que cancela o sinal quando a odd vai contra.</p>'}
/* Elo: rating dos times montado com o histórico do backtest e atualizado a cada resultado conferido */
const ELO_HFA=60;
function eloMap(){return(LS.get('rt_elo',null)||{r:{}}).r}
function eloUpdate(R,h,a,gh,ga){const eh=R[h]??1500,ea=R[a]??1500,ex=1/(1+Math.pow(10,-(eh+ELO_HFA-ea)/400)),s=gh>ga?1:gh<ga?0:.5,m=Math.log(Math.abs(gh-ga)+1)+1,d=20*m*(s-ex);R[h]=eh+d;R[a]=ea-d}
function eloLive(hid,aid,H,A){try{const E=LS.get('rt_elo',null);if(!E||!E.r||E.r[hid]==null||E.r[aid]==null)return;const k='rt_elodone',D=LS.get(k,{});const key=hid+'-'+aid+'-'+day();if(D[key])return;D[key]=1;eloUpdate(E.r,hid,aid,H,A);E.r[hid]=Math.round(E.r[hid]);E.r[aid]=Math.round(E.r[aid]);LS.set('rt_elo',E);
 const ks=Object.keys(D);if(ks.length>400)ks.slice(0,ks.length-300).forEach(x=>delete D[x]);LS.set(k,D)}catch(e){_ce(e)}}
/* gravação do ao vivo de todos os jogos com sinal (para calibrar a justa ao vivo e testar as saídas) */
function lvLog(){try{const L=LS.get('rt_lvlog',{}),now=Date.now(),lim=ymd(new Date(now-45*864e5));for(const fid in L)if(L[fid].d<lim)delete L[fid];
 for(const fid in LV){const lv=LV[fid];if(!lv||!LIVE.includes(lv.st)||now-lv.t>90e3)continue;const o=LVO[fid],e=L[fid]=L[fid]||{d:day(),s:[]},last=e.s[e.s.length-1],el=lv.st==='HT'?45:+lv.el||0,ps=lvSide(lv);if(last&&last[1]===el&&last[2]===lv.H&&last[3]===lv.A&&String(last[8])===String(ps))continue;
  const xh=xgOf(lv.S&&lv.S.h),xa=xgOf(lv.S&&lv.S.a);e.s.push([Math.round(now/1000),el,lv.H,lv.A,xh==null?null:+xh.toFixed(2),xa==null?null:+xa.toFixed(2),o&&now-o.t<6*60e3?o.m:null,(lv.red?.h||0)*10+(lv.red?.a||0),ps])}
 LS.set('rt_lvlog',L)}catch(e){logErr('gravação ao vivo',e)}}
/* saídas dos lays: segurar até o fim × regra fixa × regra com pressão, nos lays que têm o ao vivo gravado */
function exUI(){const el=$('#exB');if(!el)return;const L=LS.get('rt_lvlog',{}),H=hist(),c=(+cfg.comissao||0)/100,by={};
 for(const k in H){const e=H[k];if(!e.r||!inPer(e.d))continue;const st=strats.find(s=>s.id===e.s);if(!st||!isLay(st))continue;const r=st.resultado||{},log=L[fidOfK(k)];if(!log||log.s.length<4)continue;
  const odd=e.oe>1?e.oe:layOdd(st),win=(1-c)/(odd-1),[ph,pa]=r.placar||[];const fin=String(e.placar||'').split('x').map(Number);if(fin.length<2||isNaN(fin[0]))continue;
  const hold=fin[0]===ph&&fin[1]===pa?-1:win,ex=(r.saidas||[]).filter(x=>x.tipo==='min');let rule=hold,smart=hold;
  for(const x of ex){const s=log.s.find(q=>q[1]>=x.min);if(!s)continue;if(s[2]===x.placar[0]&&s[3]===x.placar[1]){rule=x.res/100;const v=e.v||{},Lm=lamPre(v),f=goalF(x.min),rit=Lm&&s[4]!=null&&f>0?(s[4]+s[5])/((Lm.h+Lm.a)*f):null;smart=rit!=null&&rit>=.9?hold:x.res/100;break}}
  const o=by[st.nome]=by[st.nome]||{n:0,h:0,r:0,s:0};o.n++;o.h+=hold;o.r+=rule;o.s+=smart}
 const ks=Object.keys(by);if(!ks.length){el.innerHTML='<p class="dim" style="margin:0">Ainda sem lays com o ao vivo gravado. A partir desta versão, todo jogo com sinal (inclusive sombra) tem placar, pressão e odd gravados a cada atualização; com umas 30 entradas por estratégia esta comparação passa a valer.</p>';return}
 const f=x=>pctBR(x*100,1);el.innerHTML='<table class="pt"><thead><tr><th>Estratégia</th><th class="num">Jogos</th><th class="num">Segurar até o fim</th><th class="num">Regra fixa de saída</th><th class="num">Sair só se o jogo estiver travado</th></tr></thead><tbody>'+
  ks.map(n=>{const o=by[n],b=Math.max(o.h,o.r,o.s);return '<tr><td>'+esc(n)+'</td><td class="num">'+o.n+'</td>'+[o.h,o.r,o.s].map(v=>'<td class="num'+(v===b&&o.n>=10?' pos':'')+'">'+f(v/o.n)+'</td>').join('')+'</tr>'}).join('')+'</tbody></table><p class="note" style="margin:10px 0 0">Resultado médio por entrada, em % da responsabilidade. "Travado" = gols esperados até o minuto da saída abaixo de 90% do previsto. Verde = melhor política (com 10+ jogos).</p>'}
/* banca: stake pela vantagem (fração de Kelly com teto) */
function pWinOf(s,odd){const lv=LV[s.f.fixture.id];let p=lv&&LIVE.includes(lv.st)?pLiveC(s.st,s.v,lv):null;if(p==null){const fj=fairModel(s);p=fj?1/fj:null}if(p==null)return null;p=pMix(s.st,p,odd);return isLay(s.st)?1-p:p}
function kelly(s,odd){if(!(odd>1))return null;const p=pWinOf(s,odd);if(p==null)return null;const c=(+cfg.comissao||0)/100,fr=+cfg.kFrac||.25;
 if(isLay(s.st)){const w=(1-c)/(odd-1),f=(p*w-(1-p))/w;return Math.max(0,Math.min(+cfg.kCapL||6,fr*f*100))}
 const b=(odd-1)*(1-c),f=(p*b-(1-p))/b;return Math.max(0,Math.min(+cfg.kCapB||3,fr*f*100))}
const stakeOf=(s,odd)=>{const C=bkCfg(),d=isLay(s.st)?+C.lay||5:+C.stake||2;if(cfg.kOn===false)return d;const k=kelly(s,odd);return k==null?d:Math.round(k*10)/10}
/* exposição aberta hoje (soma das stakes/responsabilidades em aberto) e por cenário */
const cenOf=st=>st&&st.dep==='h'?'favorito em casa':st&&st.dep==='a'?'visitante forte':'outros';
function expNow(){const B=bets().filter(b=>b.res==='a'&&(b.d===day()||b.d===yDay())),tot=B.reduce((a,b)=>a+(+b.st||0),0),cen={};B.forEach(b=>{const c=cenOf(strats.find(s=>s.id===b.sid));cen[c]=(cen[c]||0)+(+b.st||0)});return{tot,cen}}
function expWarn(st,add){const E=expNow(),c=cenOf(st),lt=+cfg.expDia||20,lc=+cfg.expCen||12,w=[];if(E.tot+add>lt)w.push('exposição do dia '+String(+(E.tot+add).toFixed(1)).replace('.',',')+'% (limite '+lt+'%)');if(c!=='outros'&&(E.cen[c]||0)+add>lc)w.push('cenário "'+c+'" '+String(+((E.cen[c]||0)+add).toFixed(1)).replace('.',',')+'% (limite '+lc+'%)');return w}
/* entrada anotada (um clique no card, Telegram ou celular) */
function enterBet(k,odd,via){const s=(sigs||[]).find(x=>x.k===k),e0=hist()[k]||LS.get(PK(),{})[k]||{},st=s?s.st:strats.find(x=>x.id===(e0.s||String(k).split(':')[1]));if(!st||!(odd>1))return null;
 const lay=isLay(st),B=bets();let b=B.find(x=>x.k===k);const stake=s?stakeOf(s,odd):(lay?+bkCfg().lay||5:+bkCfg().stake||2);
 if(!b){b={id:'b'+Date.now().toString(36),t:Date.now(),d:e0.d||(s&&s.d)||day(),jogo:e0.j||(s?s.f.teams.home.name+' x '+s.f.teams.away.name:''),sid:st.id,snome:st.nome,tipo:lay?'lay':'back',oi:+odd,oo:null,st:stake,res:'a',nota:via||'',k};const sn=entrySnap(k);if(sn)b.snap=sn;B.push(b)}else b.oi=+odd;
 if(e0.r){b.res=e0.r;b.sync=1;if(e0.pl!=null)b.plp=e0.pl}LS.set(BTK,B);
 const F=tgFind(k);if(F){F.G.ans=F.G.ans||{};F.G.odd=F.G.odd||{};F.G.ans[k]='e';F.G.odd[k]=+odd;tgSaveFound(F);if(!F.d)tgEdit(F.fid).catch(()=>{})}return b}
let undoT=null;function undoToast(msg,fn){const e=$('#toast');e.innerHTML=esc(msg)+' <button type="button" class="undo">Desfazer</button>';e.classList.add('on');clearTimeout(toast.t);clearTimeout(undoT);
 e.querySelector('.undo').onclick=()=>{fn();e.classList.remove('on')};undoT=setTimeout(()=>e.classList.remove('on'),7000)}
/* simulador de sequências: 2.000 meses com o seu acerto e as suas odds */
function simBank(){const el=$('#bkSim');if(!el)return;const B=bets().filter(b=>betDone(b)&&b.res!=='v'&&b.res!=='s'),per=+($('#smN')?.value)||8,dias=+($('#smD')?.value)||30;
 let pool=B.slice(-200).map(b=>{const pl=betPL(b);return pl});let src='as suas últimas '+pool.length+' entradas';
 if(pool.length<20){pool=[];strats.filter(s=>s.ativo&&!s.sombra).forEach(st=>{const H=Object.values(hist()).filter(e=>e.s===st.id&&e.r&&!e.sh),n=H.length,g=H.filter(e=>e.r==='g').length,acc=n>=10?g/n:(needed(st)||70)/100+.03,C=bkCfg(),c=(+cfg.comissao||0)/100;
   const lay=isLay(st),o=lay?layOdd(st):+st.odd_media||1.5,stk=lay?+C.lay||5:+C.stake||2,w=lay?stk*(1-c)/(o-1):stk*(o-1)*(1-c),l=lay?-stk*layLoss(st):-stk*backLoss(st);for(let i=0;i<20;i++)pool.push(Math.random()<acc?w:l)});src='o acerto das estratégias ativas e as odds definidas, porque você ainda não tem 20 entradas anotadas'}
 if(!pool.length){el.innerHTML='<p class="dim">Sem dados para simular.</p>';return}
 const N=per*dias,R=[],DD=[],ST=[];for(let r=0;r<2000;r++){let b=0,pk=0,dd=0,st=0,mx=0;for(let i=0;i<N;i++){const x=pool[(Math.random()*pool.length)|0];b+=x;if(b>pk)pk=b;dd=Math.max(dd,pk-b);if(x<0){st++;mx=Math.max(mx,st)}else st=0}R.push(b);DD.push(dd);ST.push(mx)}
 const q=(a,p)=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*s.length))]},f=x=>pctBR(x,1);
 el.querySelector('.sm-out').innerHTML='<div class="bt-k"><div><span>Mês ruim (1 em 20)</span><b class="'+(q(R,.05)>=0?'pos':'neg')+'">'+f(q(R,.05))+'</b></div><div><span>Mês típico</span><b class="'+(q(R,.5)>=0?'pos':'neg')+'">'+f(q(R,.5))+'</b></div><div><span>Mês bom (1 em 20)</span><b class="pos">'+f(q(R,.95))+'</b></div><div><span>Chance de fechar no vermelho</span><b>'+Math.round(R.filter(x=>x<0).length/R.length*100)+'%</b></div><div><span>Pior queda provável</span><b class="neg">'+f(-q(DD,.95))+'</b></div><div><span>Pior sequência de reds</span><b>'+q(ST,.95)+'</b></div></div><p class="note" style="margin:8px 0 0">2.000 simulações de '+dias+' dias com '+per+' entradas por dia. Base: '+src+'. "Pior" = o que acontece em 1 de cada 20 meses. Uma queda desse tamanho é variância normal, não sinal de estratégia quebrada.</p>'}

