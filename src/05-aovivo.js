/* ===== 1.30 · dados ao vivo: estatísticas, justa ao vivo, odds ao vivo, avisos e retrato da entrada =====
   O sinal continua nascendo no pré-jogo; o ao vivo só ajuda a decidir a hora e a odd de entrar e sair. */
const LV={},LVO={};let lvLoadedD='';
const lvK=d=>'rt_lv_'+(d||day())+sfx();
function lvLoad(){const d=day();if(lvLoadedD===d)return;lvLoadedD=d;[yDay(),d].forEach(x=>{try{Object.assign(LV,LS.get(lvK(x),{}))}catch(e){}})}
const lvOn=()=>!demo()&&cfg.lvOn!==false&&isPro();
/* lê estatísticas, expulsões e placar do intervalo que já vêm na busca por ids */
function lvParse(x){const hid=x.teams?.home?.id,S={h:{},a:{}},num=q=>{const v=parseFloat(String(q??'').replace('%',''));return isFinite(v)?v:null};
 (x.statistics||[]).forEach(t=>{const sd=t.team?.id===hid?'h':'a';(t.statistics||[]).forEach(q=>{const n=String(q.type||'').toLowerCase(),v=num(q.value);if(v==null)return;
  if(n==='shots on goal')S[sd].sog=v;else if(n==='total shots')S[sd].sh=v;else if(n==='corner kicks')S[sd].ck=v;else if(n==='expected_goals')S[sd].xg=v;else if(n==='ball possession')S[sd].pos=v;else if(n==='dangerous attacks')S[sd].da=v})});
 const red={h:0,a:0},rm=[];(x.events||[]).forEach(e=>{if(e.type==='Card'&&/red/i.test(e.detail||'')){const sd=e.team?.id===hid?'h':'a';red[sd]++;rm.push([e.time?.elapsed||0,sd])}});
 const has=Object.keys(S.h).length+Object.keys(S.a).length>0;
 return{t:Date.now(),el:x.fixture?.status?.elapsed??null,st:x.fixture?.status?.short||'',H:x.goals?.home,A:x.goals?.away,hh:x.score?.halftime?.home,ha:x.score?.halftime?.away,S:has?S:null,red,rm}}
/* gols esperados até agora (xG quando a liga tem; senão uma estimativa pelos chutes e escanteios) */
function xgOf(s){if(!s)return null;if(s.xg!=null)return s.xg;if(s.sog==null&&s.sh==null)return null;return .30*(s.sog||0)+.06*Math.max(0,(s.sh||0)-(s.sog||0))+.02*(s.ck||0)}
/* parte dos gols de um jogo que costuma sair até o minuto t (45% no 1º tempo, 55% no 2º, com acréscimos) */
const goalF=t=>t<=45?.45*t/45:Math.min(1,.45+.55*(t-45)/50);
function lamPre(v){const p00=v.p_placar_00,p10=v.p_placar_10,p01=v.p_placar_01;if(p00>0&&p10>0&&p01>0)return{h:p10/p00,a:p01/p00};const lt=+v.media_gols_esperada;return lt>0?{h:lt*.55,a:lt*.45}:null}
/* chance do evento da estratégia daqui até o fim, com placar, tempo, pressão e expulsões */
function pLive(st,v,lv){const r=st.resultado||{},L=lamPre(v||{});if(!L||!lv||lv.H==null)return null;
 const H=lv.H,A=lv.A,inHT=lv.st==='HT',el=inHT?45:Math.max(0,Math.min(95,+lv.el||0)),f=goalF(el),K=1.2;
 let mh=L.h,ma=L.a;const xh=xgOf(lv.S&&lv.S.h),xa=xgOf(lv.S&&lv.S.a);
 if(xh!=null&&xa!=null&&f>0){mh=(L.h*K+xh)/(K+f);ma=(L.a*K+xa)/(K+f)}
 const nr=(lv.red?.h||0)-(lv.red?.a||0);if(nr>0){mh*=Math.pow(.72,nr);ma*=Math.pow(1.22,nr)}else if(nr<0){ma*=Math.pow(.72,-nr);mh*=Math.pow(1.22,-nr)}
 const rest=Math.max(0,1-f),r1=lv.st==='1H'?Math.max(0,.45-f)+.02:0,r2=el<45?.55:rest;
 const P=(l,k)=>{let p=Math.exp(-l);for(let i=1;i<=k;i++)p*=l/i;return p},cdf=(l,k)=>{let s=0;for(let i=0;i<=k;i++)s+=P(l,i);return s};
 const lt=(mh+ma)*rest;let p=null;
 switch(r.tipo){
  case'over_ft':{const need=Math.floor(r.linha)+1-(H+A);p=need<=0?1:1-cdf(lt,need-1);break}
  case'under_ft':{const room=Math.ceil(r.linha)-1-(H+A);p=room<0?0:cdf(lt,room);break}
  case'btts':p=(H>0?1:1-Math.exp(-mh*rest))*(A>0?1:1-Math.exp(-ma*rest));break;
  case'btts_nao':p=1-(H>0?1:1-Math.exp(-mh*rest))*(A>0?1:1-Math.exp(-ma*rest));break;
  case'over_ht':{if(lv.st!=='1H'&&lv.st!=='NS')return null;const need=Math.floor(r.linha)+1-(H+A);p=need<=0?1:1-cdf((mh+ma)*r1,need-1);break}
  case'over_2t':{const g2=el>45&&lv.hh!=null?H+A-lv.hh-lv.ha:0,need=Math.floor(r.linha)+1-g2;p=need<=0?1:1-cdf((mh+ma)*r2,need-1);break}
  case'casa_vence':{let s=0;for(let i=0;i<=10;i++)for(let j=0;j<=10;j++)if(H+i>A+j)s+=P(mh*rest,i)*P(ma*rest,j);p=s;break}
  case'lay_placar':{const[ph,pa]=r.placar||[];p=ph>=H&&pa>=A?P(mh*rest,ph-H)*P(ma*rest,pa-A):0;break}
  default:return null}
 return Math.max(0,Math.min(1,p))}
