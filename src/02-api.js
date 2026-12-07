/* requisições */
/* a API zera o limite à meia-noite UTC (21h em Brasília): o contador segue o mesmo relógio */
/* contador de requisições: quem manda é a própria API (cabeçalho de cada resposta e o /status, que não gasta cota).
   O horário em que a API zera é aprendido quando o número dela cai; até lá, vale 00:00 UTC (21h em Brasília). */
const RQK='rt_reqc',rqReset=()=>{const m=+LS.get('rt_req_rh',0)||0,now=new Date(),b=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate(),0,m);return b>now.getTime()?b-864e5:b};
const rk=()=>RQK,rc=()=>{const o=LS.get(RQK,null);if(!o||typeof o!=='object')return 0;return o.t<rqReset()?0:(+o.n||0)};
function rcSet(n,fromApi){const o=LS.get(RQK,null)||{n:0,t:0},prev=o.t>=rqReset()?+o.n||0:0;
 if(fromApi&&o.t&&n<prev-20&&Date.now()-o.t<6*3600e3){/* a API zerou entre a última leitura e agora: guarda esse horário (UTC, em minutos, de 5 em 5) */
  const mid=new Date((o.t+Date.now())/2),mm=Math.round((mid.getUTCHours()*60+mid.getUTCMinutes())/5)*5%1440;if(Date.now()-o.t<90*60e3)LS.set('rt_req_rh',mm)}
 LS.set(RQK,{n:Math.max(0,Math.round(n)),t:Date.now()})}
const rqResetTxt=()=>{const d=new Date(rqReset()+864e5);return d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})};
function reserva(){if(demo())return 0;const now=Date.now()/1000,stm=stats(),hid=new Set(LS.get('rt_hide_'+day(),[]));
 const sg=sigs.filter(s=>!hid.has(s.k)).map(s=>{const ko=s.f.fixture.timestamp,x=stm[s.f.fixture.id];if(x&&(FIN.includes(x.s)||VOID.includes(x.s)))return null;return[Math.max(now,ko-120),ko+150*60]}).filter(x=>x&&x[1]>x[0]).sort((a,b)=>a[0]-b[0]);
 let tot=0,cur=null;for(const q of sg){if(!cur)cur=q.slice();else if(q[0]<=cur[1])cur[1]=Math.max(cur[1],q[1]);else{tot+=cur[1]-cur[0];cur=q.slice()}}if(cur)tot+=cur[1]-cur[0];
 const pre=cfg.oddsOn?[...new Set(sigs.filter(s=>!hid.has(s.k)&&s.f.fixture.timestamp-now>5*60&&!LS.get('rt_prechk_'+day()+sfx(),[]).includes(s.f.fixture.id)).map(s=>s.f.fixture.id))].length*(isPro()?5:3):0;
 const lvm=cfg.liveOn&&lvOn()?Math.max(1,+cfg.lvMin||2):0,live=!cfg.liveOn?0:lvm?Math.min(Math.ceil(tot/60/lvm)*2,Math.max(0,(+cfg.lvCap||4000)-rc())+Math.ceil(tot/60/(+cfg.liveMin||10))):Math.ceil(tot/60/(+cfg.liveMin||10));
 return live+(sg.length?2:0)+pre}
function meter(){const el=$('#req');if(demo()){el.innerHTML='<div class="rq-top"><span class="rq-l">Modo demonstração</span></div>';return}
 const n=rc(),L=+cfg.limite||100,rs=Math.min(reserva(),Math.max(0,L-n)),sob=Math.max(0,L-n-rs);el.classList.toggle('hi',n/L>.8&&n/L<=.95);el.classList.toggle('full',n/L>.95);
 el.innerHTML='<div class="rq-top"><span class="rq-l">Requisições hoje</span>'+(isPro()?'<span class="pl-mini">'+esc(planOf().nome||'Pro')+'</span>':'')+'</div><div class="rq-n"><b>'+n.toLocaleString('pt-BR')+'</b><span>de '+(+L).toLocaleString('pt-BR')+'</span></div><i><b style="width:'+Math.min(100,n/L*100)+'%"></b><u style="width:'+Math.min(100,rs/L*100)+'%"></u></i><div class="rq2">Sobram <b>'+sob.toLocaleString('pt-BR')+'</b>'+(rs?' · '+rs+' reservadas para conferir jogos':'')+'<br><span class="dim">Zera às '+rqResetTxt()+'</span></div>'}
