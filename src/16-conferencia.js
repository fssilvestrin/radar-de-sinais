/* ===== conferência de resultados: um lugar só para odd do sinal, resultado em % da banca e fechamento =====
   Usado por Hoje, Mesa, Lista, Desempenho, Minha banca e Telegram. Durante um redesenho (RPC), odds e histórico
   por dia são lidos uma vez só. */
function oddsDay(d){const k='rt_odds_'+d+sfx();if(RPC){const c=RPC.__od||(RPC.__od={});return c[k]||(c[k]=LS.get(k,{}))}return LS.get(k,{})}
var _hbd={g:-1,t:0,I:null};/* var: existe desde o início (a tela é montada antes deste arquivo ser lido) */
function histByDay(){const build=()=>{const I={};for(const [k,e] of Object.entries(hist())){if(!e||!e.d)continue;(I[e.d]=I[e.d]||[]).push([k,e])}return I};if(RPC)return RPC.__hd||(RPC.__hd=build());
 /* fora de um redesenho: reaproveita por até 1 s, e nunca depois de o histórico ser gravado */if(_hbd.I&&_hbd.g===HGEN&&Date.now()-_hbd.t<1000)return _hbd.I;_hbd={g:HGEN,t:Date.now(),I:build()};return _hbd.I}
/* sinal resolvido sem odd real do mercado (conta no acerto, fica fora do resultado) */
function noRealOdd(k,e,B){return!!(e&&e.r&&e.r!=='v'&&!e.sh&&strats.some(s=>s.id===e.s)&&!sigPL(k,e,B))}
/* resultado de um jogo (todos os sinais dele): soma em % da banca, se há odd real, quantos ficaram sem odd e os resultados */
function gamePL(g,h,B){B=B||bets();let pl=0,any=0,nx=0;const R=[];/* 1.66: oportunidades secundárias do jogo também */let A=[];try{if(g.f&&typeof altOf==='function')A=altOf(g)}catch(e){_ce(e)}g.ss.concat(A).forEach(q=>{const e=h[q.k];if(!e||!e.r||!contaNoDia(e))return;/* 1.69: não chegou na odd = fora da conta */if(e.r==='g'||e.r==='r')R.push(e.r);if(e.r==='v')return;const p=sigPL(q.k,e,B);if(p){pl+=p.pl;any=1}else nx++});return{pl,any,nx,R}}
function oddOfEntry(p){const R=oddRec(p);return R&&R.o.m&&R.o.m[R.k]?R.o.m[R.k].o:null}
function oddRec(p){try{const st=strats.find(s=>s.id===p.s),k=st&&mktKey(st);if(!k)return null;const d0=new Date(p.d+'T12:00:00');for(const dd of [0,-1,1]){const d=ymd(new Date(d0.getTime()+dd*864e5)),o=oddsDay(d)[p.fid];if(o&&(o.m&&o.m[k]||o.m0&&o.m0[k]))return{k,o}}return null}catch(e){_ce(e);return null}}
/* 1.77: odds do Lay 0x3 · trading para a conferência: odd do 0x3 em que entrou e odd do 0x2 de antes do jogo (da casa, se houver) */
function trCtx(p){const c={v:p&&p.v||null};try{const o=oddOfEntry(p)||oddFirst(p);if(o>1)c.o=+o;const R=oddRec(p),m=R&&(R.o.m0||R.o.m),m2=R&&R.o.m;const q=(m&&m['cs0:2'])||(m2&&m2['cs0:2']);if(q&&+q.o>1)c.o02=+q.o;/* 1.80: com odds da exchange (Ticklay), valem as dela: lay do 0x3 e back do 0x2 antes do jogo */const x=typeof tkRatio==='function'&&p&&p.fid?tkRatio(p.fid):null;if(x){c.o=x.o3;c.o02=x.o2}}catch(e){_ce(e)}return c}
function oddBk(p){const R=oddRec(p);return R&&R.o.m&&R.o.m[R.k]?R.o.m[R.k].bk||null:null}
function oddFirstBk(p){const R=oddRec(p),m=R&&(R.o.m0||R.o.m);return m&&m[R.k]?m[R.k].bk||null:null}
function oddFirst(p){const R=oddRec(p),m=R&&(R.o.m0||R.o.m);return m&&m[R.k]?+m[R.k].o:null}
function sigCLV(k,e){try{const st=strats.find(s=>s.id===e.s);if(!st)return null;const fid=e.fid??fidOfK(k),cb=closeBk(fid,st),ob=e.ob||e.bk||null;/* só compara odds da mesma casa */let c=closeOdd(fid,st);if(c&&cb&&ob&&cb!==ob)c=null;if(!c&&e.oe>1&&(!e.bk||!ob||e.bk===ob))c=+e.oe;let o=e.o0>1?+e.o0:null;if(!o&&e.mv!=null&&e.oe>1)o=+e.oe/(1+e.mv/100);if(!(o>1)||!(c>1))return null;return(isLay(st)?c/o-1:o/c-1)*100}catch(e){return null}}
/* 1.67: com entrada anotada, o resultado sai da sua odd e da sua stake (também antes de a Banca ser atualizada); sem entrada, da odd do mercado antes do jogo */
function sigPL(k,e,B){const b=(B||bets()).find(x=>x.k===k);
 if(b&&betDone(b))return{pl:betPL(b),src:'sua entrada na banca',odd:+b.oi>1?+b.oi:null,st:+b.st||null};
 if(b&&+b.oi>1&&e&&(e.r==='g'||e.r==='r'||e.r==='v')){const x=Object.assign({},b,{res:e.r});if(e.pl!=null)x.plp=e.pl;else delete x.plp;return{pl:e.r==='v'?0:betPL(x),src:'sua entrada na banca',odd:+b.oi,st:+b.st||null}}
 if(!e||!e.r)return null;const st=strats.find(s=>s.id===e.s);if(!st)return null;
 const C=bkCfg(),c=(+cfg.comissao||0)/100,lay=isLay(st),stake=lay?+C.lay||5:+C.stake||2;
 let odd=e.oe!=null?e.oe:oddOfEntry({s:e.s,d:e.d,fid:e.fid??+String(k).split(':')[0]}),src='odd do mercado antes do jogo';
 /* sem odd real do mercado, o sinal não entra no resultado (a odd justa do próprio modelo deixaria a conta otimista) */
 if(!(odd>1))return null;let u;
 u=unitOf(st,e.r,e.pl,odd);if(u==null)return null;
 return{pl:stake*u,src,odd}}
