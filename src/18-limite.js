/* ===== 1.51 · Limite diário de jogos com sinal (corte duro) · 1.52: virou a seleção automática do dia =====
   Conta jogos diferentes: um jogo com duas estratégias conta 1. Teto rígido em Ajustes (padrão 30).
   Ficam: os jogos já liberados hoje (um sinal que apareceu nunca sai) e, entre os novos, os de melhor qualidade:
   folga da estratégia sobre o acerto necessário (pior caso da margem) + força do sinal.
   Os de fora viram sombra no dia: não aparecem como sinal nem avisam, mas o resultado é conferido.
   (var/function: este arquivo é lido depois da primeira montagem da tela) */
/* regra única: estratégia ligada conta só o que virou sinal; em sombra, conta os registros dela (que são todos de sombra) */
function stEntry(st,e){return!!e&&e.s===st.id&&(!!st.sombra?estado(e)!=='nao_chegou':contaNoDia(e))}
/* ===== 1.52 · Seleção automática do dia =====
   Todo dia o sistema escolhe sozinho os melhores jogos entre o que as estratégias ATIVAS apontam (sombra fica de fora).
   Vantagem de cada jogo = chance de Green (modelo ML onde ele foi aprovado; senão o acerto da estratégia; senão o modelo atual)
   menos o acerto que a odd daquele jogo exige. Faixas: até 20 com vantagem clara (3+ pts); do 21º ao teto (25–30) só vantagem alta (8+ pts);
   num dia fraco, completa até 10 com quem ainda tem vantagem positiva. Um jogo com várias estratégias conta 1. */
var SEL_ALVO=20,SEL_MIN=10,SEL_CLARA=3,SEL_ALTA=8;
/* 1.53 · seleção por nível: principais primeiro (vantagem positiva até 20; vantagem alta até o teto), depois as secundárias
   e por último a reserva, cada uma da maior para a menor vantagem, só até 20 e só com vantagem positiva.
   n0 = jogos já liberados no dia. Devolve os ids escolhidos. */
function selTake(fresh,n0,mx){const F=fresh.slice().sort((a,b)=>(a.nv||0)-(b.nv||0)||b.e-a.e||(b.fz||0)-(a.fz||0)||(a.ts||0)-(b.ts||0));let n=n0;const take=new Set();
 for(const x of F){if(n>=mx)break;if((x.nv||0)===0?(x.e>0&&n<SEL_ALVO||x.e>=SEL_ALTA):(x.e>0&&n<SEL_ALVO)){take.add(x.id);n++}}
 return take}
function capMax(){return Math.max(25,Math.min(30,Math.round(+cfg.capJogos||30)))}
var _saC={};
/* acerto da estratégia sem olhar o jogo: real com 50+ sinais; senão, período recente do backtest */
function stAcc(st){const key=day()+'|'+(typeof btKey!=='undefined'?btKey:'')+'|'+((typeof btRecs!=='undefined'&&btRecs)?btRecs.length:0)+'|'+JSON.stringify([st.condicoes,st.forca_min,st.resultado]);
 if(!_saC)_saC={};const c=_saC[st.id];if(c&&c.k===key)return c;let acc=null,src='';
 try{const f0=faseIni(),E=Object.values(hist()).filter(e=>stEntry(st,e)&&(e.r==='g'||e.r==='r')&&!(f0&&e.d<f0)),n=E.length,g=E.filter(e=>e.r==='g').length;
  if(n>=50){acc=g/n*100;src='histórico real'}else if(typeof revRecs==='function'){const R=revRecs(st);if(R){const o=revEval(st,st.condicoes||[],R.te);if(o.n>=30){acc=o.acc;src='backtest'}}}}catch(e){_ce(e)}
 return _saC[st.id]={k:key,acc,src}}
/* calcula o acerto de cada estratégia aos poucos (sem travar a tela) antes da seleção do dia */
async function stAccWarm(){for(const st of strats.filter(s=>s.ativo&&!s.sombra&&s.resultado)){stAcc(st);await new Promise(r=>setTimeout(r,0))}}
/* vantagem do sinal em pontos (null = sem dado para estimar) */
function sigEdge(s){const st=s.st,v=s.v||{},fid=s.f&&s.f.fixture&&s.f.fixture.id;let p=null,src='';
 const ml=typeof mlProb==='function'?mlProb(st,v):null;if(ml!=null){p=ml;src='modelo ML'}
 else{const a=stAcc(st);if(a.acc!=null){p=a.acc;src=a.src}else{const pc=typeof mlCurP==='function'?mlCurP(st,v):null;if(pc!=null){p=pc*100;src='modelo atual'}}}
 let o=null;try{const q=LS.get(OK(),{})[fid],k=mktKey(st),m=q&&q.m&&q.m[k];o=m?+(typeof m==='object'?m.o:m):null}catch(e){_ce(e)}
 /* odd em que você entraria: no lay, no máximo o limite de entrada; no back, no mínimo o limite (fora disso você não entra) */
 if(o>1){try{const lim=isLay(st)?layOdd(st):(oddsOf(s,hist()).mn||(st.odd_livre&&+st.odd_ref)||null);if(lim>1)o=isLay(st)?Math.min(o,lim):Math.max(o,lim)}catch(e){_ce(e)}}
 if(!(o>1)&&st.odd_livre&&+st.odd_ref>1)o=+st.odd_ref;
 const nec=o>1&&typeof neededAt==='function'?neededAt(st,o):needed(st);if(p==null||nec==null)return{e:null,p,nec,src,odd:o>1};
 return{e:Math.round((p-nec)*10)/10,p:Math.round(p*10)/10,nec:Math.round(nec*10)/10,src,odd:o>1}}