let RPM=Math.max(1,+LS.get('rt_rpm',9)||9);var RL_WAIT=61000;const sleep=ms=>new Promise(r=>setTimeout(r,ms));let callTs=[];
/* plano da API: lê /status (não gasta requisição) e ajusta limites sozinho */
const planOf=()=>LS.get('rt_plan',null),isPro=()=>{const p=planOf();return!!p&&p.lim>100&&!demo()};
let planBusy=false,planAt=0;
async function planCheck(manual){if(demo()||planBusy)return null;if(!manual&&Date.now()-planAt<10*60000)return null;planBusy=true;planAt=Date.now();
 try{const r=await fetch(API+'status',{headers:{'x-apisports-key':cfg.key}});const j=await r.json(),R=j&&j.response&&!Array.isArray(j.response)?j.response:null;
  if(!R||!R.subscription){if(manual)toast('Não consegui ler o plano'+(j&&j.errors&&Object.keys(j.errors).length?': '+Object.values(j.errors).join(' '):''));return null}
  const old=planOf(),p={nome:String(R.subscription.plan||''),fim:R.subscription.end||'',ativo:R.subscription.active!==false,lim:+(R.requests&&R.requests.limit_day)||100,cur:+(R.requests&&R.requests.current)||0,t:Date.now()};
  LS.set('rt_plan',p);rcSet(p.cur,true);planApply(old,p,manual);planUI();meter();sideStatus();return p}
 catch(e){if(manual)toast('Não consegui verificar o plano: '+e.message);return null}finally{planBusy=false}}
function planApply(old,p,manual){const pro=p.lim>100,was=!!old&&old.lim>100;let ch=false;
 RPM=pro?Math.max(RPM,270):Math.min(RPM,9);LS.set('rt_rpm',RPM);
 if(+cfg.limite!==p.lim){cfg.limite=p.lim;ch=true}
 if(pro){if((+cfg.maxPre||90)<=90){cfg.maxPre=700;ch=true}
  ['rt_tab_blocked','rt_first_blocked','rt_evblk','rt_odds_blocked','rt_inj_blocked','rt_lu_blocked','rt_ids_blk'].forEach(k=>LS.set(k,''))}
 else if(was){if(+cfg.maxPre>90){cfg.maxPre=90;ch=true}if(+cfg.liveMin<10){cfg.liveMin=10;ch=true}}
 if(ch)LS.set('rt_cfg',cfg);
 if(pro&&!was){toast('Plano '+p.nome+' detectado: '+p.lim.toLocaleString('pt-BR')+' requisições por dia');try{deskNotify('Plano '+p.nome+' ativado','Agora o app analisa até '+cfg.maxPre+' jogos por dia, atualiza o placar a cada '+cfg.liveMin+' min e usa tabela, escalações e “marcou primeiro”.')}catch(e){_ce(e)}}
 else if(!pro&&was)toast('Voltou ao plano grátis: limites ajustados para 100 por dia')
 else if(manual)toast('Plano '+(p.nome||'?')+' · '+p.lim.toLocaleString('pt-BR')+' requisições por dia')}
function planUI(){const el=$('#planBox');if(!el)return;const p=planOf();
 if(demo()){el.innerHTML='<span class="dim">Coloque a chave para o app identificar seu plano.</span>';return}
 const pro=isPro(),fim=p&&p.fim?String(p.fim).slice(0,10).split('-').reverse().join('/'):'';
 el.innerHTML='<div class="pl-h"><span class="pl-tag'+(pro?' pro':'')+'">'+(p?esc(p.nome||'?'):'não verificado')+'</span><span>'+(p?p.lim.toLocaleString('pt-BR')+' requisições por dia'+(fim?' · vale até '+fim:''):'')+'</span><button type="button" class="sm ghost" id="planChk">Verificar agora</button></div>'+
  '<ul class="pl-l">'+[[pro,'Tabela de classificação e diferença de posições'],[pro,'Filtro “mandante marcou primeiro” (Lay 0x3)'],[pro,'Green/Red conferidos pelos gols do jogo (lances)'],[pro,'Escalações confirmadas antes do jogo'],[pro,'Modelo avançado de gols, médias da liga e artilheiros fora'],[pro,'Odds de todos os jogos analisados (base própria)'],[true,'Odds do mercado, desfalques e teste no histórico']].map(([ok,t])=>'<li class="'+(ok?'on':'')+'">'+t+'</li>').join('')+'</ul>'+
  (pro?'':'<small>Quando você assinar, o app percebe sozinho (ou clique em “Verificar agora”) e ajusta limite, jogos por dia e frequência do ao vivo.</small>')}

