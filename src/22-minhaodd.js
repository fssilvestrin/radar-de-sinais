/* ===== 1.54 · Minha odd no card =====
   No card (e no painel do jogo na mesa) entra uma 4ª coluna: você digita a odd em que entrou e a stake (% da banca,
   já sugerida pelo app) e a entrada vai para a Banca ligada ao sinal. O resultado entra sozinho quando o jogo é conferido
   (inclusive as saídas dos lays e do Over 0.5 FT). Depois de anotada, a coluna mostra a odd e a stake, com um botão para corrigir.
   (function: este arquivo é lido depois da primeira montagem da tela; o estado fica guardado na própria função) */
function moSt(){return moSt.s||(moSt.s={edit:{},draft:{},open:{}})}
/* 1.63: alternativa ("também passou") recolhida: só o nome; um clique abre odds e Minha odd */
/* 1.65: com entrada anotada abre aberta, mas a setinha recolhe também (open: 1 aberta, 0 recolhida) */
function altOpen(s){try{const o=moSt().open[s.k];return o===1||(o!==0&&bets().some(x=>x.k===s.k))}catch(e){return false}}
function altBet(s){try{const b=bets().find(x=>x.k===s.k);return b&&+b.oi>1?'<span class="alt-in">Entrei a '+oddBR(+b.oi)+'</span>':''}catch(e){return''}}
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-altt]');if(!t)return;e.preventDefault();e.stopPropagation();const k=t.dataset.altt,M=moSt(),op=t.getAttribute('aria-expanded')==='true';
 M.open[k]=op?0:1;render()},true);
function moNum(v){const x=parseFloat(String(v??'').trim().replace(',','.'));return isFinite(x)?x:null}
function moFmt(x,d){return x==null?'':String(Math.round(x*Math.pow(10,d??2))/Math.pow(10,d??2)).replace('.',',')}
function moStakeDef(s,O){try{const o=O&&(O.now>1?O.now:O.lim>1?O.lim:null);if(o>1&&s.f){const v=stakeOf(s,o);if(v>0)return v}}catch(e){_ce(e)}const C=bkCfg();return isLay(s.st)?+C.lay||5:+C.stake||2}
function moCell(s,h,O){try{if(!s||!s.st||!s.k)return'';const k=s.k,M=moSt(),b=bets().find(x=>x.k===k),lay=isLay(s.st),ek=esc(k);
  if(b&&!M.edit[k])return'<div class="oc mo"><small>Entrei a<button type="button" class="mo-ed" data-moe="'+ek+'" aria-label="Corrigir a entrada" title="Corrigir a odd ou a stake">'+IC('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>','i-ed')+'</button></small><b>'+oddBR(+b.oi)+'</b><em>'+moFmt(+b.st,2)+'% da banca'+(lay?' (resp.)':'')+'</em>'+moSaiHtml(k,b)+'</div>';
  const d=M.draft[k]||{},od=d.o!=null?d.o:b?moFmt(+b.oi,2):'',sd=d.st!=null?d.st:moFmt(b?+b.st:moStakeDef(s,O),1),ph=O&&O.now>1?oddBR(O.now):'odd';
  return'<div class="oc mo ed"><small>'+(b?'Corrigir entrada':'Minha odd')+'</small><span class="mo-f"><input type="text" inputmode="decimal" data-mo="'+ek+'" value="'+esc(od)+'" placeholder="'+esc(ph)+'" aria-label="Odd em que você entrou"><button type="button" class="sm" data-mob="'+ek+'">'+(b?'Salvar':'Anotar')+'</button></span>'+
   '<label class="mo-s">Stake <input type="text" inputmode="decimal" data-mos="'+ek+'" value="'+esc(sd)+'" aria-label="Stake em % da banca">% '+(lay?'resp.':'banca')+'</label>'+
   (b?'<span class="mo-a"><button type="button" class="lnk" data-mox="'+ek+'">Remover</button><button type="button" class="lnk" data-moc="'+ek+'">Cancelar</button></span>':'')+'<i class="mo-err" data-moerr="'+ek+'" hidden></i></div>'}
 catch(e){_ce(e);return''}}
/* 1.70: odd de saída no card quando o cenário de saída aconteceu */
function moSaiHtml(k,b){try{if(b.oo>1)return'<em class="mo-so">Saí a '+oddBR(+b.oo)+'</em>';if(typeof saiuDe!=='function'||!saiuDe(k))return'';const ek=esc(k);
 return'<span class="mo-f mo-sf"><input type="text" inputmode="decimal" data-moso="'+ek+'" placeholder="odd de saída" aria-label="Odd em que você saiu"><button type="button" class="sm" data-mosx="'+ek+'">Anotar saída</button></span><i class="mo-err" data-moerr="'+ek+'" hidden></i>'}catch(e){_ce(e);return''}}