/* chance pré-jogo do mesmo evento (para comparar) */
function pPre(st,v){const r=st.resultado||{},L=lamPre(v||{});if(!L)return null;return pLive(st,v,{H:0,A:0,el:0,st:'NS',red:{h:0,a:0}})}
function fairLive(s){const lv=LV[s.f.fixture.id];if(!lv||!LIVE.includes(lv.st))return null;const p=pLiveC(s.st,s.v,lv);if(p==null||p>=.995)return null;return 1/Math.max(p,.005)}
/* odds ao vivo: lê os nomes de mercado com folga, porque variam por casa */
const lvMkSeen=new Set(LS.get('rt_lvmk',[]));
function lvOddsParse(resp){const out={};(resp||[]).forEach(g=>{const fid=g.fixture?.id;if(!fid)return;const m={};
 (g.odds||[]).forEach(b=>{const n=String(b.name||'').toLowerCase();lvMkSeen.add(b.name);
  const half1=/1st half|first half/.test(n),half2=/2nd half|second half/.test(n);
  (b.values||[]).forEach(o=>{if(o.suspended)return;const odd=parseFloat(o.odd);if(!(odd>1))return;const val=String(o.value||''),vl=val.toLowerCase(),hc=o.handicap!=null&&o.handicap!==''?parseFloat(o.handicap):parseFloat((val.match(/[\d.]+/)||[])[0]);let k=null;
   if((/over\/under|goals over|match goals|total goals/.test(n)||(half1||half2)&&/goals/.test(n))&&!/team|asian|corner|card|exact|odd\/even/.test(n)&&isFinite(hc)){if(/^over/.test(vl))k=(half1?'ht':half2?'st':'ft')+hc;else if(/^under/.test(vl)&&!half1&&!half2)k='fu'+hc}
   else if(/both teams to score|both teams score/.test(n)&&!half1&&!half2){if(vl==='yes')k='btts';else if(vl==='no')k='bttsno'}
   else if(/fulltime result|match winner|^1x2$|full time result/.test(n)){if(vl==='home'||vl==='1')k='home'}
   else if(/final score|correct score|exact score/.test(n)&&!half1&&!half2){const q=val.match(/^(\d+)\s*[:\-]\s*(\d+)$/);if(q)k='cs'+q[1]+':'+q[2]}
   if(k&&(m[k]==null||o.main))m[k]=odd})});out[fid]={t:Date.now(),m}});
 try{LS.set('rt_lvmk',[...lvMkSeen].filter(Boolean).slice(0,80))}catch(e){}return out}
function lvOdd(s){const o=LVO[s.f.fixture.id],k=mktKey(s.st);return o&&k&&o.m[k]>1&&Date.now()-o.t<6*60e3?o.m[k]:null}
/* estado do sinal ao vivo: confirmado, atenção ou cancelado (antes de você entrar) */
function lvStatus(s){const f=s.f,lv=LV[f.fixture.id],st=s.st,r=st.resultado||{},why=[];let lvl='ok';const up=x=>{if(x==='cancel'||lvl==='ok')lvl=x};
 const K=typeof keyOut==='function'?keyOut(f).filter(k=>!k.duv):[],depT=st.dep==='h'?f.teams.home:st.dep==='a'?f.teams.away:null;
 /* escalação: artilheiro fora ou time muito mexido do lado de quem a estratégia depende = cancelado; do outro lado = atenção */
 K.forEach(k=>{const crit=depT&&k.tm===depT.name;up(crit?'cancel':'warn');why.push('artilheiro fora: '+k.n+' ('+k.tm+')')});
 try{const Lu=luOf(f);if(Lu)[['h',Lu.h,f.teams.home],['a',Lu.a,f.teams.away]].forEach(([sd,x,T])=>{if(x&&x.chg>=5){const crit=st.dep===sd;up(crit?'cancel':'warn');why.push(T.name+' com '+x.chg+' mudanças no time titular')}})}catch(e){}
 if(cfg.movCancel){const mv=oddMove(s);if(mv&&!mv.fav&&Math.abs(mv.pct)>=5){up('cancel');why.push('odd foi contra ('+(mv.pct>0?'+':'')+mv.pct.toFixed(0)+'% desde a abertura)')}}
 if(!lv||!(LIVE.includes(lv.st)))return why.length?{lvl,why}:null;
 const H=lv.H,A=lv.A,el=lv.st==='HT'?45:+lv.el||0;
 if(lv.red&&(lv.red.h||lv.red.a)){up('warn');why.push('expulsão '+(lv.red.h?'do mandante':'do visitante')+(lv.rm&&lv.rm.length?' aos '+lv.rm[lv.rm.length-1][0]+"'":''))}
 if(r.tipo==='lay_placar'){const[ph,pa]=r.placar||[];if(H===ph&&A===pa){up('cancel');why.push('o placar do lay ('+H+'x'+A+') já está em campo')}else if(H<=ph&&A<=pa&&(ph-H)+(pa-A)===1){up('warn');why.push('a um gol do placar do lay')}}
 if(r.tipo==='under_ft'&&H+A===Math.ceil(r.linha)-1){up('warn');why.push('a um gol do Red')}
 if(r.tipo==='btts_nao'&&(H>0)!==(A>0)){up('warn');why.push('um time já marcou')}
 if(r.tipo==='casa_vence'&&A>H){up(el<=30?'warn':'cancel');why.push('mandante perdendo')}
 const p=pLive(st,s.v,lv),p0=pPre(st,s.v);
 if(p!=null&&p0!=null&&!isLay(st)&&p<p0*.6&&p<.6){up('warn');why.push('chance caiu de '+Math.round(p0*100)+'% para '+Math.round(p*100)+'%')}
 return{lvl,why,p,p0}}
