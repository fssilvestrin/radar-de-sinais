/* ===== Desempenho ===== */
function wil(g,n){if(!n)return null;const z=1.96,p=g/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,m=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return[Math.max(0,(c-m)*100),Math.min(100,(c+m)*100)]}
const pc0=x=>x==null?'—':Math.round(x)+'%';
const fzOf=e=>{if(e.fz!=null)return e.fz;const st=strats.find(s=>s.id===e.s);return st&&e.v?forca({st,v:e.v}):null};
/* confiança da estratégia pelo histórico conferido (120 dias): 1 = acima do necessário com folga, 0,5 = abaixo com certeza */
let _cfC={t:0,m:{}};
function stratConf(st){if(Date.now()-_cfC.t>60e3){const l0=ymd(new Date(Date.now()-120*864e5)),f0=faseIni(),lim=f0&&f0>l0?f0:l0,m={};Object.values(hist()).forEach(e=>{if(!e.r||e.d<lim)return;const o=m[e.s]=m[e.s]||{n:0,g:0};o.n++;if(e.r==='g')o.g++});_cfC={t:Date.now(),m}}
 const o=_cfC.m[st.id],nec=needed(st);if(!o||o.n<15||nec==null)return{c:.85,why:'pouco histórico ainda'};const w=wil(o.g,o.n),acc=o.g/o.n*100;
 if(w[0]>=nec)return{c:1,why:'acima do necessário ('+Math.round(acc)+'% em '+o.n+')'};if(acc>=nec)return{c:.9,why:'acima do necessário, ainda incerto ('+Math.round(acc)+'% em '+o.n+')'};
 if(w[1]<nec)return{c:.5,why:'abaixo do necessário ('+Math.round(acc)+'% em '+o.n+')'};return{c:.7,why:'abaixo do necessário, ainda incerto ('+Math.round(acc)+'% em '+o.n+')'}}
const notaOf=s=>{const q=stratConf(s.st);return{n:Math.round((s.fz??50)*q.c),why:q.why}};
/* situação da estratégia. "Acima do necessário" exige: 50+ sinais, margem acima do necessário mesmo com a correção por
   muitas estratégias testadas ao mesmo tempo e, quando já há 30+ odds de fechamento, não perder para o fechamento em média */
function verdict(n,g,nec,clv,cn){if(!n)return['Sem sinais no período',''];if(n<10)return['Amostra pequena ('+n+')',''];if(nec==null)return['Defina a odd média',''];
 const acc=g/n*100,[lo,hi]=wil(g,n);if(hi<nec)return['Abaixo do necessário','bad'];
 const lz=wilZ(g,n,zMulti())[0];if(lz>=nec&&n>=MIN_ACIMA){if(cn>=30&&clv<0)return['Acima, mas perde no fechamento','wa'];return['Acima do necessário','ok']}
 return[acc>=nec?'Acima, mas ainda incerto':'Abaixo, mas ainda incerto','wa']}
function cellAcc(g,n,nec,min){if(!n)return '<td class="num dim">—</td>';const acc=g/n*100,cls=n<(min||5)?'dim':nec==null?'':acc>=nec?'pos':'neg';
 return '<td class="num"><span class="'+cls+'">'+Math.round(acc)+'%</span> <small class="dim">'+n+'</small></td>'}
/* ===== teste no histórico (backtest) =====
   Baixa os jogos encerrados de cada liga/temporada (1 requisição cada), recalcula as métricas de cada jogo
   só com o que se sabia ANTES dele (sem olhar o futuro) e confere cada estratégia. */
let btRecs=[],btBusy=false,btInfo=null;
/* 1.75: inclui a temporada do ano atual (no Brasil já pode estar completa; na Europa, em andamento) */
const BT_SEASONS=()=>{const y=new Date().getFullYear();return[y-4,y-3,y-2,y-1,y]};
function btLeagues(){const on=leagueSet();return LEAGUES.filter(l=>on.has(l.key)&&!l.cup&&l.id)}
function btSel(){const s=LS.get('rt_bt_seasons',null);return Array.isArray(s)?s:BT_SEASONS().slice(1,3)}
async function btGet(lid,season,fetchIt,force){const k='bt:'+lid+':'+season;let d=null;try{d=await idb.get(k)}catch(e){_ce(e)}if(!force&&d&&(!fetchIt||!d.length||d[0].length>=8))return d;if(!fetchIt)return d;
 const r=await api('fixtures?league='+lid+'&season='+season);
 d=(r||[]).filter(x=>['FT','AET','PEN'].includes(x.fixture?.status?.short)).map(x=>{const ft=x.score?.fulltime,aet=x.fixture.status.short!=='FT'&&ft?.home!=null;
  return[x.fixture.timestamp,x.teams.home.id,x.teams.away.id,aet?ft.home:x.goals.home,aet?ft.away:x.goals.away,x.score?.halftime?.home??null,x.score?.halftime?.away??null,x.fixture.id,x.teams.home.name,x.teams.away.name]}).sort((a,b)=>a[0]-b[0]);
 try{await idb.set(k,d);await idb.set('btt:'+lid+':'+season,Date.now())}catch(e){_ce(e)}return d}
/* 1.49.3: temporada em andamento é baixada de novo uma vez por semana (1 requisição por liga), para os jogos novos entrarem no backtest */
var btCurBusy=false;
async function btRefreshCur(){if(btCurBusy||btBusy||demo()||!btRecs.length)return;btCurBusy=true;let got=0;
 try{const y=new Date().getFullYear(),now=Date.now();
  for(const l of btLeagues())for(const s of btSel()){if(s<y-1)continue;let t=0,d=null;try{t=+(await idb.get('btt:'+l.id+':'+s))||0;d=await idb.get('bt:'+l.id+':'+s)}catch(e){_ce(e)}
   if(!d||now-t<7*864e5)continue;/* temporada encerrada (último jogo há mais de 60 dias) não muda mais */if(d.length&&now/1000-d[d.length-1][0]>60*86400){try{await idb.set('btt:'+l.id+':'+s,now)}catch(e){_ce(e)}continue}
   if(!budgetOk(3))break;try{await btGet(l.id,s,true,true);got++}catch(e){if(planBlocked(e))break;logErr('backtest',e)}}
  if(got){await btLoad(false);btKey='';btFill();try{btUI();simSrcUI()}catch(e){_ce(e)}if(location.hash==='#estrategias')revUI()}}
 catch(e){logErr('backtest',e)}finally{btCurBusy=false}}
