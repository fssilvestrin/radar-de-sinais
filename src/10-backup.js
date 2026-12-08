/* backup automático */
const BK_SKIP=/^rt_(alive|snd_|pre_|tab_|req_|first_|bk_|tgat_|live_at|ag_|nt_|apialert_|prechk_|odds_|inj_|ag2_)/;
const idb=(()=>{let pr;const db=()=>pr||(pr=new Promise((res,rej)=>{const r=indexedDB.open('radar-db',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 return{get:async k=>{const d=await db();return new Promise(res=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)})},
  set:async(k,v)=>{const d=await db();return new Promise(res=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>res(false)})},
  keys:async()=>{const d=await db();return new Promise(res=>{try{const q=d.transaction('kv').objectStore('kv').getAllKeys();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])}catch(e){res([])}})}}})();
let bkDir=null,bkState='off',bkTimer=null;
const fsOk=()=>typeof window.showDirectoryPicker==='function';
function allKeys(){const S=new Set(Object.keys(localStorage));if(KVON){try{window.radar.kvKeys().forEach(k=>S.add(k))}catch(e){_ce(e)}Object.keys(KVM).forEach(k=>{if(KVM[k]!=null)S.add(k);else S.delete(k)})}return[...S]}
function rawPlain(k){return KVON&&HEAVY.test(k)?kvRaw(k):localStorage.getItem(k)}/* rt_cfg sai sem a chave e o token (ficam no cofre) */
function snapshotAll(){const o={};allKeys().forEach(k=>{if(k&&k.startsWith('rt_')&&!BK_SKIP.test(k)){const v=rawPlain(k);if(v!=null)o[k]=v}});
 if(o.rt_cfg&&!KVON){try{const c=JSON.parse(o.rt_cfg);delete c.key;delete c.tgToken;o.rt_cfg=JSON.stringify(c)}catch(e){_ce(e)}}
 return{app:'radar-de-sinais',versao:2,salvo:new Date().toISOString(),dados:o}}
function setBk(st){bkState=st;bkUI()}
async function bkInit(){if(DESK){setBk('desk');bkWrite();return}if(!fsOk()){setBk('nosupport');return}try{bkDir=await idb.get('dir')}catch(e){bkDir=null}
 if(!bkDir){setBk('off');return}let p='prompt';try{p=await bkDir.queryPermission({mode:'readwrite'})}catch(e){_ce(e)}setBk(p==='granted'?'on':'paused');if(p==='granted')bkSchedule()}
async function bkChoose(){try{bkDir=await window.showDirectoryPicker({id:'radar-backup',mode:'readwrite'});await idb.set('dir',bkDir);setBk('on');await bkWrite();toast('Backup ativado na pasta '+bkDir.name)}catch(e){if(e.name!=='AbortError')toast('Não deu para usar essa pasta')}}
async function bkResume(){if(!bkDir)return bkChoose();try{const p=await bkDir.requestPermission({mode:'readwrite'});setBk(p==='granted'?'on':'paused');if(p==='granted'){await bkWrite();toast('Backup reativado')}}catch(e){setBk('paused')}}
async function bkWrite(){if(bkState==='desk'){try{window.radar.save(JSON.stringify(snapshotAll()));LS.set('rt_bk_last',Date.now());bkUI()}catch(e){_ce(e)}return}
 if(bkState!=='on'||!bkDir)return;
 try{const data=JSON.stringify(snapshotAll()),last=LS.get('rt_bk_day','');
  if(last&&last!==day()){try{const old=await(await(await bkDir.getFileHandle('radar-backup.json')).getFile()).text();const w0=await(await bkDir.getFileHandle('radar-backup-dia-anterior.json',{create:true})).createWritable();await w0.write(old);await w0.close()}catch(e){_ce(e)}}
  const w=await(await bkDir.getFileHandle('radar-backup.json',{create:true})).createWritable();await w.write(data);await w.close();
  LS.set('rt_bk_last',Date.now());LS.set('rt_bk_day',day());bkUI()}catch(e){setBk('paused')}}
