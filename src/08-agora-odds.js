/* painel "Agora": o que fazer neste momento */
function agoraUI(){const el=$('#agora');if(!el)return;if(viewDay!==day()){el.innerHTML='';AG={A:[],X:[],W:[],P:[],xp:''};return}const now=Date.now()/1000,H=hist(),A=[],X=[],W=[],P=[];
 (sigs||[]).forEach(s=>{const k=s.k,e=H[k];if(e&&e.r)return;const st=s.st,lv=LV[s.f.fixture.id],live=lv&&LIVE.includes(lv.st),ent=lvEntered(k),jogo=esc(s.f.teams.home.name+' x '+s.f.teams.away.name),lay=isLay(st);
  if(live){const el2=lv.st==='HT'?45:+lv.el||0,pl=lv.H+'x'+lv.A+' '+el2+"'";
   if(!ent){const fj=fairLive(s),lo=lvOdd(s),mn=+st.odd_media>1?+st.odd_media:null,win=(st.resultado||{}).tipo==='over_ht'?el2<=38:el2<=80;
    if(lo&&fj&&win&&(lay?lo<=fj&&(!mn||lo<=mn):lo>=fj&&(!mn||lo>=mn)))A.push('<li class="ag-e"><b>'+ICO.enter+esc(st.nome)+'</b><span>'+jogo+' · '+pl+' · '+oddBR(lo)+' (justa '+oddBR(fj)+')</span><button type="button" class="ent" data-ent="'+esc(k)+'">Entrei '+oddBR(lo)+' · '+String(stakeOf(s,lo)).replace('.',',')+'%</button></li>')}
   if(ent==='e'&&hasExit(st)){const r=st.resultado||{};(r.saidas||[]).forEach(x=>{if(x.tipo==='min'&&el2>=x.min-8&&el2<=x.min+5&&lv.H===x.placar[0]&&lv.A===x.placar[1])X.push('<li class="ag-x"><b>'+ICO.exit+(el2>=x.min?'Sair agora':'Saída aos '+x.min+"'")+' · '+esc(st.nome)+'</b><span>'+jogo+' · '+pl+' · regra: '+x.res+'%</span></li>')});
    if(r.tipo==='lay_placar'){const p=pLive(st,s.v,lv),p0=pPre(st,s.v);if(p!=null&&p0!=null&&p>=.22&&p>=p0*1.8)X.push('<li class="ag-x"><b>'+ICO.fire+'Risco subindo · '+esc(st.nome)+'</b><span>'+jogo+' · '+pl+' · chance do '+r.placar.join('x')+' '+Math.round(p*100)+'% (antes '+Math.round(p0*100)+'%)</span></li>')}}}
  if(!ent){const S=lvStatus(s);if(S&&S.lvl!=='ok')W.push('<li class="ag-w '+S.lvl+'"><b>'+(S.lvl==='cancel'?ICO.stop+'Cancelado':ICO.warn+'Atenção')+' · '+esc(st.nome)+'</b><span>'+jogo+' · '+esc(S.why.join(' · '))+'</span></li>')}
  const ko=s.f.fixture.timestamp;if(ko>now&&ko-now<=30*60&&!ent)P.push('<li><b>'+hm(ko)+' · '+esc(st.nome)+'</b><span>'+jogo+'</span></li>')});
 const E=expNow(),lt=+cfg.expDia||20,xp=E.tot>0?'<span class="ag-exp'+(E.tot>lt?' wa':'')+'">Aberto: '+String(+E.tot.toFixed(1)).replace('.',',')+'% de '+lt+'%</span>':'';
 AG={A,X,W,P,xp};setTimeout(msRefreshRight,0);
 const blk=(t,L)=>L.length?'<div class="ag-b"><h4>'+t+'</h4><ul>'+L.join('')+'</ul></div>':'';
 if(!A.length&&!X.length&&!W.length&&!P.length){const nx=(sigs||[]).map(s=>s.f.fixture.timestamp).filter(t=>t>now).sort((a,b)=>a-b)[0];el.innerHTML='<div class="agora calm"><b>Agora</b><span>Nada para fazer agora'+(nx?' · próximo jogo às '+hm(nx):'')+'</span>'+xp+'</div>';return}
 el.innerHTML='<div class="agora"><div class="ag-h"><b>Agora</b>'+xp+'</div><div class="ag-g">'+blk('Sair',X)+blk('Entrar'+(A.length&&!lvCalOk()?' <small class="dim" title="O modelo ao vivo ainda não foi conferido em '+LVN+' jogos gravados (Análises › Ao vivo). Até lá, use como informação.">· ao vivo em teste</small>':''),A)+blk('Mudou o cenário',W)+blk('Próximos 30 min',P)+'</div></div>'}
