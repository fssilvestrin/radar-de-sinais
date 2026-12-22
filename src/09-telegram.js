/* telegram */
const tgOk=()=>!!cfg.tgToken&&!!cfg.tgChat&&/^\d+:[\w-]+$/.test(cfg.tgToken);
async function telegram(text,detail){if(!tgOk())return detail?{ok:false,why:'Token ou chat_id faltando ou com formato errado.'}:false;
 if(window.radar&&window.radar.tg){const j=await tgCall('sendMessage',{chat_id:cfg.tgChat,text:String(text).slice(0,4096)});return detail?{ok:!!(j&&j.ok),why:j&&j.description||''}:!!(j&&j.ok)}
 const url='https://api.telegram.org/bot'+cfg.tgToken+'/sendMessage',body=()=>new URLSearchParams({chat_id:cfg.tgChat,text});
 try{const r=await fetch(url,{method:'POST',body:body()});let j=null;try{j=await r.json()}catch(e){_ce(e)}
  const ok=r.ok&&(!j||j.ok!==false);return detail?{ok,why:j?.description||('erro '+r.status)}:ok}
 catch(e){try{await fetch(url,{method:'POST',body:body(),mode:'no-cors'});return detail?{ok:true,unsure:true}:true}catch(e2){return detail?{ok:false,why:'sem conexão'}:false}}}
const saidaFor=st=>{const t=saidaTxt(st);return t?'Saída '+t:SAIDA[st.id]||''};
const SAIDA={lay11:"Saída: se estiver 1x1 aos 70'",lay00:"Saída: se estiver 0x0 aos 60'",lay01:"Saída: se estiver 0x1 aos 70'",lay03:'Saída: se o visitante marcar primeiro no 1º tempo'};
/* ===== Telegram: uma mensagem por jogo, com botões, saídas e resultado ===== */
async function tgCall(method,params){if(!tgOk())return{ok:false,description:'sem token'};
 if(window.radar&&window.radar.tg){try{return await window.radar.tg(cfg.tgToken,method,params)}catch(e){return{ok:false,description:'sem conexão'}}}
 try{const body=new URLSearchParams();Object.entries(params||{}).forEach(([k,v])=>{if(v!=null)body.set(k,typeof v==='object'?JSON.stringify(v):String(v))});
  const r=await fetch('https://api.telegram.org/bot'+cfg.tgToken+'/'+method,{method:'POST',body});return await r.json()}catch(e){return{ok:false,description:'sem conexão'}}}
const TGM=()=>'rt_tgm_'+day()+sfx();
const tgSt=()=>LS.get(TGM(),{}),tgSave=o=>LS.set(TGM(),o);
const brOdd=x=>oddBR(x);
/* linhas de uma estratégia: decisão primeiro */
function tgSigLines(s){const st=s.st,lay=isLay(st),fj=fairOf(s),m=mktOf(s);let O={};try{O=oddsOf(s,hist())}catch(e){_ce(e)}
 /* mesmos nomes e números do app: Justa, Entrada, Mercado, Inicial */
 const head='▶ '+st.nome.toUpperCase();
 const l2='   Justa '+(fj!=null?brOdd(fj):'—')+' · Entrada '+(O.lim?(lay?'≤ ':'≥ ')+brOdd(O.lim):'—')+' · Inicial '+(O.ini?brOdd(O.ini):'—');
 const sx=saidaTxt(st),l3=sx?'   Saída: '+sx.replace(/: sair se /g,' → '):'';
 return{k:s.k,nome:st.nome,lay,head,l2:l2+(s.fz!=null?' · força '+s.fz:''),l3}}
function tgGameText(G){const S=G.ans||{},R=G.res||{},O=G.odd||{},now=Date.now()/1000,mn=Math.round((G.ko-now)/60);
 const top=G.ko?(mn>0?'⏰ Começa em '+mn+' min ('+hm(G.ko)+')':Object.keys(R).length>=G.L.length?'🏁 Encerrado ('+hm(G.ko)+')':'⚽ Em andamento (começou '+hm(G.ko)+')')+'\n'+G.hd:G.top;
 return top+'\n\n'+G.L.map(x=>{let t=x.head+'\n'+x.l2+(x.l3?'\n'+x.l3:'');
  if(S[x.k]==='e')t+='\n   ✔ Você entrou'+(O[x.k]?' a '+brOdd(O[x.k]):'');else if(S[x.k]==='n')t+='\n   — Você não entrou';
  const r=R[x.k];if(r)t+='\n   '+(r.r==='g'?'🟢 GREEN':'🔴 RED')+(r.pl!=null?' '+plTxt(r.pl)+' da banca':'')+(r.m?' · '+r.m:'');return t}).join('\n\n')+(G.ext||'')}
