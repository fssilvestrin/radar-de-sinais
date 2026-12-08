/* ===== 1.52 · Ajuste automático das estratégias (com travas) =====
   Liga sozinho 4 semanas depois de instalado, se já houver dados (modelo ML treinado e sinais reais conferidos); senão, espera e avisa o motivo.
   Travas: só mexe em limites (nunca tira/põe filtro, nunca o filtro do mercado nem o "Mandante pelo mercado"), até ±10% por ajuste;
   no período recente do backtest o acerto não pode cair, a folga fica em 5+ pts (pior caso da margem) e o volume fica em ±20%;
   no máximo um ajuste por estratégia a cada 30 dias; se os 30 sinais reais seguintes forem piores, desfaz sozinho. Tudo é avisado.
   (var/function: este arquivo é lido depois da primeira montagem da tela) */
var AA_DIAS=28,AA_MIN_SIG=40,AA_PASSO=.10,AA_VOL=.20,AA_INTERV=30*864e5,AA_REV_N=30,aaBusy=false;
function aaSt(){let o=LS.get('rt_autoaj',null);if(!o||typeof o!=='object'){o={since:Date.now(),mode:'auto',on:false,last:{},log:[]};LS.set('rt_autoaj',o)}o.last=o.last||{};o.log=o.log||[];return o}
function aaActive(o){o=o||aaSt();return o.mode==='on'||(o.mode==='auto'&&!!o.on)}
function aaRealSince(t){const lim=ymd(new Date(t));return Object.values(hist()).filter(e=>e&&!e.sh&&e.d>=lim&&(e.r==='g'||e.r==='r')).length}
function aaReady(o){const d=(Date.now()-o.since)/864e5,n=aaRealSince(o.since),ml=typeof ML!=='undefined'&&!!ML;
 const falta=[];if(d<AA_DIAS)falta.push('faltam '+Math.ceil(AA_DIAS-d)+' dias');if(!ml)falta.push('o modelo ML ainda não foi treinado');if(n<AA_MIN_SIG)falta.push('faltam '+(AA_MIN_SIG-n)+' sinais reais conferidos');
 return{ok:!falta.length,falta,n,d}}
function aaFmt(c,v){return fmt(v,c.m)}
/* procura o melhor ajuste de limite dentro das travas (ou null) */
function aaFind(st){const R=revRecs(st);if(!R)return null;const C=st.condicoes||[],c0=revEval(st,C,R.te),t0=revEval(st,C,R.tr);if(c0.n<30||c0.nec==null)return null;let best=null;
 C.forEach((c,i)=>{if(!REV_OPS.has(c.op)||typeof c.v!=='number'||!c.v||revDefines(st,c)||MKTM.has(c.m)||MLM.has(c.m)||c.m==='merc_casa'||c.m==='api_over')return;
  const cv=revCurve(st,C,i,R.tr);if(!cv)return;const cu=cv.find(p=>p.t===+c.v);if(!cu||!cu.n)return;const lim=Math.abs(c.v)*AA_PASSO;
  const ok=cv.filter(p=>p.t!==+c.v&&Math.abs(p.t-c.v)<=lim+1e-9&&Math.abs(p.n/cu.n-1)<=AA_VOL&&p.folga!=null&&p.folga>=REV_FOLGA&&p.lo>=p.nec).sort((a,b)=>b.folga-a.folga);
  for(const p of ok.slice(0,6)){const C2=C.map((q,j)=>j===i?Object.assign({},q,{v:p.t}):q),te=revEval(st,C2,R.te),tr=revEval(st,C2,R.tr);
   if(!te.n||Math.abs(te.n/c0.n-1)>AA_VOL)continue;if(te.acc<c0.acc)continue;if(!(te.folga>=REV_FOLGA&&te.lo>=te.nec))continue;
   const gain=Math.max(te.acc-c0.acc,(te.folga??0)-(c0.folga??0));if(gain<1)continue;if((tr.folga??-99)<(t0.folga??-99))continue;
   if(!best||gain>best.gain)best={i,c,from:c.v,to:p.t,C2,bef:c0,aft:te,gain};break}});
 return best}
async function aaNotify(t){try{toast(t.slice(0,120))}catch(e){_ce(e)}try{if(tgOk())await telegram(t)}catch(e){_ce(e)}}
function aaSave(){LS.set('rt_strats2',strats);try{frzMinor()}catch(e){_ce(e)}try{syncSh()}catch(e){_ce(e)}try{stratsUI()}catch(e){_ce(e)}}
/* desfaz um ajuste se os 30 sinais reais seguintes acertarem menos (3+ pontos) que antes */
async function aaCheckRevert(o){for(const L of o.log){if(L.rev||L.ok||L.kind!=='aj')continue;const st=strats.find(s=>s.id===L.sid);if(!st){L.ok=true;continue}
  const dT=ymd(new Date(L.t)),E=Object.values(hist()).filter(e=>stEntry(st,e)&&(e.r==='g'||e.r==='r')),aft=E.filter(e=>e.d>=dT),bef=E.filter(e=>e.d<dT).slice(-100);if(aft.length<AA_REV_N)continue;
  const aA=aft.filter(e=>e.r==='g').length/aft.length*100,aB=bef.length>=30?bef.filter(e=>e.r==='g').length/bef.length*100:L.accB;
  if(aA<aB-3&&JSON.stringify(st.condicoes)===L.after){st.condicoes=JSON.parse(L.before);L.rev=Date.now();aaSave();
   o.log.unshift({kind:'rev',t:Date.now(),sid:st.id,nome:st.nome,txt:'desfeito: nos '+aft.length+' sinais reais depois do ajuste acertou '+Math.round(aA)+'% (antes '+Math.round(aB)+'%)'});
   await aaNotify('↩️ Ajuste automático desfeito · '+st.nome+': depois do ajuste acertou '+Math.round(aA)+'% em '+aft.length+' sinais reais (antes '+Math.round(aB)+'%). Voltou ao limite anterior.')}
  else L.ok=true}}