function btPois(v,hp,ap){const K=2,sh=(x,n,pr)=>((n||0)*x+K*pr)/((n||0)+K);
 if(![v.h_gols_pro_casa,v.h_gols_contra_casa,v.a_gols_pro_fora,v.a_gols_contra_fora].every(x=>x!=null))return;
 const hgp=sh(v.h_gols_pro_casa,hp,1.45),hgc=sh(v.h_gols_contra_casa,hp,1.15),agp=sh(v.a_gols_pro_fora,ap,1.15),agc=sh(v.a_gols_contra_fora,ap,1.45);
 const lh=(hgp+agc)/2,la=(agp+hgc)/2,lt=lh+la;
 v.media_gols_esperada=lt;v.p_gol_ht=(1-Math.exp(-lt*0.45))*100;v.p_placar_01=pois(lh,0)*pois(la,1)*100;v.p_placar_03=pois(lh,0)*pois(la,3)*100;v.p_placar_10=pois(lh,1)*pois(la,0)*100;if(la>0)v.razao_03_02=Math.round(300/la)/100;
 v.p_over25=(1-pois(lt,0)-pois(lt,1)-pois(lt,2))*100;v.p_over15=(1-pois(lt,0)-pois(lt,1))*100;
 v.p_placar_00=pois(lh,0)*pois(la,0)*100;v.p_placar_11=pois(lh,1)*pois(la,1)*100;v.p_under25=100-v.p_over25;v.p_under35=(pois(lt,0)+pois(lt,1)+pois(lt,2)+pois(lt,3))*100;v.p_gol_2t=(1-Math.exp(-lt*.55))*100;
 let ph=0,pa=0;for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){const p=pois(lh,i)*pois(la,j);if(i>j)ph+=p;else if(j>i)pa+=p}v.prob_casa=ph*100;v.prob_fora=pa*100;
 let bt=(1-Math.exp(-lh))*(1-Math.exp(-la))*100;
 if([v.h_falha_marcar_casa_pct,v.a_falha_marcar_fora_pct,v.h_clean_sheet_casa_pct,v.a_clean_sheet_fora_pct].every(x=>x!=null)){const p1=(200-v.h_falha_marcar_casa_pct-v.a_clean_sheet_fora_pct)/2,p2=(200-v.a_falha_marcar_fora_pct-v.h_clean_sheet_casa_pct)/2;bt=(bt+p1*p2/100)/2}
 v.btts_est=bt;v.p_btts_nao=100-bt}
