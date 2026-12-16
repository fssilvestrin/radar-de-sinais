/* 1.69: só conta o sinal que chegou à odd de entrada.
   O app olha a odd do mercado do sinal antes do jogo (odds do dia) e ao vivo (odds ao vivo, a cada atualização)
   e grava em e.hit a primeira vez que ela fica dentro da entrada (back: ≥ odd de entrada; lay: ≤ odd máxima).
   Quando o resultado sai: sem hit e sem entrada anotada na Banca → vira "não chegou na odd" (e.nh), fica fora da conta
   (como sombra) mas continua aparecendo no card. Vale para sinais a partir de cfg.hit0 (dias antes seguem como eram). */
if(!LS.get('rt_mig28',false)){try{if(!cfg.hit0){cfg.hit0=ymd(new Date(Date.now()+864e5));LS.set('rt_cfg',cfg)}}catch(e){console.error(e)}LS.set('rt_mig28',true)}
function entLim(st){if(!st)return null;if(isLay(st))return layOdd(st);const o=+st.odd_media;return o>1?o:null}
function entIn(st,o){const L=entLim(st);if(L==null)return true;if(!(o>1))return null;return isLay(st)?o<=L:o>=L}
function hitOn(d){return!!cfg.hit0&&d>=cfg.hit0}
/* sinal que precisa de conferência de odd e não chegou (nem tem entrada anotada) */
function needNH(k,e,B){if(!e||!hitOn(e.d)||e.hit)return false;const st=strats.find(x=>x.id===e.s);if(!st||entLim(st)==null)return false;return!(B||bets()).some(b=>b.k===k&&+b.oi>1)}
/* grava quando a odd do sinal entra no limite: antes do jogo pelas odds do dia, depois pelas odds ao vivo */
function hitScan(){try{const P=LS.get(PK(),{}),d0=day();if(!hitOn(d0))return;const O=LS.get(OK(),{}),now=Date.now()/1000;let ch=false;
 for(const k in P){const e=P[k];if(!e||e.d!==d0||e.r)continue;if(e.hit&&!e.best)continue;const st=strats.find(x=>x.id===e.s);if(!st)continue;
  if(entLim(st)==null){e.hit={o:null,t:Date.now(),m:null,sem:1};ch=true;continue}
  const fid=e.fid??String(k).split(':')[0],mk=mktKey(st);if(!mk)continue;let o=null,m=null;
  const lv=LVO[fid];if(lv&&lv.m&&lv.m[mk]>1&&Date.now()-lv.t<6*60e3){o=lv.m[mk];const L=LV[fid];m=L?(L.st==='HT'?45:+L.el||0):null;
   /* 1.74: lay com odd da casa bem abaixo da justa ao vivo não conta (nem como melhor odd) */if(typeof covOf==='function'){const cv=covOf(st,fid,o);if(cv){if(!e.cov||e.cov.o!==o){e.cov={o,f:Math.round(cv.f*100)/100,m,t:Date.now()};ch=true}o=null}}}
  else if(!(e.ts&&now>=e.ts)){const q=O[fid];if(q&&q.m&&q.m[mk]>1){o=q.m[mk];m=0}}
  if(o>1){if(!e.os){e.os=1;ch=true}
   /* 1.72: melhor odd vista enquanto não chega (back: a maior; lay: a menor) */
   if(!e.hit){const lay=isLay(st),b=e.best;if(!b||(lay?o<b.o:o>b.o)){e.best={o,m};ch=true}}
   if(!e.hit&&entIn(st,o)){e.hit={o,t:Date.now(),m};ch=true;if(!e.sh)hitNew.push({nome:st.nome,j:e.j,o,m,fid})}}}
 if(ch){LS.set(PK(),P);hitNotify()}}catch(e){_ce(e)}}
