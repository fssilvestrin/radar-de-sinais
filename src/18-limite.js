/* ===== 1.51 · Limite diário de jogos com sinal (corte duro) =====
   Conta jogos diferentes: um jogo com duas estratégias conta 1. Teto rígido em Ajustes (padrão 30).
   Ficam: os jogos já liberados hoje (um sinal que apareceu nunca sai) e, entre os novos, os de melhor qualidade:
   folga da estratégia sobre o acerto necessário (pior caso da margem) + força do sinal.
   Os de fora viram sombra no dia: não aparecem como sinal nem avisam, mas o resultado é conferido.
   (var/function: este arquivo é lido depois da primeira montagem da tela) */
/* regra única: estratégia ligada conta só o que virou sinal; em sombra, conta os registros dela (que são todos de sombra) */
function stEntry(st,e){return!!e&&e.s===st.id&&(!!st.sombra||!e.sh)}
function capMax(){return Math.max(1,Math.min(500,Math.round(+cfg.capJogos||30)))}
var _sfC={};
/* folga da estratégia em pontos, no pior caso da margem (Wilson 95%): real com 50+ sinais; senão, período recente do backtest */
function stFolga(st){const key=day()+'|'+(typeof btKey!=='undefined'?btKey:'')+'|'+((typeof btRecs!=='undefined'&&btRecs)?btRecs.length:0)+'|'+(+cfg.comissao||0)+'|'+JSON.stringify([st.condicoes,st.odd_media,st.forca_min,st.resultado]);
 if(!_sfC)_sfC={};const c=_sfC[st.id];if(c&&c.k===key)return c;let v=null,src='';
 try{const nec=needed(st);if(nec!=null){const E=Object.values(hist()).filter(e=>stEntry(st,e)&&(e.r==='g'||e.r==='r')),n=E.length,g=E.filter(e=>e.r==='g').length;
   if(n>=50){v=wil(g,n)[0]-nec;src='real'}
   else if(typeof revRecs==='function'){const R=revRecs(st);if(R){const o=revEval(st,st.condicoes||[],R.te);if(o.n>=30){v=o.lo-o.nec;src='backtest'}}}}}catch(e){_ce(e)}
 return _sfC[st.id]={k:key,v:v==null?0:Math.round(v*10)/10,src}}
function sigQ(s){const f=stFolga(s.st).v,fz=s.fz!=null?s.fz:(forca(s)??0);return f+fz/10}
/* jogos já liberados no dia: os da lista do limite + os que já viraram sinal (pendentes ou conferidos fora da sombra) */
function capAdm(d){const L0=LS.get('rt_capadm_'+d,null),A=new Set((L0||[]).map(String));
 /* a lista do dia é a autoridade; só no primeiro corte do dia (ou na primeira vez com o limite) contam os sinais que já existiam */
 if(d===day()&&!Array.isArray(L0)){const add=(k,e)=>{if(e&&e.d===d&&!e.sh)A.add(String(e.fid??String(k).split(':')[0]))};Object.entries(LS.get(PK(),{})).forEach(([k,e])=>add(k,e));Object.entries(hist()).forEach(([k,e])=>add(k,e))}
 return A}
/* corta a lista de sinais no teto. persist=true só na análise completa (a parcial e a de amanhã não gravam) */
function capSigs(S,persist,d){d=d||day();const mx=capMax(),adm=capAdm(d),G=new Map();
 (S||[]).forEach(s=>{const id=String(s.f.fixture.id);if(!G.has(id))G.set(id,[]);G.get(id).push(s)});
 const ids=[...G.keys()],inn=ids.filter(id=>adm.has(id)),room=Math.max(0,mx-inn.length);
 /* jogo que já começou não entra depois: só disputa vaga antes do apito */
 const now=Date.now()/1000,late=ids.filter(id=>!adm.has(id)&&G.get(id)[0].f.fixture.timestamp<=now-60);
 const fresh=ids.filter(id=>!adm.has(id)&&!late.includes(id)).map(id=>({id,q:Math.max(...G.get(id).map(sigQ)),ts:G.get(id)[0].f.fixture.timestamp})).sort((a,b)=>b.q-a.q||a.ts-b.ts);
 const ok=new Set(inn.concat(fresh.slice(0,room).map(x=>x.id))),cutIds=fresh.slice(room).map(x=>x.id).concat(late);
 if(persist){const prev=new Set((LS.get('rt_capadm_'+d,[])||[]).map(String));ok.forEach(id=>prev.add(id));LS.set('rt_capadm_'+d,[...prev]);
  LS.set('rt_capcut_'+d,cutIds.map(id=>{const s=G.get(id)[0];return{fid:+id,j:s.f.teams.home.name+' x '+s.f.teams.away.name,q:Math.round(Math.max(...G.get(id).map(sigQ))*10)/10,ss:G.get(id).map(x=>x.st.id)}}))}
 return{keep:(S||[]).filter(s=>ok.has(String(s.f.fixture.id))),cut:(S||[]).filter(s=>!ok.has(String(s.f.fixture.id))),games:ok.size,cutGames:cutIds.length,max:mx}}
function capNoteTxt(C){if(!C||!C.cutGames)return'';return'Limite do dia: '+C.games+' jogos com sinal (teto de '+C.max+'). '+C.cutGames+(C.cutGames===1?' jogo ficou':' jogos ficaram')+' de fora por ter sinal mais fraco e '+(C.cutGames===1?'virou':'viraram')+' sombra: sem aviso, com o resultado conferido. O teto fica em Ajustes.'}
/* volume real: jogos diferentes com sinal (fora da sombra) por dia, nos últimos 30 dias */
function volReal(){const lim=ymd(new Date(Date.now()-30*864e5)),by={};Object.entries(hist()).forEach(([k,e])=>{if(!e||e.sh||!e.d||e.d<lim)return;(by[e.d]=by[e.d]||new Set()).add(String(e.fid??k.split(':')[0]))});
 const a=Object.values(by).map(s=>s.size).sort((x,y)=>x-y);if(!a.length)return null;return{dias:a.length,p90:a[Math.min(a.length-1,Math.floor(a.length*.9))],max:a[a.length-1],med:a[a.length>>1]}}