function btBuild(lgLabel,seasons){/* seasons: [{season,fx}] em ordem */
 const out=[],h2h={},ER={};
 for(const{fx}of seasons){for(const id in ER)ER[id]=1500+.75*(ER[id]-1500);/* entre temporadas, o rating volta um pouco para a média */const T={},tm=id=>T[id]=T[id]||{home:{n:0,gf:0,ga:0,fts:0,cs:0,w:0,l:0},away:{n:0,gf:0,ga:0,fts:0,cs:0,w:0,l:0},all:[],pts:0,pl:0,gd:0,gf:0};
  let F=null,lastFit=-99;const FA=formAcc();
  for(let ix=0;ix<fx.length;ix++){const[ts,hid,aid,gh,ga,hh,ha,fid,nh,na]=fx[ix];if(gh==null||ga==null)continue;const H=tm(hid),A=tm(aid),v={},hs=H.home,as=A.away;
   if(ix-lastFit>=8){F=dcFit(fx,ix,ts);lastFit=ix}
   v.h_jogos_casa=hs.n;v.a_jogos_fora=as.n;
   if(hs.n){v.h_gols_pro_casa=hs.gf/hs.n;v.h_gols_contra_casa=hs.ga/hs.n;v.h_falha_marcar_casa_pct=hs.fts/hs.n*100;v.h_clean_sheet_casa_pct=hs.cs/hs.n*100;v.h_vitorias_casa_pct=hs.w/hs.n*100}
   if(as.n){v.a_gols_pro_fora=as.gf/as.n;v.a_gols_contra_fora=as.ga/as.n;v.a_falha_marcar_fora_pct=as.fts/as.n*100;v.a_clean_sheet_fora_pct=as.cs/as.n*100;v.a_derrotas_fora_pct=as.l/as.n*100}
   const l5=X=>{const q=X.all.slice(-5);return q.length?{f:q.reduce((a,b)=>a+b[0],0)/q.length,a:q.reduce((a,b)=>a+b[1],0)/q.length}:null},h5=l5(H),a5=l5(A);
   if(h5){v.h_ult5_gols_pro=h5.f;v.h_ult5_gols_contra=h5.a}if(a5){v.a_ult5_gols_pro=a5.f;v.a_ult5_gols_contra=a5.a}if(h5&&a5)v.ult5_media_gols=(h5.f+h5.a+a5.f+a5.a)/2;
   btPois(v,hs.n,as.n);
   const pk=hid<aid?hid+'-'+aid:aid+'-'+hid,hq=(h2h[pk]||[]).slice(-10);v.h2h_jogos=hq.length;
   if(hq.length){v.h2h_btts_pct=hq.filter(q=>q[0]>0&&q[1]>0).length/hq.length*100;v.h2h_over25_pct=hq.filter(q=>q[0]+q[1]>2).length/hq.length*100;const qh=hq.filter(q=>q[2]!=null);v.h2h_gol_ht_pct=qh.length?qh.filter(q=>q[2]>0).length/qh.length*100:null}
   if(H.pl){v.h_aprov_pct=H.pts/(3*H.pl)*100}if(A.pl){v.a_aprov_pct=A.pts/(3*A.pl)*100}if(H.pl&&A.pl)v.dif_aprov=Math.abs(v.h_aprov_pct-v.a_aprov_pct);
   {const tb=Object.entries(T).filter(([,x])=>x.pl).sort((a,b)=>b[1].pts-a[1].pts||b[1].gd-a[1].gd||b[1].gf-a[1].gf).map(e=>+e[0]),rh=tb.indexOf(hid)+1,ra=tb.indexOf(aid)+1;
    if(rh&&ra&&H.pl>=3&&A.pl>=3){v.h_posicao=rh;v.a_posicao=ra;v.dif_posicao=Math.abs(rh-ra)}}
   v.elo_dif=(ER[hid]??1500)+ELO_HFA-(ER[aid]??1500);Object.assign(v,FA.q(hid,aid));
   v._cup=0;for(const k in v)v[k]=r1(v[k]);
   const vd=Object.assign({},v),d=dcProbs(F,hid,aid);let hasD=false;if(d){Object.assign(vd,d);hasD=true}
   if(F){lgApply(v,F.lg);lgApply(vd,F.lg)}
   const fo={fixture:{status:{short:'FT',elapsed:90}},teams:{home:{id:hid},away:{id:aid}},goals:{home:gh,away:ga},score:{halftime:{home:hh,away:ha},fulltime:{home:gh,away:ga}}};
   out.push({d:ymd(new Date(ts*1000)),lg:lgLabel,x:packV(v),xd:hasD?packV(vd):null,fo,fid:fid||null,nm:nh?[nh,na]:null,res:null});
   const up=(s,f,a)=>{s.n++;s.gf+=f;s.ga+=a;if(!f)s.fts++;if(!a)s.cs++;if(f>a)s.w++;if(f<a)s.l++};up(hs,gh,ga);up(as,ga,gh);
   H.all.push([gh,ga]);A.all.push([ga,gh]);H.pl++;A.pl++;H.gd+=gh-ga;A.gd+=ga-gh;H.gf+=gh;A.gf+=ga;
   if(gh>ga)H.pts+=3;else if(gh<ga)A.pts+=3;else{H.pts++;A.pts++}
   eloUpdate(ER,hid,aid,gh,ga);FA.add(hid,aid,gh,ga,fid||null);
   (h2h[pk]=h2h[pk]||[]).push([gh,ga,hh!=null&&ha!=null?hh+ha:null])}}
 try{const E=LS.get('rt_elo',null)||{r:{}};for(const id in ER)E.r[id]=Math.round(ER[id]);E.t=Date.now();LS.set('rt_elo',E)}catch(e){_ce(e)}
 return out}
const btViews={};let btModel=null;
function btView(m){if(m!=='dc')return btRecs;const k=btRecs.length+':'+btKey;if(btViews.k!==k){btViews.k=k;btViews.v=btRecs.filter(r=>r.xd).map(r=>Object.assign({},r,{x:r.xd,_v:null}))}return btViews.v}
async function btLoad(fetchIt){await xgLoad();const L=btLeagues(),S=btSel().slice().sort();let have=0,miss=0,got=0,stop='';const recs=[];
 for(const l of L){const seasons=[];for(const s of S){let fx=null;try{fx=await btGet(l.id,s,false)}catch(e){_ce(e)}
   if(!fx&&fetchIt&&!stop){if(demo()){stop='demo'}else if(!budgetOk(1)){stop='limite'}else{try{prog(Math.min(.98,got/Math.max(1,btInfo?.need||1)),'Baixando histórico: '+l.nome+' '+s+'…');fx=await btGet(l.id,s,true);got++}catch(e){stop=planBlocked(e)?'plano':e.message}}}
   if(fx){have++;seasons.push({season:s,fx})}else miss++}
  if(seasons.length)recs.push(...btBuild(l.pais+' · '+l.nome,seasons))}
 prog(null);btRecs=recs;btKey='';btFill();return{have,miss,got,stop,leagues:L.length,seasons:S.length}}
let btKey='';
let btEv=null;
function btFo(x){const g=btEv&&x.fid?btEv[x.fid]:null;if(!g||!g.length)return x.fo;const H=x.fo.teams.home.id,A=x.fo.teams.away.id;
 const fo=Object.assign({},x.fo,{events:g.map(([m,sd,og])=>({type:'Goal',detail:og?'Own Goal':'Normal Goal',time:{elapsed:m},team:{id:sd==='h'?H:A}}))});
 /* lances que não fecham com o placar final (gol contra sem marcação nos dados antigos): não usa os lances */
 const q=goalsOf(fo);return q.filter(z=>z.sd==='h').length===fo.goals.home&&q.filter(z=>z.sd==='a').length===fo.goals.away?fo:x.fo}
/* lays: jogo sem o minuto dos gols em que a saída pode ter acontecido fica de fora (antes era estimado pelo placar e inflava o acerto) */
function layAmb(r,f){const H=f.goals.home,A=f.goals.away,hh=f.score.halftime.home,ha=f.score.halftime.away,[ph,pa]=r.placar||[];if(H==null||A==null||!H&&!A)return false;
 if(Array.isArray(r.saidas)&&r.saidas.some(e=>e.tipo==='min'&&!(H===e.placar[0]&&A===e.placar[1])&&H>=e.placar[0]&&A>=e.placar[1]&&(hh==null||hh<=e.placar[0]&&ha<=e.placar[1])))return true;
 if((r.red_se_visitante_marcar_primeiro_ht||r.trading)&&hh>0&&ha>0)return true;
 if(r.red_se_placar_no_minuto&&!(H===ph&&A===pa)&&H>=ph&&A>=pa&&(hh==null||hh<=ph&&ha<=pa))return true;return false}
