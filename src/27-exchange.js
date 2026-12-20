/* 1.80 · Odds da exchange (Ticklay), só leitura e sem login.
   Cuidados para não pesar no site nem chamar atenção na conta:
   - só jogos que viraram sinal (nunca a lista toda), e só ANTES do jogo começar;
   - uma chamada por minuto no máximo (o processo principal ainda segura 6 s entre chamadas e 200 por dia);
   - a busca traz o código do jogo e as odds juntos; depois, a mesma busca a cada 30 min (10 min na última hora);
   - jogo não encontrado: não tenta de novo por 6 h; recusa do site (403/429): para tudo até o dia seguinte;
   - sessão própria sem cookies, nada da conta (saldo, apostas, histórico) é lido.
   Se a API mudar ou cair, nada quebra: o app volta às odds da casa e do modelo. */
const TK_FAR=30*60e3,TK_NEAR=10*60e3,TK_MISS=6*3600e3,TK_TICK=60e3,TK_TOL=20*60;
const TK_STOP=new Set(['fc','cf','sc','ac','afc','cd','club','clube','de','the','fk','sk','if','bk','ud','sd','cp','ca','us','as','ss','ssc','1','calcio','futebol']);
function tkOn(){return cfg.tkOn!==false&&!!(typeof window!=='undefined'&&window.radar&&window.radar.tk)}
function tkAll(){const S=LS.get('rt_tk',{});return S&&typeof S==='object'?S:{}}
function tkGet(fid){return tkAll()[fid]||null}
function tkPut(fid,rec){const S=tkAll(),lim=Date.now()/1000-3*86400;for(const k of Object.keys(S))if(!(S[k]&&S[k].ko>lim))delete S[k];if(rec)S[fid]=rec;else delete S[fid];LS.set('rt_tk',S)}
function tkToks(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(t=>t&&!TK_STOP.has(t))}
/* nomes diferentes do mesmo time: "Man Utd" × "Manchester United", "Nottm Forest" × "Nottingham Forest", "Wolves" × "Wolverhampton" */
function tkTokEq(a,b){if(a===b)return true;const s=a.length<=b.length?a:b,l=s===a?b:a;if(s.length<3)return false;const n=Math.min(4,s.length);return l.slice(0,n)===s.slice(0,n)}
function tkSim(a,b){const A=tkToks(a),B=tkToks(b);if(!A.length||!B.length)return 0;const S=A.length<=B.length?A:B,L=S===A?B:A;return S.filter(t=>L.some(u=>tkTokEq(t,u))).length/S.length}
/* acha o jogo certo na busca: mesmo horário (±20 min) e os dois times parecidos */
function tkMatch(evs,f){const ko=+f.fixture.timestamp||0,hn=f.teams.home.name,an=f.teams.away.name;let best=null,bs=0;
 for(const e of evs||[]){const t=Date.parse(e.start)/1000;if(!(Math.abs(t-ko)<=TK_TOL))continue;const p=String(e.name||'').split(/\s+v\s+|\s+vs\.?\s+|\s+x\s+/i);if(p.length!==2)continue;
  const sh=tkSim(hn,p[0]),sa=tkSim(an,p[1]);if(sh<.5||sa<.5)continue;const sc=sh+sa;if(sc>bs){bs=sc;best=e}}return best}
/* nomes do Ticklay → chaves de mercado do app (as mesmas de mktKey) */
function tkKeys(ev){const o={},home=String(ev.name||'').split(/\s+v\s+/i)[0];
 for(const [k,x] of Object.entries(ev.m||{})){const i=k.indexOf('|'),t=k.slice(0,i),n=k.slice(i+1);let a=null,m;
  if(t==='CORRECT_SCORE'&&(m=n.match(/^(\d+)\s*-\s*(\d+)$/)))a='cs'+m[1]+':'+m[2];
  else if((m=t.match(/^OVER_UNDER_(\d)5$/))){const ln=m[1]+'.5';if(/^over/i.test(n))a='ft'+ln;else if(/^under/i.test(n))a='fu'+ln}
  else if(t==='BOTH_TEAMS_TO_SCORE')a=/^yes$/i.test(n)?'btts':/^no$/i.test(n)?'bttsno':null;
  else if(t==='MATCH_ODDS'&&n===home)a='home';
  if(a)o[a]={b:x.b||null,l:x.l||null,bv:x.bv||0,lv:x.lv||0}}return o}
