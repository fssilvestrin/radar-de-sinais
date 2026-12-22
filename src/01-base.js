const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* armazenamento: as chaves grandes (histórico, banca, fila, base, placares) ficam em arquivos no computador, sem o limite de ~5 MB;
   o resto continua no localStorage. Durante um redesenho, cada chave é lida uma vez só (RPC). */
const HEAVY=/^rt_(hist|base|games|pend|bets|stat|lvlog)(_demo)?$/,KVON=!!(window.radar&&window.radar.desktop&&window.radar.kvGet);
const KVM={},kvDirty=new Set();let kvT=null,RPC=null;var HGEN=0;
function kvRaw(k){if(k in KVM)return KVM[k];let v=null;try{v=window.radar.kvGet(k)}catch(e){_ce(e)}
 if(v==null){const ls=localStorage.getItem(k);if(ls!=null){let ok=false;try{ok=window.radar.kvSetSync([[k,ls]])}catch(e){_ce(e)}if(ok){v=ls;localStorage.removeItem(k)}else return ls}}
 KVM[k]=v;return v}
function kvFlush(sync){if(kvT){clearTimeout(kvT);kvT=null}if(!kvDirty.size)return true;const L=[...kvDirty].map(k=>[k,KVM[k]]);kvDirty.clear();
 if(sync){try{return window.radar.kvSetSync(L)}catch(e){return false}}L.forEach(([k,v])=>{try{window.radar.kvSet(k,v)}catch(e){_ce(e)}});return true}
const SECF=['key','tgToken'];
function rawGet(k){if(KVON&&HEAVY.test(k))return kvRaw(k);let v=localStorage.getItem(k);
 if(k==='rt_cfg'&&KVON&&window.radar.secGet){try{const o=v?JSON.parse(v):{},sc=window.radar.secGet()||{};let mig=false;SECF.forEach(f=>{if(o[f]&&!sc[f]){sc[f]=o[f];mig=true}if(sc[f])o[f]=sc[f]});
   if(mig){window.radar.secSet(sc);const c=Object.assign({},o);SECF.forEach(f=>delete c[f]);localStorage.setItem(k,JSON.stringify(c))}v=JSON.stringify(o)}catch(e){_ce(e)}}
 return v}
function rawSet(k,str){if(KVON&&HEAVY.test(k)){if(str==null){delete KVM[k];KVM[k]=null}else KVM[k]=str;kvDirty.add(k);if(!kvT)kvT=setTimeout(()=>kvFlush(false),400);return}
 if(k==='rt_cfg'&&KVON&&window.radar.secSet&&str!=null){try{const o=JSON.parse(str),sc={};/* só grava o segredo que veio na configuração (nunca apaga com vazio por falta de leitura) */SECF.forEach(f=>{if(f in o&&o[f]!=null)sc[f]=String(o[f]);delete o[f]});if(Object.keys(sc).length)window.radar.secSet(sc);str=JSON.stringify(o)}catch(e){_ce(e)}}
 if(str==null)localStorage.removeItem(k);else localStorage.setItem(k,str)}
window.addEventListener('beforeunload',()=>kvFlush(true));
const LS={get(k,d){if(RPC&&k in RPC)return RPC[k];try{const v=rawGet(k);const o=v==null?d:JSON.parse(v);if(RPC&&HEAVY.test(k))RPC[k]=o;return o}catch(e){return d}},
 set(k,v){if(RPC)delete RPC[k];if(/^rt_hist/.test(k))HGEN++;try{rawSet(k,JSON.stringify(v));LS.full=0}catch(e){if(!LS.full){LS.full=1;setTimeout(()=>{try{showErr('Não consegui salvar os dados: o armazenamento interno do programa está cheio. Faça um backup e avise para eu ajustar.')}catch(_){}},0)}logErr&&logErr('armazenamento',e)}if(window.__bkHook&&/^rt_/.test(k))window.__bkHook(k);if(k==='rt_strats2'&&window.__frz)window.__frz()}};
/* registro de erros (Ajustes › Diagnóstico) */
/* erro esperado/ignorado: guarda só a contagem e os últimos 20, sem avisar (antes eram engolidos sem rastro) */
var ERRQ=0,ERRQL=[],ERRQC={};function _ce(e){try{ERRQ++;const m=String(e&&e.message||e).slice(0,160);ERRQL.unshift(m);if(ERRQL.length>20)ERRQL.length=20;
 /* 1.59: a mesma falha "menor" repetida 20 vezes vira erro de verdade (aparece no Diagnóstico e entra no aviso de falhas) */
 ERRQC[m]=(ERRQC[m]||0)+1;if(ERRQC[m]===20&&typeof logErr==='function')logErr('falha repetida (20x)',m)}catch(_){}}
const ERRS=[];function logErr(onde,e){try{ERRS.unshift({t:Date.now(),onde,msg:String(e&&e.message||e).slice(0,300)});ERRS.length=Math.min(ERRS.length,60);localStorage.setItem('rt_errlog',JSON.stringify(ERRS.slice(0,30)))}catch(_){}}
try{(JSON.parse(localStorage.getItem('rt_errlog')||'[]')||[]).forEach(x=>ERRS.push(x))}catch(e){_ce(e)}
const DESK=!!(window.radar&&window.radar.desktop);
if(LS.get('rt_theme','dark')==='light')document.documentElement.classList.add('light');
if(DESK){document.documentElement.classList.add('desk');
 try{const has=Object.keys(localStorage).some(k=>k.startsWith('rt_')&&!/^rt_(pre_|tab_|req_|first_|errlog)/.test(k))||(KVON&&window.radar.kvKeys().length>0);const raw=window.radar.load();
  if(!has&&raw){const j=JSON.parse(raw);if(j&&j.dados){Object.entries(j.dados).forEach(([k,v])=>{try{rawSet(k,v)}catch(e){_ce(e)}});kvFlush(true)}}}catch(e){_ce(e)}}
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=()=>ymd(new Date());
/* 1.58: o mesmo fuso do relógio do computador nas buscas de jogos (antes era fixo em São Paulo) */
const TZ=()=>{try{return encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone||'America/Sao_Paulo')}catch(e){return'America%2FSao_Paulo'}};
const r1=x=>x==null||!isFinite(x)?null:Math.round(x*10)/10;
const nf=x=>{if(x==null||x==='')return null;const v=parseFloat(String(x).replace('%',''));return isFinite(v)?v:null};
const pct=(a,b)=>a==null||!b?null:a/b*100;
const hm=ts=>new Date(ts*1000).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const API='https://v3.football.api-sports.io/';