/* 1.53: jogo sem o minuto dos gols em que a saída pode ter acontecido não sai mais da conta (tirar esses jogos inflava o acerto,
   porque são justamente os de maior chance de saída). Entra com um resultado estimado: a mesma distribuição dos jogos com o
   minuto dos gols e o mesmo placar no intervalo e no final (sorteio fixo por jogo, então a conta não muda de uma vez para outra) */
function h01(t){let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return((h>>>0)%100000)/100000}
var btEst=0;
function btFill(){const ss=strats.filter(s=>s.resultado),k=JSON.stringify(ss.map(s=>[s.id,s.resultado]))+':'+(btEv?Object.keys(btEv).length:0);if(k===btKey)return;btKey=k;
 const amb=[],ref={},key=f=>(f.score.halftime.home??'?')+'-'+(f.score.halftime.away??'?')+'|'+f.goals.home+'-'+f.goals.away,key2=f=>f.goals.home+'-'+f.goals.away;
 const addRef=(sid,kk,q)=>{const R=ref[sid]=ref[sid]||{},o=R[kk]=R[kk]||{n:0,m:{}},c=q.r+'|'+(q.pl==null?'':q.pl);o.n++;o.m[c]=(o.m[c]||0)+1};
 btRecs.forEach(x=>{x.res={};x.pl={};if(x.est)delete x.est;const fo=btFo(x),ev=!!fo.events;ss.forEach(s=>{const a=layAmb(s.resultado,fo);if(!ev&&a){amb.push([x,s,fo]);return}const q=judge(s.resultado,fo,true,s.resultado.trading?{v:unpackV(x.x)}:null);if(q&&q.r!=='v'){x.res[s.id]=q.r;if(q.pl!=null)x.pl[s.id]=q.pl;if(ev&&a){addRef(s.id,key(fo),q);addRef(s.id,'*'+key2(fo),q)}}})});
 btEst=0;amb.forEach(([x,s,fo])=>{const R=ref[s.id]||{},o=(R[key(fo)]&&R[key(fo)].n>=5?R[key(fo)]:null)||(R['*'+key2(fo)]&&R['*'+key2(fo)].n>=5?R['*'+key2(fo)]:null);if(!o)return;
  let u=h01(String(x.fid||x.d+x.fo.goals.home)+':'+s.id)*o.n;for(const c in o.m){u-=o.m[c];if(u<0){const[r,pl]=c.split('|');x.res[s.id]=r;if(pl!=='')x.pl[s.id]=+pl;(x.est=x.est||{})[s.id]=1;btEst++;break}}});
 btCalib()}
/* calibragem da odd justa: entre os jogos que passam nos filtros, frequência real do evento ÷ probabilidade média prevista */
let btCalT=null;function btCalib(){clearTimeout(btCalT);btCalT=setTimeout(btCalibNow,1200)}
function btCalibNow(){try{const B=btView(cfg.modelo==='dc'?'dc':'s'),out={};
  const S=strats.map(st=>{const pm=st.prob||(st.condicoes||[]).find(c=>/^p_placar/.test(c.m))?.m,r=st.resultado||{};return pm&&r.tipo?{st,pm,r,conds:btConds(st.condicoes),n:0,sp:0,so:0}:null}).filter(Boolean);
  const hit=(r,f)=>{const H=f.goals.home,A=f.goals.away,hh=f.score.halftime.home,ha=f.score.halftime.away;switch(r.tipo){case'lay_placar':return H===r.placar[0]&&A===r.placar[1];case'btts':return H>0&&A>0;case'btts_nao':return!(H>0&&A>0);case'over_ft':return H+A>r.linha;case'under_ft':return H+A<r.linha;case'casa_vence':return H>A;case'over_ht':return hh!=null?hh+ha>r.linha:null;case'over_2t':return hh!=null?H+A-hh-ha>r.linha:null}return null};
  B.forEach(x=>{if(!x.x)return;const v=unpackV(x.x);S.forEach(o=>{if(!(v[o.pm]>0))return;if(!o.conds.every(c=>v[c.m]==null&&LAZY.has(c.m)?true:test(c,v)))return;const h=hit(o.r,x.fo);if(h==null)return;o.n++;o.sp+=v[o.pm]/100;o.so+=h?1:0})});
  S.forEach(o=>{if(o.n>=30&&o.sp>0)out[o.st.id]={k:Math.max(.5,Math.min(1.6,o.so/o.sp)),n:o.n,at:Date.now()}});LS.set('rt_calib',out)}catch(e){logErr('calibragem',e)}}
/* jogos em que a saída do lay depende do minuto dos gols */
function btRecPass(st,x,xx){if(!xx)return false;let v=unpackV(xx);if(x&&x.fid&&oddsMemAt){const m=favOf(oddsMem.get(+x.fid));if(m!=null)v.merc_casa=m}if(x&&revUsesMl(st.condicoes))v.ml_prob=mlOosP(st.id,x.fid);const c=btConds(st.condicoes);if(!c.every(q=>v[q.m]==null&&LAZY.has(q.m)?true:test(q,v)))return false;const fz=+st.forca_min||0;return!fz||(forca({st,v})??0)>=fz}
function btAmb(x){const f=x.fo,H=f.goals.home,A=f.goals.away,hh=f.score.halftime.home,ha=f.score.halftime.away;if(H==null||A==null||!H&&!A)return false;
 return strats.some(s=>{const r=s.resultado||{};if(r.tipo!=='lay_placar'&&!(Array.isArray(r.saidas)&&r.saidas.length))return false;if(!btRecPass(s,x,x.x)&&!btRecPass(s,x,x.xd))return false;const[ph,pa]=r.placar||[];
  if(Array.isArray(r.saidas)&&r.saidas.some(e=>e.tipo==='min'&&!(H===e.placar[0]&&A===e.placar[1])&&H>=e.placar[0]&&A>=e.placar[1]&&(hh==null||hh<=e.placar[0]&&ha<=e.placar[1])))return true;
  if((r.red_se_visitante_marcar_primeiro_ht||r.trading)&&hh>0&&ha>0)return true;
  if(r.red_se_placar_no_minuto&&!(H===ph&&A===pa)&&H>=ph&&A>=pa&&(hh==null||hh<=ph&&ha<=pa))return true;return false})}