function tkRec(f,ev,old,q){const now=Date.now(),m=tkKeys(ev);return{id:ev.id,nm:ev.name,q:q||(old&&old.q)||'',ko:+f.fixture.timestamp||0,t:now,m,m0:old&&old.m0&&Object.keys(old.m0).length?old.m0:m}}
function tkStopped(){return LS.get('rt_tk_stop','')===day()}
async function tkCall(kind,arg){if(!tkOn()||tkStopped())return null;try{const r=await window.radar.tk(kind,arg);if(r&&r.stop)LS.set('rt_tk_stop',day());return r}catch(e){_ce(e);return null}}
/* busca pelo mandante; se não achar, pelo visitante (são no máximo duas chamadas, e o "não achou" fica guardado 6 h) */
async function tkFind(f){const fid=f.fixture.id,old=tkGet(fid);if(old&&old.miss&&Date.now()-old.t<TK_MISS)return null;
 for(const nm of [f.teams.home.name,f.teams.away.name]){const q=tkToks(nm).sort((a,b)=>b.length-a.length).slice(0,2).join(' ');if(q.length<3)continue;
  const r=await tkCall('search',q);if(!r)return null;if(!r.ok){if(r.lim||r.stop)return null;continue}
  const ev=tkMatch(r.events,f);if(ev){const rec=tkRec(f,ev,old,q);tkPut(fid,rec);return rec}}
 tkPut(fid,{miss:1,t:Date.now(),ko:+f.fixture.timestamp||0});return null}
/* releitura: a mesma busca (é ela que traz os preços; ler pelo código vem sem preço) e fica o jogo do mesmo código */
async function tkRefresh(f){const fid=f.fixture.id,old=tkGet(fid);if(!old||!old.id||!old.q)return tkFind(f);const r=await tkCall('search',old.q);if(!r||!r.ok)return old;const ev=(r.events||[]).find(e=>e.id===old.id);if(!ev){old.t=Date.now();tkPut(fid,old);return old}const rec=tkRec(f,ev,old);tkPut(fid,rec);return rec}
/* jogos com sinal de hoje, ainda antes do início (pendentes que não são sombra) */
function tkCand(){const P=LS.get(PK(),{}),now=Date.now()/1000,seen=new Set(),L=[];
 for(const p of Object.values(P)){if(!p||!p.fid||p.sh||seen.has(p.fid))continue;const ko=+p.ts||0;if(!(ko>now&&ko-now<3*3600))continue;seen.add(p.fid);L.push({fixture:{id:p.fid,timestamp:ko},teams:{home:{name:p.hn||''},away:{name:p.an||''}}})}
 return L.sort((a,b)=>a.fixture.timestamp-b.fixture.timestamp)}
/* uma chamada por vez: o primeiro jogo que precisa (sem dados, ou com dados velhos) */
let tkBusy=false;
async function tkTick(){if(tkBusy||!tkOn()||tkStopped())return;tkBusy=true;try{const now=Date.now();
 for(const f of tkCand()){const r=tkGet(f.fixture.id),left=f.fixture.timestamp*1000-now;
  if(r&&r.miss){if(now-r.t<TK_MISS)continue}else if(r&&r.id&&now-r.t<(left<3600e3?TK_NEAR:TK_FAR))continue;
  await(r&&r.id?tkRefresh(f):tkFind(f));try{if(typeof render==='function'&&location.hash==='#hoje')render()}catch(e){_ce(e)}break}}catch(e){_ce(e)}finally{tkBusy=false}}