/* retrato do momento da entrada, guardado na entrada da banca */
function entrySnap(k){try{const fid=+String(k).split(':')[0],lv=LV[fid],s=(sigs||[]).find(x=>x.k===k)||null,P=LS.get(PK(),{})[k],st=s?s.st:P&&strats.find(x=>x.id===P.s),v=s?s.v:P&&P.v;
 const o={t:Date.now(),el:null,pre:true};if(lv&&LIVE.includes(lv.st)){Object.assign(o,{pre:false,el:lv.st==='HT'?45:lv.el,H:lv.H,A:lv.A});const xh=xgOf(lv.S&&lv.S.h),xa=xgOf(lv.S&&lv.S.a);if(xh!=null){o.xh=+xh.toFixed(2);o.xa=+xa.toFixed(2)}
  if(st&&v){const L=lamPre(v),f=goalF(o.el||0);if(L&&xh!=null&&f>0)o.ritmo=+((xh+xa)/((L.h+L.a)*f)).toFixed(2);const p=pLive(st,v,lv);if(p!=null)o.p=+p.toFixed(3)}}
 else if(st&&v){const p=pPre(st,v);if(p!=null)o.p=+p.toFixed(3)}return o}catch(e){logErr('retrato da entrada',e);return null}}
function lvChip(s,e){if(s.past||e&&e.r)return'';const S=lvStatus(s);if(!S)return'';const t={ok:'Confirmado',warn:'Atenção',cancel:'Cancelado'}[S.lvl];
 return '<span class="lvs '+S.lvl+'" title="'+esc(S.why.length?S.why.join(' · '):'Nada mudou o cenário do sinal até agora')+(S.p!=null?' · chance agora '+Math.round(S.p*100)+'%'+(S.p0!=null?' (antes '+Math.round(S.p0*100)+'%)':''):'')+'">'+t+'</span>'}
function entBtn(s,e,m){if(s.past||s.prev||e&&e.r||viewDay!==day())return'';const o=m&&m.o>1?m.o:null,sk=o?stakeOf(s,o):null;
 return '<button type="button" class="ent" data-ent="'+esc(s.k)+'" title="'+(o?'Anotar na Minha banca a '+oddBR(o)+' · '+(isLay(s.st)?'responsabilidade':'stake')+' '+String(sk).replace('.',',')+'% (sugerida pela vantagem)':'Anotar entrada (vai pedir a odd)')+'">Entrei'+(o?' '+oddBR(o):'')+'</button>'}
