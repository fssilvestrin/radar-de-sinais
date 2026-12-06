/* ===== 1.37 · visual minimalista: menos coisa na tela, o resto recolhido =====
   Nada deixa de ser calculado: as seções só mudam de lugar ou ficam fechadas até você abrir. */
const FOLD=LS.get('rt_fold',{});
/* junta cada título (h2) com o que vem depois dele numa linha que abre e fecha; o texto explicativo vira o resumo da linha */
function foldGroup(root,key,title,nodes,sub){const d=document.createElement('details');d.className='fold';d.dataset.fold=key;if(FOLD[key])d.open=true;
 const s=document.createElement('summary');s.innerHTML='<b>'+esc(title)+'</b><span>'+esc(sub||'')+'</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
 d.appendChild(s);const b=document.createElement('div');b.className='fold-b';nodes.forEach(n=>b.appendChild(n));d.appendChild(b);
 d.addEventListener('toggle',()=>{FOLD[key]=d.open;try{LS.set('rt_fold',FOLD)}catch(e){}});return d}
function foldH2(root,prefix){const kids=[...root.children],out=[];let cur=null;
 kids.forEach(n=>{if(n.tagName==='H2'){cur={h:n,nodes:[]};out.push(cur);return}if(cur)cur.nodes.push(n)});
 out.forEach((g,i)=>{const lead=g.nodes.find(n=>n.matches&&n.matches('p.note.lead')),sub=lead?lead.textContent.trim():'',nodes=g.nodes.filter(n=>n!==lead);
  if(lead)lead.remove();const key=prefix+':'+(g.h.id||g.h.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-'));const d=foldGroup(root,key,g.h.textContent.trim(),nodes,sub);g.h.replaceWith(d)});}
function foldOpen(k){const d=document.querySelector('details.fold[data-fold="'+k+'"]');if(d){d.open=true;setTimeout(()=>d.scrollIntoView({block:'start',behavior:'smooth'}),80)}}
function minimalInit(){const T=(n,f)=>{try{f()}catch(e){logErr('visual minimalista · '+n,e)}};try{
 T('laboratório',()=>{const ana=$('#vAna'),des=$('#vDes'),bt=$('#vBt');
 /* Laboratório: validação, você × sinal e qualidade dos alertas saem de Resultados e vêm para cá, junto com o Backtest */
 const grab=h2txt=>{const H=[...des.querySelectorAll(':scope > h2')].find(h=>h.textContent.trim()===h2txt);if(!H)return[];const out=[H];let n=H.nextElementSibling;while(n&&n.tagName!=='H2'&&!n.matches('details.howto')){out.push(n);n=n.nextElementSibling}return out};
 const anchor=$('#anaToc')||ana.querySelector('.hero');const moved=[...grab('Validação das estratégias'),...grab('Você × sinal'),...grab('Qualidade dos alertas')];
 let at=anchor;moved.forEach(n=>{at.after(n);at=n});
 const btBody=[...bt.children].filter(n=>!n.classList.contains('hero'));const bh=document.createElement('h2');bh.textContent='Backtest';bh.id='btH';const bp=document.createElement('p');bp.className='note lead';bp.textContent='Suas estratégias rodadas em temporadas inteiras baixadas da API, com a parte separada para conferência fora da amostra.';
 const vs=moved.find(n=>n.tagName==='H2'&&n.textContent.trim()==='Você × sinal'),ins=[bh,bp,...btBody];
 if(vs)ins.forEach(n=>vs.before(n));else{let a2=moved.length?moved[moved.length-1]:anchor;ins.forEach(n=>{a2.after(n);a2=n})}
 foldH2(ana,'ana');
 const toc=$('#anaToc');if(toc)toc.hidden=true;$$('#vAna .subnav,#vBt .subnav').forEach(x=>x.hidden=true);
 /* Resultados: os blocos que ficaram (resultado e por estratégia) abertos de saída */
 $$('#vDes > p.note.lead').forEach(p=>p.hidden=true);const h2=[...des.querySelectorAll(':scope > h2')].find(h=>/Resultado em %/.test(h.textContent));if(h2)h2.textContent='Evolução da banca'});
 /* Estratégias: regras gerais e simulador recolhidos */
 T('estratégias',()=>{const est=$('#vEst'),estp=est.querySelector('.panel.estp');if(estp){const parts=[...estp.children].filter(n=>n.id!=='sl');const d=foldGroup(est,'est:regras','Regras gerais',parts,'comissão, copas, uma entrada por jogo, editar em JSON');estp.after(d);estp.classList.add('estp-min')}
 foldH2(est,'est')});
 /* Banca: configuração e simulador atrás de "Configurar"; o formulário atrás de "Anotar entrada" */
 T('banca',()=>{const bk=$('#vBk'),cfgP=bk.querySelector(':scope > .panel.bk-cfg');if(cfgP){const nodes=[cfgP];let n=cfgP.nextElementSibling;while(n&&!(n.tagName==='H2'&&n.id==='bkForm')){nodes.push(n);n=n.nextElementSibling}
  const d=foldGroup(bk,'bk:cfg','Configurar banca',nodes,'stake padrão, gestão de risco e simulador de sequências');(n||bk.lastElementChild).before(d)}
 const bf=$('#bkForm');if(bf){const nodes=[];let n=bf.nextElementSibling;while(n&&n.id!=='bkBody'){nodes.push(n);n=n.nextElementSibling}const d=foldGroup(bk,'bk:form','Anotar entrada',nodes,'jogo, odd, stake e resultado');d.classList.add('fold-pri');bf.replaceWith(d);const body=$('#bkBody');if(body)body.before(d)}});
 $$('#vBk .hero .sub,#vEst .hero .sub,#vAna .hero .sub,#vDes .hero .sub').forEach(x=>x.hidden=true);
 /* Hoje: "Filtrar" mostra busca, competição e estratégias */
 const fb=$('#bFilt');if(fb)fb.addEventListener('click',()=>{const on=!document.documentElement.classList.contains('filt-on');document.documentElement.classList.toggle('filt-on',on);fb.setAttribute('aria-expanded',on);if(on)setTimeout(()=>{const q=$('#q');if(q)q.focus()},30)});
 /* cards só em tela estreita */
 let lastW=innerWidth<900;addEventListener('resize',()=>{const n=innerWidth<900;if(n!==lastW){lastW=n;view=n?'cards':LS.get('rt_view','mesa');render()}});
 if(location.hash==='#backtest'||location.hash==='#analises')route();
}catch(e){logErr('visual minimalista',e)}}
minimalInit();