/* catálogo: [chave, id provável, nome, país (pt), país na API, regex 1ª, nome 2ª, regex 2ª, id provável 2ª] */
const CAT=[
 ['ENG','Inglaterra',['england'],[39,'Premier League',/^premier league$/],[40,'Championship',/^championship$/]],
 ['GER','Alemanha',['germany'],[78,'Bundesliga',/^bundesliga( 1)?$/],[79,'2. Bundesliga',/^(2\. bundesliga|bundesliga 2)$/]],
 ['ESP','Espanha',['spain'],[140,'La Liga',/^(la liga|laliga|primera división|primera division)$/],[141,'Segunda División',/^(segunda división|segunda division|laliga2|la liga 2)$/]],
 ['ITA','Itália',['italy'],[135,'Serie A',/^serie a$/],[136,'Serie B',/^serie b$/]],
 ['FRA','França',['france'],[61,'Ligue 1',/^ligue 1$/],[62,'Ligue 2',/^ligue 2$/]],
 ['BRA','Brasil',['brazil'],[71,'Brasileirão Série A',/^serie a$/],[72,'Brasileirão Série B',/^serie b$/]],
 ['BEL','Bélgica',['belgium'],[144,'Pro League',/^(jupiler )?pro league$/],[145,'Challenger Pro League',/^challenger pro league$/]],
 ['ARG','Argentina',['argentina'],[128,'Liga Profesional',/^liga profesional( argentina)?$/],[129,'Primera Nacional',/^primera (b )?nacional$/]],
 ['POR','Portugal',['portugal'],[94,'Primeira Liga',/^(primeira liga|liga portugal)$/],[95,'Liga Portugal 2',/^(segunda liga|liga portugal 2)$/]],
 ['POL','Polônia',['poland'],[106,'Ekstraklasa',/^ekstraklasa$/],[107,'I Liga',/^(i liga|1\. liga)$/]],
 ['DEN','Dinamarca',['denmark'],[119,'Superligaen',/^superliga(en)?$/],[120,'1. Division',/^(1\. division|1st division)$/]],
 ['MEX','México',['mexico'],[262,'Liga MX',/^liga mx$/],[263,'Liga de Expansión',/^liga de expansi[oó]n( mx)?$/]],
 ['TUR','Turquia',['turkey','türkiye','turkiye'],[203,'Süper Lig',/^s[uü]per lig$/],[204,'1. Lig',/^(1\. lig|tff 1\. lig)$/]],
 ['NOR','Noruega',['norway'],[103,'Eliteserien',/^eliteserien$/],[104,'1. Divisjon',/^(1\. division|obos-ligaen|1\. divisjon)$/]],
 ['NED','Países Baixos',['netherlands'],[88,'Eredivisie',/^eredivisie$/],[89,'Eerste Divisie',/^eerste divisie$/]],
 ['USA','EUA/Canadá',['usa','united states'],[253,'MLS',/^(major league soccer|mls)$/],[255,'USL Championship',/^usl championship$/]],
 ['COL','Colômbia',['colombia'],[239,'Primera A',/^primera a$/],[240,'Primera B',/^primera b$/]],
 ['ECU','Equador',['ecuador'],[242,'LigaPro Serie A',/^(liga ?pro( serie a)?|serie a)$/],[243,'LigaPro Serie B',/^(liga ?pro serie b|serie b)$/]],
 ['CZE','Tchéquia',['czech-republic','czech republic','czechia'],[345,'Czech Liga',/^(czech liga|1\. liga|first league|fortuna liga)$/],[346,'FNL',/^(fnl|2\. liga|national football league)$/]],
 ['SUI','Suíça',['switzerland'],[207,'Super League',/^super league$/],[208,'Challenge League',/^challenge league$/]],
 ['CRO','Croácia',['croatia'],[210,'HNL',/^(hnl|1\. hnl|prva hnl|supersport hnl)$/],[211,'Prva NL',/^(first nl|prva nl|2\. hnl)$/]],
 ['AUT','Áustria',['austria'],[218,'Bundesliga',/^bundesliga$/],[219,'2. Liga',/^2\. liga$/]],
 ['GRE','Grécia',['greece'],[197,'Super League',/^super league( 1)?$/],[198,'Super League 2',/^super league 2$/]],
 ['SCO','Escócia',['scotland'],[179,'Premiership',/^premiership$/],[180,'Championship',/^championship$/]],
 ['KSA','Arábia Saudita',['saudi-arabia','saudi arabia'],[307,'Pro League',/^pro league$/],[308,'Division 1',/^division 1$/]],
 ['JPN','Japão',['japan'],[98,'J1 League',/^j1 league$/],[99,'J2 League',/^j2 league$/]],
 ['KOR','Coreia do Sul',['south-korea','south korea','korea republic'],[292,'K League 1',/^k league 1$/],[293,'K League 2',/^k league 2$/]],
 ['SWE','Suécia',['sweden'],[113,'Allsvenskan',/^allsvenskan$/],[114,'Superettan',/^superettan$/]],
 ['CHI','Chile',['chile'],[265,'Primera División',/^primera divisi[oó]n$/],[266,'Primera B',/^primera b$/]],
 ['ROU','Romênia',['romania'],[283,'Superliga',/^(liga i|superliga|superliga romania)$/],[284,'Liga II',/^liga ii$/]],
 ['BUL','Bulgária',['bulgaria'],[172,'Parva Liga',/^(first league|parva liga|efbet liga)$/],[173,'Vtora Liga',/^(second league|vtora liga)$/]],
 ['SRB','Sérvia',['serbia'],[286,'Super Liga',/^(super liga|superliga|mozzart bet super liga)$/],[287,'Prva Liga',/^prva liga$/]]
];
const CUPS=[['CUP_UCL','Champions League','Europa',['world'],2,/^uefa champions league$/],['CUP_UEL','Europa League','Europa',['world'],3,/^uefa europa league$/],
 ['CUP_LIB','Libertadores','América do Sul',['world'],13,/^(conmebol )?(copa )?libertadores$/],['CUP_CDB','Copa do Brasil','Brasil',['brazil'],73,/^copa do brasil$/],
 ['CUP_CDR','Copa del Rey','Espanha',['spain'],143,/^copa del rey$/],['CUP_DFB','DFB-Pokal','Alemanha',['germany'],81,/^dfb[ -]pokal$/],
 ['CUP_UECL','Conference League','Europa',['world'],848,/^uefa (europa )?conference league$/],['CUP_SUD','Sul-Americana','América do Sul',['world'],11,/^(conmebol )?(copa )?sudamericana$/],
 ['CUP_FA','FA Cup','Inglaterra',['england'],45,/^fa cup$/],['CUP_EFL','Copa da Liga','Inglaterra',['england'],48,/^(efl|league|carabao) cup$/],
 ['CUP_ITA','Coppa Italia','Itália',['italy'],137,/^coppa italia$/],['CUP_FRA','Copa da França','França',['france'],66,/^coupe de france$/],
 ['CUP_POR','Taça de Portugal','Portugal',['portugal'],96,/^ta[cç]a de portugal$/],['CUP_NED','Copa da Holanda','Países Baixos',['netherlands'],90,/^knvb beker$/]];
const LEAGUES=[];CAT.forEach(([k,pais,cs,a,b],i)=>{LEAGUES.push({key:k+'1',id:a[0],nome:a[1],re:a[2],pais,cs,tier:1,ord:i});LEAGUES.push({key:k+'2',id:b[0],nome:b[1],re:b[2],pais,cs,tier:2,ord:i})});
const EXTRAS=[['ENG3','League One','Inglaterra',['england'],41,/^league one$/],['ENG4','League Two','Inglaterra',['england'],42,/^league two$/],['ENG5','National League','Inglaterra',['england'],43,/^national league$/],
 ['GER3','3. Liga','Alemanha',['germany'],80,/^3\. liga$/],['AUS1','A-League','Austrália',['australia'],188,/^a-league( men)?$/],
 ['URU1','Primera División','Uruguai',['uruguay'],268,/^primera divisi[oó]n( - (apertura|clausura|intermedio))?$/],['PAR1','División Profesional','Paraguai',['paraguay'],250,/^divisi[oó]n profesional( - (apertura|clausura))?$/]];