function lvEntered(k){const F=tgFind(k),a=F&&F.G&&(F.G.ans||{})[k];if(a==='e')return'e';if(a==='n')return'n';return bets().some(b=>b.k===k)?'e':''}
/* avisos ao vivo no Telegram e no app: odd boa, atenção/cancelado e risco do lay */
/* horário silencioso: avisos informativos esperam e saem num resumo; os urgentes (sair, risco, cancelado, odd boa) passam sempre */
function inQuiet(){if(!cfg.qOn)return false;const m=t=>{const[a,b]=String(t||'0:0').split(':').map(Number);return a*60+(b||0)},n=new Date(),x=n.getHours()*60+n.getMinutes(),a=m(cfg.qDe||'23:30'),b=m(cfg.qAte||'08:00');return a<=b?x>=a&&x<b:x>=a||x<b}
async function quietDigest(){if(inQuiet()||!tgOk())return;const Q=LS.get('rt_qbuf',[]);if(!Q.length)return;LS.set('rt_qbuf',[]);await tgCall('sendMessage',{chat_id:cfg.tgChat,text:'🌙 Durante o horário silencioso ('+Q.length+'):\n\n'+Q.slice(-15).join('\n\n')})}
async function lvAlerts(){if(!lvOn())return;const ak='rt_lval_'+day()+sfx(),A=LS.get(ak,{}),now=Date.now(),tg=tgOk();let ch=false;
 const send=async(k,txt)=>{if(tg){const F=tgFind(k),j=await tgCall('sendMessage',Object.assign({chat_id:cfg.tgChat,text:txt},F&&F.G&&F.G.mid?{reply_to_message_id:F.G.mid,allow_sending_without_reply:true}:{}));if(!(j&&j.ok))logErr('telegram ao vivo',j&&j.description||'falhou')}toast(txt.split('\n')[0])};
 const quiet=inQuiet(),Q=LS.get('rt_qbuf',[]);let qch=false;
 const info=async(k,txt)=>{if(quiet){Q.push(txt);qch=true}else await send(k,txt)};
 for(const s of sigs||[]){const lv0=LV[s.f.fixture.id],live=lv0&&LIVE.includes(lv0.st),k=s.k,st=s.st,ent0=lvEntered(k);
  if(!live){/* antes do jogo: só o estado (escalação / odd contra), a partir de 75 min antes */
   if(ent0||cfg.tgLvSt===false||s.f.fixture.timestamp-Date.now()/1000>75*60)continue;const S0=lvStatus(s);if(!S0||S0.lvl==='ok')continue;const a0=A[k]=A[k]||{},sg=S0.lvl+'|'+S0.why.join('|');if(a0.s===sg)continue;a0.s=sg;ch=true;
   const txt=(S0.lvl==='cancel'?'⛔ Cancelado · ':'⚠️ Atenção · ')+st.nome+'\n'+s.f.teams.home.name+' x '+s.f.teams.away.name+' · '+hm(s.f.fixture.timestamp)+'\n'+S0.why.join(' · ');S0.lvl==='cancel'?await send(k,txt):await info(k,txt);continue}
  const lv=lv0;const r=st.resultado||{},ent=ent0;if(ent==='n')continue;
  const h=hist()[k];if(h&&h.r)continue;const el=lv.st==='HT'?45:+lv.el||0,a=A[k]=A[k]||{},jogo=s.f.teams.home.name+' x '+s.f.teams.away.name,pl=lv.H+'x'+lv.A+' aos '+el+"'";
  const lay=isLay(st),fj=fairLive(s),lo=lvOdd(s),mn=+st.odd_media||null;
  /* botão de entrar com a odd do momento: a mensagem do jogo é atualizada quando a odd ao vivo muda 3%+ */
  if(cfg.tgBtn&&tg&&lo&&!ent){const F=tgFind(k);if(F&&!F.d){const pr=(F.G.klo||{})[k];if(!pr||Math.abs(lo/pr-1)>=.03){F.G.klo=F.G.klo||{};F.G.klo[k]=lo;tgSaveFound(F);try{await tgEdit(F.fid)}catch(e){}}}}
  /* 2 · odd boa (só antes de entrar e dentro da janela do mercado) */
  const win=r.tipo==='over_ht'?el<=38:el<=80;
  if(cfg.tgLvOdd!==false&&!ent&&win&&lo&&fj){const good=lay?lo<=fj&&(!mn||lo<=mn):lo>=fj&&(!mn||lo>=mn);
   if(good&&(!a.o||(lay?lo<=a.o*.92:lo>=a.o*1.08))&&now-(a.ot||0)>5*60e3){a.o=lo;a.ot=now;ch=true;
    const sk=stakeOf(s,lo),xw=expWarn(st,sk);alqLog(k,a,lo,mn,lay);await send(k,'💰 '+st.nome+' · '+(lay?'lay a ':'odd ')+oddBR(lo)+'\n'+jogo+' · '+pl+'\nJusta ao vivo '+oddBR(fj)+(mn?' · '+(lay?'máx. ':'mínima ')+oddBR(mn):'')+'\n'+(lay?'Responsabilidade':'Stake')+' sugerida: '+String(sk).replace('.',',')+'% da banca'+(xw.length?'\n⚠️ '+xw.join(' · '):'')+(lvCalOk()?'':'\nℹ️ Ao vivo em teste ('+((lvCalOf()||{}).ng||0)+' de '+LVN+' jogos): informativo, a regra é a do pré-jogo'))}}
  /* 3 · atenção / cancelado (antes de entrar) */
  const S=lvStatus(s);if(cfg.tgLvSt!==false&&!ent&&S&&S.lvl!=='ok'){const sig=S.lvl+'|'+S.why.join('|');if(a.s!==sig){a.s=sig;ch=true;
   const tx=(S.lvl==='cancel'?'⛔ Cancelado · ':'⚠️ Atenção · ')+st.nome+'\n'+jogo+' · '+pl+'\n'+S.why.join(' · ');S.lvl==='cancel'?await send(k,tx):await info(k,tx)}}
  /* 5 · jogo quente (uma vez por jogo, mesmo com entrada; espera o horário silencioso) */
  if(cfg.tgHot!==false&&!A['hot:'+s.f.fixture.id]){const gr={id:s.f.fixture.id,f:s.f,ss:(sigs||[]).filter(q=>q.f.fixture.id===s.f.fixture.id)},ht=hotOf(gr);
   if(ht){A['hot:'+s.f.fixture.id]=now;ch=true;const W=ht.W,p10=p10Of(s.v,lv,W);
    await info(k,'⚡ Jogo quente · '+gr.ss.map(q=>q.st.nome).join(' + ')+'\n'+jogo+' · '+pl+'\nÚltimos '+W.span+"': xG "+n1(W.h.xg)+'–'+n1(W.a.xg)+' · no gol '+W.h.sog+'–'+W.a.sog+' · esc. '+W.h.ck+'–'+W.a.ck+'\n'+(ht.fx?ht.fx.t:'')+(p10!=null?' · chance de gol nos próximos 10\' '+Math.round(p10*100)+'%':''))}}
  /* 4 · risco do lay subindo pela pressão (com ou sem entrada anotada) */
  if(cfg.tgLvPr!==false&&lay&&r.tipo==='lay_placar'){const p=pLive(st,s.v,lv),p0=pPre(st,s.v);
   if(p!=null&&p0!=null&&p>=.22&&p>=p0*1.8&&(!a.p||p>=a.p+.08)&&now-(a.pt||0)>10*60e3){a.p=p;a.pt=now;ch=true;
    const xs=lv.S?' · xG '+[xgOf(lv.S.h),xgOf(lv.S.a)].map(x=>x==null?'—':x.toFixed(1).replace('.',',')).join('–'):'';
    await send(k,'🔥 Risco subindo · '+st.nome+'\n'+jogo+' · '+pl+xs+'\nChance do '+r.placar.join('x')+' agora '+Math.round(p*100)+'% (antes do jogo '+Math.round(p0*100)+'%)'+(ent?' · considere sair':''))}}}
 if(qch)LS.set('rt_qbuf',Q.slice(-40));if(ch)LS.set(ak,A)}
/* ===== 1.36 · momento do jogo, últimos 10', chance de gol, o que um gol faz com a sua entrada e jogo quente =====
   A API só entrega totais acumulados; o "agora" sai da diferença entre as fotos que o próprio app grava a cada atualização. */
