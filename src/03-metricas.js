/* métricas */
const pois=(l,k)=>{let f=1;for(let i=2;i<=k;i++)f*=i;return Math.exp(-l)*l**k/f};
function metrics(p){
 if(!p||!p.teams)return{};
 const H=p.teams.home.league||{},A=p.teams.away.league||{},v={};
 const hp=H.fixtures?.played?.home,ap=A.fixtures?.played?.away;
 v.h_jogos_casa=hp??null;v.a_jogos_fora=ap??null;
 v.h_gols_pro_casa=nf(H.goals?.for?.average?.home);v.h_gols_contra_casa=nf(H.goals?.against?.average?.home);
 v.a_gols_pro_fora=nf(A.goals?.for?.average?.away);v.a_gols_contra_fora=nf(A.goals?.against?.average?.away);
 v.h_falha_marcar_casa_pct=pct(H.failed_to_score?.home,hp);v.a_falha_marcar_fora_pct=pct(A.failed_to_score?.away,ap);
 v.h_clean_sheet_casa_pct=pct(H.clean_sheet?.home,hp);v.a_clean_sheet_fora_pct=pct(A.clean_sheet?.away,ap);
 v.h_vitorias_casa_pct=pct(H.fixtures?.wins?.home,hp);v.a_derrotas_fora_pct=pct(A.fixtures?.loses?.away,ap);
 {const ap=T=>{const F=T?.fixtures,pl=F?.played?.total,w=F?.wins?.total,d=F?.draws?.total;return pl&&w!=null&&d!=null?(3*w+d)/(3*pl)*100:null};
  v.h_aprov_pct=ap(H);v.a_aprov_pct=ap(A);if(v.h_aprov_pct!=null&&v.a_aprov_pct!=null)v.dif_aprov=Math.abs(v.h_aprov_pct-v.a_aprov_pct)}
 v.prob_casa=nf(p.predictions?.percent?.home);v.prob_fora=nf(p.predictions?.percent?.away);
 if([v.h_gols_pro_casa,v.h_gols_contra_casa,v.a_gols_pro_fora,v.a_gols_contra_fora].every(x=>x!=null)){
  const K=2,sh=(x,n,pr)=>((n||0)*x+K*pr)/((n||0)+K);/* puxa médias de amostra pequena para a média típica (casa 1,45 x fora 1,15) */
  const hgp=sh(v.h_gols_pro_casa,hp,1.45),hgc=sh(v.h_gols_contra_casa,hp,1.15),agp=sh(v.a_gols_pro_fora,ap,1.15),agc=sh(v.a_gols_contra_fora,ap,1.45);
  const lh=(hgp+agc)/2,la=(agp+hgc)/2,lt=lh+la;
  v.media_gols_esperada=lt;v.p_gol_ht=(1-Math.exp(-lt*0.45))*100;v.p_placar_01=pois(lh,0)*pois(la,1)*100;v.p_placar_03=pois(lh,0)*pois(la,3)*100;if(la>0)v.razao_03_02=Math.round(300/la)/100;
  v.p_over25=(1-pois(lt,0)-pois(lt,1)-pois(lt,2))*100;v.p_over15=(1-pois(lt,0)-pois(lt,1))*100;v.p_placar_10=pois(lh,1)*pois(la,0)*100;
  v.p_placar_00=pois(lh,0)*pois(la,0)*100;v.p_over05=100-v.p_placar_00;v.p_placar_11=pois(lh,1)*pois(la,1)*100;v.p_under25=100-v.p_over25;v.p_under35=(pois(lt,0)+pois(lt,1)+pois(lt,2)+pois(lt,3))*100;v.p_gol_2t=(1-Math.exp(-lt*.55))*100;
  let bt=(1-Math.exp(-lh))*(1-Math.exp(-la))*100;
  if([v.h_falha_marcar_casa_pct,v.a_falha_marcar_fora_pct,v.h_clean_sheet_casa_pct,v.a_clean_sheet_fora_pct].every(x=>x!=null)){
   const ph=(200-v.h_falha_marcar_casa_pct-v.a_clean_sheet_fora_pct)/2,pa=(200-v.a_falha_marcar_fora_pct-v.h_clean_sheet_casa_pct)/2;bt=(bt+ph*pa/100)/2}
  v.btts_est=bt;v.p_btts_nao=100-bt}
 {const H5=p.teams.home.last_5,A5=p.teams.away.last_5;
  v.h_ult5_gols_pro=nf(H5?.goals?.for?.average);v.h_ult5_gols_contra=nf(H5?.goals?.against?.average);
  v.a_ult5_gols_pro=nf(A5?.goals?.for?.average);v.a_ult5_gols_contra=nf(A5?.goals?.against?.average);
  const q=[v.h_ult5_gols_pro,v.h_ult5_gols_contra,v.a_ult5_gols_pro,v.a_ult5_gols_contra];if(q.every(x=>x!=null))v.ult5_media_gols=(q[0]+q[1]+q[2]+q[3])/2;
  const uo=p.predictions?.under_over;v.api_over=uo!=null&&/^[+-]?\d/.test(String(uo))?parseFloat(uo):null}
 const h2=(p.h2h||[]).filter(f=>f.goals&&f.goals.home!=null&&['FT','AET','PEN'].includes(f.fixture?.status?.short)).slice(-10);
 v.h2h_jogos=h2.length;
 if(h2.length){v.h2h_btts_pct=h2.filter(f=>f.goals.home>0&&f.goals.away>0).length/h2.length*100;
  v.h2h_over25_pct=h2.filter(f=>f.goals.home+f.goals.away>2).length/h2.length*100;
  const hh=h2.filter(f=>f.score?.halftime?.home!=null);v.h2h_gol_ht_pct=hh.length?hh.filter(f=>f.score.halftime.home+f.score.halftime.away>0).length/hh.length*100:null}
 for(const k in v)v[k]=r1(v[k]);
  {const E=eloMap(),h=p.teams?.home?.id,a=p.teams?.away?.id;if(E[h]!=null&&E[a]!=null)v.elo_dif=Math.round(E[h]+ELO_HFA-E[a])}
  return v;
}
const skipLazy=()=>!demo()&&LS.get('rt_first_blocked','')===day();
const MINJ=new Set(['h_jogos_casa','a_jogos_fora']);
/* copas: mínimo automático pela fase da competição (jogos que cada time já fez nela) */
function minCopa(p){const a=p?.teams?.home?.league?.fixtures?.played?.total,b=p?.teams?.away?.league?.fixtures?.played?.total,n=Math.min(a??0,b??0);
 return{_cup:1,_cupN:n,_minC:n<=4?1:n<=8?2:n<=11?3:4}}