function tgKb(){return null}/* 1.49: botões Entrei / Não entrei removidos (como no celular); a entrada é anotada no app */
async function tgEdit(fid,d){const all=d?LS.get('rt_tgm_'+d+sfx(),{}):tgSt(),G=all[fid];if(!G||!G.mid)return;const kb=tgKb(G);
 const j=await tgCall('editMessageText',{chat_id:cfg.tgChat,message_id:G.mid,text:tgGameText(G).slice(0,4096),reply_markup:kb||{inline_keyboard:[]}});return j&&j.ok}
async function tgTick(){if(demo()||deskPaused||!tgOk()||!cfg.tgAntes||!sigs.length)return;
 const sentK='rt_tgav_'+day(),sent=new Set(LS.get(sentK,[])),hid=new Set(LS.get('rt_hide_'+day(),[])),now=Date.now()/1000,win=(+cfg.tgMin||10)*60;
 const due=sigs.filter(s=>!hid.has(s.k)&&!sent.has(s.k)&&s.f.fixture.timestamp-now<=win&&s.f.fixture.timestamp-now>-300);
 const byF={};due.forEach(s=>(byF[s.f.fixture.id]=byF[s.f.fixture.id]||[]).push(s));
 for(const list0 of Object.values(byF)){const f=list0[0].f,fid=f.fixture.id;
  const list=cfg.tgSoValor?list0.filter(s=>valOf(s)===true):list0;
  if(!list.length){list0.forEach(s=>sent.add(s.k));LS.set(sentK,[...sent]);continue}
  const min=Math.max(0,Math.round((f.fixture.timestamp-now)/60)),cx=list[0].ctx||{},rk=cx.h?.rank&&cx.a?.rank?' · '+cx.h.rank+'º x '+cx.a.rank+'º':'';
  const G={fid,ko:f.fixture.timestamp,hd:f.teams.home.name+' x '+f.teams.away.name+'\n'+lgName(f)+rk,L:list.map(tgSigLines),ext:keyTxt(f)+calTxt(f)+injTxt(f)+luTxt(f),ans:{},res:{},odd:{},j:f.teams.home.name+' x '+f.teams.away.name};
  const kb=tgKb(G),j=await tgCall('sendMessage',{chat_id:cfg.tgChat,text:tgGameText(G).slice(0,4096),reply_markup:kb||undefined});
  if(j&&j.ok){G.mid=j.result&&j.result.message_id;const all=tgSt();all[fid]=G;tgSave(all);list0.forEach(s=>sent.add(s.k));LS.set(sentK,[...sent]);LS.set('rt_tgat_'+fid,Date.now())}}
 if(Object.keys(byF).length)render()}
/* Green/Red: atualiza a mensagem do jogo (e, se pedido, manda uma nova) */
/* a mensagem pode ser de ontem (jogo que passou da meia-noite): procura nos últimos dias */
async function tgResults(keys){if(demo()||!tgOk()||!keys.length)return;const h=hist(),touched=new Map();
 for(const k of keys){const e=h[k];if(!e||e.sh||!e.r)continue;const F=tgFind(k),G=F&&F.G,q=sigPL(k,e);
  if(G){G.res=G.res||{};G.res[k]={r:e.r,pl:q?q.pl:null,m:e.motivo&&/Saída/.test(e.motivo)?e.motivo.replace(/\s*\(.*\)$/,''):''};tgSaveFound(F);touched.set(F.fid,F.d||'')}
  if(cfg.tgResMsg&&(!G||(G.ans||{})[k]!=='n'))await tgCall('sendMessage',{chat_id:cfg.tgChat,text:(typeof needNH==='function'&&needNH(k,e)?'⚪ NÃO CHEGOU NA ODD (não conta) · era '+(e.r==='g'?'green':'red'):e.r==='g'?'🟢 GREEN':'🔴 RED')+' · '+(e.n||e.s)+'\n'+(e.j||'')+(e.placar?' · '+e.placar:'')+(q?'\n'+plTxt(q.pl)+' da banca':''),reply_to_message_id:G&&G.mid||undefined,allow_sending_without_reply:true})}
 if(touched.size&&cfg.tgResEdit)for(const[fid,d]of touched)await tgEdit(fid,d)}