EXTRAS.forEach(([key,nome,pais,cs,id,re],i)=>LEAGUES.push({key,id,nome,re,pais,cs,tier:3,ord:i,extra:true}));
CUPS.forEach(([key,nome,pais,cs,id,re],i)=>LEAGUES.push({key,id,nome,re,pais,cs,tier:1,ord:CAT.length+i,cup:true}));
const DEF_LEAGUES=LEAGUES.map(l=>l.key).join(',');
const isCupLabel=lb=>LEAGUES.some(l=>l.cup&&l.pais+' · '+l.nome===lb);
const normC=x=>String(x||'').toLowerCase().trim();
const BAD=/women|femin|fémin|frauen|u\d{2}|sub-?\d{2}|youth|reserve|reserva|primavera|amateur|play-?offs?$/i;
function lgOf(L){if(!L||BAD.test(L.name||''))return null;const c=normC(L.country),n=normC(L.name);
 const on=enabled();return LEAGUES.find(l=>on.has(l.key)&&l.cs.includes(c)&&(l.id===L.id||l.re.test(n)))||null}
let _en=null,_enS='';const enabled=()=>{if(_enS!==cfg.leagues){_enS=cfg.leagues;_en=new Set(String(cfg.leagues||'').split(',').filter(Boolean))}return _en};
const lgName=f=>f.league.label||f.league.name;
const DEF_CFG={luOn:true,modelo:'simples',oddsAll:true,key:'',leagues:DEF_LEAGUES,maxPre:90,capJogos:30,avancado:false,limite:100,tgToken:'',tgChat:'',tgAntes:true,tgMin:10,tgLista:false,comissao:2.8,liveOn:true,liveMin:10,lvOn:true,lvMin:2,hotXg:.45,hotSog:3,tgHot:true,lvCap:4000,tgLvOdd:true,tgLvSt:true,tgLvPr:true,agOn:true,agHora:'10:00',ntOn:true,oddsOn:true,tgResumo:true,ag2On:true,ag2Hora:'15:00',somOn:true,copaFz:40,corrOn:true,tgSoValor:false,tgBtn:true,tgSaida:true,tgResEdit:true,tgResMsg:false,tgPerdeu:true};
const DEF_STRATS=[
 /* ===== 1.31 · pacote validado fora da amostra (regras escolhidas em 2022–24, testadas em 2025–26; sem copas) ===== */
 {id:'e_casa',dep:'h',janela:[0,25],nome:'Back mandante forte',mercado:'Mandante vence (back)',ativo:true,prio:1,copas:false,odd_media:1.30,resultado:{tipo:'casa_vence'},prob:'prob_casa',nota:'Teste 2025–26: 82% de acerto. Empata a 1,23.',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:5},{m:'a_jogos_fora',op:'>=',v:5},{m:'h_aprov_pct',op:'>=',v:70},{m:'dif_aprov',op:'>=',v:40},{m:'h_gols_contra_casa',op:'<=',v:0.9}]},
 {id:'e_lay00',dep:'h',janela:[0,15],nome:'Lay 0x0 favorito',mercado:'Lay placar 0x0',ativo:true,prio:2,copas:false,perda_saida:50,odd_media:20,resultado:{tipo:'lay_placar',placar:[0,0],saidas:[{tipo:'min',min:70,placar:[0,0],res:-50}]},prob:'p_placar_00',nota:'Teste 2025–26: 98,5% sem 0x0. Layar até 20. Se estiver 0x0 aos 70 min, sai com −50%.',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:5},{m:'a_jogos_fora',op:'>=',v:5},{m:'p_placar_01',op:'<=',v:4.8},{m:'h_aprov_pct',op:'>=',v:70},{m:'a_falha_marcar_fora_pct',op:'>=',v:14}]},
 {id:'e_o15',dep:'h',janela:[0,30],nome:'Over 1.5 favorito',mercado:'Over 1.5 FT (back)',ativo:true,prio:3,copas:false,odd_media:1.20,resultado:{tipo:'over_ft',linha:1.5},prob:'p_over15',nota:'Teste 2025–26: 86,9% de acerto. Empata a 1,15.',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:5},{m:'a_jogos_fora',op:'>=',v:5},{m:'p_placar_01',op:'<=',v:4.8},{m:'h_clean_sheet_casa_pct',op:'>=',v:50},{m:'h_falha_marcar_casa_pct',op:'<=',v:25}]},
 {id:'e_lay10',dep:'a',janela:[0,15],nome:'Lay 1x0 visitante forte',mercado:'Lay placar 1x0',ativo:true,prio:4,copas:false,perda_saida:50,odd_media:20,resultado:{tipo:'lay_placar',placar:[1,0]},prob:'p_placar_10',nota:'Teste 2025–26: 96,6% sem 1x0. Layar até 20.',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:5},{m:'a_jogos_fora',op:'>=',v:5},{m:'a_gols_pro_fora',op:'>=',v:2},{m:'liga_over25_pct',op:'>=',v:56},{m:'a_aprov_pct',op:'>=',v:65}]},
 {id:'e_o05ht',dep:'h',janela:[0,20],nome:'Over 0.5 HT favorito',mercado:'Over 0.5 1º tempo',ativo:true,prio:5,copas:false,odd_media:1.25,resultado:{tipo:'over_ht',linha:0.5},prob:'p_gol_ht',nota:'Teste 2025–26: 81,6% de acerto. Empata a 1,23.',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:5},{m:'a_jogos_fora',op:'>=',v:5},{m:'p_placar_01',op:'<=',v:4.8},{m:'h_gols_contra_casa',op:'<=',v:0.9},{m:'liga_media_gols',op:'>=',v:2.7}]},
 {id:'e_lay01',dep:'h',janela:[0,15],nome:'Lay 0x1 favorito',mercado:'Lay placar 0x1',ativo:true,prio:6,copas:false,perda_saida:50,odd_media:30,resultado:{tipo:'lay_placar',placar:[0,1]},prob:'p_placar_01',nota:'Teste 2025–26: 98,6% sem 0x1. Layar até 30.',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:5},{m:'a_jogos_fora',op:'>=',v:5},{m:'h_aprov_pct',op:'>=',v:70},{m:'dif_aprov',op:'>=',v:33},{m:'rel_gols_pct',op:'>=',v:97}]},
 {id:'btts_sim',nome:'Ambas Marcam',mercado:'BTTS Sim (back)',ativo:true,odd_media:1.85,resultado:{tipo:'btts'},prob:'btts_est',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'btts_est',op:'>=',v:55},
  {m:'h_falha_marcar_casa_pct',op:'<=',v:25},{m:'a_falha_marcar_fora_pct',op:'<=',v:35},
  {m:'media_gols_esperada',op:'>=',v:2.6},{m:'h_ult5_gols_pro',op:'>=',v:1.2},{m:'a_ult5_gols_pro',op:'>=',v:1.2},
  {m:'h2h_btts_pct',op:'>=',v:50,opcional:true},{m:'api_over',op:'>=',v:1.5,opcional:true}]},
 {id:'o05ht',nome:'Over 0.5 HT',mercado:'Over 0.5 1º tempo',ativo:true,odd_media:1.40,resultado:{tipo:'over_ht',linha:0.5},prob:'p_gol_ht',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_gol_ht',op:'>=',v:75},{m:'media_gols_esperada',op:'>=',v:2.8},
  {m:'ult5_media_gols',op:'>=',v:3},{m:'h2h_gol_ht_pct',op:'>=',v:60,opcional:true},{m:'api_over',op:'>=',v:1.5,opcional:true}]},
 {id:'lay01',nome:'Lay 0x1',mercado:'Lay placar 0x1',ativo:true,perda_saida:50,resultado:{tipo:'lay_placar',placar:[0,1],saidas:[{tipo:'min',min:70,placar:[0,0],res:-10},{tipo:'min',min:70,placar:[0,1],res:-30}]},condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_placar_01',op:'<=',v:7},{m:'prob_casa',op:'>=',v:50},{m:'prob_fora',op:'<=',v:25},
  {m:'h_falha_marcar_casa_pct',op:'<=',v:25},{m:'a_falha_marcar_fora_pct',op:'>=',v:30}]},
 {id:'lay03',nome:'Lay 0x3',mercado:'Lay placar 0x3',ativo:true,perda_saida:50,resultado:{tipo:'lay_placar',placar:[0,3],saidas:[{tipo:'ht',placar:[0,1],res:-10},{tipo:'ht',placar:[0,0],res:2}]},condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_placar_03',op:'<=',v:2.5},{m:'prob_fora',op:'<=',v:30},
  {m:'a_gols_pro_fora',op:'<=',v:1.5},{m:'a_ult5_gols_pro',op:'<=',v:1.3},{m:'h_gols_contra_casa',op:'<=',v:1.5},{m:'h_falha_marcar_casa_pct',op:'<=',v:40},{m:'h_marcou_primeiro_casa_pct',op:'>=',v:60}]},
 {id:'o25',nome:'Over 2.5',mercado:'Over 2.5 FT',ativo:false,odd_media:1.85,resultado:{tipo:'over_ft',linha:2.5},prob:'p_over25',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_over25',op:'>=',v:58},{m:'ult5_media_gols',op:'>=',v:3},{m:'h2h_over25_pct',op:'>=',v:50,opcional:true},{m:'api_over',op:'>=',v:2.5,opcional:true}]},
 {id:'o15',nome:'Over 1.5',mercado:'Over 1.5 FT (back)',ativo:true,sombra:true,odd_media:1.30,resultado:{tipo:'over_ft',linha:1.5},prob:'p_over15',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_over15',op:'>=',v:78},{m:'media_gols_esperada',op:'>=',v:2.7},{m:'ult5_media_gols',op:'>=',v:2.6}]},
 {id:'lay10',nome:'Lay 1x0',mercado:'Lay placar 1x0',ativo:true,sombra:true,perda_saida:50,resultado:{tipo:'lay_placar',placar:[1,0],saidas:[{tipo:'min',min:70,placar:[0,0],res:-10},{tipo:'min',min:70,placar:[1,0],res:-30}]},prob:'p_placar_10',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_placar_10',op:'<=',v:8},{m:'prob_casa',op:'<=',v:40},{m:'a_falha_marcar_fora_pct',op:'<=',v:30},{m:'a_gols_pro_fora',op:'>=',v:1.2}]},
 {id:'casa',nome:'Back mandante',mercado:'Mandante vence (back)',ativo:true,sombra:true,odd_media:1.60,resultado:{tipo:'casa_vence'},prob:'prob_casa',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'prob_casa',op:'>=',v:60},{m:'prob_fora',op:'<=',v:18},{m:'h_vitorias_casa_pct',op:'>=',v:60},{m:'a_derrotas_fora_pct',op:'>=',v:50}]},
 {id:'u25',nome:'Under 2.5',mercado:'Under 2.5 FT (back)',ativo:true,sombra:true,odd_media:1.90,resultado:{tipo:'under_ft',linha:2.5},prob:'p_under25',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_under25',op:'>=',v:58},{m:'media_gols_esperada',op:'<=',v:2.3},{m:'h_gols_pro_casa',op:'<=',v:1.5},{m:'a_gols_pro_fora',op:'<=',v:1.1},
  {m:'ult5_media_gols',op:'<=',v:2.4},{m:'rel_gols_pct',op:'<=',v:90,opcional:true},{m:'api_over',op:'<=',v:-1.5,opcional:true}]},
 {id:'u35',nome:'Under 3.5',mercado:'Under 3.5 FT (back)',ativo:true,sombra:true,odd_media:1.40,resultado:{tipo:'under_ft',linha:3.5},prob:'p_under35',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_under35',op:'>=',v:80},{m:'media_gols_esperada',op:'<=',v:2.4},{m:'ult5_media_gols',op:'<=',v:2.6},{m:'rel_gols_pct',op:'<=',v:95,opcional:true}]},
 {id:'lay11',nome:'Lay 1x1',mercado:'Lay placar 1x1',ativo:true,sombra:true,perda_saida:40,odd_media:7,resultado:{tipo:'lay_placar',placar:[1,1],red_se_placar_no_minuto:70},prob:'p_placar_11',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_placar_11',op:'<=',v:9},{m:'media_gols_esperada',op:'>=',v:2.9},{m:'dif_aprov',op:'>=',v:15}]},
 {id:'lay00',nome:'Lay 0x0',mercado:'Lay placar 0x0',ativo:true,sombra:true,perda_saida:50,odd_media:12,resultado:{tipo:'lay_placar',placar:[0,0],red_se_placar_no_minuto:60},prob:'p_placar_00',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_placar_00',op:'<=',v:5},{m:'media_gols_esperada',op:'>=',v:3},{m:'btts_est',op:'>=',v:55},
  {m:'h_falha_marcar_casa_pct',op:'<=',v:20},{m:'a_falha_marcar_fora_pct',op:'<=',v:30}]},
 {id:'bttsn',nome:'BTTS Não',mercado:'Ambas Marcam Não (back)',ativo:true,sombra:true,odd_media:1.90,resultado:{tipo:'btts_nao'},prob:'p_btts_nao',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_btts_nao',op:'>=',v:58},{m:'a_falha_marcar_fora_pct',op:'>=',v:35},{m:'h_clean_sheet_casa_pct',op:'>=',v:35},{m:'media_gols_esperada',op:'<=',v:2.5}]},
 {id:'gol2t',nome:'Gol no 2º tempo',mercado:'Over 0.5 2º tempo (back)',ativo:true,sombra:true,odd_media:1.25,resultado:{tipo:'over_2t',linha:0.5},prob:'p_gol_2t',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_gol_2t',op:'>=',v:85},{m:'media_gols_esperada',op:'>=',v:2.9},{m:'ult5_media_gols',op:'>=',v:2.8}]}
];
const METRICS={elo_dif:'Diferença de rating Elo: mandante (+60 de mando de campo) menos visitante. +100 ≈ mandante bem mais forte; 0 = equilibrado. Vem do histórico do backtest e é atualizado a cada resultado',
 h_jogos_casa:'Jogos do mandante em casa na liga',a_jogos_fora:'Jogos do visitante fora na liga',
 h_gols_pro_casa:'Média de gols marcados pelo mandante em casa',h_gols_contra_casa:'Média de gols sofridos pelo mandante em casa',
 a_gols_pro_fora:'Média de gols marcados pelo visitante fora',a_gols_contra_fora:'Média de gols sofridos pelo visitante fora',
 media_gols_esperada:'Gols esperados no jogo (λ casa + λ fora)',p_gol_ht:'Prob. (Poisson) de gol no 1º tempo, %',
 p_over25:'Prob. (Poisson) de 3+ gols, %',p_placar_01:'Prob. (Poisson) do placar final 0x1, %',p_placar_03:'Prob. (Poisson) do placar final 0x3, %',btts_est:'Ambas Marcam estimado, % (Poisson + histórico)',
 h_falha_marcar_casa_pct:'% jogos em casa em que o mandante não marcou',a_falha_marcar_fora_pct:'% jogos fora em que o visitante não marcou',
 h_clean_sheet_casa_pct:'% jogos em casa sem sofrer gol (mandante)',a_clean_sheet_fora_pct:'% jogos fora sem sofrer gol (visitante)',
 h_vitorias_casa_pct:'% vitórias do mandante em casa',a_derrotas_fora_pct:'% derrotas do visitante fora',
 prob_casa:'Prob. de vitória do mandante segundo a API, %',prob_fora:'Prob. de vitória do visitante segundo a API, %',
 h_marcou_primeiro_casa_pct:'% dos últimos 10 jogos em casa (todas as competições) em que o mandante fez o 1º gol. 0x0 conta como “não”. Custa 2 requisições por time, só nos jogos que já passaram nos outros filtros da estratégia',
 h_ult5_gols_pro:'Gols marcados por jogo pelo mandante nos últimos 5 jogos (todas as condições)',h_ult5_gols_contra:'Gols sofridos por jogo pelo mandante nos últimos 5',
 a_ult5_gols_pro:'Gols marcados por jogo pelo visitante nos últimos 5',a_ult5_gols_contra:'Gols sofridos por jogo pelo visitante nos últimos 5',
 ult5_media_gols:'Média de gols por jogo nos últimos 5 jogos dos dois times (marcados + sofridos)',
 api_over:'Previsão de gols da própria API: +2.5 = espera mais de 2,5 gols, −2.5 = menos de 2,5. Vazio quando a API não opina',
 h2h_jogos:'Confrontos diretos encontrados (até 10)',h2h_btts_pct:'% confrontos com ambas marcando',h2h_over25_pct:'% confrontos com 3+ gols',h2h_gol_ht_pct:'% confrontos com gol no 1º tempo',
 h_posicao:'Posição do mandante na tabela',a_posicao:'Posição do visitante na tabela',
 h_sem_objetivo:'1 se o mandante não briga por mais nada (reta final, até 10 rodadas), 0 se ainda briga; vazio no começo da temporada',a_sem_objetivo:'Mesmo critério, para o visitante',
 p_over15:'Prob. (Poisson) de 2+ gols, %',p_placar_10:'Prob. (Poisson) do placar final 1x0, %',
 h_aprov_pct:'Aproveitamento do mandante na liga (pontos ganhos ÷ pontos possíveis), %',a_aprov_pct:'Aproveitamento do visitante na liga, %',
 dif_aprov:'Diferença de aproveitamento entre os dois times, em pontos percentuais (ex.: 70% × 40% = 30). Funciona no plano grátis e faz o papel da diferença de posições',
 dif_posicao:'Diferença de posições na tabela (ex.: 3º × 9º = 6). Precisa do plano pago da API — no grátis fica vazio',
 liga_media_gols:'Média de gols por jogo da liga nesta temporada (plano pago)',liga_btts_pct:'% de jogos da liga com ambas marcando nesta temporada',liga_over25_pct:'% de jogos da liga com 3+ gols nesta temporada',
 rel_gols_pct:'Gols esperados do jogo comparados com a média da liga: 100 = igual à média, 120 = 20% acima',rel_btts:'Ambas Marcam estimado menos a % da liga, em pontos (ex.: +10 = 10 pontos acima do normal da liga)',
 p_placar_00:'Prob. (modelo) do placar final 0x0, %',p_placar_11:'Prob. (modelo) do placar final 1x1, %',p_under25:'Prob. (modelo) de até 2 gols (Under 2.5), %',p_under35:'Prob. (modelo) de até 3 gols (Under 3.5), %',
 p_btts_nao:'Prob. de pelo menos um time não marcar (BTTS Não), % — o inverso do Ambas Marcam estimado',p_gol_2t:'Prob. (modelo) de sair gol no 2º tempo, %',
 gols_1t_pct:'% dos gols dos jogos dos dois times que saíram no 1º tempo (temporada na liga, plano pago)',gols_pos75_pct:'% dos gols dos jogos dos dois times que saíram depois dos 75 minutos',h_gols_pos75_pct:'% dos gols dos jogos do mandante que saíram depois dos 75 minutos',a_gols_pos75_pct:'% dos gols dos jogos do visitante que saíram depois dos 75 minutos'
};
const LBL={elo_dif:'Elo',h_clean_sheet_casa_pct:'Casa sem sofrer gol',a_clean_sheet_fora_pct:'Fora sem sofrer gol',h_jogos_casa:'Jogos casa',a_jogos_fora:'Jogos fora',btts_est:'BTTS',h_falha_marcar_casa_pct:'Casa não marcou',a_falha_marcar_fora_pct:'Fora não marcou',media_gols_esperada:'Gols esp.',h2h_btts_pct:'H2H BTTS',p_gol_ht:'Gol HT',h2h_gol_ht_pct:'H2H gol HT',p_placar_01:'Placar 0x1',p_placar_03:'Placar 0x3',h_marcou_primeiro_casa_pct:'Mandante marcou 1º',prob_fora:'Fora vence',a_gols_pro_fora:'Visitante marca fora',h_gols_contra_casa:'Mandante sofre em casa',prob_casa:'Casa vence',h_vitorias_casa_pct:'Vitórias casa',p_over25:'Over 2.5',h2h_over25_pct:'H2H over 2.5',h_posicao:'Posição mandante',h_ult5_gols_pro:'Mandante marca (últ. 5)',a_ult5_gols_pro:'Visitante marca (últ. 5)',h_ult5_gols_contra:'Mandante sofre (últ. 5)',a_ult5_gols_contra:'Visitante sofre (últ. 5)',ult5_media_gols:'Gols por jogo (últ. 5)',api_over:'Previsão API',a_posicao:'Posição visitante',h_sem_objetivo:'Mandante sem objetivo',a_sem_objetivo:'Visitante sem objetivo',h_aprov_pct:'Aprov. mandante',a_aprov_pct:'Aprov. visitante',dif_aprov:'Dif. de aproveitamento',dif_posicao:'Dif. de posições',liga_media_gols:'Gols/jogo da liga',liga_btts_pct:'BTTS da liga',liga_over25_pct:'Over 2.5 da liga',rel_gols_pct:'Gols vs. liga',rel_btts:'BTTS vs. liga',p_placar_00:'Placar 0x0',p_placar_11:'Placar 1x1',p_under25:'Under 2.5',p_under35:'Under 3.5',p_btts_nao:'BTTS Não',p_gol_2t:'Gol 2º tempo',gols_1t_pct:'Gols no 1º tempo',gols_pos75_pct:'Gols depois dos 75',h_gols_pos75_pct:'Mandante: gols pós-75',a_gols_pos75_pct:'Visitante: gols pós-75'};
const OPS=['>=','<=','>','<','==','!=','entre'];
Object.entries({p_over15:'Over 1,5',p_placar_10:'Placar 1x0',prob_casa:'Casa vence',h_vitorias_casa_pct:'Vitórias casa',a_derrotas_fora_pct:'Derrotas fora',a_gols_pro_fora:'Gols do visitante fora',p_over25:'Over 2,5',ult5_media_gols:'Gols por jogo (últ. 5)'}).forEach(([k,v])=>{if(!LBL[k])LBL[k]=v});
const isP=m=>/pct|_est|^p_|prob_|^merc_|^ml_prob/.test(m);
const VK=Object.keys(METRICS).concat(['_cup','_minC']);
const packV=v=>VK.map(k=>v&&v[k]!=null&&isFinite(+v[k])?+(+v[k]).toFixed(1):null);
const unpackV=x=>{const v={};(x||[]).forEach((n,i)=>{if(n!=null&&VK[i])v[VK[i]]=n});if(v.p_over05==null&&v.p_placar_00!=null)v.p_over05=Math.round((100-v.p_placar_00)*10)/10;return v};
/* 1.75: cor do sinal de um número: zero (ou o que aparece como zero) fica neutro, não verde */
const sgc=(x,eps=.005)=>x==null||!isFinite(+x)?'':+x>eps?'pos':+x<-eps?'neg':'';
const COLORS=['#7cc4ff','#b8a4ff','#ffc857','#5eead4','#f9a8d4','#a3e635','#fb923c','#e879f9','#38bdf8','#fca5a5','#c4b5fd','#fde68a','#34d399','#f472b6','#94a3b8','#fdba74'];

let cfg=Object.assign({},DEF_CFG,LS.get('rt_cfg',{}));
/* 1.53 · nova fase (interna): a partir desta data o acerto real usado na seleção, os alertas e o ajuste automático contam só os sinais novos. O Desempenho mostra tudo (1.55) */
const faseIni=()=>cfg.fase0||'';
const stAlive=id=>strats.some(s=>s.id===id);
if(['ant','full'].includes(LS.get('rt_per','')))LS.set('rt_per','all');
if(!LS.get('rt_mig10',false)){if(+cfg.liveMin<10)cfg.liveMin=10;LS.set('rt_cfg',cfg);LS.set('rt_mig10',true)}
if(!LS.get('rt_mig5',false)){cfg.leagues=DEF_LEAGUES;LS.set('rt_cfg',cfg);LS.set('rt_mig5',true);LS.set('rt_mig4',true);LS.set('rt_mig6',true)}
if(!LS.get('rt_mig7',false)){const cur=new Set(String(cfg.leagues||'').split(',').filter(Boolean));EXTRAS.forEach(c=>cur.add(c[0]));cfg.leagues=[...cur].join(',');LS.set('rt_cfg',cfg);LS.set('rt_mig7',true)}
if(!LS.get('rt_mig6',false)){const cur=new Set(String(cfg.leagues||'').split(',').filter(Boolean));CUPS.forEach(c=>cur.add(c[0]));cfg.leagues=[...cur].join(',');LS.set('rt_cfg',cfg);LS.set('rt_mig6',true)}
/* 1.77: fora de DEF_STRATS (as migrações antigas não mexem nela); entra pela rt_mig31 e no "Padrão" */
const DEF_L03T={id:'lay03t',nome:'Lay 0x3 · trading',mercado:'Lay placar 0x3',ativo:true,nivel:'s',perda_saida:50,resultado:{tipo:'lay_placar',placar:[0,3],trading:{parcial:50}},prob:'p_placar_03',nota:'Trading (1.77): entra antes do jogo. Gol do mandante no 1º tempo = green cheio; 0x0 no intervalo = sai com metade do green; gol da zebra no 1º tempo = sai na odd do 0x2 de antes do jogo (red = odd do 0x3 ÷ odd do 0x2 − 1 stake). Backtest 2022–26 (76 mil jogos, comissão 6,5%): com a razão até 2,4 o resultado ficou positivo; acima de 2,8, negativo. 1.79: razão até 2,2 + mandante forte que sofre gol e visitante que marca (últimos 10 no mesmo mando); passa ~1% dos jogos. Secundária: só entra quando nenhuma principal pega o jogo.',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'razao_03_02',op:'<=',v:2.2},
  {m:'h_ult10c_gols_pro',op:'>=',v:1.8},{m:'h_ult10c_gols_contra',op:'>=',v:1.2},{m:'a_ult10f_gols_pro',op:'>=',v:1.2},{m:'a_ult10f_gols_contra',op:'>=',v:1.5}]};