/* backup completo no máximo a cada 1 min (antes era a cada gravação, inclusive o placar ao vivo) */
function bkSchedule(){if(bkState!=='on'&&bkState!=='desk')return;if(bkTimer)return;bkTimer=setTimeout(()=>{bkTimer=null;bkWrite()},bkState==='desk'?60000:30000)}
window.__bkHook=k=>{if(!BK_SKIP.test(k)&&!/^rt_(stat|errlog)/.test(k))bkSchedule()};
window.addEventListener('beforeunload',()=>{if(bkTimer&&bkState==='desk'){clearTimeout(bkTimer);bkTimer=null;try{window.radar.save(JSON.stringify(snapshotAll()))}catch(e){_ce(e)}}});
function bkDownload(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshotAll())],{type:'application/json'}));a.download='radar-backup-'+day()+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)}
let bkPending=null;
async function bkPick(file,box){box=box||(DESK?'#bkInfo2':'#bkInfo');try{const j=JSON.parse(await file.text());
  if(j.app==='radar-de-sinais'&&j.tipo==='odds'&&j.dias){const n=await oddsImport(j);$(box).innerHTML='<p>Base de odds recuperada: <b>'+n.toLocaleString('pt-BR')+'</b> jogos novos somados aos que já existiam.</p>';toast('Base de odds recuperada');return}
  if(j.app!=='radar-de-sinais'||!j.dados)throw 0;bkPending=j;
  const n=Object.keys(j.dados).filter(k=>/^rt_hist/.test(k)).reduce((a,k)=>a+Object.keys(JSON.parse(j.dados[k]||'{}')).length,0);
  $(box).innerHTML='<p>Backup de <b>'+esc(new Date(j.salvo).toLocaleString('pt-BR'))+'</b> com <b>'+n+'</b> resultados no histórico. Restaurar substitui todos os dados atuais.</p><div class="row-btn"><button type="button" class="pri" data-bkok>Restaurar este backup</button><button type="button" data-bkno>Cancelar</button></div>'}
 catch(e){$(box).innerHTML='<p class="neg">Esse arquivo não é um backup do Radar de Sinais.</p>'}}
function bkRestore(){if(!bkPending)return;const cur=JSON.parse(rawGet('rt_cfg')||'{}'),own=k=>k.startsWith('rt_')&&!/^rt_(pre_|tab_|req_|errlog)/.test(k);
 const before={};allKeys().filter(own).forEach(k=>{const v=rawPlain(k);if(v!=null)before[k]=v});
 const wipe=()=>allKeys().filter(own).forEach(k=>{try{rawSet(k,null)}catch(e){_ce(e)}});
 const put=D=>{let bad=0;Object.entries(D).forEach(([k,v])=>{try{rawSet(k,v)}catch(e){bad++}});if(!kvFlush(true))bad++;return bad};
 wipe();const bad=put(bkPending.dados);
 if(bad){wipe();put(before);logErr('restaurar backup',bad+' itens não couberam');bkPending=null;toast('Não consegui restaurar tudo, então mantive os seus dados como estavam');return}
 /* 1.58: um backup de antes da 1.53 volta como estava (a troca de estratégias não roda de novo por cima dele) */
 try{if(rawGet('rt_mig23')==null)rawSet('rt_mig23','true')}catch(e){_ce(e)}
 try{const c=JSON.parse(rawGet('rt_cfg')||'{}');let ch=false;['key','tgToken','tgChat'].forEach(f=>{if(!c[f]&&cur[f]){c[f]=cur[f];ch=true}});if(ch)rawSet('rt_cfg',JSON.stringify(c))}catch(e){_ce(e)}
 location.reload()}