/* depois do resultado: tira da conta o que não chegou; devolve se você anotou a entrada depois */
function hitSettle(){try{if(!cfg.hit0)return;const H=hist(),B=bets(),lim=ymd(new Date(Date.now()-4*864e5)),d1=cfg.hit0>lim?cfg.hit0:lim;let ch=false;
 for(const k in H){const e=H[k];if(!e||e.d<d1)continue;
  if(e.nh){if(!needNH(k,e,B)){delete e.nh;delete e.sh;ch=true}continue}
  if(e.sh||!(e.r==='g'||e.r==='r'))continue;if(needNH(k,e,B)){e.nh=1;e.sh=true;ch=true}}
 if(ch)LS.set(HK(),H)}catch(e){_ce(e)}}
function nhChip(e){return '<span class="rsc nh" title="A odd nunca chegou à entrada (nem antes nem durante o jogo) e você não anotou entrada. Não conta no resultado.">'+(e.os?'Não chegou na odd':'Sem odd para conferir')+'</span>'}
/* 1.70: aviso no computador quando a odd chega à entrada (junta vários num aviso só) */
var hitNew=[];
function hitNotify(){try{if(!hitNew.length)return;const L=hitNew.splice(0);if(cfg.ntHit===false)return;
 if(L.length===1){const x=L[0];deskNotify('Odd na entrada · '+x.nome,(x.j||'')+' · '+oddBR(x.o)+(x.m?" aos "+x.m+"'":' (antes do jogo)'),x.fid)}
 else deskNotify(L.length+' sinais na odd de entrada',L.slice(0,4).map(x=>x.nome+' · '+oddBR(x.o)).join('\n')+(L.length>4?'\n+ '+(L.length-4):''),0)}catch(e){_ce(e)}}
/* 1.70: saída dos lays (e de quem tem saída combinada): grava quando o cenário de saída aconteceu e avisa no computador */
function deskExits(){try{const P=LS.get(PK(),{}),now=Date.now()/1000;let ch=false;const N=[];
 for(const[k,e]of Object.entries(P)){if(!e||e.sh||e.sai||!e.ts||now-e.ts>4*3600)continue;const st=strats.find(s=>s.id===e.s);if(!st)continue;const L=LV[e.fid];if(!L||L.H==null)continue;
  const live=L.st==='1H'||L.st==='2H',el=+L.el||0;
  /* 1.77: Lay 0x3 · trading: gol da zebra no 1º tempo (sai na odd do 0x2) ou 0x0 no intervalo (green parcial) */
  if(st.resultado&&st.resultado.trading){const z=(L.st==='1H'||L.st==='HT')&&L.H===0&&L.A===1,o0=L.st==='HT'&&L.H===0&&L.A===0;if(z||o0){const T=trParm(st.resultado,trCtx(e));e.sai={i:'t',t:Date.now(),pl:L.H+'x'+L.A,m:L.st==='HT'?45:el,res:z?T.red:T.part,o02:z?+(T.o/T.R).toFixed(2):null};ch=true;N.push({e,st,x:{tipo:L.st==='HT'?'ht':'min',res:e.sai.res,tr:z?'z':'p'}})}continue}
  exitsOf(st).forEach((x,i)=>{if(e.sai)return;const[eh,ea]=x.placar||[];if(L.H!==eh||L.A!==ea)return;
   const ok=x.tipo==='ht'?L.st==='HT':x.tipo==='min'&&live&&el>=+x.min&&el<=+x.min+5;if(!ok)return;
   e.sai={i,t:Date.now(),pl:L.H+'x'+L.A,m:x.tipo==='ht'?45:el,res:x.res};ch=true;N.push({e,st,x})})}
 if(ch)LS.set(PK(),P);
 if(cfg.ntSai!==false)N.forEach(({e,st,x})=>x.tr?deskNotify('Saída · '+st.nome,(e.j||'')+' · '+(x.tr==='z'?'zebra marcou ('+e.sai.pl+(e.sai.m<45?' aos '+e.sai.m+"'":'')+') → sair na odd do 0x2'+(e.sai.o02?' (~'+oddBR(e.sai.o02)+')':''):'0x0 no intervalo → sair com o green parcial')+'. Anote a odd de saída no card.',e.fid):deskNotify('Saída · '+st.nome,(e.j||'')+' · '+(x.tipo==='ht'?'intervalo ':'aos '+e.sai.m+"' ")+e.sai.pl+' → saída combinada ('+(x.res>0?'+':'')+String(x.res).replace('.',',')+'%). Anote a odd de saída no card.',e.fid))}catch(e){_ce(e)}}