const lvSide=lv=>{const S=lv&&lv.S;if(!S)return null;const n=x=>x==null?null:+x;return[n(S.h.sh),n(S.h.sog),n(S.h.ck),n(S.a.sh),n(S.a.sog),n(S.a.ck)]};
/* fotos do jogo com estatísticas por lado: [ts, minuto, gols casa, gols fora, xG casa, xG fora, odds, expulsões, [chutes, no gol, esc. (casa), idem (fora)]] */
function lvSnaps(fid){const e=LS.get('rt_lvlog',{})[fid];return e&&Array.isArray(e.s)?e.s.filter(q=>Array.isArray(q[8])):[]}
/* janela que termina na foto i: volta até ~mins minutos, sem atravessar buraco de mais de 6 min (app fechado); precisa de 6+ min */
function winAt(S,i,mins){const c=S[i];if(!c)return null;let j=i;while(j>0&&c[1]-S[j][1]<mins){if(S[j][1]-S[j-1][1]>6)break;j--}
 const b=S[j],span=c[1]-b[1];if(span<6)return null;const d=k=>Math.max(0,(+c[8][k]||0)-(+b[8][k]||0)),dx=k=>c[k]!=null&&b[k]!=null?Math.max(0,c[k]-b[k]):0;
 let ls=null;const tot=q=>(+q[8][1]||0)+(+q[8][4]||0);for(let m=i;m>0;m--){if(S[i][1]-S[m][1]>45)break;if(tot(S[m])>tot(S[m-1])){ls=c[1]-S[m][1];break}}
 return{span,h:{xg:dx(4),sh:d(0),sog:d(1),ck:d(2)},a:{xg:dx(5),sh:d(3),sog:d(4),ck:d(5)},goals:(c[2]+c[3])-(b[2]+b[3]),lastSog:ls,el:c[1],ts:c[0]}}
function lvWin(fid,mins){const S=lvSnaps(fid);if(!S.length)return null;const W=winAt(S,S.length-1,mins||10);if(!W||Date.now()/1000-W.ts>8*60)return null;return W}
/* perigo de cada intervalo entre duas fotos: chute no gol 1 · chute para fora 0,4 · escanteio 0,5 (por minuto) */
function momPts(S){const P=[];for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i],sp=b[1]-a[1];if(sp>6){P.push(null);continue}
  const d=k=>Math.max(0,(+b[8][k]||0)-(+a[8][k]||0)),D=(o)=>d(o+1)+.4*Math.max(0,d(o)-d(o+1))+.5*d(o+2),m=Math.max(1,sp);if(sp<=0&&!D(0)&&!D(3))continue;
  P.push({x0:a[1],x1:Math.max(b[1],a[1]+.5),h:D(0)/m,a:D(3)/m})}return P}
const MX=el=>Math.max(0,Math.min(92,+el||0))/92*100;
function momSvg(S,W,H,ymax,x0,xr){x0=x0||0;xr=xr||92;const P=momPts(S),mid=H/2,y=v=>Math.min(mid-1,v/ymax*(mid-1));let ph='',pa='',open=false,lastX=0;
 const X=el=>(Math.max(0,Math.min(1,((+el||0)-x0)/xr))*W).toFixed(1);
 P.forEach(p=>{if(!p){if(open){ph+=' L'+lastX+' '+mid+' Z';pa+=' L'+lastX+' '+mid+' Z';open=false}return}
  const xm=X((p.x0+p.x1)/2);if(!open){const x0=X(p.x0);ph+=' M'+x0+' '+mid;pa+=' M'+x0+' '+mid;open=true}
  ph+=' L'+xm+' '+(mid-y(p.h)).toFixed(1);pa+=' L'+xm+' '+(mid+y(p.a)).toFixed(1);lastX=X(p.x1)});
 if(open){ph+=' L'+lastX+' '+mid+' Z';pa+=' L'+lastX+' '+mid+' Z'}
 return '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><rect class="mb-h" width="'+W+'" height="'+mid+'"/><rect class="mb-a" y="'+mid+'" width="'+W+'" height="'+mid+'"/>'+
  (ph?'<path class="mh" d="'+ph+'"/><path class="ma" d="'+pa+'"/>':'')+'<line class="mz" x1="0" x2="'+W+'" y1="'+mid+'" y2="'+mid+'"/>'+(45>x0&&45<x0+xr?'<line class="mht" x1="'+X(45)+'" x2="'+X(45)+'" y1="0" y2="'+H+'"/>':'')+'</svg>'}
function momYmax(S){let mx=0;momPts(S).forEach(p=>{if(p)mx=Math.max(mx,p.h,p.a)});return Math.max(1.5,mx)}
/* gráfico de momento (lado de cima = mandante, de baixo = visitante), com gols, intervalo e o minuto atual */
function momHtml(gr,big){const fid=gr.id,S=lvSnaps(fid),lv=LV[fid];if(S.length<2)return lv&&LIVE.includes(lv.st)?'<div class="mom wait"><span>Gráfico de momento: começa a aparecer depois de alguns minutos com o app acompanhando o jogo.</span></div>':'';
 const stm=stats(),x=stm[fid],live=lv&&LIVE.includes(lv.st),el=live?(lv.st==='HT'?45:+lv.el||0):null,f=gr.f,first=S[0][1];
 let gl=x&&x.gl;if(gl&&x.h!=null&&gl.length!==x.h+x.a)gl=null;
 return '<div class="mom'+(big?' big':'')+'" title="Momento do jogo: perigo criado por minuto (chute no gol, chute para fora e escanteio), calculado pelas atualizações que o app fez. Em cima o mandante, embaixo o visitante.">'+
  '<div class="mom-cr">'+crest(f.teams.home,'sm')+crest(f.teams.away,'sm')+'</div><div class="mom-p">'+momSvg(S,920,big?96:64,momYmax(S))+
  (first>2?'<i class="mom-gap" style="width:'+MX(first).toFixed(1)+'%" title="O app não estava acompanhando este trecho"></i>':'')+
  (gl||[]).map(([m,sd])=>'<b class="mom-g '+sd+'" style="left:'+MX(m).toFixed(1)+'%" title="Gol '+esc(sd==='h'?f.teams.home.name:f.teams.away.name)+' aos '+m+'\'"></b>').join('')+
  (live&&el?'<s class="mom-now" style="left:'+MX(el).toFixed(1)+'%"></s>':'')+'</div><div class="mom-ax"><span style="left:0">0\'</span><span style="left:'+MX(45).toFixed(1)+'%">Int.</span><span style="left:'+MX(90).toFixed(1)+'%">90\'</span></div></div>'}