/* linha do tempo do dia */
/* celular: o Radar serve uma página simples na rede de casa (Ajustes › Celular) */
/* 1.82 · celular: tudo o que vai além da lista. Cada parte é protegida: se uma falhar, o resto segue. */
const mobTry=(f,d)=>{try{return f()}catch(e){_ce(e);return d}};
function mobExtra(s,gr,H,e){const st=s.st,fid=s.f.fixture.id,lay=isLay(st),P=LS.get(PK(),{})[s.k]||null,o={};
 o.sc=[SCOL[st.id]||scol(st),SCOL_L[st.id]||scol(st)];o.niv=st.nivel||'p';o.sid=st.id;o.dica=st.dica||null;
 o.plan=mobTry(()=>saidaTxt(st)||'','');
 const sai=P&&P.sai;if(sai&&!(e&&e.r))o.out=mobTry(()=>st.resultado&&st.resultado.trading?(sai.o02?'Zebra marcou ('+sai.pl+') → sair na odd do 0x2 (~'+oddBR(sai.o02)+')':'0x0 no intervalo → sair com o green parcial'):'Saída do método: '+sai.pl+(sai.m?' aos '+sai.m+"'":''),null);
 if(o.out)o.outT=sai.t||null;
 o.ex=mobTry(()=>{if(typeof tkOn!=='function'||!tkOn()||s.past)return null;const k=mktKey(st),x=tkOdd(fid,k);if(!x)return null;const v=lay?x.l:x.b;if(!(v>1))return null;
  const O=oddsOf(s,H),q=st.id==='lay03t'?tkRatio(fid):null;return{v,b:x.b||null,l:x.l||null,dir:tkDir(fid,k,lay)||null,val:!!tkVal(v,O.ref,lay),R:q?Math.round(q.R*100)/100:null,Rc:q?(q.R<=CQ_IDEAL?'g':q.R<=CQ_LIM?'y':'r'):null,t:x.t}},null);
 o.tk=mobTry(()=>{if(typeof tkGet!=='function')return null;const r=tkGet(fid);return r&&r.id?tkUrl(r.id):null},null);
 o.stk=mobTry(()=>{if(e&&e.r)return null;const v=moStakeDef(s,oddsOf(s,H));return v>0?Math.round(v*10)/10:null},null);
 o.det=mobTry(()=>{const c=s.ctx||{},T=t=>t?{rk:t.rank||null,ap:t.ap!=null?t.ap:null,fm:t.fm||''}:null,P2=presBlocks(fid,s.v),ho=holdOf(s);
  return{h:T(c.h),a:T(c.a),hn:s.f.teams.home.name,an:s.f.teams.away.name,pz:P2?{el:P2.el,B:P2.B.map(b=>b?[+(b.h/(b.eh||1)).toFixed(2),+(b.a2/(b.ea||1)).toFixed(2)]:null)}:null,hold:ho?{p:Math.round(ho.p*100),pl:ho.pl,ate:ho.ate}:null}},null);
 return o}
/* resumo de hoje: greens, reds, resultado em % da banca (o mesmo da aba Desempenho) */
function mobSum(){return mobTry(()=>{const d=day(),B=bets();let g=0,r=0;(histByDay()[d]||[]).forEach(([k,e])=>{if(!contaNoDia(e))return;if(e.r==='g')g++;else if(e.r==='r')r++});const P=dayPL(d);return{g,r,pl:Math.round(P.pl*100)/100,ab:P.ab}},null)}
/* últimos 7 dias por estratégia (só sinais que contam no dia); guardado por 1 min */
let _mwk={t:0,v:null};function mobWeek(){if(Date.now()-_mwk.t<60e3)return _mwk.v;_mwk={t:Date.now(),v:mobTry(()=>{const I=histByDay(),B=bets(),R={};
 for(let i=0;i<7;i++){const d=ymd(new Date(Date.now()-i*864e5));(I[d]||[]).forEach(([k,e])=>{if(!contaNoDia(e)||!e.r||e.r==='v')return;const st=strats.find(x=>x.id===e.s);if(!st)return;
  const a=R[st.id]||(R[st.id]={n:st.nome,c:[SCOL[st.id]||scol(st),SCOL_L[st.id]||scol(st)],g:0,r:0,pl:0});if(e.r==='g')a.g++;else if(e.r==='r')a.r++;const q=sigPL(k,e,B);if(q)a.pl+=q.pl})}
 return Object.values(R).map(a=>(a.pl=Math.round(a.pl*100)/100,a)).sort((a,b)=>(b.g+b.r)-(a.g+a.r))},[])};return _mwk.v}