let btNm=null;
async function btEvLoad(){if(!btNm){try{btNm=(await idb.get('btnm'))||{}}catch(e){btNm={}}}if(btEv)return btEv;try{btEv=(await idb.get('btev'))||{}}catch(e){btEv={}}return btEv}
let btEvC=null;
function btEvInfo(){if(!btRecs.length||!btEv)return null;const ck=btRecs.length+':'+JSON.stringify(strats.filter(isLay).map(s=>[s.condicoes,s.forca_min,s.resultado]));if(!btEvC||btEvC.k!==ck)btEvC={k:ck,a:btRecs.filter(btAmb)};const AM=btEvC.a,amb=AM.filter(x=>x.fid),miss=amb.filter(x=>!btEv[x.fid]),noid=AM.filter(x=>!x.fid).length;return{amb:amb.length,miss:miss.length,noid,ids:miss.map(x=>x.fid)}}
let btEvBusy=false;
async function btEvRun(){if(btEvBusy||demo())return;await btEvLoad();const I=btEvInfo();if(!I||!I.ids.length){btEvUI();return}
 btEvBusy=true;btEvUI();let n=0;const got=new Set();
 try{for(let i=0;i<I.ids.length;i+=20){if(!budgetOk(3)){toast('Parei para não estourar o limite de hoje — continuo amanhã');break}
   const r=await api('fixtures?ids='+I.ids.slice(i,i+20).join('-'),false,'Backtest');
   (r||[]).forEach(x=>{const t=e=>(e.time?.elapsed||0)+(e.time?.extra||0)/100,hid=x.teams?.home?.id;
    btEv[x.fixture.id]=(x.events||[]).filter(e=>e.type==='Goal'&&e.detail!=='Missed Penalty').sort((a,b)=>t(a)-t(b)).map(e=>[e.time?.elapsed||0,e.team?.id===hid?'h':'a',e.detail==='Own Goal'?1:0]);got.add(x.fixture.id);if(btNm)btNm[x.fixture.id]=[x.teams?.home?.name,x.teams?.away?.name]});
   n+=20;/* jogo que não veio na resposta fica para a próxima busca (antes ficava 'sem lances' para sempre) */
   if(n%200===0){try{await idb.set('btev',btEv)}catch(e){_ce(e)}}btEvUI(Math.min(n,I.ids.length),I.ids.length)}}
 catch(e){if(planBlocked(e))toast('Os lances dos jogos antigos não vieram no seu plano da API');else toast('Parei: '+e.message)}
 finally{try{await idb.set('btev',btEv);if(btNm)await idb.set('btnm',btNm)}catch(e){_ce(e)}btEvBusy=false;btKey='';btFill();btPage();btEvUI()}}
function btEvUI(done,tot){const el=$('#btEv');if(!el)return;const I=btEvInfo();if(!I||!I.amb&&!I.noid){el.hidden=true;return}el.hidden=false;
 if(btEvBusy){el.innerHTML='<span>Buscando o minuto dos gols… '+(tot?done+' de '+tot+' jogos':'')+'</span>';return}
 const ok=I.amb-I.miss;
 el.innerHTML='<span><b>Saídas:</b> '+(I.miss||I.noid?ok+' de '+(I.amb+I.noid)+' jogos com dúvida já conferidos pelo minuto dos gols. Nos outros, o resultado é estimado pelos jogos com o mesmo placar no intervalo e no final (eles continuam na conta).':'todos os '+I.amb+' jogos com dúvida foram conferidos pelo minuto dos gols — as saídas contam igual ao ao vivo.')+(I.noid?' '+I.noid+' jogos vieram de um download antigo: clique em “Baixar e testar” para atualizá-los.':'')+'</span>'+
  (I.miss&&!demo()?'<button type="button" class="sm" id="btEvGo">Conferir lances (≈'+Math.ceil(I.miss/20)+' requisições)</button>':'')+xgBtHtml()}
/* xG do histórico: os filtros de xG usam gols onde falta xG; baixar o xG deixa o backtest igual ao ao vivo */
let xgBusy=false;
function xgBtHtml(){if(demo()||!btRecs||!btRecs.length)return'';const ids=btRecs.map(x=>x.fid).filter(Boolean),miss=ids.filter(id=>!(id in XG)).length,has=ids.filter(id=>Array.isArray(XG[id])).length;
 return '<span class="xgb"><b>xG do histórico:</b> '+(xgBusy?'baixando…':has+' de '+ids.length+' jogos com xG'+(miss?' · '+miss+' ainda não conferidos':''))+'</span>'+(miss&&!xgBusy?'<button type="button" class="sm" id="btXgGo">Baixar xG (≈'+Math.ceil(miss/20)+' requisições)</button>':'')}
async function xgRunBt(){if(xgBusy)return;xgBusy=true;btEvUI();try{await xgLoad();const ids=btRecs.map(x=>x.fid).filter(id=>id&&!(id in XG));const n=await xgFetch(ids,300);toast('xG conferido em '+Math.min(ids.length,n*20)+' jogos');await btLoad(false);btKey='';btFill();btUI()}catch(e){logErr('xG',e)}finally{xgBusy=false;btEvUI()}}