function momSpark(fid){const S=lvSnaps(fid);if(S.length<3)return'';const tail=S.filter(q=>q[1]>=S[S.length-1][1]-30);return tail.length<3?'':'<span class="mom-sp" title="Momento dos últimos 30 minutos (em cima o mandante)">'+momSvg(tail,120,22,momYmax(S),S[S.length-1][1]-30,30)+'</span>'}
/* taxas de gol ao vivo (as mesmas da justa ao vivo) */
function lvRates(v,lv){const L=lamPre(v||{});if(!L||!lv||lv.H==null)return null;const el=lv.st==='HT'?45:Math.max(0,Math.min(95,+lv.el||0)),f=goalF(el),K=1.2;let mh=L.h,ma=L.a;
 const xh=xgOf(lv.S&&lv.S.h),xa=xgOf(lv.S&&lv.S.a);if(xh!=null&&xa!=null&&f>0){mh=(L.h*K+xh)/(K+f);ma=(L.a*K+xa)/(K+f)}
 const nr=(lv.red?.h||0)-(lv.red?.a||0);if(nr>0){mh*=Math.pow(.72,nr);ma*=Math.pow(1.22,nr)}else if(nr<0){ma*=Math.pow(.72,-nr);mh*=Math.pow(1.22,-nr)}return{mh,ma,el}}
/* chance de sair gol nos próximos 10 min: ritmo do jogo + quanto os últimos 10' estão acima ou abaixo do esperado (peso limitado) */
function p10Of(v,lv,W){const R=lvRates(v,lv);if(!R)return null;const e0=R.el,fr=goalF(Math.min(95,e0+10))-goalF(e0);if(fr<=0)return null;let mult=1;
 if(W){const ex=(R.mh+R.ma)*(goalF(e0)-goalF(Math.max(0,e0-W.span))),xg=(W.h.xg||0)+(W.a.xg||0);if(ex>.02)mult=Math.max(.6,Math.min(1.8,.6+.4*xg/ex))}
 return Math.max(0,Math.min(.99,1-Math.exp(-(R.mh+R.ma)*fr*mult)))}
/* o que o próximo gol faz com o sinal: +1 ajuda, −1 prejudica, 0 não muda (por lado) */
function goalFx(st,lv){const r=st.resultado||{},H=+lv.H||0,A=+lv.A||0,o={h:0,a:0},both=v=>{o.h=v;o.a=v},need=Math.floor(+r.linha||0)+1;
 switch(r.tipo){case'over_ft':if(H+A<need)both(1);break;
  case'over_ht':if((lv.st==='1H'||lv.st==='NS')&&H+A<need)both(1);break;
  case'over_2t':if(lv.st!=='1H'&&lv.st!=='NS'){const g2=lv.hh!=null&&lv.st!=='HT'?H+A-lv.hh-lv.ha:0;if(g2<need)both(1)}break;
  case'under_ft':if(H+A<=Math.ceil(+r.linha)-1)both(-1);break;
  case'btts':if(!H)o.h=1;if(!A)o.a=1;break;
  case'btts_nao':if(!(H&&A)){if(H)o.a=-1;else if(A)o.h=-1;else both(-1)}break;
  case'casa_vence':o.h=1;o.a=-1;break;
  case'lay_placar':{const[ph,pa]=r.placar||[];if(H>ph||A>pa)break;if(H===ph&&A===pa){both(1);break}
   o.h=H+1===ph&&A===pa?-1:H+1>ph?1:0;o.a=A+1===pa&&H===ph?-1:A+1>pa?1:0;break}}
 return o}
/* sinais do jogo ainda em aberto (sem resultado e sem "não entrei") */
function openSigs(gr){const H=hist();return(gr.ss||[]).filter(s=>!s.past&&!(H[s.k]&&H[s.k].r)&&lvEntered(s.k)!=='n')}
function fxOf(gr,lv){const O=openSigs(gr);if(!O.length||!lv)return null;const sv={h:new Set(),a:new Set()};O.forEach(s=>{const f=goalFx(s.st,lv);sv.h.add(f.h);sv.a.add(f.a)});
 const side=k=>sv[k].has(1)&&sv[k].has(-1)?'x':sv[k].has(1)?1:sv[k].has(-1)?-1:0,h=side('h'),a=side('a');
 if(h==='x'||a==='x')return{c:'o',t:'Gol ajuda um sinal e prejudica outro'};
 if(h===1&&a===1)return{c:'g',t:'Gol ajuda'};if(h===-1&&a===-1)return{c:'r',t:'Gol prejudica'};
 if(h===0&&a===0)return{c:'',t:'Gol não muda o sinal'};
 const nm=k=>k==='h'?'do mandante':'do visitante',w=v=>v===1?'ajuda':'prejudica';
 if(h&&a)return{c:'o',t:'Gol '+nm('h')+' '+w(h)+' · '+nm('a')+' '+w(a)};const k=h?'h':'a',v=h||a;return{c:v>0?'g':'r',t:'Gol '+nm(k)+' '+w(v)}}