/* quase sinais (hoje e amanhã): o que faltou, em texto simples */
let _mqs={t:0,v:null};function mobQs(){if(Date.now()-_mqs.t<60e3)return _mqs.v;_mqs={t:Date.now(),v:mobTry(()=>{const pick=dk=>(mobTry(()=>qsItems(dk),[])||[]).slice(0,40).map(x=>{const G=qsGap(x.val,x.op,x.thr,x.m);return{j:x.j,lg:x.lg||'',ko:x.ts||null,st:x.st.nome,c:[SCOL[x.st.id]||scol(x.st),SCOL_L[x.st.id]||scol(x.st)],lbl:G.lbl,txt:String(G.txt||'').replace(/<[^>]*>/g,''),stat:x.stat,sc:x.sc}}).sort((a,b)=>(a.ko||0)-(b.ko||0));return{h:pick('h'),n:pick('n')}},null)};return _mqs.v}
/* sinais de amanhã (prévia) */
function mobTmr(){return mobTry(()=>(tmrSigs||[]).slice(0,60).map(s=>({j:s.f.teams.home.name+' x '+s.f.teams.away.name,lg:lgName(s.f),ko:s.f.fixture.timestamp,st:s.st.nome,dica:s.st.dica||null,c:[SCOL[s.st.id]||scol(s.st),SCOL_L[s.st.id]||scol(s.st)],niv:s.st.nivel||'p'})).sort((a,b)=>a.ko-b.ko),[])}
let mobT=0;function mobPush(){if(!DESK||!cfg.mobOn||!window.radar.mobPush)return;if(Date.now()-mobT<4000)return;mobT=Date.now();try{const H=hist(),now=Date.now()/1000;
 const GR={};(sigs||[]).forEach(s=>{const id=s.f.fixture.id;(GR[id]=GR[id]||{id,ss:[]}).ss.push(s)});ALTM=null;
 /* 1.66: oportunidades secundárias dos jogos do dia também vão para o celular */
 const A=[];try{Object.values(GR).forEach(gr=>{const s0=gr.ss[0];altOf(Object.assign({f:s0.f,ctx:s0.ctx},gr),day()).forEach(a=>{a.alt=true;A.push(a)})})}catch(e){_ce(e)}
 const L=(sigs||[]).concat(A).map(s=>{const lv=LV[s.f.fixture.id],gr=GR[s.f.fixture.id],e=H[s.k],lo=lvOdd(s),m=mktOf(s),S=lvStatus(s);return{k:s.k,alt:!!s.alt,ko:s.f.fixture.timestamp,j:s.f.teams.home.name+' x '+s.f.teams.away.name,lg:lgName(s.f),st:s.st.nome,lay:isLay(s.st),fz:s.fz,
  pl:lv&&(LIVE.includes(lv.st)||FIN.includes(lv.st))?lv.H+'x'+lv.A+(LIVE.includes(lv.st)?' '+(lv.st==='HT'?'INT':lv.el+"'"):' fim'):null,fj:(fairLive(s)||fairOf(s)||null),mn:+s.st.odd_media||(isLay(s.st)?layOdd(s.st):null),ini:iniOf(s),o:lo||(m?m.o:null),ol:!!lo,r:e&&e.r||null,ent:lvEntered(s.k)||null,stt:S&&S.lvl!=='ok'?S.lvl:null,why:S?S.why.join(' · '):'',
  /* 1.82: celular igual ao app (cores, nível, saída, exchange, stake, detalhes) */...mobExtra(s,gr,H,e),
  /* 1.49: Hot, chance de gol em 10' e se a odd está dentro da entrada (igual ao app) */hot:(()=>{try{return!!hotOf(gr)}catch(_){return false}})(),g10:(()=>{const p=g10Of(gr);return p!=null?Math.round(p*100):null})(),en:(()=>{try{if(e&&e.r)return null;const O=oddsOf(s,H);return O.inLim==null?null:O.inLim?'in':'out'}catch(_){return null}})()}}).sort((a,b)=>a.ko-b.ko);
 window.radar.mobPush(JSON.stringify({t:Date.now(),d:day(),L,exp:expNow().tot,v:2,sum:mobSum(),wk:mobWeek(),qs:mobQs(),tm:mobTmr(),com:+cfg.comissao||0}))}catch(e){logErr('celular',e)}}