async function waitUntil(ms,msg,done){const el=$('#info'),prev=el.textContent,end=Date.now()+ms;while(Date.now()<end&&!(done&&done())){el.textContent=msg+' '+Math.ceil((end-Date.now())/1000)+'s';await sleep(500)}el.textContent=prev}
async function throttle(){for(;;){const now=Date.now();callTs=callTs.filter(t=>now-t<60000);if(callTs.length<RPM)break;await waitUntil(60000-(now-callTs[0])+500,'Respeitando o limite por minuto da API, continuo em',()=>callTs.filter(t=>Date.now()-t<60000).length<RPM)}callTs.push(Date.now())}
/* 1.49: quanto cada função gasta da cota (por dia, últimos 7 dias) */
const RQCAT=['Jogos do dia','Estatísticas dos times','xG','Odds antes do jogo','Fechamento','Escalações e desfalques','Ao vivo','Resultados','Backtest','Outros'];
function rqCls(p){return/lineups|injuries/.test(p)?'Escalações e desfalques':/^odds\/live/.test(p)?'Ao vivo':/^odds/.test(p)?'Odds antes do jogo':/fixtures\?date/.test(p)?'Jogos do dia':/fixtures\?league|topscorers/.test(p)?'Backtest':/team=|standings|teams\/statistics|predictions|fixtures\?ids/.test(p)?'Estatísticas dos times':'Outros'}
function rqCount(tag){try{const o=LS.get('rt_reqcat',{}),d=day(),D=o[d]||(o[d]={});D[tag]=(D[tag]||0)+1;Object.keys(o).sort().slice(0,-7).forEach(k=>delete o[k]);LS.set('rt_reqcat',o)}catch(e){_ce(e)}}
async function api(path,retry,tag){
 if(rc()>=cfg.limite){apiAlert('limit');throw new Error('Limite de '+cfg.limite+' requisições de hoje atingido. A API zera à meia-noite UTC (21h em Brasília).')}
 await throttle();rcSet(rc()+1);rqCount(tag||rqCls(path));meter();quotaCheck();
 let r;try{/* tempo-limite de 20 s: uma conexão presa não trava a análise */const ac=new AbortController(),to=setTimeout(()=>ac.abort(),20000);try{r=await fetch(API+path,{headers:{'x-apisports-key':cfg.key},signal:ac.signal})}finally{clearTimeout(to)}}catch(e){if(e&&e.name==='AbortError')logErr('API','sem resposta em 20 s: '+path.split('?')[0]);
  if(!retry){callTs=Array(RPM).fill(Date.now());await waitUntil(61000,'A API pediu uma pausa (limite por minuto), tento de novo em');return api(path,true,tag)}
  apiNetFail();throw new Error('Não consegui falar com a API-Football — sem internet ou o navegador bloqueou a chamada.')}
 {const ml=+r.headers.get('x-ratelimit-limit'),dl=+r.headers.get('x-ratelimit-requests-limit');
  if(ml>0){const nr=Math.max(1,ml>=30?Math.floor(ml*.9):ml-1);if(nr!==RPM){RPM=nr;LS.set('rt_rpm',nr)}}
  if(dl>0&&dl!==+cfg.limite)planCheck(false);
  const rem=r.headers.get('x-ratelimit-requests-remaining');if(rem!=null&&isFinite(+rem)){rcSet((dl>0?dl:cfg.limite)-(+rem),true);meter()}}
 if(r.status===429&&!retry){callTs=Array(RPM).fill(Date.now());await waitUntil(61000,'A API pediu uma pausa (limite por minuto), tento de novo em');return api(path,true)}
 if(!r.ok){if(r.status===401||r.status===403)apiAlert('key');logErr('API',r.status+' em '+path.split('?')[0]);throw new Error('A API respondeu com erro '+r.status+'.')}
 const j=await r.json(),er=j.errors;
 if(er&&(Array.isArray(er)?er.length:Object.keys(er).length)){const tx=Object.keys(er).join(' ')+' '+Object.values(er).join(' ');
  /* 1.49.1: limite por minuto ("rateLimit" / "per minute") não é o limite do dia: espera e tenta de novo, sem aviso */
  if(/ratelimit|per minute|too many/i.test(tx)){logErr('API','limite por minuto ('+path.split('?')[0]+')'+(retry?', de novo após a pausa':', tento de novo em 1 min'));
   if(!retry){callTs=Array(RPM).fill(Date.now());await waitUntil(RL_WAIT,'A API pediu uma pausa (limite por minuto), tento de novo em');return api(path,true,tag)}}
  /* limite do dia: só avisa se a API disser que é do dia ou se o contador estiver mesmo no fim */
  else if(/requests|limit/i.test(tx)){if(/for the day|daily|per day/i.test(tx)||rc()>=(+cfg.limite||100)*.98)apiAlert('limit');else logErr('API','aviso de limite com cota sobrando ('+rc()+' de '+cfg.limite+'): '+Object.values(er).join(' '))}
  else if(/token|key|account|subscription|suspend/i.test(tx))apiAlert('key');throw new Error('API-Football: '+Object.values(er).join(' · '))}
 return j.response||[];
}