function addL03T(S){S=S.filter(x=>x.id!=='lay03t');const n=JSON.parse(JSON.stringify(DEF_L03T));let i=S.findIndex(x=>x.id==='lay032');if(i<0)i=S.findIndex(x=>x.id==='lay03');S.splice(i<0?S.length:i+1,0,n);return S}
/* 1.84: Over 0.5 HT · aberta. Filtros da v2 um pouco mais largos. Sem trava de odd (odd_livre): quem confere a odd é o usuário, com a dica do "i".
   odd_ref só serve para a estimativa de vantagem na ordem do dia; nunca corta o jogo. fora_com: some quando uma destas já passou no jogo (é o mesmo mercado) */
const DEF_O05HT3={id:'e_o05ht3',dep:'h',janela:[0,30],nome:'Over 0.5 HT · aberta',mercado:'Over 0.5 1º tempo',ativo:true,nivel:'s',prio:1,copas:false,odd_livre:true,odd_ref:1.36,fora_com:['e_o05ht2','e_o05ht'],
 dica:{t:'Odd mínima para entrar, só com 0x0',c:[['Antes do jogo',1.36],["10'",1.51],["20'",1.78],["25'",2.02],["30'",2.41]]},
 resultado:{tipo:'over_ht',linha:0.5},prob:'p_gol_ht',nota:'Versão mais aberta da Over 0.5 HT v2 (1.84), para ter mais entradas. Backtest 2022–26: 78% de acerto (v2: 82,5%). Sem trava de odd: confira pela tabela do "i". Quando a v2 ou a original passa no jogo, vale a delas.',condicoes:[
  {m:'h_jogos_casa',op:'>=',v:4},{m:'a_jogos_fora',op:'>=',v:4},{m:'p_placar_01',op:'<=',v:5.6},{m:'h_gols_contra_casa',op:'<=',v:1.1},{m:'h_falha_marcar_casa_pct',op:'<=',v:11}]};