/* odds do mercado e desfalques (só jogos com sinal) */
const OK=()=>'rt_odds_'+day()+sfx(),IK=()=>'rt_inj_'+day()+sfx();
function mktKey(st){const r=st.resultado||{};if(r.tipo==='btts')return'btts';if(r.tipo==='over_ht')return'ht'+r.linha;if(r.tipo==='over_ft')return'ft'+r.linha;if(r.tipo==='lay_placar')return'cs'+(r.placar||[]).join(':');if(r.tipo==='casa_vence')return'home';if(r.tipo==='under_ft')return'fu'+r.linha;if(r.tipo==='btts_nao')return'bttsno';if(r.tipo==='over_2t')return'st'+r.linha;return null}
function parseOdds(resp){const bks=(resp&&resp[0]&&resp[0].bookmakers)||[],pref=[/betfair/i,/pinnacle/i,/bet365/i],rk2=b=>{const i=pref.findIndex(r=>r.test(b.name||''));return i<0?9:i},m={};
 const av={};bks.slice().sort((a,b)=>rk2(a)-rk2(b)).forEach(bk=>(bk.bets||[]).forEach(bt=>{const n=String(bt.name||'');(bt.values||[]).forEach(o=>{const val=String(o.value),odd=parseFloat(o.odd);if(!isFinite(odd))return;let k=null;
  if(n==='Both Teams Score'&&val==='Yes')k='btts';else if(n==='Both Teams Score'&&val==='No')k='bttsno';else if(n==='Goals Over/Under'&&/^Under [\d.]+$/.test(val))k='fu'+parseFloat(val.slice(6));else if(/Over\/Under.*Second Half/i.test(n)&&/^Over [\d.]+$/.test(val))k='st'+parseFloat(val.slice(5));else if(n==='Goals Over/Under'&&/^Over [\d.]+$/.test(val))k='ft'+parseFloat(val.slice(5));else if(n==='Goals Over/Under First Half'&&/^Over [\d.]+$/.test(val))k='ht'+parseFloat(val.slice(5));else if(n==='Exact Score'&&/^\d+:\d+$/.test(val))k='cs'+val;else if(n==='Match Winner'&&val==='Home')k='home';else if(n==='Match Winner'&&val==='Draw')k='draw';else if(n==='Match Winner'&&val==='Away')k='away';
  if(k){(av[k]=av[k]||[]).push(odd);if(!m[k])m[k]={o:odd,bk:bk.name}}})}));for(const k in m){const a=av[k]||[];if(a.length>1){m[k].avg=+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2);m[k].n=a.length}}return m}
const budgetOk=n=>rc()+n<=(+cfg.limite||100)-reserva()-2;
const planBlocked=e=>/Free plans?|do not have access|not available|plan/i.test(e&&e.message||'');
async function fetchOdds(list,force){if(!cfg.oddsOn||!list.length)return 0;const ok=LS.get(OK(),{});let n=0;
 const ids=[...new Set(list.map(s=>s.f.fixture.id))].filter(id=>force||!ok[id]);
 for(const id of ids){
  if(demo()){const m={};list.filter(x=>x.f.fixture.id===id).forEach(x=>{const k=mktKey(x.st),fj=fairOf(x);if(k&&fj)m[k]={o:+(fj*(0.86+((id*7+k.length*3)%32)/100)).toFixed(2),bk:'Betfair'}});ok[id]={t:Date.now(),m};continue}
  if(LS.get('rt_odds_blocked','')===day()||!budgetOk(1))break;
  try{const r=await api('odds?fixture='+id),pv=ok[id];let m0=pv&&(pv.m0||pv.m),t0=pv&&(pv.t0||pv.t);
   if(!m0){try{const db=await idb.get('odds:'+day()),q=db&&db[id];if(q){m0={};for(const kk in q.o)m0[kk]={o:q.o[kk]};t0=q.t}}catch(e){_ce(e)}}
   const mm=parseOdds(r);ok[id]={t:Date.now(),m:mm,m0:m0||mm,t0:t0||Date.now()};oddsSave(id,mm);n++}catch(e){if(planBlocked(e)){LS.set('rt_odds_blocked',day());toast('As odds do mercado não vieram no seu plano da API')}break}}
 LS.set(OK(),ok);return n}