function test(c,vals){const x=c.m==='merc_casa'?(vals.merc_casa??vals.prob_casa):vals[c.m];if(x==null)return!!c.opcional||MKTM.has(c.m)||MLM.has(c.m)||c.m==='elo_dif'/* 1.58: sem Elo (backtest não baixado), não barra */||(LAZY.has(c.m)&&skipLazy());let v=c.v;
 if(vals._cup&&MINJ.has(c.m)&&(c.op==='>='||c.op==='>')&&typeof v==='number')v=Math.min(v,vals._minC??2);
 switch(c.op){case'>=':return x>=v;case'<=':return x<=v;case'>':return x>v;case'<':return x<v;case'==':return x==v;case'!=':return x!=v;case'entre':return x>=v[0]&&x<=v[1]}return false}
const passes=(s,v)=>s.condicoes.every(c=>test(c,v));
/* força mínima efetiva: a da estratégia, e nas copas pelo menos a força mínima de copa */
const fzMinOf=(st,v)=>{const b=+st.forca_min||0;return v&&v._cup?Math.max(b,+cfg.copaFz||0):b};
function okSt(st,v){v=stVals(st,v);if(v&&v._cup&&st.copas===false)return false;if(!passes(st,v))return false;const m=fzMinOf(st,v);return!m||(forca({st,v})??0)>=m}
/* mercados que são, na prática, a mesma aposta dentro do jogo */
function corrGrp(st){if(cfg.umPorJogo!==false)return'jogo';const r=st.resultado||{};if(['over_ht','over_ft','btts','over_2t'].includes(r.tipo))return'gols';if(r.tipo==='lay_placar'&&(r.placar||[]).join('x')==='0x0')return'gols';
 if(['under_ft','btts_nao'].includes(r.tipo))return'poucos';return st.id}
const CORR_NOME={gols:'gols no jogo',poucos:'poucos gols',jogo:'o mesmo jogo'};
/* fica só o sinal mais forte de cada grupo; devolve {keep, drop:[{st,por}]} */
/* 1.62: segunda entrada no mesmo jogo. Só para pares medidos no backtest de 07/12/2026 (2022–2026): a estratégia que perdia o jogo
   (l) pode entrar junto com a que ganhou (w) quando somou lucro nos dois períodos sem piorar a pior sequência da carteira. Máximo 2 por jogo. */
const PAR2=[
 {l:'e_o05ht',w:'e_casa',on:1,bt:'+13% / +15% · 271 jogos'},{l:'e_o05ht',w:'e_o15',on:1,bt:'+10% / +8% · 1.065 jogos'},{l:'e_o05ht',w:'e_o05ft',on:1,bt:'+14% / +18% · 485 jogos'},
 {l:'e_lay01',w:'e_casa',on:1,bt:'+3% / +3% · 343 jogos'},{l:'e_lay01',w:'e_o15',on:1,bt:'+2% / +3% · 203 jogos'},{l:'e_lay01',w:'e_o05ft',on:1,bt:'+3% / +3% · 557 jogos'},
 {l:'e_o15',w:'e_casa',on:1,bt:'+12% / +18% · 265 jogos'},{l:'e_o15',w:'e_o05ft',on:0,bt:'+14% / +17% · 595 jogos'},
 {l:'btts_sim',w:'e_o15',on:0,bt:'+4% / +6% · 955 jogos'},{l:'btts_sim',w:'e_lay01',on:0,bt:'+4% / +5% · 488 jogos'},{l:'btts_sim',w:'e_o05ft',on:0,bt:'+11% / +15% · 181 jogos'}];