/* alerta de saída dos lays (no intervalo e alguns minutos antes do minuto de saída) */
function exitsOf(st){const r=st.resultado||{};if(Array.isArray(r.saidas)&&r.saidas.length)return r.saidas;if(r.tipo!=='lay_placar')return[];
 return r.red_se_placar_no_minuto?[{tipo:'min',min:r.red_se_placar_no_minuto,placar:r.placar,res:-(+st.perda_saida||50)}]:[]}
async function tgExits(map){if(demo()||!tgOk()||!cfg.tgSaida)return;const pend=LS.get(PK(),{}),exK='rt_tgex_'+day()+sfx(),done=new Set([...LS.get('rt_tgex_'+yDay()+sfx(),[]),...LS.get(exK,[])]),now0=Date.now()/1000;let ch=false;
 for(const[k,p]of Object.entries(pend)){if(p.sh||now0-p.ts>4*3600)continue;const st=strats.find(s=>s.id===p.s);if(!st)continue;const x=map.get(p.fid);if(!x)continue;
  const F=tgFind(k),G=F&&F.G;if(G&&(G.ans||{})[k]==='n')continue;
  const ss=x.fixture?.status?.short,el=x.fixture?.status?.elapsed??0,H=x.goals?.home,A=x.goals?.away;if(H==null)continue;
  if(st.resultado&&st.resultado.trading){const z=(ss==='1H'||ss==='HT')&&H===0&&A===1,o0=ss==='HT'&&H===0&&A===0,id=k+'|t';if((z||o0)&&!done.has(id)){const T=trParm(st.resultado,trCtx(p));
   const msg='🚪 SAIA AGORA · '+st.nome+'\n'+(p.j||'')+'\n'+(z?'Zebra marcou ('+H+'x'+A+(ss==='1H'?' aos '+el+"'":'')+') → sair na odd do 0x2 (~'+oddBR(T.o/T.R)+')':'0x0 no intervalo → sair com o green parcial');
   const j=await tgCall('sendMessage',{chat_id:cfg.tgChat,text:msg,reply_to_message_id:G&&G.mid||undefined,allow_sending_without_reply:true});if(j&&j.ok){done.add(id);ch=true}}continue}
  for(const[i,e]of exitsOf(st).entries()){const id0=k+'|'+i;if(done.has(id0))continue;let id=id0;const[eh,ea]=e.placar,hit=H===eh&&A===ea,res=(e.res>0?'+':'')+String(e.res).replace('.',',')+'%';let msg='';
   if(e.tipo==='ht'&&ss==='HT'&&hit)msg='🚪 SAIA AGORA · '+st.nome+'\n'+(p.j||'')+'\nIntervalo '+H+'x'+A+' → saída combinada ('+res+' '+(isLay(st)?'da responsabilidade':'da entrada')+')';
   else if(e.tipo==='min'){const m=+e.min,live=ss==='1H'||ss==='2H';if(live&&el>=m-8&&el<m&&hit&&!done.has(id0+'|w')){id=id0+'|w';msg='⚠️ ATENÇÃO À SAÍDA · '+st.nome+'\n'+(p.j||'')+'\n'+H+'x'+A+' aos '+el+"' — se continuar assim, sair aos "+m+"' ("+res+' '+(isLay(st)?'da responsabilidade':'da entrada')+')'}
    else if(live&&el>=m&&el<=m+5&&hit)msg='🚪 SAIA AGORA · '+st.nome+'\n'+(p.j||'')+'\n'+H+'x'+A+' aos '+el+"' → saída combinada ("+res+' '+(isLay(st)?'da responsabilidade':'da entrada')+')'}
   if(!msg)continue;const j=await tgCall('sendMessage',{chat_id:cfg.tgChat,text:msg,reply_to_message_id:G&&G.mid||undefined,allow_sending_without_reply:true});if(j&&j.ok){done.add(id);ch=true}}}
 if(ch)LS.set(exK,[...done])}
function tgFind(k){const all=tgSt();for(const fid in all)if(all[fid].L.some(x=>x.k===k))return{all,fid,G:all[fid],x:all[fid].L.find(x=>x.k===k)};
 /* mensagens de dias anteriores */for(let i=1;i<=2;i++){const d=ymd(new Date(Date.now()-i*864e5)),a=LS.get('rt_tgm_'+d+sfx(),{});for(const fid in a)if(a[fid].L.some(x=>x.k===k))return{all:a,fid,G:a[fid],x:a[fid].L.find(x=>x.k===k),d}}return null}