async function fetchInj(id){const inj=LS.get(IK(),{});if(inj[id])return;
 if(demo()){const s=sigs.find(x=>x.f.fixture.id===id);if(!s)return;inj[id]=id%2?[{t:s.f.teams.home.id,n:'J. Silva',ty:'Missing Fixture',re:'Lesão'},{t:s.f.teams.away.id,n:'R. Costa',ty:'Questionable',re:'Dúvida física'}]:[];LS.set(IK(),inj);return}
 if(LS.get('rt_inj_blocked','')===day()||!budgetOk(1))return;
 try{const r=await api('injuries?fixture='+id);inj[id]=(r||[]).map(x=>({t:x.team?.id,p:x.player?.id,n:x.player?.name,ty:x.player?.type,re:x.player?.reason}));LS.set(IK(),inj)}catch(e){if(planBlocked(e))LS.set('rt_inj_blocked',day())}}
const LK=()=>'rt_lu_'+day()+sfx();
async function fetchLu(id){const lu=LS.get(LK(),{});if(lu[id])return true;
 if(demo()){const s=sigs.find(x=>x.f.fixture.id===id);if(!s)return false;const nm=['Silva','Souza','Costa','Lima','Rocha','Alves','Pereira','Gomes','Ribeiro','Martins','Araújo'];
  lu[id]=[[s.f.teams.home.id,'4-3-3'],[s.f.teams.away.id,'4-2-3-1']].map(([t,fm],k)=>({t,fm,xi:nm.map((n,i)=>String.fromCharCode(65+(i*3+k*5)%26)+'. '+n)}));LS.set(LK(),lu);return true}
 if(LS.get('rt_lu_blocked','')===day()||!budgetOk(1))return false;
 try{const r=await api('fixtures/lineups?fixture='+id);if(!r||!r.some(x=>(x.startXI||[]).length))return false;
  lu[id]=r.map(x=>({t:x.team?.id,fm:x.formation||'',xi:(x.startXI||[]).map(p=>p.player?.name).filter(Boolean),xid:(x.startXI||[]).map(p=>p.player?.id).filter(Boolean)}));LS.set(LK(),lu);return true}
 catch(e){if(planBlocked(e))LS.set('rt_lu_blocked',day());return false}}
function luOf(f){const L=LS.get(LK(),{})[f.fixture.id];if(!L)return null;const g=t=>L.find(x=>x.t===t);return{h:g(f.teams.home.id),a:g(f.teams.away.id)}}
function luHtml(f){const L=luOf(f);if(!L||(!L.h&&!L.a))return'';const side=(t,x)=>x?'<span><em>'+esc(t.name)+(x.fm?' · '+esc(x.fm):'')+'</em>'+(x.chg>=0?' <b class="rot'+(x.chg>=4?' wa':'')+'">'+esc(rotTxt(x))+'</b>':'')+'<br>'+esc(x.xi.join(', '))+'</span>':'';
 const rs=[L.h&&L.h.chg>=0?f.teams.home.name+' '+(L.h.chg?'+'+L.h.chg:'='):'',L.a&&L.a.chg>=0?f.teams.away.name+' '+(L.a.chg?'+'+L.a.chg:'='):''].filter(Boolean);
 return '<details class="lu"><summary><b>Escalações confirmadas</b>'+(L.h&&L.h.fm&&L.a&&L.a.fm?' <span class="dim">'+esc(L.h.fm)+' × '+esc(L.a.fm)+'</span>':'')+([L.h,L.a].some(x=>x&&x.chg>=4)?' <span class="rotw">time mexido</span>':'')+'</summary>'+side(f.teams.home,L.h)+side(f.teams.away,L.a)+'</details>'}