function dayPL(d,filterFn,betSel,onlyK){const h=hist(),hid=new Set(LS.get('rt_hide_'+d,[])),B=bets(),pend=LS.get(PK(),{});let pl=0,n=0,src={};
 (histByDay()[d]||[]).forEach(([k,e])=>{if(!contaNoDia(e)||onlyK&&!onlyK.has(k)||filterFn&&!filterFn(e))return;const r=sigPL(k,e,B);if(!r)return;pl+=r.pl;n++;src[r.src]=(src[r.src]||0)+1});
 const keys=new Set(Object.keys(h)),bs=betSel===undefined?(filterFn?'none':'all'):betSel;B.forEach(b=>{if(b.d!==d||!betDone(b)||b.k&&keys.has(b.k)||bs==='none'||bs!=='all'&&!(Array.isArray(bs)?bs.includes(b.sid):b.sid===bs))return;pl+=betPL(b);n++;src['sua entrada na banca']=(src['sua entrada na banca']||0)+1});
 const ab=Object.entries(pend).filter(([k,p])=>p.d===d&&!p.sh&&!h[k]&&(!onlyK||onlyK.has(k))).length;return{pl,n,ab,src}}

/* ===== atualização incremental da tela: só troca o que mudou (mantém rolagem, foco, animações e a borda do Hot sem reiniciar) ===== */
function _mKey(n){return n.nodeType===1?(n.getAttribute('data-fid')||n.getAttribute('data-k')||n.getAttribute('data-msf')||n.id||null):null}
function _morph(a,b){if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){a.replaceWith(b);return}
 if(a.nodeType!==1){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return}
 if(a.isEqualNode(b))return;
 for(const at of [...a.attributes])if(!b.hasAttribute(at.name))a.removeAttribute(at.name);
 for(const at of [...b.attributes])if(a.getAttribute(at.name)!==at.value)a.setAttribute(at.name,at.value);
 _morphKids(a,b)}
function _morphKids(a,b){const A=[...a.childNodes],N=[...b.childNodes];
 if(A.length===N.length&&A.every((n,i)=>n.nodeName===N[i].nodeName&&_mKey(n)===_mKey(N[i]))){A.forEach((n,i)=>_morph(n,N[i]));return}
 const M=new Map();A.forEach(n=>{const k=_mKey(n);if(k)M.set(n.nodeName+'#'+k,n)});
 const out=N.map(n=>{const k=_mKey(n),o=k&&M.get(n.nodeName+'#'+k);if(o){M.delete(n.nodeName+'#'+k);_morph(o,n);return o}return n});
 a.replaceChildren(...out)}
function setHTML(el,html){if(!el)return;if(!el.firstChild){el.innerHTML=html;return}const t=document.createElement('template');t.innerHTML=html;
 try{const w=document.createElement(el.nodeName);w.appendChild(t.content);_morphKids(el,w)}catch(e){_ce(e);el.innerHTML=html}}