if(!Array.isArray(cfg.par2)){cfg.par2=PAR2.filter(p=>p.on).map(p=>p.l+'>'+p.w);LS.set('rt_cfg',cfg);LS.set('rt_mig25',true)}
/* 1.63: recomendação revista: pares com Ambas Marcam desligados (uma não protege a outra ou amostra pequena) e Over 1.5 + Back Mandante ligado. Uma vez só */
/* 1.68: pares de segunda entrada das v1 copiados para as v2 */
if(!LS.get('rt_mig27p',false)){try{const a=new Set(cfg.par2||[]);(cfg.par2||[]).forEach(k=>{const [l,w]=k.split('>');strats.filter(s=>s.base&&(s.base===l||s.base===w)).forEach(v=>{const L=v.base===l?v.id:l,W=v.base===w?v.id:w;if(L!==W&&strats.find(x=>x.id===L)?.base!==W&&strats.find(x=>x.id===W)?.base!==L)a.add(L+'>'+W)})});cfg.par2=[...a];LS.set('rt_cfg',cfg)}catch(e){console.error(e)}LS.set('rt_mig27p',true)}
/* 1.69: pares revistos com a ordem nova: ficam os que somaram lucro sem piorar a pior queda e com amostra (≥ 50 jogos) */
if(!LS.get('rt_mig29p',false)&&LS.get('rt_mig27p',false)){try{const keep=['e_o05ht2>e_casa','e_lay012>e_casa','e_o05ht>e_o15'];cfg.par2=keep.filter(k=>k.split('>').every(id=>strats.some(s=>s.id===id)));LS.set('rt_cfg',cfg)}catch(e){console.error(e)}LS.set('rt_mig29p',true)}
if(!LS.get('rt_mig25',false)){cfg.par2=[...new Set((cfg.par2||[]).filter(k=>!k.startsWith('btts_sim>')).concat('e_o15>e_casa'))];LS.set('rt_cfg',cfg);LS.set('rt_mig25',true)}
/* 1.68: o par vale nos dois sentidos (a ordem de prioridade pode mudar); v1 e v2 da mesma estratégia nunca são par */
const par2Ok=(l,w)=>cfg.umPorJogo!==false&&!!l&&!!w&&l.base!==w.id&&w.base!==l.id&&((cfg.par2||[]).includes(l.id+'>'+w.id)||(cfg.par2||[]).includes(w.id+'>'+l.id));
/* 1.68: quando a v2 passa no jogo, a v1 dela sai da conta (não vira sinal nem oportunidade secundária) */
function v2Cut(hits){const ids=new Set(hits.filter(s=>s.base&&!s.sombra).map(s=>s.base)),on=new Set(hits.filter(s=>!s.sombra).map(s=>s.id));/* 1.84: fora_com = mesma aposta de outra estratégia que já passou */
 return hits.filter(s=>!ids.has(s.id)&&!(s.fora_com||[]).some(id=>on.has(id)))}
/* uma entrada por jogo (padrão): fica a estratégia de maior prioridade (ordem de vantagem no backtest) e, empatando, a de mais força */
function pickHits(hits,v){hits=v2Cut(hits);if(!(cfg.corrOn||cfg.umPorJogo!==false)||hits.length<2)return{keep:hits,drop:[]};const best={},fz=st=>forca({st,v})??-1,pr=st=>+st.prio||9,nv=st=>SEL_NIV[nivOf(st)]??0,/* 1.58: o nível vem antes da prioridade antiga (principal > secundária > reserva) */better=(a,b)=>nv(a)!==nv(b)?nv(a)<nv(b):pr(a)!==pr(b)?pr(a)<pr(b):fz(a)>fz(b);
 hits.forEach(st=>{if(st.sombra)return;const g=corrGrp(st);if(!best[g]||better(st,best[g]))best[g]=st});
 /* 1.62: a melhor das que perderam, se o par estiver liberado, entra como segunda */
 const sec={};hits.forEach(st=>{if(st.sombra)return;const g=corrGrp(st),w=best[g];if(st===w||!par2Ok(st,w))return;if(!sec[g]||better(st,sec[g]))sec[g]=st});
 const keep=hits.filter(st=>st.sombra||best[corrGrp(st)]===st||sec[corrGrp(st)]===st),drop=hits.filter(st=>!keep.includes(st)).map(st=>({st,por:best[corrGrp(st)],g:corrGrp(st)}));return{keep,drop}}