function tgSaveFound(F){LS.set(F.d?'rt_tgm_'+F.d+sfx():TGM(),F.all)}
const line=s=>hm(s.f.fixture.timestamp)+' · '+s.f.teams.home.name+' x '+s.f.teams.away.name+' — '+s.st.mercado+(s.st.prob&&s.v[s.st.prob]>0?' (odd justa '+(100/s.v[s.st.prob]).toFixed(2)+')':'');

/* CSV */
const MK=Object.keys(METRICS),numBR=x=>x==null?'':String(x).replace('.',',');
const brDate=d=>d?d.split('-').reverse().join('/'):'';
function csv(name,rowsA){const q=x=>{x=x==null?'':String(x);return/[;"\r\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x};
 const txt='﻿'+rowsA.map(r=>r.map(q).join(';')).join('\r\n');
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);toast('CSV gerado')}catch(e){toast('Não deu para gerar o arquivo')}}
/* 1.83: situação e odds de cada sinal na exportação (tudo já estava guardado no histórico) */
const EXH=['Situação','Odd de entrada','Odd inicial','Odd antes do jogo','Odd quando chegou','Minuto em que chegou','Melhor odd vista','Exchange inicial','Exchange antes do jogo','Minha odd','Resultado da saída (% resp.)','Gols (minutos)','Versão do filtro'];
function sitTxt(e){const s=estado(e);return s==='nao_chegou'?(e.os?'Não chegou na odd':'Sem odd para conferir'):{sinal:'Conta',secundaria:'Conta (secundária)',limite:'Fora do limite do dia',secundaria_fora:'Secundária fora da conta',saiu_da_regra:'Saiu da regra',sombra:'Sombra'}[s]||''}
function histOdds(k,e,B){const st=strats.find(x=>x.id===e.s),n=x=>+x>1?numBR(Math.round(+x*1000)/1000):'',T=(f,d)=>{try{return f()}catch(x){_ce(x);return d}};
 const p={s:e.s,d:e.d,fid:e.fid??+String(k).split(':')[0]},lay=st&&isLay(st),x=e.xo,xp=M=>{const q=x&&x.k&&M&&M[x.k];return n(q&&(lay?q.l:q.b))},b=(B||[]).find(q=>q.k===k&&+q.oi>1),h=e.hit;
 return[sitTxt(e),n(T(()=>entLim(st),null)),n(e.o0>1?e.o0:T(()=>oddFirst(p),null)),n(e.oe>1?e.oe:T(()=>oddOfEntry(p),null)),n(h&&h.o),h&&!h.sem&&h.m!=null?String(h.m):'',n(e.best&&e.best.o),xp(x&&x.m0),xp(x&&x.mc),n(b&&b.oi),e.pl!=null?numBR(e.pl):'',Array.isArray(e.gl)?e.gl.map(q=>q[0]+(q[1]==='h'?'M':'V')).join(' '):'',e.hv!=null?String(e.hv):'']}
function exportHist(){const NN=LS.get(NK(),{}),B=bets(),es=Object.entries(hist()).map(([k,e])=>Object.assign({_k:k},e)).sort((a,b)=>(a.d+(a.ts||'')).localeCompare(b.d+(b.ts||'')));
 if(!es.length){toast('Ainda não há resultados no histórico');return}
 csv('radar-historico-'+day()+'.csv',[['Data','Hora','Liga','Mandante','Visitante','Estratégia','Mercado','Resultado','Conferência','Motivo','Placar final','Anotação',...EXH,...MK],
  ...es.map(e=>{const[hn,an]=e.hn?[e.hn,e.an]:String(e.j||'').split(' x ');return[brDate(e.d),e.ts?hm(e.ts):'',e.lg||'',hn||'',an||'',e.n||'',e.mk||'',e.r==='g'?'Green':e.r==='v'?'Anulado':'Red',e.auto?'Automática':'Manual',e.motivo||'',e.placar||'',(NN[e._k]||{}).t||'',...histOdds(e._k,e,B),...MK.map(m=>numBR(e.v?.[m]))]})])}
function exportGames(){if(!rows.length){toast('Analise os jogos de hoje primeiro');return}
 csv('radar-jogos-'+day()+'.csv',[['Data','Hora','Liga','Mandante','Visitante','Contexto mandante','Contexto visitante','Sinais',...MK],
  ...rows.map(r=>[brDate(day()),hm(r.f.fixture.timestamp),lgName(r.f),r.f.teams.home.name,r.f.teams.away.name,r.ctx?.h?.lab||'',r.ctx?.a?.lab||'',r.hits.map(x=>x.nome).join(', '),...MK.map(m=>numBR(r.v[m]))])])}