function diagUI(){const el=$('#diagL');if(!el)return;let ls=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);ls+=k.length+(localStorage.getItem(k)||'').length}
 let kv=0;if(KVON)try{window.radar.kvKeys().forEach(k=>kv+=(kvRaw(k)||'').length)}catch(e){_ce(e)}const mb=x=>(x/1048576).toFixed(1).replace('.',',')+' MB';
 $('#diagSp').innerHTML='<span class="dot ok"></span>Histórico, banca e base: <b>'+mb(kv)+'</b> em arquivos (sem limite) · memória interna: <b>'+mb(ls*2)+'</b> de 10 MB';
 el.innerHTML=(ERRS.length?ERRS.slice(0,15).map(x=>'<li><time>'+new Date(x.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+'</time><b>'+esc(x.onde)+'</b><span>'+esc(x.msg)+'</span></li>').join(''):'<li class="dim">Nenhum erro registrado.</li>')+(ERRQ?'<li class="dim" title="'+esc(ERRQL.slice(0,8).join(' | '))+'"><b>'+ERRQ+'</b> falhas menores tratadas nesta sessão (dados incompletos da API, leitura de cache). Passe o mouse para ver as últimas.</li>':'')}
/* 1.49: gasto de requisições por função e cobertura de xG por liga */
function lgNameOf(id){const l=LEAGUES.find(x=>x.id===id);return l?l.nome+(l.pais?' · '+l.pais:''):'Liga '+id}
function rqDiagHtml(){const o=LS.get('rt_reqcat',{}),ds=Object.keys(o).sort(),d=day(),T=o[d]||{},prev=ds.filter(x=>x!==d);
 const avg=c=>prev.length?prev.reduce((a,k)=>a+(+(o[k]||{})[c]||0),0)/prev.length:null,cats=RQCAT.filter(c=>T[c]||avg(c));
 const tot=cats.reduce((a,c)=>a+(T[c]||0),0),mx=Math.max(1,...cats.map(c=>Math.max(T[c]||0,avg(c)||0)));
 let h='<h5 class="dg-h">Requisições por função</h5>';
 h+=cats.length?'<table class="dg-t"><thead><tr><th>Função</th><th>Hoje</th><th>'+(prev.length?'Média '+prev.length+(prev.length>1?' dias':' dia'):'')+'</th><th></th></tr></thead><tbody>'+cats.sort((a,b)=>(T[b]||0)-(T[a]||0)).map(c=>{const n=T[c]||0,a=avg(c);
   return'<tr><td>'+esc(c)+'</td><td><b>'+n.toLocaleString('pt-BR')+'</b></td><td>'+(a==null?'':Math.round(a).toLocaleString('pt-BR'))+'</td><td class="dg-bar"><i style="width:'+(n/mx*100).toFixed(1)+'%"></i></td></tr>'}).join('')+'</tbody><tfoot><tr><td>Total</td><td><b>'+tot.toLocaleString('pt-BR')+'</b></td><td></td><td></td></tr></tfoot></table>':'<p class="dim">Ainda sem requisições contadas (começa a contar nesta versão).</p>';
 const L=Object.values(lgMem).filter(m=>m&&m.ids&&m.ids.length);
 h+='<h5 class="dg-h">xG disponível por liga <span class="dim">· últimos jogos de cada liga</span></h5>';
 h+=L.length?'<table class="dg-t"><tbody>'+L.map(m=>{const n=m.ids.length,x=m.ids.filter(i=>XG[i]).length,p=Math.round(x/n*100);return[p,'<tr><td>'+esc(lgNameOf(m.lid))+'</td><td><b>'+p+'%</b></td><td class="dim">'+x+' de '+n+'</td><td class="dg-bar"><i class="'+(p<50?'lo':'')+'" style="width:'+p+'%"></i></td></tr>']}).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')+'</tbody></table><p class="dim">Jogo sem xG usa os gols no lugar. Com cobertura baixa, os filtros de xG da liga ficam quase iguais aos de gols.</p>':'<p class="dim">Aparece depois da análise do dia.</p>';
 return h}