function luTxt(f){const L=luOf(f);if(!L||(!L.h&&!L.a))return'';const side=(t,x)=>x?'\n'+t.name+(x.fm?' ('+x.fm+')':'')+(x.chg>=0?' — '+rotTxt(x):'')+': '+x.xi.join(', '):'';return '\n\n📋 Escalações'+side(f.teams.home,L.h)+side(f.teams.away,L.a)}
/* avisa quando a odd do mercado passa a ter valor */
async function oddsStep(id){const list=sigs.filter(s=>s.f.fixture.id===id),prev=new Map(list.map(s=>[s.k,valOf(s)]));await fetchOdds(list,true);
 const vk='rt_valnt_'+day()+sfx(),sent=new Set(LS.get(vk,[])),hid=new Set(LS.get('rt_hide_'+day(),[]));
 {const lost=list.filter(s=>!hid.has(s.k)&&sent.has(s.k)&&prev.get(s.k)===true&&valOf(s)===false),lk='rt_vallost_'+day()+sfx(),ls=new Set(LS.get(lk,[])),nl=lost.filter(s=>!ls.has(s.k));
  if(nl.length&&!demo()&&tgOk()&&cfg.tgPerdeu&&!deskPaused){const f=nl[0].f;await telegram('⚠️ Perdeu o valor ('+hm(f.fixture.timestamp)+')\n'+f.teams.home.name+' x '+f.teams.away.name+'\n\n'+nl.map(s=>{const m=mktOf(s),fj=fairOf(s);return s.st.nome+': '+m.bk+' '+oddBR(m.o)+(fj?' (justa '+oddBR(fj)+')':'')}).join('\n'));nl.forEach(s=>ls.add(s.k));LS.set(lk,[...ls])}}
 const fl=list.filter(s=>!hid.has(s.k)&&!sent.has(s.k)&&valOf(s)===true&&prev.get(s.k)!==true);if(!fl.length)return;
 const f=fl[0].f,tx=fl.map(s=>{const m=mktOf(s),fj=fairOf(s);return s.st.nome+': mercado '+oddBR(m.o)+(fj?' (justa '+oddBR(fj)+')':'')}).join('\n');
 deskNotify('Odd com valor agora · '+f.teams.home.name+' × '+f.teams.away.name,tx,id);
 if(!demo()&&tgOk()&&cfg.tgAntes&&!deskPaused)telegram('💰 Odd com valor agora ('+hm(f.fixture.timestamp)+')\n'+f.teams.home.name+' x '+f.teams.away.name+'\n'+lgName(f)+'\n\n'+tx);
 fl.forEach(s=>sent.add(s.k));LS.set(vk,[...sent])}
let preBusy=false;
async function preTick(){if(preBusy||busy||demo()||!sigs.length)return;preBusy=true;
 try{const now=Date.now()/1000,hid=new Set(LS.get('rt_hide_'+day(),[])),D=k=>new Set(LS.get(k+day()+sfx(),[])),d1=D('rt_prechk_'),d2=D('rt_prechk2_'),dl=D('rt_luchk_'),lt=LS.get('rt_lutry_'+day(),{});
  const ids=[...new Set(sigs.filter(s=>!hid.has(s.k)).map(s=>s.f.fixture.id))];let ch=false;
  for(const id of ids){const ko=sigs.find(s=>s.f.fixture.id===id).f.fixture.timestamp,left=ko-now;
   if(cfg.oddsOn&&left<=65*60&&left>16*60&&!d1.has(id)){await oddsStep(id);await fetchInj(id);await fetchTop(sigs.find(s=>s.f.fixture.id===id).f);d1.add(id);LS.set('rt_prechk_'+day()+sfx(),[...d1]);ch=true}
   if(cfg.oddsOn&&left<=16*60&&left>60&&!d2.has(id)){await oddsStep(id);if(!d1.has(id)){await fetchInj(id);await fetchTop(sigs.find(s=>s.f.fixture.id===id).f);d1.add(id);LS.set('rt_prechk_'+day()+sfx(),[...d1])}d2.add(id);LS.set('rt_prechk2_'+day()+sfx(),[...d2]);ch=true}
   if(cfg.luOn!==false&&left<=40*60&&left>-10*60&&!dl.has(id)&&Date.now()-(lt[id]||0)>(isPro()?5:15)*60000){lt[id]=Date.now();LS.set('rt_lutry_'+day(),lt);
    const ok=await fetchLu(id);if(ok&&(isPro()||demo()))await rotFor(id);if(ok||!isPro()&&left<=25*60||left<=0){dl.add(id);LS.set('rt_luchk_'+day()+sfx(),[...dl])}if(ok)ch=true}}
  if(ch&&!document.querySelector('.more[open]'))render()}catch(e){_ce(e)}finally{preBusy=false}}