if(typeof window!=='undefined'&&window.radar&&window.radar.tk)setInterval(()=>{tkTick()},TK_TICK);
/* odds da exchange de um mercado do sinal: a última lida antes do jogo (e a primeira, para comparar) */
function tkOdd(fid,key){const r=tkGet(fid);if(!r||!r.id||!key)return null;const x=r.m&&r.m[key];if(!x)return null;return Object.assign({t:r.t,id:r.id},x)}
/* Lay 0x3 · trading: entra no lay do 0x3 e, se a zebra marcar, sai no back do 0x2 (por isso lay de um e back do outro) */
function tkRatio(fid){const r=tkGet(fid);if(!r||!r.m)return null;const a=r.m['cs0:3'],b=r.m['cs0:2'];if(!(a&&a.l>1&&b&&b.b>1))return null;return{o3:a.l,o2:b.b,R:a.l/b.b}}
function tkUrl(id){return'https://ticklay.com/evento/jogo-'+encodeURIComponent(id)}
function tkAgo(t){const m=Math.round((Date.now()-t)/60e3);return m<1?'agora':m<60?'há '+m+' min':'há '+Math.round(m/60)+' h'}
/* célula "Exchange" ao lado da odd da casa: lay mostra o preço de lay; back, o de back */
function tkCell(s,O){try{if(!tkOn()||s.past)return'';const k=mktKey(s.st),x=tkOdd(s.f.fixture.id,k);if(!x)return'';const v=O.lay?x.l:x.b;if(!(v>1))return'';
 let sub='';if(s.st.id==='lay03t'){const q=tkRatio(s.f.fixture.id);if(q){const c=q.R<=CQ_IDEAL?'g':q.R<=CQ_LIM?'y':'r';sub='<i class="ensub tkr '+c+'" title="Odd de lay do 0x3 ('+oddBR(q.o3)+') ÷ odd de back do 0x2 ('+oddBR(q.o2)+') na exchange">0x3÷0x2 '+cqFmt(q.R)+'</i>'}}
 return '<div class="oc tk" title="Exchange (Ticklay) · back '+(x.b?oddBR(x.b):'—')+' · lay '+(x.l?oddBR(x.l):'—')+' · lido '+tkAgo(x.t)+'"><small>Exchange</small><b>'+oddBR(v)+'</b>'+sub+'</div>'}catch(e){_ce(e);return''}}
/* botão "Abrir no Ticklay": vai direto no jogo; se ainda não tem o código, busca agora (1 chamada) */
const TK_IC='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';
function tkBtn(g){if(!tkOn()||g.past)return'';return'<button type="button" class="tkb" data-tk="'+g.id+'" title="Abrir este jogo no Ticklay" aria-label="Abrir no Ticklay">'+TK_IC+'<span>Ticklay</span></button>'}
async function tkOpen(fid,f){let r=tkGet(fid);if(!(r&&r.id)&&f){toast('Procurando o jogo no Ticklay…');r=await tkFind(f)}
 if(r&&r.id){window.open(tkUrl(r.id));return true}
 const nm=f?f.teams.home.name+' '+f.teams.away.name:'';try{if(nm&&navigator.clipboard)await navigator.clipboard.writeText(nm)}catch(e){_ce(e)}
 window.open('https://ticklay.com/');toast(nm?'Jogo não encontrado. O nome foi copiado: no Ticklay, aperte Ctrl+K e cole.':'Jogo não encontrado no Ticklay.');return false}
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.tkb[data-tk]');if(!b)return;e.preventDefault();e.stopPropagation();
 const fid=+b.dataset.tk;let f=null;try{const g=(typeof rows!=='undefined'?rows:[]).find(r=>r.f&&r.f.fixture.id===fid);f=g&&g.f}catch(x){_ce(x)}
 if(!f){const p=Object.values(LS.get(PK(),{})).find(p=>p&&p.fid===fid);if(p)f={fixture:{id:fid,timestamp:+p.ts||0},teams:{home:{name:p.hn||''},away:{name:p.an||''}}}}
 tkOpen(fid,f)},true);
async function tkCntUI(){const el=typeof document!=='undefined'&&document.getElementById('tkCnt');if(!el||!(window.radar&&window.radar.tk))return;try{const r=await window.radar.tk('count');if(r&&r.ok)el.textContent='· hoje: '+r.n+' de '+r.max+(tkStopped()?' · pausado até amanhã (o site recusou)':'')}catch(e){_ce(e)}}