async function aaTick(force){if(aaBusy||demo())return;const o=aaSt();if(!force&&o.chk===day())return;aaBusy=true;
 try{o.chk=day();
  if(o.mode==='auto'&&!o.on){const R=aaReady(o);if(R.ok){o.on=true;o.onAt=Date.now();await aaNotify('🔧 Ajuste automático das estratégias ligado: a partir de agora o app ajusta sozinho os limites dos filtros, com travas (acerto não cai, volume ±20%, no máximo um ajuste por estratégia por mês) e avisa cada mudança.')}
   else if(R.d>=AA_DIAS&&(!o.waitAt||Date.now()-o.waitAt>7*864e5)){o.waitAt=Date.now();await aaNotify('⏳ Ajuste automático ainda não ligou: '+R.falta.join(', ')+'. Confiro de novo em uma semana.')}}
  if(aaActive(o)&&btRecs&&btRecs.length){await aaCheckRevert(o);
   for(const st of strats.filter(s=>s.ativo&&!s.sombra&&s.resultado)){if(o.last[st.id]&&Date.now()-o.last[st.id]<AA_INTERV)continue;await new Promise(r=>setTimeout(r,0));
    let F=null;try{F=aaFind(st)}catch(e){logErr('ajuste automático',e)}if(!F)continue;const before=JSON.stringify(st.condicoes);st.condicoes=F.C2;o.last[st.id]=Date.now();
    const L={kind:'aj',t:Date.now(),sid:st.id,nome:st.nome,m:F.c.m,op:F.c.op,from:F.from,to:F.to,accB:Math.round(F.bef.acc*10)/10,accA:Math.round(F.aft.acc*10)/10,nB:F.bef.n,nA:F.aft.n,before,after:JSON.stringify(F.C2)};
    o.log.unshift(L);aaSave();const vol=Math.round((F.aft.n/F.bef.n-1)*100);
    await aaNotify('🔧 Ajuste automático · '+st.nome+': '+(LBL[F.c.m]||F.c.m)+' '+cutTxt(F.c)+' → '+cutTxt(Object.assign({},F.c,{v:F.to}))+' · acerto '+Math.round(F.bef.acc)+'% → '+Math.round(F.aft.acc)+'% · volume '+(vol>0?'+':'')+vol+'% (período recente do backtest).')}}
  o.log=o.log.slice(0,60)}
 catch(e){logErr('ajuste automático',e)}finally{LS.set('rt_autoaj',o);aaBusy=false;try{aaUI()}catch(e){_ce(e)}}}
/* Ajustes: estado e últimos ajustes */
function aaUI(){const el=$('#aaB');if(!el)return;const o=aaSt(),R=aaReady(o),on=aaActive(o),dOn=new Date(o.since+AA_DIAS*864e5).toLocaleDateString('pt-BR');
 const st=o.mode==='off'?'Desligado.':on?'Ligado'+(o.onAt?' desde '+new Date(o.onAt).toLocaleDateString('pt-BR'):'')+'.':'Liga sozinho a partir de '+dOn+(R.ok?'.':' se houver dados ('+esc(R.falta.join(', '))+').');
 const L=o.log.slice(0,5).map(x=>'<li><b>'+esc(x.nome)+'</b> · '+new Date(x.t).toLocaleDateString('pt-BR')+' · '+(x.kind==='rev'?esc(x.txt):esc((LBL[x.m]||x.m)+' '+cutTxt({m:x.m,op:x.op,v:x.from})+' → '+cutTxt({m:x.m,op:x.op,v:x.to}))+' · acerto '+Math.round(x.accB)+'% → '+Math.round(x.accA)+'%'+(x.rev?' · <span class="neg">desfeito</span>':''))+'</li>').join('');
 el.innerHTML='<div class="fld"><label for="fAa">Ajuste automático das estratégias</label><select id="fAa"><option value="auto">Ligar sozinho em 4 semanas (se houver dados)</option><option value="on">Ligado</option><option value="off">Desligado</option></select><small>'+esc(st)+' Só mexe nos limites dos filtros, até ±10%, sem deixar o acerto cair, com o volume em ±20% e no máximo uma vez por mês em cada estratégia. Desfaz sozinho se os sinais reais piorarem.</small></div>'+
  (L?'<ul class="aa-log">'+L+'</ul>':'');$('#fAa').value=o.mode}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='fAa'){const o=aaSt();o.mode=e.target.value;if(o.mode==='on'&&!o.onAt)o.onAt=Date.now();LS.set('rt_autoaj',o);aaUI();if(aaActive(o))setTimeout(()=>aaTick(true),500)}});