const btConds=c=>c.map(x=>x.m==='api_over'?Object.assign({},x,{opcional:true}):x);
/* estratégias em que o backtest não reproduz exatamente o filtro ao vivo */
function btUI(){const el=$('#btS');if(!el)return;if(!btEv)btEvLoad().then(()=>{btKey='';btFill();btUI()});else btEvUI();$('#btM').value=btModel||(cfg.modelo==='dc'?'dc':'s');const S=btSel(),L=btLeagues();
 el.innerHTML=BT_SEASONS().map(y=>'<label class="lc"><input type="checkbox" data-bts="'+y+'"'+(S.includes(y)?' checked':'')+'><span>'+y+(y===new Date().getFullYear()?' <small class="dim">(atual)</small>':'')+(y>=new Date().getFullYear()-1&&!isPro()?' <small class="dim">(pode precisar do plano pago)</small>':'')+'</span></label>').join('');
 $('#btL').textContent=L.length+' ligas marcadas em Ajustes (sem as copas)';
 $('#btCost').textContent='Custa 1 requisição por liga e temporada que ainda não foi baixada (até '+L.length*S.length+'). O que já foi baixado fica guardado no computador.'+(isPro()?'':' No plano grátis o download continua no dia seguinte se o limite acabar.');
 btPage()}
async function btRun(){if(btBusy||btEvBusy)return;if(demo()){toast('Coloque sua chave da API para baixar o histórico');return}if(!btSel().length){toast('Escolha pelo menos uma temporada');return}
 btBusy=true;const b=$('#btRun');b.disabled=true;b.textContent='Baixando…';btInfo={need:btLeagues().length*btSel().length};
 try{const r=await btLoad(true);await btEvLoad();btKey='';btFill();btUI();simSrcUI();if(isPro()&&!r.stop)setTimeout(btEvRun,300);
  toast(r.stop==='limite'?'Parei para não estourar o limite de hoje — continuo amanhã':r.stop==='plano'?'Alguma temporada não está liberada no seu plano':r.stop&&r.stop!=='demo'?'Parei: '+r.stop:'Histórico pronto: '+btRecs.length+' jogos')}
 catch(e){toast('Não consegui baixar: '+e.message)}finally{btBusy=false;b.disabled=false;b.textContent='Baixar e testar'}}
let simSrc='base';
function simSrcUI(){const el=$('#simSrc');if(!el)return;el.innerHTML='<option value="base">Seus jogos conferidos</option>'+(btRecs.length?'<option value="bt">Histórico de temporadas ('+btRecs.length+' jogos)</option>':'');if(simSrc==='bt'&&!btRecs.length)simSrc='base';el.value=simSrc}
(async()=>{try{if(!demo()){await btEvLoad();const r=await btLoad(false);/* odds 1X2 dos jogos analisados, para o filtro Mandante pelo mercado no backtest */try{await oddsLoad();btRecs.forEach(x=>{if(x._v)delete x._v.merc_casa});btKey=''}catch(e){_ce(e)}try{await mlLoad()}catch(e){_ce(e)}if(btRecs.length){btUI();simSrcUI()}}}catch(e){_ce(e)}})();

/* ===== modelo avançado de gols (Dixon-Coles com peso maior para jogos recentes) ===== */
const DC_HL=120*86400,DC_K=2.5;
/* M: [[ts,hid,aid,gh,ga],...] em ordem; usa só os jogos antes de 'upto' (índice) e com ts < refTs */
function dcFit(M,upto,refTs){const tm={},G=[];
 for(let i=0;i<upto;i++){const m=M[i];if(m[0]>=refTs)break;if(m[3]==null||m[4]==null)continue;G.push(m);tm[m[1]]=1;tm[m[2]]=1}
 if(G.length<20)return null;
 const ids=Object.keys(tm),A={},D={},n={};ids.forEach(t=>{A[t]=1;D[t]=1;n[t]=0});
 const w=G.map(m=>Math.pow(.5,(refTs-m[0])/DC_HL));G.forEach(m=>{n[m[1]]++;n[m[2]]++});
 let H=1.25,c=1.15;
 for(let it=0;it<30;it++){
  const an={},ad={},dn={},dd={};ids.forEach(t=>{an[t]=0;ad[t]=0;dn[t]=0;dd[t]=0});
  G.forEach((m,k)=>{const W=w[k],h=m[1],a=m[2];
   an[h]+=W*m[3];ad[h]+=W*c*H*D[a];an[a]+=W*m[4];ad[a]+=W*c*D[h];
   dn[a]+=W*m[3];dd[a]+=W*c*H*A[h];dn[h]+=W*m[4];dd[h]+=W*c*A[a]});
  ids.forEach(t=>{A[t]=(an[t]+DC_K)/(ad[t]+DC_K);D[t]=(dn[t]+DC_K)/(dd[t]+DC_K)});
  const ma=ids.reduce((s,t)=>s+A[t],0)/ids.length,md=ids.reduce((s,t)=>s+D[t],0)/ids.length;ids.forEach(t=>{A[t]/=ma;D[t]/=md});
  let hn=0,hd=0,cn=0,cd=0;G.forEach((m,k)=>{const W=w[k],eh=A[m[1]]*D[m[2]],ea=A[m[2]]*D[m[1]];hn+=W*m[3];hd+=W*c*eh;cn+=W*(m[3]+m[4]);cd+=W*(H*eh+ea)});
  H=hd?hn/hd:H;c=cd?cn/cd:c}
 const tau=(x,y,l,u,r)=>x===0&&y===0?1-l*u*r:x===0&&y===1?1+l*r:x===1&&y===0?1+u*r:x===1&&y===1?1-r:1;
 let rho=0,best=-1e18;for(let r=-.2;r<=.101;r+=.02){let ll=0,ok=true;G.forEach((m,k)=>{if(m[3]>1||m[4]>1)return;const l=c*H*A[m[1]]*D[m[2]],u=c*A[m[2]]*D[m[1]],t=tau(m[3],m[4],l,u,r);if(t<=0)ok=false;else ll+=w[k]*Math.log(t)});if(ok&&ll>best){best=ll;rho=r}}
 let N=0,gs=0,bt=0,o25=0;G.forEach(m=>{N++;gs+=m[3]+m[4];if(m[3]>0&&m[4]>0)bt++;if(m[3]+m[4]>2)o25++});
 return{A,D,H,c,rho,n,lg:{N,gpg:gs/N,btts:bt/N*100,o25:o25/N*100}}}