function moQ(attr,k){return document.querySelector('['+attr+'="'+CSS.escape(k)+'"]')}
function moErr(k,t){const e=moQ('data-moerr',k);if(e){e.textContent=t;e.hidden=!t}}
function moSave(k){const io=moQ('data-mo',k),is=moQ('data-mos',k),o=moNum(io&&io.value),st=moNum(is&&is.value);
 if(!(o>=1.01&&o<=1000)){moErr(k,'Digite a odd (ex.: 1,30)');if(io)io.focus();return}
 if(!(st>0&&st<=100)){moErr(k,'Stake entre 0 e 100%');if(is)is.focus();return}
 const B0=bets(),prev=B0.find(x=>x.k===k),old=prev?JSON.parse(JSON.stringify(prev)):null;
 const b=enterBet(k,o,'card');if(!b){moErr(k,'Não deu para anotar este sinal');return}
 const B=bets(),x=B.find(q=>q.k===k);if(x){x.oi=o;x.st=Math.round(st*100)/100;LS.set(BTK,B)}betsSync();
 const M=moSt();delete M.edit[k];delete M.draft[k];
 let warn='';try{const s=(sigs||[]).find(q=>q.k===k),st0=s?s.st:strats.find(q=>q.id===String(k).split(':')[1]),lim=st0?(+st0.odd_media>1?+st0.odd_media:isLay(st0)?layOdd(st0):null):null;
  if(lim&&(isLay(st0)?o>lim:o<lim))warn=' · odd pior que o seu limite ('+oddBR(lim)+')'}catch(e){_ce(e)}
 render();try{bankUI()}catch(e){_ce(e)}
 undoToast((old?'Entrada corrigida: ':'Anotada na banca: ')+oddBR(o)+' · '+moFmt(st,2)+'%'+warn,()=>{const L=bets().filter(q=>q.k!==k);if(old)L.push(old);LS.set(BTK,L);render();try{bankUI()}catch(e){_ce(e)}})}
function moDel(k){const B=bets(),old=B.find(x=>x.k===k);if(!old)return;LS.set(BTK,B.filter(x=>x.k!==k));const M=moSt();delete M.edit[k];delete M.draft[k];render();try{bankUI()}catch(e){_ce(e)}
 undoToast('Entrada removida da banca',()=>{const L=bets();L.push(old);LS.set(BTK,L);render();try{bankUI()}catch(e){_ce(e)}})}
/* captura: os cliques e as teclas dentro do campo não abrem nem fecham o card */
document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest)return;const c=t.closest('.oc.mo');if(!c)return;e.stopPropagation();
 const a=t.closest('[data-mob],[data-moe],[data-mox],[data-moc],[data-mosx]');if(!a)return;e.preventDefault();const M=moSt();
 if(a.dataset.mob!=null)moSave(a.dataset.mob);
 else if(a.dataset.moe!=null){M.edit[a.dataset.moe]=1;render();setTimeout(()=>{const q=moQ('data-mo',a.dataset.moe);if(q){q.focus();q.select()}},0)}
 else if(a.dataset.mox!=null)moDel(a.dataset.mox);
 else if(a.dataset.mosx!=null){moSai(a.dataset.mosx)}
 else if(a.dataset.moc!=null){delete M.edit[a.dataset.moc];delete M.draft[a.dataset.moc];render()}},true);
document.addEventListener('keydown',e=>{const t=e.target;if(!t||!t.dataset||(t.dataset.mo==null&&t.dataset.mos==null))return;e.stopPropagation();
 if(e.key==='Enter'){e.preventDefault();moSave(t.dataset.mo??t.dataset.mos)}
 else if(e.key==='Escape'){const k=t.dataset.mo??t.dataset.mos,M=moSt();delete M.draft[k];if(bets().some(x=>x.k===k)){delete M.edit[k]}t.blur();render()}},true);
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.dataset)return;const k=t.dataset.mo??t.dataset.mos;if(k==null)return;const M=moSt(),d=M.draft[k]=M.draft[k]||{};if(t.dataset.mo!=null)d.o=t.value;else d.st=t.value;moErr(k,'')},true);
/* a tela se atualiza sozinha (ao vivo, relógio): quem estiver digitando não perde o foco nem o que digitou */
(function(){const R=render;render=function(){const a=document.activeElement,mk=a&&a.dataset?(a.dataset.mo!=null?['data-mo',a.dataset.mo]:a.dataset.mos!=null?['data-mos',a.dataset.mos]:null):null;let ss=null;try{if(mk)ss=[a.selectionStart,a.selectionEnd]}catch(e){}
 const r=R.apply(this,arguments);if(mk){const q=moQ(mk[0],mk[1]);if(q&&q!==a){q.focus();try{if(ss)q.setSelectionRange(ss[0],ss[1])}catch(e){}}}return r}})();