/* odd justa = 1 ÷ probabilidade do modelo, corrigida pelo backtest (quando há 150+ jogos: frequência real ÷ prevista) */
const calibK=st=>{const c=LS.get('rt_calib',{})[st.id];return c&&c.n>=150?c.k:1};
/* 1.33: com a odd do mercado do jogo, a justa vira a previsão combinada modelo + mercado (Análises › Modelo × mercado) */
function fairOf(s){const fj=fairModel(s);if(fj==null||cfg.mixOn===false||!s.f||s.past)return fj;const pk=typeof tkProb==='function'?tkProb(s):null;if(pk)return 1/pMixP(s.st,1/fj,pk);const m=mktOf(s);if(!m||!(m.o>1))return fj;return 1/pMix(s.st,1/fj,m.o)}
function mktOf(s){if(s.past)return null;const k=mktKey(s.st),o=LS.get(OK(),{})[s.f.fixture.id];return k&&o&&o.m&&o.m[k]?o.m[k]:null}
const oddBR=x=>(+x).toFixed(2).replace('.',',');
function injList(f){const inj=LS.get(IK(),{})[f.fixture.id];if(!inj)return null;const side=t=>inj.filter(x=>x.t===t).map(x=>x.n+(x.re?' ('+String(x.re).toLowerCase()+')':'')+(x.ty==='Questionable'?' — dúvida':''));return{h:side(f.teams.home.id),a:side(f.teams.away.id)}}
function injHtml(f){const L=injList(f);if(!L)return'';if(!L.h.length&&!L.a.length)return'<div class="inj none">Sem desfalques informados pela API</div>';
 return '<div class="inj"><b>Desfalques</b>'+(L.h.length?'<span><em>'+esc(f.teams.home.name)+'</em> '+esc(L.h.join(', '))+'</span>':'')+(L.a.length?'<span><em>'+esc(f.teams.away.name)+'</em> '+esc(L.a.join(', '))+'</span>':'')+'</div>'}
function injTxt(f){const L=injList(f);if(!L||(!L.h.length&&!L.a.length))return'';return '\n\n🚑 Desfalques'+(L.h.length?'\n'+f.teams.home.name+': '+L.h.join(', '):'')+(L.a.length?'\n'+f.teams.away.name+': '+L.a.join(', '):'')}
/* perda real na saída dos lays */
const TRK='rt_trades'+sfx();let trK=null;
const perdaDe=(oi,oo)=>oi>1&&oo>1?Math.round((oi/oo-1)/(oi-1)*1000)/10:null;
function trHtml(s){const t=LS.get(TRK,{})[s.k];
 if(trK===s.k)return '<div class="trf"><label>Odd do lay <input type="number" step="0.01" min="1.01" id="trI" value="'+esc(t?.oi??'')+'"></label><label>Odd da saída <input type="number" step="0.01" min="1.01" id="trO" placeholder="não saí" value="'+esc(t?.oo??'')+'"></label><button type="button" class="sm pri" data-trs="'+esc(s.k)+'">Salvar</button><button type="button" class="sm ghost" data-trc="1">Cancelar</button></div>';
 if(!t)return'';return '<div class="trs">Seu trade: lay a '+oddBR(t.oi)+(t.oo?' · saída a '+oddBR(t.oo)+(t.p>=0?' · perda de '+String(t.p).replace('.',',')+'% da responsabilidade':' · saiu no lucro'):' · sem saída')+'</div>'}
function trUI(){const el=$('#trB');if(!el)return;const T=Object.values(LS.get(TRK,{}));
 const rowsT=strats.filter(isLay).map(st=>{const e=T.filter(t=>t.s===st.id&&t.p!=null);if(!e.length)return'';const avg=Math.max(0,Math.round(e.reduce((a,t)=>a+t.p,0)/e.length));
  return '<div class="trrow"><span><b>'+esc(st.nome)+'</b> · perda média na saída de <b>'+avg+'%</b> em '+e.length+(e.length===1?' saída anotada':' saídas anotadas')+' · hoje o cálculo usa '+(+st.perda_saida||50)+'%</span>'+(Math.abs(avg-(+st.perda_saida||50))>=1?'<button type="button" class="sm" data-useperda="'+esc(st.id)+'" data-pv="'+avg+'">Usar '+avg+'%</button>':'<span class="dim">já em uso</span>')+'</div>'}).join('');
 el.innerHTML=rowsT||'<p class="note" style="margin:0">Nenhuma saída anotada ainda. No cartão de um lay, abra o menu ⋯ → “Anotar odds do trade” depois de sair.</p>'}