function dcProbs(F,hid,aid){if(!F||(F.n[hid]||0)<3||(F.n[aid]||0)<3)return null;
 const l=F.c*F.H*F.A[hid]*F.D[aid],u=F.c*F.A[aid]*F.D[hid],r=F.rho,P=[];let s=0;
 for(let i=0;i<=10;i++){P[i]=[];for(let j=0;j<=10;j++){let p=pois(l,i)*pois(u,j);if(i<2&&j<2)p*=i===0&&j===0?1-l*u*r:i===0?1+l*r:j===0?1+u*r:1-r;P[i][j]=Math.max(0,p);s+=P[i][j]}}
 let o15=0,o25=0,o35=0,bt=0,ph=0,pa=0;for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){const p=P[i][j]/s;if(i+j>1)o15+=p;if(i+j>2)o25+=p;if(i+j>3)o35+=p;if(i&&j)bt+=p;if(i>j)ph+=p;else if(j>i)pa+=p}
 return{media_gols_esperada:r1(l+u),p_gol_ht:r1((1-Math.exp(-(l+u)*.45))*100),p_over15:r1(o15*100),p_over25:r1(o25*100),btts_est:r1(bt*100),
  p_placar_01:r1(P[0][1]/s*100),p_placar_03:r1(P[0][3]/s*100),razao_03_02:P[0][3]>0?Math.round(P[0][2]/P[0][3]*100)/100:null,p_placar_10:r1(P[1][0]/s*100),prob_casa:r1(ph*100),prob_fora:r1(pa*100),
  p_placar_00:r1(P[0][0]/s*100),p_placar_11:r1(P[1][1]/s*100),p_under25:r1((1-o25)*100),p_under35:r1((1-o35)*100),p_btts_nao:r1((1-bt)*100),p_gol_2t:r1((1-Math.exp(-(l+u)*.55))*100)}}
/* liga: médias da temporada e comparação do jogo com a liga */
function lgApply(v,lg){if(!lg||lg.N<20)return;v.liga_media_gols=r1(lg.gpg);v.liga_btts_pct=r1(lg.btts);v.liga_over25_pct=r1(lg.o25);
 if(v.media_gols_esperada!=null&&lg.gpg)v.rel_gols_pct=r1(v.media_gols_esperada/lg.gpg*100);if(v.btts_est!=null)v.rel_btts=r1(v.btts_est-lg.btts)}
/* jogos da temporada atual de cada liga (1 requisição por liga por dia) */
const lgMem={};
async function lgModels(lgs){const out={};let used=0;if(demo())return{out,used};
 await xgLoad();for(const[lid,season]of lgs){const k='lgfx2:'+lid+':'+season;let m=lgMem[k];
  if(!m||m.d!==day()){let c=null;try{c=await idb.get(k)}catch(e){_ce(e)}
   if(!c||c.d!==day()){if(LS.get('rt_lgfx_blocked','')===day()||!budgetOk(3))continue;
    try{used++;const r=await api('fixtures?league='+lid+'&season='+season,false,'Estatísticas dos times');c={d:day(),fx:(r||[]).filter(x=>['FT','AET','PEN'].includes(x.fixture?.status?.short)).map(x=>{const ft=x.score?.fulltime,aet=x.fixture.status.short!=='FT'&&ft?.home!=null;return[x.fixture.timestamp,x.teams.home.id,x.teams.away.id,aet?ft.home:x.goals.home,aet?ft.away:x.goals.away,x.score?.halftime?.home??null,x.score?.halftime?.away??null,x.fixture.id]}).sort((a,b)=>a[0]-b[0])};try{await idb.set(k,c)}catch(e){_ce(e)}}
    catch(e){if(planBlocked(e))LS.set('rt_lgfx_blocked',day());continue}}
   const F=dcFit(c.fx,c.fx.length,Date.now()/1000),acc=formAcc();c.fx.forEach(x=>{if(x[3]!=null&&x[4]!=null)acc.add(x[1],x[2],x[3],x[4],x[7]||null)});m=lgMem[k]={d:day(),F,acc,lid,ids:c.fx.slice(-40).map(x=>x[7]).filter(Boolean)};}
  out[lid]=m}
 return{out,used}}
function applyModel(v,m,hid,aid,live){if(m&&m.acc)Object.assign(v,m.acc.q(hid,aid));if(!m||!m.F)return;if(cfg.modelo==='dc'){const d=dcProbs(m.F,hid,aid);if(d){if(live){delete d.prob_casa;delete d.prob_fora}Object.assign(v,d);v._dc=1}}lgApply(v,m.F.lg)}