function bkOddsTxt(){const o=LS.get('rt_bkodds',null);return o?' · base de odds: '+o.n.toLocaleString('pt-BR')+' jogos, salva às '+new Date(o.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' (radar-odds.json)':''}
function bkUI(){diagUI();{const r=$('#diagRq');if(r)r.innerHTML=rqDiagHtml()}if(DESK){cloudUI();const l=LS.get('rt_bk_last',0),e2=$('#bkSt2');if(e2)e2.innerHTML='<span class="dot ok"></span>Salvando sozinho'+(l?' · último às '+new Date(l).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'')+bkOddsTxt();
  try{const inf=window.radar.info();$('#bkPath').textContent=inf.backupDir}catch(e){_ce(e)}$('#bkBar').hidden=true;return}
 const el=$('#bkSt');if(!el)return;const last=LS.get('rt_bk_last',0),t=last?new Date(last).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
 const M={on:'<span class="dot ok"></span>Salvando sozinho na pasta <b>'+esc(bkDir?.name||'')+'</b>'+(t?' · último às '+t:'')+bkOddsTxt(),paused:'<span class="dot wa"></span>Pausado: o navegador pede sua permissão de novo nesta sessão.',off:'<span class="dot"></span>Desligado.',nosupport:'<span class="dot"></span>Este navegador não deixa salvar sozinho numa pasta. Use “Baixar backup agora” de vez em quando.'};
 el.innerHTML=M[bkState]||'';
 $('#bkPick').textContent=bkState==='on'?'Trocar pasta':bkState==='paused'?'Reativar backup':'Escolher pasta';$('#bkPick').hidden=bkState==='nosupport';
 const bar=$('#bkBar');if(bar){bar.hidden=!(bkState==='paused'||(bkState==='off'&&!demo()&&!LS.get('rt_bk_nag',false)));
  bar.querySelector('span').textContent=bkState==='paused'?'Backup automático pausado. O navegador pede sua permissão uma vez por sessão.':'Ative o backup automático para não perder o histórico se o navegador for limpo.';
  bar.querySelector('button').textContent=bkState==='paused'?'Reativar':'Escolher pasta'}}


/* ===== 1.57 · backup da base de odds reais =====
   As odds ficam no banco interno do app (não entram no backup geral). Uma vez por dia elas vão para um arquivo próprio,
   radar-odds.json, na pasta de backups (e na nuvem, se ligada). Não leva chave nem token: só fixture, horário e odds.
   Para recuperar num computador novo: Ajustes → Backup → escolher o arquivo radar-odds.json (soma com o que já existe). */
async function oddsDump(){const K=(await idb.keys()).filter(k=>typeof k==='string'&&/^odds:\d{4}-\d\d-\d\d$/.test(k)).sort(),dias={};let n=0;
 for(const k of K){const db=await idb.get(k);if(db&&typeof db==='object'){dias[k.slice(5)]=db;n+=Object.keys(db).length}}
 return{app:'radar-de-sinais',tipo:'odds',versao:1,salvo:new Date().toISOString(),jogos:n,dias}}
async function oddsBackup(force){try{if(!force&&LS.get('rt_bkodds_day','')===day())return false;const o=await oddsDump();if(!o.jogos)return false;const s=JSON.stringify(o);
  if(DESK&&window.radar&&window.radar.saveOdds){window.radar.saveOdds(s)}
  else if(bkState==='on'&&bkDir){const w=await(await bkDir.getFileHandle('radar-odds.json',{create:true})).createWritable();await w.write(s);await w.close()}
  else return false;
  LS.set('rt_bkodds_day',day());LS.set('rt_bkodds',{t:Date.now(),n:o.jogos});try{bkUI()}catch(e){_ce(e)}return true}catch(e){_ce(e);return false}}
/* soma as odds de um radar-odds.json com as que já existem (o que já existe não é trocado) */
async function oddsImport(j){let n=0;for(const d in (j.dias||{})){if(!/^\d{4}-\d\d-\d\d$/.test(d))continue;const k='odds:'+d,db=(await idb.get(k))||{},add=j.dias[d]||{};let ch=false;
  for(const id in add){if(!db[id]&&add[id]&&add[id].o){db[id]=add[id];n++;ch=true}}if(ch)await idb.set(k,db)}
 try{oddsMemAt=0;await oddsLoad()}catch(e){_ce(e)}return n}
setTimeout(()=>oddsBackup(false),5*60e3);setInterval(()=>oddsBackup(false),3*3600e3);