/* resumos no Telegram */
function resumoTxt(d){const H=Object.values(hist()).filter(e=>!e.sh),h=H.filter(e=>e.d===d),pend=Object.values(LS.get(PK(),{})).filter(e=>e.d===d&&!e.sh),g=h.filter(e=>e.r==='g').length;
 if(!h.length&&!pend.length)return null;const by={},B=bets();Object.entries(hist()).filter(([kk,e])=>e.d===d&&!e.sh&&e.r).forEach(([kk,e])=>{const k=e.n||e.s;(by[k]=by[k]||{n:0,g:0,pl:0});by[k].n++;if(e.r==='g')by[k].g++;const q=sigPL(kk,e,B);if(q)by[k].pl+=q.pl});const DP=dayPL(d);
 const w0=ymd(new Date(new Date(d+'T12:00').getTime()-6*864e5)),w=H.filter(e=>e.d>=w0&&e.d<=d),wg=w.filter(e=>e.r==='g').length;
 return '📊 Resumo de '+new Date(d+'T12:00').toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'})+'\n\n'+(h.length+pend.length)+' sinais'+((n=>n?' ('+n+(n===1?' oportunidade secundária':' oportunidades secundárias')+')':'')([...h,...pend].filter(e=>e.alt).length))+' · ✅ '+g+' Green · ❌ '+(h.length-g)+' Red'+(pend.length?' · ⏳ '+pend.length+' sem resultado':'')+(h.length?'\nAcerto do dia: '+Math.round(g/h.length*100)+'%':'')+(DP.n?'\nResultado: '+plTxt(DP.pl)+' da banca':'')+
  (h.length?'\n\n'+Object.entries(by).map(([k,o])=>'• '+k+': '+o.g+'/'+o.n+' · '+plTxt(o.pl)).join('\n'):'')+(w.length?'\n\nÚltimos 7 dias: '+Math.round(wg/w.length*100)+'% ('+wg+'/'+w.length+')':'')}
function semanaTxt(end){const t=new Date(end+'T12:00').getTime(),e0=ymd(new Date(t-6*864e5)),p0=ymd(new Date(t-13*864e5)),all=Object.values(hist()).filter(e=>!e.sh);
 const cur=all.filter(e=>e.d>=e0&&e.d<=end),prev=all.filter(e=>e.d>=p0&&e.d<e0);if(!cur.length)return null;
 const st=a=>{const o={};a.forEach(e=>{const k=e.n||e.s;(o[k]=o[k]||{n:0,g:0});o[k].n++;if(e.r==='g')o[k].g++});return o},c=st(cur),p=st(prev),g=cur.filter(e=>e.r==='g').length;
 const L=Object.entries(c).map(([k,o])=>{const a=Math.round(o.g/o.n*100),q=p[k]?Math.round(p[k].g/p[k].n*100):null;return{k,a,txt:'• '+k+': '+a+'% ('+o.g+'/'+o.n+')'+(q!=null?' '+(a>q?'▲':a<q?'▼':'=')+' semana anterior '+q+'%':'')}}).sort((x,y)=>y.a-x.a);
 return '🗓 Resumo da semana ('+brDate(e0).slice(0,5)+' a '+brDate(end).slice(0,5)+')\n\n'+cur.length+' sinais · acerto '+Math.round(g/cur.length*100)+'%\n\n'+L.map(l=>l.txt).join('\n')+(L.length>1?'\n\nMelhor: '+L[0].k+' · Pior: '+L[L.length-1].k:'')}
let sumBusy=false;
async function sumTick(){if(sumBusy||demo()||!tgOk()||!cfg.tgResumo||deskPaused)return;sumBusy=true;
 try{const d=new Date(),m=d.getHours()*60+d.getMinutes(),td=day(),yd=ymd(new Date(Date.now()-864e5)),target=m>=23*60+45?td:yd,fresh=target===td||m<12*60;
  if(fresh&&LS.get('rt_tgsum','')<target){LS.set('rt_tgsum',target);const t=resumoTxt(target);if(t)await telegram(t)}
  if(fresh&&new Date(target+'T12:00').getDay()===0&&LS.get('rt_tgsem','')<target){LS.set('rt_tgsem',target);const t=semanaTxt(target);if(t)await telegram(t)}}catch(e){_ce(e)}finally{sumBusy=false}}
if(localStorage.getItem('rt_test')){window.__rt={resumoTxt,semanaTxt,perdaDe,mktKey,parseOdds,judge};window.__ev=x=>eval(x)}
const APIA={key:['Problema com a chave da API','A API-Football recusou a chave. Confira em Ajustes → Dados.'],limit:['Limite diário da API atingido','Placar ao vivo, odds e conferência param até a API zerar.'],
 net:['Sem conexão com a API-Football','3 falhas seguidas em 15 minutos: sem internet ou a API fora do ar. Os sinais e avisos ao vivo ficam parados até voltar.'],quota:['Cota da API perto do fim','Mais de 90% das requisições de hoje já foram usadas; o ao vivo fica mais espaçado até zerar.']};
function apiAlert(kind){const k='rt_apialert_'+kind;if(LS.get(k,'')===day())return;LS.set(k,day());const[t,b]=APIA[kind]||APIA.key;
 try{deskNotify(t,b)}catch(e){_ce(e)}try{if(tgOk()&&!demo())tgCall('sendMessage',{chat_id:cfg.tgChat,text:'⚠️ '+t+'\n'+b}).catch(()=>{})}catch(e){_ce(e)}}