function addO05HT3(S){S=S.filter(x=>x.id!=='e_o05ht3');const n=JSON.parse(JSON.stringify(DEF_O05HT3));let i=S.findIndex(x=>x.id==='e_o05ht');if(i<0)i=S.findIndex(x=>x.id==='e_o05ht2');S.splice(i<0?S.length:i+1,0,n);return S}
let strats=LS.get('rt_strats2',null)||JSON.parse(JSON.stringify(DEF_STRATS));
{const known=LS.get('rt_known',['btts_sim','o05ht','lay01','o25']);DEF_STRATS.forEach(d=>{if(!strats.some(s=>s.id===d.id)&&!known.includes(d.id))strats.push(JSON.parse(JSON.stringify(d)))});LS.set('rt_known',DEF_STRATS.map(d=>d.id))}
if(!LS.get('rt_mig1',false)){const l=strats.find(s=>s.id==='lay03');if(l&&!l.condicoes.some(c=>c.m==='h_marcou_primeiro_casa_pct'))l.condicoes.push({m:'h_marcou_primeiro_casa_pct',op:'>=',v:60});LS.set('rt_mig1',true)}
if(!LS.get('rt_mig2',false)){strats.forEach(s=>{const d=DEF_STRATS.find(x=>x.id===s.id);if(d&&!s.resultado)s.resultado=JSON.parse(JSON.stringify(d.resultado))});LS.set('rt_mig2',true)}
strats.forEach(s=>delete s.odd_api);
if(!LS.get('rt_mig8',false)){strats=strats.map(s=>{const d=DEF_STRATS.find(x=>x.id===s.id);return d?Object.assign(JSON.parse(JSON.stringify(d)),{ativo:s.ativo!==false}):s});LS.set('rt_pend',{});LS.set('rt_pend_demo',{});LS.set('rt_mig8',true)}
if(!LS.get('rt_mig9',false)){strats.forEach(s=>{const d=DEF_STRATS.find(x=>x.id===s.id);if(d){if(d.odd_media&&!s.odd_media)s.odd_media=d.odd_media;if(d.perda_saida&&!s.perda_saida)s.perda_saida=d.perda_saida}});LS.set('rt_mig9',true)}
if(!LS.get('rt_mig13',false)){const cur=new Set(String(cfg.leagues||'').split(',').filter(Boolean));['SCO','KSA','JPN','KOR','SWE','CHI'].forEach(k=>{cur.add(k+'1');cur.add(k+'2')});['ENG4','ENG5','GER3','AUS1','URU1','PAR1','CUP_UECL','CUP_SUD','CUP_FA','CUP_EFL','CUP_ITA','CUP_FRA','CUP_POR','CUP_NED'].forEach(k=>cur.add(k));cfg.leagues=[...cur].join(',');if(+cfg.maxPre===400)cfg.maxPre=700;LS.set('rt_cfg',cfg);LS.set('rt_mig13',true)}
/* Lay 1x0 passa a ter as mesmas saídas do Lay 0x1 (0x0 aos 70' = −10%, 1x0 aos 70' = −30%) */
/* 1.31: entra o pacote novo; as estratégias antigas viram sombra (continuam registradas, sem aviso); saídas dos lays novos copiam as suas */
if(!LS.get('rt_mig15',false)){const neu=DEF_STRATS.filter(d=>/^e_/.test(d.id));
 strats.forEach(st=>{if(!/^e_/.test(st.id)&&st.ativo&&!st.sombra){st.sombra=true;st._eraAtiva=true}});
 neu.forEach(d=>{const ex=strats.find(x=>x.id===d.id),n=ex||JSON.parse(JSON.stringify(d));
  if(n.resultado.tipo==='lay_placar'&&!n.resultado.saidas&&!n.resultado.red_se_placar_no_minuto){const old=strats.find(x=>x.resultado&&x.resultado.tipo==='lay_placar'&&String(x.resultado.placar)===String(n.resultado.placar)&&!/^e_/.test(x.id));
   if(old){const r=JSON.parse(JSON.stringify(old.resultado));if(r.saidas)n.resultado.saidas=r.saidas;/* só as saídas parciais; a regra de Red no minuto mudaria a conta validada */if(old.perda_saida)n.perda_saida=old.perda_saida}}
  if(!ex)strats.unshift(n)});
 cfg.umPorJogo=true;LS.set('rt_cfg',cfg);LS.set('rt_strats2',strats);LS.set('rt_mig15',true)}