/* cores dos times: [nome normalizado, cor principal, cor de apoio, sigla opcional] */
const TC=[
 ['flamengo','#c8102e','#111111','FLA'],['palmeiras','#006437','#ffffff','PAL'],['corinthians','#111111','#ffffff','COR'],['sao paulo','#ffffff','#e30613','SAO'],['santos','#f4f4f4','#111111','SAN'],
 ['fluminense','#7a1430','#00613c','FLU'],['botafogo','#111111','#ffffff','BOT'],['vasco','#111111','#e30613','VAS'],['gremio','#0d80bf','#111111','GRE'],['internacional','#e5050f','#ffffff','INT'],
 ['cruzeiro','#2f529e','#ffffff','CRU'],['atletico mg','#111111','#ffffff','CAM'],['atletico mineiro','#111111','#ffffff','CAM'],['athletico pr','#d6001c','#111111','CAP'],['atletico paranaense','#d6001c','#111111','CAP'],['athletico','#d6001c','#111111','CAP'],
 ['bahia','#0a4ea2','#e30613','BAH'],['fortaleza','#0b4ea2','#e1251b','FOR'],['ceara','#111111','#ffffff','CEA'],['sport recife','#d71920','#111111','SPT'],['sport','#d71920','#111111','SPT'],['bragantino','#ffffff','#d6001c','RBB'],
 ['vitoria','#d71920','#111111','VIT'],['juventude','#0a7a3b','#ffffff','JUV'],['mirassol','#ffd200','#0a7a3b','MIR'],['coritiba','#0a6b3b','#ffffff','CFC'],['goias','#0a6b3b','#ffffff','GOI'],['america mg','#0a7a3b','#111111','AME'],
 ['cuiaba','#ffd200','#0a7a3b','CUI'],['chapecoense','#0a7a3b','#ffffff','CHA'],['avai','#0057b8','#ffffff','AVA'],['criciuma','#ffd200','#111111','CRI'],['ponte preta','#111111','#ffffff','PON'],['guarani','#0a7a3b','#ffffff','GUA'],
 ['novorizontino','#ffd200','#111111','NOV'],['remo','#1b2f5d','#ffffff','REM'],['paysandu','#5aa9e6','#ffffff','PAY'],['operario','#111111','#ffffff','OPE'],['vila nova','#d71920','#ffffff','VIL'],['crb','#d71920','#ffffff','CRB'],['amazonas','#ffd200','#111111','AMA'],
 ['arsenal','#ef0107','#ffffff','ARS'],['chelsea','#034694','#ffffff','CHE'],['liverpool','#c8102e','#00b2a9','LIV'],['manchester city','#6cabdd','#1c2c5b','MCI'],['manchester united','#da291c','#fbe122','MUN'],['tottenham','#ffffff','#132257','TOT'],
 ['newcastle','#111111','#ffffff','NEW'],['aston villa','#670e36','#95bfe5','AVL'],['west ham','#7a263a','#1bb1e7','WHU'],['brighton','#0057b8','#ffffff','BHA'],['everton','#003399','#ffffff','EVE'],['wolves','#fdb913','#231f20','WOL'],['wolverhampton','#fdb913','#231f20','WOL'],
 ['crystal palace','#1b458f','#c4122e','CRY'],['fulham','#ffffff','#111111','FUL'],['brentford','#e30613','#ffffff','BRE'],['nottingham forest','#dd0000','#ffffff','NFO'],['bournemouth','#da291c','#111111','BOU'],['leeds','#ffffff','#1d428a','LEE'],
 ['burnley','#6c1d45','#99d6ea','BUR'],['sunderland','#eb172b','#ffffff','SUN'],['leicester','#003090','#fdbe11','LEI'],['southampton','#d71920','#ffffff','SOU'],['ipswich','#0044a9','#ffffff','IPS'],
 ['real madrid','#ffffff','#febe10','RMA'],['barcelona sc','#ffd200','#111111','BSC'],['barcelona','#a50044','#004d98','BAR'],['atletico madrid','#cb3524','#ffffff','ATM'],['sevilla','#ffffff','#d71920','SEV'],['real betis','#00954c','#ffffff','BET'],['betis','#00954c','#ffffff','BET'],
 ['real sociedad','#0067b1','#ffffff','RSO'],['villarreal','#ffe667','#005187','VIL'],['athletic club','#ee2523','#ffffff','ATH'],['athletic bilbao','#ee2523','#ffffff','ATH'],['valencia','#ffffff','#ee3524','VAL'],['osasuna','#d91a21','#0a346f','OSA'],
 ['celta vigo','#8ac3ee','#ffffff','CEL'],['getafe','#005999','#ffffff','GET'],['mallorca','#e20613','#111111','MLL'],['girona','#cd2534','#ffffff','GIR'],['rayo vallecano','#ffffff','#e53027','RAY'],['espanyol','#007fc8','#ffffff','ESP'],
 ['alaves','#0761af','#ffffff','ALA'],['las palmas','#ffe400','#0055a5','LPA'],['leganes','#0055a5','#ffffff','LEG'],['valladolid','#921b88','#ffffff','VLL'],['levante','#004d98','#a50044','LEV'],['elche','#ffffff','#05642c','ELC'],['oviedo','#0055a5','#ffffff','OVI'],
 ['juventus','#111111','#ffffff','JUV'],['inter miami','#f7b5cd','#231f20','MIA'],['inter','#0068a8','#111111','INT'],['ac milan','#fb090b','#111111','MIL'],['milan','#fb090b','#111111','MIL'],['napoli','#12a0d7','#ffffff','NAP'],['roma','#8e1f2f','#f0bc42','ROM'],
 ['lazio','#87d8f7','#ffffff','LAZ'],['atalanta','#1e71b8','#111111','ATA'],['fiorentina','#482e92','#ffffff','FIO'],['bologna','#a21c26','#1a2f48','BOL'],['torino','#8a1e03','#ffffff','TOR'],['genoa','#a21c26','#002e5d','GEN'],
 ['sampdoria','#1b5497','#ffffff','SAM'],['udinese','#111111','#ffffff','UDI'],['lecce','#ffd700','#d71920','LEC'],['cagliari','#a21c26','#002e5d','CAG'],['verona','#ffd700','#002e5d','VER'],['como','#1a3b6e','#ffffff','COM'],
 ['parma','#ffd200','#1b3a8c','PAR'],['sassuolo','#00a752','#111111','SAS'],['empoli','#0057b8','#ffffff','EMP'],['monza','#d71920','#ffffff','MON'],['cremonese','#a21c26','#9aa1ab','CRE'],['pisa','#111111','#0055a5','PIS'],['venezia','#ff6600','#0f7a3a','VEN'],
 ['bayern','#dc052d','#ffffff','FCB'],['dortmund','#fde100','#111111','BVB'],['leverkusen','#e32221','#111111','B04'],['leipzig','#ffffff','#dd0741','RBL'],['stuttgart','#ffffff','#e32219','VFB'],['eintracht frankfurt','#111111','#e1000f','SGE'],
 ['frankfurt','#111111','#e1000f','SGE'],['freiburg','#d71920','#111111','SCF'],['wolfsburg','#65b32e','#ffffff','WOB'],['monchengladbach','#ffffff','#111111','BMG'],['gladbach','#ffffff','#111111','BMG'],['union berlin','#d4011d','#ffd900','FCU'],
 ['werder bremen','#1d9053','#ffffff','SVW'],['hoffenheim','#1c63b7','#ffffff','TSG'],['mainz','#c3141e','#ffffff','M05'],['augsburg','#ba3733','#46714d','FCA'],['koln','#ffffff','#ed1c24','KOE'],['hamburger','#0a3f86','#ffffff','HSV'],
 ['heidenheim','#d71920','#003b79','HDH'],['st pauli','#6b4f3a','#ffffff','STP'],['bochum','#005ca9','#ffffff','BOC'],['holstein kiel','#003b79','#ffffff','KSV'],
 ['paris saint germain','#004170','#da291c','PSG'],['psg','#004170','#da291c','PSG'],['marseille','#2faee0','#ffffff','OM'],['lyon','#ffffff','#1b3a8c','OL'],['monaco','#e2001a','#ffffff','ASM'],['lille','#e01e13','#24216a','LIL'],
 ['nice','#d71920','#111111','NIC'],['rennes','#e13327','#111111','REN'],['lens','#ffd100','#ec1c24','RCL'],['nantes','#fcd405','#008d36','NAN'],['strasbourg','#009fe3','#ffffff','RCS'],['toulouse','#5b2d82','#ffffff','TFC'],
 ['montpellier','#1b2f5d','#f58220','MHS'],['brest','#e30613','#ffffff','SB2'],['reims','#e30613','#ffffff','REI'],['auxerre','#ffffff','#0055a5','AJA'],['angers','#111111','#ffffff','SCO'],['le havre','#8ac3ee','#1b2f5d','HAC'],['lorient','#f58220','#111111','FCL'],['metz','#7a1430','#ffffff','MET'],
 ['benfica','#e30613','#ffffff','SLB'],['porto','#003893','#ffffff','FCP'],['sporting cp','#008057','#ffffff','SCP'],['sporting','#008057','#ffffff','SCP'],['braga','#e30613','#ffffff','SCB'],['guimaraes','#ffffff','#111111','VSC'],
 ['ajax','#ffffff','#d2122e','AJA'],['psv','#ed1c24','#ffffff','PSV'],['feyenoord','#ed1c24','#ffffff','FEY'],['az alkmaar','#d71920','#ffffff','AZ'],['twente','#d71920','#ffffff','TWE'],['utrecht','#d71920','#ffffff','UTR'],
 ['boca juniors','#103f79','#f3b229','BOC'],['river plate','#ffffff','#d71920','RIV'],['racing club','#8ac3ee','#ffffff','RAC'],['independiente del valle','#111111','#0055a5','IDV'],['independiente','#d71920','#ffffff','IND'],['san lorenzo','#0a2a6c','#d71920','SLO'],
 ['estudiantes','#d71920','#ffffff','EST'],['velez','#ffffff','#0055a5','VEL'],['talleres','#0a2a6c','#ffffff','TAL'],['lanus','#7a1430','#ffffff','LAN'],
 ['galatasaray','#a90432','#fdb912','GS'],['fenerbahce','#ffed00','#163962','FB'],['besiktas','#111111','#ffffff','BJK'],['trabzonspor','#7a1430','#5aa9e6','TS'],
 ['club brugge','#0055a5','#111111','BRU'],['anderlecht','#4b2a85','#ffffff','AND'],['genk','#0055a5','#ffffff','GNK'],['olympiacos','#e30613','#ffffff','OLY'],['panathinaikos','#007a3d','#ffffff','PAO'],['paok','#111111','#ffffff','PAOK'],['aek athens','#ffd200','#111111','AEK'],
 ['salzburg','#ffffff','#d6001c','RBS'],['rapid wien','#0a7a3b','#ffffff','RAP'],['sturm graz','#111111','#ffffff','STU'],['dinamo zagreb','#0055a5','#ffffff','DZG'],['hajduk split','#ffffff','#0055a5','HAJ'],
 ['slavia praha','#e30613','#ffffff','SLA'],['sparta praha','#a50021','#ffffff','SPA'],['young boys','#ffd200','#111111','YB'],['basel','#d71920','#0055a5','FCB'],['copenhagen','#ffffff','#0055a5','FCK'],['midtjylland','#111111','#d71920','FCM'],
 ['bodo glimt','#ffd200','#111111','BOD'],['molde','#0055a5','#ffffff','MOL'],['rosenborg','#ffffff','#111111','RBK'],['legia','#0a7a3b','#ffffff','LEG'],['lech poznan','#0055a5','#ffffff','LPO'],
 ['club america','#ffd200','#0a2a6c','AME'],['guadalajara','#d71920','#0a2a6c','CHI'],['monterrey','#0a2a6c','#ffffff','MTY'],['tigres','#ffd200','#0055a5','TIG'],['cruz azul','#0055a5','#ffffff','CAZ'],
 ['atletico nacional','#0a7a3b','#ffffff','NAC'],['millonarios','#0055a5','#ffffff','MIL'],['america de cali','#d71920','#ffffff','AME'],['ldu quito','#ffffff','#d71920','LDU'],['emelec','#0055a5','#ffffff','EME'],
 ['la galaxy','#00245d','#ffd200','LAG'],['los angeles fc','#111111','#c39e6d','LAF'],['seattle sounders','#5d9741','#005595','SEA']
];
const deacc=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const STOP=/^(fc|cf|ac|as|sc|cd|ca|ec|se|afc|club|clube|de|da|do|del|futebol|football|calcio|sv|vfb|vfl|tsg|rb|rcd|ssc|ogc|losc|stade|rc|us|ud|sd|sk|fk|nk|bk|1)$/;
const lum=c=>{if(!/^#/.test(c))return 0;const n=parseInt(c.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;return .2126*r+.7152*g+.0722*b};

/* tabela de classificação */
/* 1.72: grupo/fase de rebaixamento (ligas divididas) não é zona de rebaixamento; repescagem tem nome próprio */
const SPLIT_RX=/(Relegation|Championship|Meister|Qualifikation)s?\s*(Round|Group|runde|gruppe)/i;
function zoneName(d){if(!d)return null;if(SPLIT_RX.test(d))return null;if(/Relegation.*Play-?off|Play-?off.*Relegation/i.test(d))return 'Repescagem';for(const[r,n]of[[/Libertadores/i,'Libertadores'],[/Sudamericana/i,'Sul-Americana'],[/Champions League/i,'Champions'],[/Europa League/i,'Europa League'],[/Conference/i,'Conference League'],[/Relegation/i,'Rebaixamento'],[/Promotion/i,'Acesso']])if(r.test(d))return n;return null}
const fmBR=f=>String(f||'').slice(-5).replace(/W/g,'V').replace(/D/g,'E').replace(/L/g,'D');
function ctx(tb,tid){{const me=tb.find(x=>x.id===tid);if(me&&me.g!=null)tb=tb.filter(x=>x.g===me.g)}const r=ctx0(tb,tid);if(!r)return r;const t=tb.find(x=>x.id===tid);r.zone=r.lab;
 if(t.w!=null&&t.pl){r.ap=Math.round((3*t.w+(t.dr||0))/(3*t.pl)*100);if(t.fm)r.fm=fmBR(t.fm)}return r}
/* contexto final = aproveitamento/forma (sempre que houver) + posição e zona (quando a liga tem tabela) */
const cxMerge=(a,t)=>!t?a:!a?t:Object.assign({},a,t,{ap:t.ap??a.ap,fm:t.fm||a.fm});
function ctx0(tb,tid){
 const t=tb.find(x=>x.id===tid);if(!t)return null;
 const N=tb.length,R=Math.max(0,2*(N-1)-(t.pl||0)),mx=3*R,P=t.pts,pr=r=>tb.find(x=>x.rank===r)?.pts;
 const zones=[];tb.slice().sort((a,b)=>a.rank-b.rank).forEach(x=>{const n=zoneName(x.d);if(!n)return;const z=zones.find(q=>q.n===n);if(z){z.best=Math.min(z.best,x.rank);z.worst=Math.max(z.worst,x.rank)}else zones.push({n,best:x.rank,worst:x.rank})});
 const mine=zoneName(t.d);
 /* liga dividida em fases: antes da divisão a conta de rodadas/pontos não vale, então sem etiqueta de disputa */
 if(tb.some(x=>SPLIT_RX.test(x.d||'')))return{rank:t.rank,lab:'Meio da tabela',tone:'none',so:null};
 if(R===0)return{rank:t.rank,lab:'Temporada encerrada',tone:'none',so:1};
 if(R>10)return{rank:t.rank,lab:mine?(mine==='Rebaixamento'?'Na zona de rebaixamento':'Na zona: '+mine):'Meio da tabela',tone:mine==='Rebaixamento'?'down':mine?'up':'none',so:null};
 if(mine==='Repescagem')return{rank:t.rank,lab:'Playoff contra o rebaixamento',tone:'down',so:0};
 const rel=zones.find(z=>z.n==='Rebaixamento');
 if(rel){const f=rel.best,safe=pr(f-1),fp=pr(f);
  if(t.rank>=f)return{rank:t.rank,lab:safe!=null&&safe-P<=mx?'Luta contra o rebaixamento':'Rebaixado',tone:'down',so:safe!=null&&safe-P<=mx?0:1};
  if(fp!=null&&P-fp<=mx)return{rank:t.rank,lab:'Ameaçado de rebaixamento',tone:'down',so:0}}
 if(t.rank===1)return{rank:1,lab:pr(2)!=null&&P-pr(2)<=mx?'Líder, briga pelo título':'Campeão',tone:'up',so:pr(2)!=null&&P-pr(2)<=mx?0:1};
 if(pr(1)-P<=mx)return{rank:t.rank,lab:'Briga pelo título',tone:'up',so:0};
 for(const z of zones.filter(z=>z.n!=='Rebaixamento').sort((a,b)=>a.best-b.best)){
  if(t.rank<=z.worst){const nx=pr(z.worst+1);if(nx!=null&&P-nx<=mx)return{rank:t.rank,lab:'Defende vaga: '+z.n,tone:'up',so:0};continue}
  if(pr(z.worst)-P<=mx)return{rank:t.rank,lab:'Briga por '+z.n,tone:'up',so:0}}
 return{rank:t.rank,lab:mine?'Vaga garantida: '+mine:'Sem objetivo',tone:'none',so:1};
}
async function tables(lgs){
 const out={};let used=0,err='';
 for(const[lid,season]of lgs){const ck='rt_tab_'+sfx()+day()+'_'+lid;let tb=LS.get(ck,null);
  if(!tb){if(demo())tb=DEMO.table(lid);else{try{used++;const st=(await api('standings?league='+lid+'&season='+season))[0]?.league?.standings||[];
    tb=st.flatMap((G,gi)=>G.map(x=>({rank:x.rank,id:x.team?.id,pts:x.points,pl:x.all?.played,d:x.description,w:x.all?.win,dr:x.all?.draw,fm:x.form||'',g:st.length>1?gi:undefined})))/* ligas com grupos/conferências: cada time no seu grupo */}catch(e){err=e.message;tb=null}}
   if(tb)LS.set(ck,tb)}
  if(tb)out[lid]=tb;if(err)break}
 return{out,used,err}}

/* mandante marcou primeiro */
async function firstPct(f){const tid=f.teams.home.id,ck='rt_first_'+(demo()?'d':'')+tid,cached=LS.get(ck,null);
 if(cached&&cached.t>Date.now()-3*864e5)return{pct:cached.pct,n:cached.n,used:0};
 if(demo()){const pct=30+(tid*37)%55;LS.set(ck,{t:Date.now(),pct,n:10});return{pct,n:10,used:0}}
 if(LS.get('rt_first_blocked','')===day())return{pct:null,blocked:true,used:0};
 let used=0,list;const S=f.league?.season;
 try{used++;list=await api('fixtures?team='+tid+(S?'&season='+S:'&last=20'))}catch(e){if(/Free plans?|plano gr[aá]tis|do not have access/i.test(e.message)){LS.set('rt_first_blocked',day());return{pct:null,blocked:true,used}}throw e}
 const home=list.filter(x=>x.teams?.home?.id===tid&&['FT','AET','PEN'].includes(x.fixture?.status?.short)).sort((a,b)=>b.fixture.timestamp-a.fixture.timestamp).slice(0,10);
 if(!home.length)return{pct:null,n:0,used};
 used++;const det=await api('fixtures?ids='+home.map(x=>x.fixture.id).join('-'));
 const t=e=>(e.time?.elapsed||0)+(e.time?.extra||0)/100;let first=0;
 det.forEach(x=>{const g=(x.events||[]).filter(e=>e.type==='Goal'&&e.detail!=='Missed Penalty').sort((a,b)=>t(a)-t(b));if(g.length&&g[0].team?.id===tid)first++});
 const pct=det.length?r1(first/det.length*100):null;LS.set(ck,{t:Date.now(),pct,n:det.length});return{pct,n:det.length,used}}

/* demonstração */
const DEMO=(()=>{
 let seed=1;const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const R=(a,b)=>a+rnd()*(b-a),I=(a,b)=>Math.floor(R(a,b+1));
 const L={2:['UEFA Champions League','World'],73:['Copa Do Brasil','Brazil'],71:['Serie A','Brazil'],72:['Serie B','Brazil'],39:['Premier League','England'],140:['La Liga','Spain'],135:['Serie A','Italy'],78:['Bundesliga','Germany'],61:['Ligue 1','France']};
 const P=[[71,'Flamengo','Bahia'],[71,'Palmeiras','Vasco'],[71,'Fortaleza','Botafogo'],[72,'Coritiba','Goiás'],[39,'Brentford','Fulham'],[39,'Brighton','Aston Villa'],[140,'Real Sociedad','Getafe'],[135,'Atalanta','Lecce'],[78,'Leverkusen','Mainz'],[78,'Stuttgart','Augsburg'],[61,'Lyon','Nantes'],[61,'Lille','Rennes'],[140,'Villarreal','Osasuna'],[135,'Como','Genoa'],[71,'Grêmio','Cruzeiro'],[39,'Newcastle','Wolves'],[2,'Real Madrid','Benfica'],[73,'Corinthians','Athletico-PR']];
 const base=Math.floor(Date.now()/1000/900)*900-4*3600;
 const fixtures=()=>P.map((p,i)=>({fixture:{id:5000+i,timestamp:base+i*2700,status:{short:'NS'}},league:{id:p[0],name:L[p[0]][0],country:L[p[0]][1],season:2026},teams:{home:{id:100+i*2,name:p[1]},away:{id:101+i*2,name:p[2]}}}));
 const side=(at,df)=>{const pl=I(6,9);return{fixtures:{played:{home:pl,away:pl},wins:{home:I(2,pl-1),away:I(0,pl-3)},loses:{home:I(0,3),away:I(1,pl-2)}},
  goals:{for:{average:{home:R(...at).toFixed(1),away:R(...at).toFixed(1)}},against:{average:{home:R(...df).toFixed(1),away:R(...df).toFixed(1)}}},failed_to_score:{home:I(0,3),away:I(0,4)},clean_sheet:{home:I(0,3),away:I(0,3)}}};
 const pred=f=>{const i=f.fixture.id-5000;seed=777+i*13;const hot=i%3!==2,ph=I(30,68);
  const h2h=Array.from({length:I(3,7)},()=>{const a=I(0,3),b=I(0,2);return{fixture:{status:{short:'FT'}},goals:{home:a,away:b},score:{halftime:{home:Math.min(a,I(0,1)),away:Math.min(b,I(0,1))}}}});
  const l5=(a,b)=>({goals:{for:{average:R(...a).toFixed(1)},against:{average:R(...b).toFixed(1)}}});
  return{predictions:{under_over:hot?(rnd()<.6?'+2.5':'+1.5'):(rnd()<.5?'-2.5':null),percent:{home:ph+'%',away:Math.round((100-ph)/2)+'%'}},teams:{home:{last_5:hot?l5([1.2,2.4],[0.8,1.6]):l5([0.6,1.4],[0.4,1.0]),league:side(hot?[1.5,2.3]:[0.8,1.4],hot?[1.0,1.7]:[0.6,1.1])},away:{last_5:hot?l5([1.1,2.0],[1.0,1.8]):l5([0.4,1.2],[0.6,1.2]),league:side(hot?[1.1,1.9]:[0.6,1.2],hot?[1.2,1.9]:[0.7,1.3])}},h2h}};
 const result=p=>{seed=p.fid*7+3;const hid=p.hid,aid=p.aid,ev=[];let h=0,a=0;for(let m=1;m<=90;m+=I(6,14)){if(rnd()<.18){const home=rnd()<.55;home?h++:a++;ev.push({type:'Goal',detail:'Normal Goal',time:{elapsed:m},team:{id:home?hid:aid}})}}
  const ht=ev.filter(e=>e.time.elapsed<=45);return{fixture:{id:p.fid,status:{short:'FT',elapsed:90}},teams:{home:{id:hid},away:{id:aid}},goals:{home:h,away:a},score:{halftime:{home:ht.filter(e=>e.team.id===hid).length,away:ht.filter(e=>e.team.id===aid).length}},events:ev}};
 const table=lid=>{seed=lid*31;const br=lid===71||lid===72,N=lid===78?18:20,pl=br?35:14;
  const ids=[];P.forEach((p,i)=>{if(p[0]===lid)ids.push(100+i*2,101+i*2)});
  const slots=Array.from({length:N},(_,i)=>i+1).sort(()=>rnd()-.5);const at={};ids.forEach((id,i)=>at[slots[i]]=id);
  let pts=br?74:34;const rows=[];
  for(let r=1;r<=N;r++){pts-=r===1?0:I(0,br?4:2);
   const d=lid===71?(r<=4?'Promotion - Libertadores (Group Stage)':r<=6?'Libertadores (Qualification)':r<=12?'Sudamericana':r>=17?'Relegation - Serie B':null)
    :lid===72?(r<=4?'Promotion - Serie A':r>=17?'Relegation - Serie C':null)
    :(r<=4?'Promotion - Champions League (League phase)':r===5?'Promotion - Europa League (League phase)':r===6?'Promotion - Conference League (Qualification)':r>=N-2?'Relegation':null);
   const P0=Math.max(pts,0),w=Math.min(pl,Math.floor(P0/3)),dr=Math.min(pl-w,P0-3*w);rows.push({rank:r,id:at[r]??(9000+lid*100+r),pts:P0,pl,d,w,dr,fm:Array.from({length:5},()=>'WDL'[I(0,2)]).join('')})}
  return rows};
 const LGX=['Inglaterra · Premier League','Brasil · Brasileirão Série A','Espanha · La Liga','Itália · Serie A','Europa · Champions League','Brasil · Copa do Brasil','Alemanha · Bundesliga'];
 const pastHist=()=>{seed=99;const out={},ss=[['btts_sim','Ambas Marcam',.56,'BTTS Sim (back)'],['o05ht','Over 0.5 HT',.74,'Over 0.5 1º tempo'],['lay01','Lay 0x1',.84,'Lay placar 0x1'],['lay03','Lay 0x3',.72,'Lay placar 0x3']];
  for(let k=14;k>=1;k--){const d=new Date();d.setDate(d.getDate()-k);const ds=ymd(d);
   ss.forEach(([s,n,p,mk])=>{for(let i=0,c=I(0,3);i<c;i++){const g=rnd()<p;out['demo-'+ds+'-'+s+i]={r:g?'g':'r',s,n,d:ds,mk,auto:true,motivo:'Exemplo fictício',fz:I(15,95),hn:'Time A',an:'Time B',lg:LGX[I(0,LGX.length-1)]}}})}
  return out};
 const pastBase=()=>{seed=313;const out={},bs={btts_sim:.50,o05ht:.70,lay01:.80,lay03:.75,o25:.52};
  for(let k=14;k>=1;k--){const d=new Date();d.setDate(d.getDate()-k);const ds=ymd(d);for(let i=0;i<I(10,18);i++){const res={};for(const sid in bs)res[sid]=rnd()<bs[sid]?'g':'r';out['b'+ds+i]={d:ds,lg:LGX[I(0,LGX.length-1)],res}}}
  return out};
 return{fixtures,pred,result,table,pastHist,pastBase};
})();