/* jogo quente: perigo dos últimos 10' acima do limite (Ajustes › Ao vivo), só em jogos com sinal em aberto */
function hotRaw(W){if(!W)return false;const sc=10/W.span;return((W.h.xg||0)+(W.a.xg||0))*sc>=(+cfg.hotXg||.45)||((W.h.sog||0)+(W.a.sog||0))*sc>=(+cfg.hotSog||3)}
function hotOf(gr){const lv=LV[gr.id];if(!lvOn()||!lv||!LIVE.includes(lv.st)||lv.st==='HT'||Date.now()-lv.t>8*60e3)return null;if(!openSigs(gr).length)return null;
 const W=lvWin(gr.id,10);if(!hotRaw(W))return null;const fx=fxOf(gr,lv);return{c:fx&&fx.c?fx.c:'o',W,fx}}
function hotCls(gr){try{const h=hotOf(gr);return h?' hot hot-'+h.c:''}catch(e){return''}}
const n1=x=>(+x||0).toFixed(1).replace('.',',');
/* bloco ao vivo do card e da mesa */
function lvBar(gr,big){const lv=LV[gr.id];if(!lv||!lv.S||!(LIVE.includes(lv.st)||FIN.includes(lv.st)))return'';const S=lv.S,g=(o,k)=>o[k]==null?'—':String(o[k]).replace('.',','),live=LIVE.includes(lv.st);
 const xh=xgOf(S.h),xa=xgOf(S.a),tot=(xh||0)+(xa||0),ph=tot>0?Math.round((xh||0)/tot*100):50,real=S.h.xg!=null;
 const it=[['Chutes',g(S.h,'sh')+'–'+g(S.a,'sh')],['No gol',g(S.h,'sog')+'–'+g(S.a,'sog')],['Esc.',g(S.h,'ck')+'–'+g(S.a,'ck')],[real?'xG':'xG est.',xh==null?'—':n1(xh)+'–'+n1(xa)]];
 const red=lv.red&&(lv.red.h||lv.red.a)?'<span class="lv-red" title="Expulsão">'+(lv.red.h?'Expulsão no mandante ':'')+(lv.red.a?'Expulsão no visitante':'')+'</span>':'';
 const W=live?lvWin(gr.id,10):null,hot=live?hotOf(gr):null,O=live?openSigs(gr):[],s0=O[0]||gr.ss[0],p10=live?p10Of(s0&&s0.v,lv,W):null,fx=live?fxOf(gr,lv):null,age=Math.max(0,Math.round((Date.now()-lv.t)/60e3));
 const wl=W?'Últimos '+W.span+"'":'Últimos 10\'';
 const r10=live?(W?'<div class="lv-row lv-10"><em>'+wl+'</em><span><i>xG</i>'+n1(W.h.xg)+'–'+n1(W.a.xg)+'</span><span><i>Chutes</i>'+W.h.sh+'–'+W.a.sh+'</span><span><i>No gol</i>'+W.h.sog+'–'+W.a.sog+'</span><span><i>Esc.</i>'+W.h.ck+'–'+W.a.ck+'</span>'+(W.lastSog!=null?'<span class="dim">último chute no gol '+(W.lastSog<=1?'no último minuto':'há '+W.lastSog+'\'')+'</span>':'')+'</div>':
  '<div class="lv-row lv-10"><em>Últimos 10\'</em><span class="dim">juntando dados: o app precisa acompanhar o jogo por uns 6 minutos</span></div>'):'';
 const dec=live&&(p10!=null||fx)?'<div class="lv-dec">'+(hot?'<span class="lv-hot '+hot.c+'">'+ICO.bolt+'Jogo quente</span>':'')+(p10!=null?'<span class="lv-p10" title="Estimativa do modelo ao vivo: ritmo do jogo todo, ajustado (com peso limitado) pelo que aconteceu nos últimos 10 minutos. Veja a conferência em Laboratório › Ao vivo.">Gol nos próximos 10\': <b>'+Math.round(p10*100)+'%</b></span>':'')+(fx?'<span class="lv-fx '+fx.c+'">'+esc(fx.t)+'</span>':'')+'<span class="lv-age'+(age>=4?' old':'')+'">dados de '+(age<1?'agora':age+' min atrás')+'</span></div>':'';
 return '<div class="lvx'+(big?' big':'')+'">'+dec+momHtml(gr,big)+r10+
  '<div class="lvb" title="'+(real?'xG da própria API':'xG estimado pelos chutes e escanteios (esta liga não tem xG)')+' · atualizado às '+new Date(lv.t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'"><span class="lv-row-l">Jogo todo</span><span class="lv-pl" title="Domínio no jogo: parte do xG do jogo inteiro que é de cada time. Mostra quem foi melhor até agora, não quem está apertando neste momento (para isso, veja os últimos 10\' e o gráfico).">Domínio <b>'+ph+'%</b><span class="lv-pr"><i style="width:'+ph+'%"></i></span>'+(100-ph)+'%</span>'+it.map(([a,b])=>'<span><em>'+a+'</em>'+b+'</span>').join('')+red+'</div></div>'}
/* conferência do jogo quente e da chance de gol em 10' (Laboratório › Ao vivo), com o ao vivo gravado */
function hotCalUI(){const el=$('#hotB');if(!el)return;const L=LS.get('rt_lvlog',{}),H=hist(),V={};for(const k in H){const e=H[k];if(e&&e.v&&e.fid!=null&&!V[e.fid])V[e.fid]=e.v}
 const A={hot:{n:0,g:0},cold:{n:0,g:0}},B=[[0,.2],[.2,.3],[.3,.4],[.4,1.01]].map(b=>({lo:b[0],hi:b[1],n:0,g:0,p:0}));let ng=0;
 for(const fid in L){const S=(L[fid].s||[]).filter(q=>Array.isArray(q[8]));if(S.length<8)continue;let used=false,lastT=-99;
  for(let i=1;i<S.length;i++){const c=S[i];if(c[1]<10||c[1]>80||c[1]-lastT<5)continue;const fut=S.find(q=>q[1]>=c[1]+10);if(!fut)break;const W=winAt(S,i,10);if(!W)continue;lastT=c[1];used=true;
   const goal=(fut[2]+fut[3])>(c[2]+c[3])?1:0,hot=hotRaw(W),q=A[hot?'hot':'cold'];q.n++;q.g+=goal;
   const v=V[fid];if(v){const lv={H:c[2],A:c[3],el:c[1],st:c[1]>45?'2H':'1H',S:{h:{xg:c[4]},a:{xg:c[5]}},red:{h:Math.floor((c[7]||0)/10),a:(c[7]||0)%10}},p=p10Of(v,lv,W);if(p!=null){const b=B.find(b=>p>=b.lo&&p<b.hi);b.n++;b.g+=goal;b.p+=p}}}
  if(used)ng++}
 if(!A.hot.n&&!A.cold.n){el.innerHTML='<p class="dim" style="margin:0">Ainda sem dados. A partir da 1.36, cada jogo com sinal acompanhado ao vivo grava chutes e escanteios de cada lado a cada atualização. Com umas 30 partidas esta conferência passa a dizer se o raio e a chance de gol em 10\' acertam.</p>';return}
 const pc=(g,n)=>n?Math.round(g/n*100)+'%':'—';
 el.innerHTML='<table class="pt"><thead><tr><th>Momento do jogo</th><th class="num">Amostras</th><th class="num">Saiu gol nos 10\' seguintes</th></tr></thead><tbody>'+
  '<tr><td>'+ICO.bolt+' Jogo quente</td><td class="num">'+A.hot.n+'</td><td class="num">'+pc(A.hot.g,A.hot.n)+'</td></tr><tr><td>Normal</td><td class="num">'+A.cold.n+'</td><td class="num">'+pc(A.cold.g,A.cold.n)+'</td></tr></tbody></table>'+
  (B.some(b=>b.n)?'<div style="height:12px"></div><table class="pt"><thead><tr><th>Chance de gol em 10\' que o app mostrou</th><th class="num">Amostras</th><th class="num">Média mostrada</th><th class="num">Aconteceu</th></tr></thead><tbody>'+
   B.filter(b=>b.n).map(b=>'<tr><td>'+Math.round(b.lo*100)+'% a '+Math.min(100,Math.round(b.hi*100))+'%</td><td class="num">'+b.n+'</td><td class="num">'+pc(b.p,b.n)+'</td><td class="num">'+pc(b.g,b.n)+'</td></tr>').join('')+'</tbody></table>':'')+
  '<p class="note" style="margin:10px 0 0">'+ng+' jogos · uma amostra a cada 5 minutos de cada jogo, entre 10\' e 80\'. O raio só vale a pena se o "jogo quente" tiver bem mais gol que o "normal". Com poucas amostras (menos de ~100 em cada linha) a diferença ainda é sorte.</p>'}
/* janela de entrada (Análises): como foram as entradas por minuto e ritmo do jogo no momento */
function entUI(){const el=$('#entB');if(!el)return;const B=bets().filter(b=>b.snap&&betDone(b)&&b.res!=='v');
 if(!B.length){el.innerHTML='<p class="dim" style="margin:0">Ainda sem entradas com retrato. A partir de agora, cada entrada anotada (no Telegram ou na Minha banca) guarda o minuto, o placar, a odd e o ritmo do jogo naquele momento. Com umas 20 entradas por estratégia esta tabela começa a dizer algo.</p>';return}
 const band=s=>s.pre||s.el==null?'Pré-jogo':s.el<=15?"1'–15'":s.el<=30?"16'–30'":s.el<=45?"31'–45'":'2º tempo',BANDS=['Pré-jogo',"1'–15'","16'–30'","31'–45'",'2º tempo'];
 const rit=s=>s.ritmo==null?null:s.ritmo>=1.1?'Movimentado':s.ritmo<=.9?'Travado':'No esperado';
 const by={};B.forEach(b=>{const n=b.snome||b.sid||'—';const o=by[n]=by[n]||{};[band(b.snap),'r:'+(rit(b.snap)||'')].forEach(c=>{const q=o[c]=o[c]||{n:0,g:0,pl:0};q.n++;if(b.res==='g')q.g++;q.pl+=betPL(b)})});
 const cell=q=>q?'<td class="num'+(q.n>=5?(q.pl>=0?' pos':' neg'):' dim')+'" title="'+q.n+' entradas · '+q.g+' green">'+q.n+' · '+Math.round(q.g/q.n*100)+'% · '+pctBR(q.pl/q.n,2)+'</td>':'<td class="num dim">—</td>';
 const R=['Travado','No esperado','Movimentado'];
 const tb=(cols,pre,tit)=>'<table class="pt ent"><thead><tr><th>'+tit+'</th>'+cols.map(x=>'<th class="num">'+x+'</th>').join('')+'</tr></thead><tbody>'+Object.entries(by).map(([n,o])=>'<tr><td>'+esc(n)+'</td>'+cols.map(x=>cell(o[pre+x])).join('')+'</tr>').join('')+'</tbody></table>';
 el.innerHTML=tb(BANDS,'','Minuto da entrada')+'<div style="height:14px"></div>'+tb(R,'r:','Ritmo do jogo na entrada')+
  '<p class="note" style="margin:10px 0 0">Cada célula: entradas · acerto · resultado médio por entrada (% da banca). Ritmo = gols esperados até o minuto da entrada ÷ o que o modelo previa para aquele minuto. Verde/vermelho só com 5+ entradas.</p>'}