/* o cenário de saída aconteceu? (gravado ao vivo, ou pela conferência) */
function saiuDe(k){const e=LS.get(PK(),{})[k]||hist()[k];return!!(e&&(e.sai||/Saída/.test(e.motivo||'')))}
function moSai(k){const io=moQ('data-moso',k),o=moNum(io&&io.value);if(!(o>=1.01&&o<=1000)){moErr(k,'Digite a odd em que você saiu');if(io)io.focus();return}
 const B=bets(),b=B.find(x=>x.k===k);if(!b)return;b.oo=o;b.res='s';delete b.sync;delete b.plp;LS.set(BTK,B);toast('Saída anotada a '+oddBR(o));render()}
/* 1.70: chegada da odd por estratégia (a partir do início da regra) */
function hitUI(){const el=$('#hitBox');if(!el)return;try{if(!cfg.hit0){el.innerHTML='';return}const H=hist(),B=bets(),S={};
 for(const k in H){const e=H[k];if(!e||e.d<cfg.hit0||!(e.r==='g'||e.r==='r'))continue;if(e.sh&&!e.nh)continue;const st=strats.find(x=>x.id===e.s);if(!st||entLim(st)==null||!stAlive(e.s))continue;
  const o=S[e.s]=S[e.s]||{n:0,os:0,hit:0,g:0,gh:0,min:[],bet:0};o.n++;if(e.r==='g')o.g++;if(e.os||e.hit)o.os++;const bt=B.some(b=>b.k===k&&+b.oi>1);if(bt)o.bet++;
  if(e.hit||bt){o.hit++;if(e.r==='g')o.gh++;if(e.hit&&e.hit.m!=null)o.min.push(+e.hit.m)}}
 const ids=Object.keys(S).sort((a,b)=>S[b].n-S[a].n);if(!ids.length){el.innerHTML='<p class="dim" style="margin:0">Ainda sem sinais conferidos desde '+brDate(cfg.hit0)+'. A tabela aparece com os primeiros resultados.</p>';return}
 const nm=id=>(strats.find(s=>s.id===id)||{}).nome||id,pc=(a,b)=>b?Math.round(a/b*100)+'%':'—',med=a=>{if(!a.length)return'—';const s=a.slice().sort((x,y)=>x-y),v=s[Math.floor(s.length/2)];return v?v+"'":'antes do jogo'};
 el.innerHTML='<table class="pt hitt"><thead><tr><th>Estratégia</th><th class="num">Sinais</th><th class="num" title="Sinais em que o app viu alguma odd do mercado">Com odd</th><th class="num">Chegou à entrada</th><th class="num">Minuto típico</th><th class="num" title="Acerto de todos os sinais, desde o apito">Acerto geral</th><th class="num" title="Acerto só dos que chegaram à odd (ou com entrada anotada)">Acerto quando chegou</th></tr></thead><tbody>'+
  ids.map(id=>{const o=S[id];return '<tr><td data-l="Estratégia">'+esc(nm(id))+'</td><td class="num" data-l="Sinais">'+o.n+'</td><td class="num" data-l="Com odd">'+pc(o.os,o.n)+'</td><td class="num" data-l="Chegou">'+o.hit+' <small class="dim">'+pc(o.hit,o.n)+'</small></td><td class="num" data-l="Minuto">'+med(o.min)+'</td><td class="num" data-l="Acerto geral">'+pc(o.g,o.n)+'</td><td class="num" data-l="Quando chegou">'+pc(o.gh,o.hit)+'</td></tr>'}).join('')+
  '</tbody></table><p class="note" style="margin:10px 0 0">Desde '+brDate(cfg.hit0)+'. "Chegou" inclui os sinais em que você anotou entrada. Se o acerto quando chegou fica bem abaixo do geral, a odd de entrada está alta demais para a estratégia; se quase nunca chega, está fora do alcance.</p>'}catch(e){_ce(e)}}