/* 1.33.1: Lay 0x0 favorito sai com −50% se estiver 0x0 aos 70 min */
if(!LS.get('rt_mig18',false)){LS.set('rt_view','mesa');LS.set('rt_mig18',true)}
/* 1.36: ao vivo a cada 1 min (gráfico de momento e últimos 10' com mais detalhe); quem tinha mudado o padrão fica como estava */
/* 1.37 · visual minimalista: uma visão só (mesa; cards em tela estreita), sem botões de Entrei no Telegram, ao vivo de volta a cada 2 min */
if(!LS.get('rt_mig20',false)){LS.set('rt_view','mesa');cfg.tgBtn=false;if(+cfg.lvMin===1)cfg.lvMin=2;LS.set('rt_cfg',cfg);LS.set('rt_mig20',true)}
/* 1.40 · sem "Mudou o cenário" no Telegram e sem modo foco */
/* 1.43: liga a 1ª divisão de Romênia, Bulgária e Sérvia */
if(!LS.get('rt_mig22',false)){try{const L=new Set(String(cfg.leagues||'').split(',').filter(Boolean));if(L.size){['ROU1','BUL1','SRB1'].forEach(k=>L.add(k));cfg.leagues=[...L].join(',');LS.set('rt_cfg',cfg)}}catch(e){_ce(e)}LS.set('rt_mig22',true)}
if(!LS.get('rt_mig21',false)){cfg.tgLvSt=false;LS.set('rt_cfg',cfg);LS.set('rt_focus',false);LS.set('rt_mig21',true)}
if(!LS.get('rt_mig19',false)){LS.set('rt_cfg',cfg);LS.set('rt_mig19',true)}
if(!LS.get('rt_mig17',false)){const st=strats.find(x=>x.id==='e_lay00');if(st&&st.resultado){const S=(st.resultado.saidas||[]).filter(e=>!(e.tipo==='min'&&String(e.placar)==='0,0'));S.push({tipo:'min',min:70,placar:[0,0],res:-50});st.resultado.saidas=S;st.perda_saida=50;LS.set('rt_strats2',strats)}LS.set('rt_mig17',true)}
if(!LS.get('rt_mig16',false)){strats.forEach(st=>{const d=DEF_STRATS.find(x=>x.id===st.id&&/^e_/.test(x.id));if(d){if(!st.dep)st.dep=d.dep;if(!st.janela)st.janela=d.janela}});
 if(cfg.kOn==null)cfg.kOn=true;LS.set('rt_cfg',cfg);LS.set('rt_strats2',strats);LS.set('rt_mig16',true)}