/* ===== odds de todos os jogos analisados (base própria de odds) ===== */
let ocBusy=false;
async function oddsSave(id,m){try{const k='odds:'+day(),db=(await idb.get(k))||{},o={};for(const q in m)o[q]=m[q].o;db[id]={t:Date.now(),o};await idb.set(k,db)}catch(e){_ce(e)}}
async function oddsCollect(){if(ocBusy||busy||demo()||!isPro()||cfg.oddsAll===false)return;ocBusy=true;
 try{const c=LS.get('rt_pre_'+day()+sfx(),null);if(!c||!c.fx||!c.pred)return;const now=Date.now()/1000,dk='rt_oc_'+day(),done=new Set(LS.get(dk,[]));
  const ids=c.fx.filter(f=>c.pred[f.fixture.id]&&f.fixture.timestamp>now+10*60&&!done.has(f.fixture.id)).map(f=>f.fixture.id);if(!ids.length)return;
  const k='odds:'+day();let n=0;
  for(const id of ids){if(busy||!budgetOk(5)||n>=60)break;
   /* 1.58: grava jogo a jogo, relendo o dia antes (antes gravava o dia inteiro no fim e apagava as odds salvas no meio pelos sinais) */
   try{const m=parseOdds(await api('odds?fixture='+id,false,'Backtest')),o={};for(const q in m)o[q]=m[q].o;const db=(await idb.get(k))||{};if(!db[id]){db[id]={t:Date.now(),o};await idb.set(k,db)}}catch(e){if(planBlocked(e)){LS.set('rt_oc_'+day(),ids);break}}
   done.add(id);n++}
  LS.set(dk,[...done]);oddsMemAt=0}catch(e){_ce(e)}finally{ocBusy=false}}
var oddsMem=new Map(),oddsMemAt=0;
/* 1.55: lê todos os dias guardados (antes só os últimos 180): a base de odds reais cresce sem limite de tempo */
var oddsDays=0,oddsFirst='';
async function oddsLoad(){if(Date.now()-oddsMemAt<5*60000)return oddsMem;const M=new Map();let K=[];
 try{K=(await idb.keys()).filter(k=>typeof k==='string'&&/^odds:\d{4}-\d\d-\d\d$/.test(k)).sort().reverse()}catch(e){_ce(e)}
 if(!K.length)for(let k=0;k<180;k++)K.push('odds:'+ymd(new Date(Date.now()-k*864e5)));let nd=0,first='';
 for(const k of K){let db=null;try{db=await idb.get(k)}catch(e){_ce(e)}if(db){let any=false;for(const id in db)if(!M.has(+id)){M.set(+id,db[id].o);any=true}if(any){nd++;first=k.slice(5)}}}
 oddsMem=M;oddsDays=nd;oddsFirst=first;oddsMemAt=Date.now();return M}
/* lucro com a odd real: back em unidades apostadas; lay em % da responsabilidade (com a perda de saída da estratégia) */
function roiOf(st,x,r){if(!x.fid)return null;const o=oddsMem.get(+x.fid),k=mktKey(st),odd=o&&k?o[k]:null;if(!odd||odd<=1)return null;
 return unitOf(st,r,x.pl&&x.pl[st.id]!=null?x.pl[st.id]:null,odd)}

/* ===== artilheiros fora (desfalques que pesam) ===== */
const TK=()=>'rt_top_'+day();
async function fetchTop(f){const lid=f.league.id,season=f.league.season,all=LS.get(TK(),{});if(all[lid])return;
 if(demo()){all[lid]=[{p:1,n:'J. Silva',t:f.teams.home.id,g:11},{p:2,n:'R. Costa',t:f.teams.away.id,g:7}];LS.set(TK(),all);return}
 if(LS.get('rt_top_blocked','')===day()||!budgetOk(2))return;
 try{const r=await api('players/topscorers?league='+lid+'&season='+season);all[lid]=(r||[]).map(x=>({p:x.player?.id,n:x.player?.name,t:x.statistics?.[0]?.team?.id,g:+(x.statistics?.[0]?.goals?.total)||0}));LS.set(TK(),all)}
 catch(e){if(planBlocked(e))LS.set('rt_top_blocked',day())}}
function keyOut(f){const top=(LS.get(TK(),{})[f.league.id]||[]);if(!top.length)return[];const inj=LS.get(IK(),{})[f.fixture.id]||[],lu=LS.get(LK(),{})[f.fixture.id],out=[];
 [f.teams.home,f.teams.away].forEach(T=>{const ks=top.filter(x=>x.t===T.id&&x.g>=3).sort((a,b)=>b.g-a.g).slice(0,2);
  ks.forEach(k=>{const i=inj.find(x=>x.p&&x.p===k.p||!x.p&&x.n===k.n);let why=null;
   if(i)why=i.ty==='Questionable'?'dúvida':(i.re?String(i.re).toLowerCase():'fora');
   else{const L=lu&&lu.find(x=>x.t===T.id);if(L&&L.xid&&L.xid.length&&!L.xid.includes(k.p))why='fora do time titular'}
   if(why)out.push({n:k.n,g:k.g,tm:T.name,why,duv:why==='dúvida'})})});return out}
function keyHtml(f){const K=keyOut(f);if(!K.length)return'';return '<div class="kout">'+K.map(k=>'<span class="'+(k.duv?'duv':'')+'"><b>'+(k.duv?'Artilheiro em dúvida':'Artilheiro fora')+'</b>'+esc(k.n)+' <em>'+esc(k.tm)+' · '+k.g+' gols · '+esc(k.why)+'</em></span>').join('')+'</div>'}
function keyTxt(f){const K=keyOut(f);return K.length?'\n\n⚠️ '+K.map(k=>(k.duv?'Em dúvida: ':'Fora: ')+k.n+' ('+k.tm+', '+k.g+' gols, '+k.why+')').join('\n⚠️ '):''}

/* ===== caixa de odds no card ===== */
function oddMove(s){if(s.past)return null;const k=mktKey(s.st),o=LS.get(OK(),{})[s.f.fixture.id];if(!k||!o||!o.m||!o.m[k]||!o.m0||!o.m0[k])return null;const a=+o.m0[k].o,b=+o.m[k].o;if(!(a>1)||!(b>1)||Math.abs(b-a)<.01)return null;
 const pct=(b-a)/a*100,fav=isLay(s.st)?b>a:b<a;return{a,b,pct,fav,t0:o.t0}}