/* compatível com o que já usava a "qualidade" do sinal */
function sigQ(s){const E=sigEdge(s);return(E.e==null?.5:E.e)+((s.fz!=null?s.fz:(forca(s)??0))/100)}
function stFolga(st){const a=stAcc(st),n=needed(st);return{v:a.acc!=null&&n!=null?Math.round((a.acc-n)*10)/10:0,src:a.src}}
/* jogos já liberados no dia: a lista do dia é a autoridade; só na primeira seleção do dia contam os sinais que já existiam */
function capAdm(d){const L0=LS.get('rt_capadm_'+d,null),A=new Set((L0||[]).map(String));
 if(d===day()&&!Array.isArray(L0)){const add=(k,e)=>{if(e&&e.d===d&&!e.sh)A.add(String(e.fid??String(k).split(':')[0]))};Object.entries(LS.get(PK(),{})).forEach(([k,e])=>add(k,e));Object.entries(hist()).forEach(([k,e])=>add(k,e))}
 return A}
/* seleção do dia. persist=true só na análise completa (a parcial e a de amanhã não gravam) */
function capSigs(S,persist,d){d=d||day();const mx=capMax(),adm=capAdm(d),G=new Map();
 (S||[]).forEach(s=>{const id=String(s.f.fixture.id);if(!G.has(id))G.set(id,[]);G.get(id).push(s)});
 (S||[]).forEach(s=>{s.edge=sigEdge(s)});
 const ids=[...G.keys()],inn=ids.filter(id=>adm.has(id));
 /* jogo que já começou não entra depois: só disputa vaga antes do apito */
 const now=Date.now()/1000,late=ids.filter(id=>!adm.has(id)&&G.get(id)[0].f.fixture.timestamp<=now-60);
 /* nível do jogo = o melhor nível entre as estratégias que o apontam; a vantagem é a das estratégias desse nível */
 const gN=id=>Math.min(...G.get(id).map(s=>SEL_NIV[nivOf(s.st)])),gE=id=>{const nv=gN(id);return Math.max(...G.get(id).filter(s=>SEL_NIV[nivOf(s.st)]===nv).map(s=>s.edge.e==null?.5:s.st.odd_livre?Math.max(.1,s.edge.e):s.edge.e))}/* 1.84: sem trava de odd, a odd nunca corta o jogo */,gF=id=>Math.max(...G.get(id).map(s=>s.fz??0));
 const fresh=ids.filter(id=>!adm.has(id)&&!late.includes(id)).map(id=>({id,nv:gN(id),e:gE(id),fz:gF(id),ts:G.get(id)[0].f.fixture.timestamp}));
 let n=inn.length;const take=selTake(fresh,n,mx);n+=take.size;
 const ok=new Set(inn.concat([...take])),cutIds=fresh.filter(x=>!take.has(x.id)).map(x=>x.id).concat(late);
 if(persist){const prev=new Set((LS.get('rt_capadm_'+d,[])||[]).map(String));ok.forEach(id=>prev.add(id));LS.set('rt_capadm_'+d,[...prev]);
  LS.set('rt_capcut_'+d,cutIds.map(id=>{const s=G.get(id)[0];return{fid:+id,j:s.f.teams.home.name+' x '+s.f.teams.away.name,e:gE(id),ss:G.get(id).map(x=>x.st.id)}}))}
 return{keep:(S||[]).filter(s=>ok.has(String(s.f.fixture.id))),cut:(S||[]).filter(s=>!ok.has(String(s.f.fixture.id))),games:ok.size,cutGames:cutIds.length,max:mx}}
function capNoteTxt(C){if(!C||!C.cutGames)return'';return'Seleção do dia: '+C.games+(C.games===1?' jogo':' jogos')+' com sinal, escolhidos pela maior vantagem. '+C.cutGames+(C.cutGames===1?' jogo ficou':' jogos ficaram')+' de fora e '+(C.cutGames===1?'virou':'viraram')+' sombra: sem aviso, com o resultado conferido.'}
/* volume real: jogos diferentes com sinal (fora da sombra) por dia, nos últimos 30 dias */
function volReal(){const l0=ymd(new Date(Date.now()-30*864e5)),f0=faseIni(),lim=f0&&f0>l0?f0:l0,by={};Object.entries(hist()).forEach(([k,e])=>{if(!e||e.sh||!e.d||e.d<lim)return;(by[e.d]=by[e.d]||new Set()).add(String(e.fid??k.split(':')[0]))});
 const a=Object.values(by).map(s=>s.size).sort((x,y)=>x-y);if(!a.length)return null;return{dias:a.length,p90:a[Math.min(a.length-1,Math.floor(a.length*.9))],max:a[a.length-1],med:a[a.length>>1]}}