if(!LS.get('rt_mig14',false)){const S10=DEF_STRATS.find(x=>x.id==='lay10').resultado.saidas;let ids=[];
 strats.forEach(s=>{const r=s.resultado;if(!r||r.tipo!=='lay_placar'||String(r.placar)!=='1,0'||(Array.isArray(r.saidas)&&r.saidas.length))return;delete r.red_se_placar_no_minuto;r.saidas=JSON.parse(JSON.stringify(S10));ids.push(s.id)});
 if(ids.length){LS.set('rt_strats2',strats);/* os de hoje voltam para conferir de novo com a regra nova */
  LS.set('rt_relay10',ids)}
 LS.set('rt_mig14',true)}
if(!LS.get('rt_mig12',false)){strats.forEach(s=>{const r=s.resultado;if(!r||r.tipo!=='lay_placar'||r.saidas)return;const p=String(r.placar);if(s.id==='lay01'&&p==='0,1'){delete r.red_se_placar_no_minuto;r.saidas=JSON.parse(JSON.stringify(DEF_STRATS.find(x=>x.id==='lay01').resultado.saidas))}if(s.id==='lay03'&&p==='0,3'){delete r.red_se_visitante_marcar_primeiro_ht;r.saidas=JSON.parse(JSON.stringify(DEF_STRATS.find(x=>x.id==='lay03').resultado.saidas))}});LS.set('rt_mig12',true)}
if(!LS.get('rt_mig11',false)){['u25','u35','lay11','lay00','bttsn','gol2t'].forEach(id=>{if(!strats.some(x=>x.id===id))strats.push(JSON.parse(JSON.stringify(DEF_STRATS.find(x=>x.id===id))))});LS.set('rt_mig11',true)}
/* ===== 1.53 · conjunto novo de estratégias =====
   Saem as que perdem ou empatam mesmo na odd justa (Lay 0x0, Lay 1x1, Gol no 2º tempo, Over 2.5, Over 1.5 antiga) e as que
   repetiam outra sem ganho (Back mandante, Over 0.5 HT, Lay 0x1 e Lay 1x0 antigas, Under 3.5). O histórico delas fica guardado.
   O Lay 0x0 favorito vira back Over 0.5 FT (sai com −50% da entrada se estiver 0x0 aos 70'). Cada estratégia ganha um nível:
   principal, secundária ou reserva (a seleção do dia enche nessa ordem). */
const NIVEIS={p:'Principal',s:'Secundária',r:'Reserva'},SEL_NIV={p:0,s:1,r:2};
const nivOf=st=>st&&NIVEIS[st.nivel]?st.nivel:'p';
function strat153(S){const del=new Set(['lay00','lay11','gol2t','o25','o15','casa','o05ht','lay01','lay10','u35']);
 const i00=S.findIndex(x=>x.id==='e_lay00'),L00=i00>=0?S[i00]:null;
 if(L00&&!S.some(x=>x.id==='e_o05ft')){const n=JSON.parse(JSON.stringify(L00));n.id='e_o05ft';n.mercado='Over 0.5 FT (back)';n.resultado={tipo:'over_ft',linha:0.5,saidas:[{tipo:'min',min:70,placar:[0,0],res:-50}]};n.odd_media=1.05;n.prob='p_over05';n.perda_saida=50;
  n.nota='Back Over 0.5 FT. Se estiver 0x0 aos 70 min, sai com −50% da entrada. Odd mínima 1,05 (empata perto de 1,03).';S.splice(i00,0,n)}
 S=S.filter(x=>!del.has(x.id)&&x.id!=='e_lay00');
 const NM={e_casa:['p','Back Mandante · favorito em boa fase'],e_o15:['p','Over 1.5 · mandante que marca'],e_o05ht:['p','Over 0.5 HT · mandante que marca'],e_o05ft:['p','Over 0.5 FT'],
  e_lay01:['p','Lay 0x1 · mandante favorito'],e_lay10:['p','Lay 1x0 · visitante forte'],u25:['s','Under 2.5 · jogo de poucos gols'],btts_sim:['s','Ambas Marcam · dois ataques bons'],
  bttsn:['s','Ambas Não · visitante que não marca'],lay03:['r','Lay 0x3 · reserva']};
 const J4=['e_casa','e_o15','e_o05ht','e_lay01','e_lay10'],RM={e_casa:'h_aprov_pct',e_lay10:'liga_over25_pct',e_o05ht:'liga_media_gols',e_lay01:'dif_aprov'};
 S.forEach(st=>{const q=NM[st.id];if(q){st.nivel=q[0];st.nome=q[1];st.ativo=true;st.sombra=false;delete st._eraAtiva}
  if(J4.includes(st.id))(st.condicoes||[]).forEach(c=>{if((c.m==='h_jogos_casa'||c.m==='a_jogos_fora')&&+c.v===5)c.v=4});
  if(RM[st.id])st.condicoes=(st.condicoes||[]).filter(c=>c.m!==RM[st.id])});
 return S}
if(!LS.get('rt_mig23',false)){try{LS.set('rt_bak153',{t:Date.now(),strats:JSON.parse(JSON.stringify(strats))});/* cópia só das estratégias: o histórico não é mexido (e a chave da API não entra em cópia) */
  strats=strat153(strats);cfg.fase0=ymd(new Date());LS.set('rt_cfg',cfg);
  const aa=LS.get('rt_autoaj',null);if(aa&&typeof aa==='object'){aa.since=Date.now();aa.on=false;LS.set('rt_autoaj',aa)}
  LS.set('rt_per','all')}catch(e){console.error(e)}LS.set('rt_mig23',true)}
/* 1.68: foco em Over 0.5 HT, Lay 0x1 e Lay 0x3. Cada uma ganha uma v2 mais exigente no topo; quando a v2 passa no jogo, a v1 (base) é desconsiderada.
   As v1 não mudam de filtro (histórico e Validação continuam). Nova ordem das principais. */
const V2_ADD={e_o05ht:{m:'h_falha_marcar_casa_pct',op:'<=',v:11},e_lay01:{m:'elo_dif',op:'>=',v:200},lay03:{m:'elo_dif',op:'>=',v:200}};
const ORD168=['e_o05ht2','e_lay012','lay032','e_o05ht','e_lay01','e_casa','e_o15','e_lay10','e_o05ft'];
function strat168(S){const out=S.slice();Object.keys(V2_ADD).forEach(id=>{const b=S.find(s=>s.id===id);if(!b||S.some(s=>s.base===id))return;
  const v=JSON.parse(JSON.stringify(b));v.id=id==='lay03'?'lay032':id+(id==='e_lay01'?'2':'2');v.base=id;v.nome=String(b.nome||id).replace(/\s*·\s*reserva$/i,'')+' v2';v.ativo=true;v.sombra=false;v.nivel='p';
  v.condicoes=(v.condicoes||[]).filter(c=>c.m!==V2_ADD[id].m).concat([Object.assign({},V2_ADD[id])]);v.nota='v2 (1.68): filtros da '+(b.nome||id)+' + '+V2_ADD[id].m+' '+V2_ADD[id].op+' '+V2_ADD[id].v+'. Quando ela passa no jogo, a versão original é desconsiderada.';
  const i=out.findIndex(s=>s.id===id);out.splice(i,0,v)});
 ORD168.forEach((id,i)=>{const s=out.find(x=>x.id===id);if(s&&nivOf(s)==='p')s.prio=i+1});return out}
/* 1.69: Over 0.5 FT sai das principais (vira secundária) */
function strat169(S){const s=S.find(x=>x.id==='e_o05ft');if(s){s.nivel='s';delete s.prio}return S}
if(!LS.get('rt_mig29',false)&&LS.get('rt_mig27',false)){try{strats=strat169(strats)}catch(e){console.error(e)}LS.set('rt_mig29',true)}
if(!LS.get('rt_mig27',false)){try{LS.set('rt_bak168',{t:Date.now(),strats:JSON.parse(JSON.stringify(strats))});strats=strat168(strats)}catch(e){console.error(e)}LS.set('rt_mig27',true)}
if(!LS.get('rt_mig29',false)){try{strats=strat169(strats)}catch(e){console.error(e)}LS.set('rt_mig29',true)}
/* 1.75: o Lay 0x3 v2 ganha a descrição que as outras têm (só se o nome ainda for o original) */
if(!LS.get('rt_mig30',false)){try{const s=strats.find(x=>x.id==='lay032');if(s&&s.nome==='Lay 0x3 v2')s.nome='Lay 0x3 · favorito forte v2'}catch(e){console.error(e)}LS.set('rt_mig30',true)}
/* 1.77: Lay 0x3 · trading (saídas do método: gol do mandante, 0x0 no intervalo, gol da zebra na odd do 0x2). Entra logo depois do Lay 0x3 v2; as outras não mudam */
if(!LS.get('rt_mig31',false)){try{strats=addL03T(strats)}catch(e){console.error(e)}LS.set('rt_mig31',true)}
/* 1.79: Lay 0x3 · trading com filtro mais fechado (vinha ~1 em 3 jogos) e como secundária */
if(!LS.get('rt_mig32',false)){try{const st=strats.find(x=>x.id==='lay03t');if(st){st.nivel='s';delete st.prio;st.condicoes=JSON.parse(JSON.stringify(DEF_L03T.condicoes));st.nota=DEF_L03T.nota}}catch(e){console.error(e)}LS.set('rt_mig32',true)}
/* 1.84: entra a Over 0.5 HT · aberta; as outras não mudam */
if(!LS.get('rt_mig33',false)){try{strats=addO05HT3(strats)}catch(e){console.error(e)}LS.set('rt_mig33',true)}
LS.set('rt_strats2',strats);
const LAZY=new Set(['h_marcou_primeiro_casa_pct']);
const demo=()=>!cfg.key;
const leagueSet=()=>enabled();
const sfx=()=>demo()?'_demo':'';

