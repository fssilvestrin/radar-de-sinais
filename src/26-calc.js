/* 1.78: Calculadora de trading (aba Operar → Calculadora). Três modos:
   Back/Lay  → quanto apostar no lay para sair de um back, e o resultado travado
   Lay/Back  → quanto apostar no back para sair de um lay (pela responsabilidade)
   Lay 0x3   → método do Lay 0x3 · trading: razão 0x3 ÷ 0x2, red em greens e os três cenários
   Usa a unidade que a pessoa digitar (não lê nem mostra a banca). Comissão vem dos Ajustes; dá para mudar só aqui. */
const CQ_F={
 bl:[['ob','Odd back','Odd de entrada em back'],['sb','Stake back','Stake de entrada do back'],['ol','Odd lay','Odd de saída em lay']],
 lb:[['ol','Odd lay','Odd de entrada em lay'],['rl','Responsabilidade','Quanto você arriscou no lay'],['ob','Odd back','Odd de saída em back']],
 t3:[['o3','Odd do 0x3','Odd de entrada em lay, antes do jogo'],['o2','Odd do 0x2','Odd do 0x2 antes do jogo (onde você sai se a zebra marcar)'],['oh','Odd do 0x3 no intervalo','Para calcular o green parcial no 0x0 (opcional)']]};
const CQ_IDEAL=2.2,CQ_LIM=2.7;
function cqSt(){const d={m:'bl',v:{},cm:null};const s=LS.get('rt_calc',null);return s&&typeof s==='object'?Object.assign(d,s,{v:Object.assign({},s.v||{})}):d}
function cqNum(x){const n=parseFloat(String(x==null?'':x).trim().replace(/\s/g,'').replace(',','.'));return isFinite(n)?n:NaN}
function cqFmt(x,d=2){return isFinite(x)?x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}):'—'}
function cqSg(x,d=2){return isFinite(x)?(x>0.004?'+':x<-0.004?'−':'')+cqFmt(Math.abs(x),d):'—'}
function cqCom(st){const c=st.cm!=null&&st.cm!==''?+st.cm:(+cfg.comissao||0);return isFinite(c)&&c>=0&&c<100?c:0}
/* contas puras (testadas) */
function cqCalc(m,v,com){const c=(com||0)/100,net=x=>x>0?x*(1-c):x,o={};
 if(m==='bl'){const ob=cqNum(v.ob),sb=cqNum(v.sb),ol=cqNum(v.ol);if(!(ob>1&&sb>0&&ol>1))return null;
  o.stake=ob*sb/ol;o.pl=net(o.stake-sb);o.pct=o.pl/sb*100;o.resp=o.stake*(ol-1);return o}
 if(m==='lb'){const ol=cqNum(v.ol),rl=cqNum(v.rl),ob=cqNum(v.ob);if(!(ol>1&&rl>0&&ob>1))return null;
  const s=rl/(ol-1);o.lay=s;o.stake=s*ol/ob;o.pl=net(s-o.stake);o.pct=o.pl/rl*100;return o}
 if(m==='t3'){const o3=cqNum(v.o3),o2=cqNum(v.o2),oh=cqNum(v.oh);if(!(o3>1&&o2>1))return null;
  const g=1-c;o.R=o3/o2;o.redG=(o.R-1)/g;o.green=g*100;o.red=-(o.R-1)*100;o.part=oh>o3?(1-o3/oh)*g*100:null;
  o.min2=o3/CQ_IDEAL;o.sem=o.R<=CQ_IDEAL?'g':o.R<=CQ_LIM?'y':'r';return o}
 return null}
function cqRow(l,val,cls,copy){return'<div class="cq-row '+(cls||'')+'"><span>'+l+'</span><b>'+val+(copy!=null?'<button type="button" class="cq-cp" data-cp="'+esc(copy)+'" title="Copiar" aria-label="Copiar '+esc(l.toLowerCase())+'"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg></button>':'')+'</b></div>'}
/* os campos de cada modo ficam guardados separados ("bl.ob", "t3.o3"...) */
function cqVals(st){const w={};for(const k in st.v){const p=k.split('.');if(p[0]===st.m&&p.length===2)w[p[1]]=st.v[k]}return w}
function cqRes(){const st=cqSt(),el=$('#cqR');if(!el)return;const com=cqCom(st),r=cqCalc(st.m,cqVals(st),com);
 if(!r){el.innerHTML='<p class="cq-nt">Preencha os campos para ver o resultado.</p>';return}
 const cl=x=>x>0.004?'g':x<-0.004?'r':'',cp=x=>(Math.round(x*100)/100).toFixed(2).replace('.',',');let h='';
 if(st.m==='bl')h=cqRow('Stake do lay',cqFmt(r.stake),'g',cp(r.stake))+cqRow('Perda/Lucro',cqSg(r.pl)+' ('+cqSg(r.pct)+'%)',cl(r.pl))+'<p class="cq-nt">Responsabilidade do lay: '+cqFmt(r.resp)+'</p>';
 if(st.m==='lb')h=cqRow('Stake do back',cqFmt(r.stake),'g',cp(r.stake))+cqRow('Perda/Lucro',cqSg(r.pl)+' ('+cqSg(r.pct)+'% da responsabilidade)',cl(r.pl))+'<p class="cq-nt">Stake do lay de entrada: '+cqFmt(r.lay)+'</p>';
 if(st.m==='t3'){const tx={g:'entrar',y:'apertado',r:'não entrar'}[r.sem];
  h=cqRow('Razão 0x3 ÷ 0x2',cqFmt(r.R)+' · '+tx,r.sem)+cqRow('O red vale',cqFmt(r.redG,1)+' green','')+cqRow('Odd mínima do 0x2 para entrar',cqFmt(r.min2,1),'')+'<div class="cq-sep"></div>'
   +cqRow('Mandante marca 1º',cqSg(r.green,1)+'%','g')+cqRow('0x0 no intervalo',r.part==null?'—':cqSg(r.part,1)+'%',r.part==null?'':'g')+cqRow('Zebra marca 1º',cqSg(r.red,1)+'%','r')
   +'<p class="cq-nt">Em % da stake do lay. Até '+cqFmt(CQ_IDEAL,1)+' entra, de '+cqFmt(CQ_IDEAL,1)+' a '+cqFmt(CQ_LIM,1)+' é apertado, acima de '+cqFmt(CQ_LIM,1)+' não entra.</p>'}
 el.innerHTML=h;el.querySelectorAll('.cq-cp').forEach(b=>b.onclick=()=>{const t=b.dataset.cp;const ok=()=>{b.classList.add('ok');setTimeout(()=>b.classList.remove('ok'),1200)};try{(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(ok,()=>{const x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();try{document.execCommand('copy')}catch(e){}x.remove();ok()})}catch(e){_ce(e)}})}
function cqCmTxt(){const st=cqSt(),el=$('#cqC');if(!el)return;const own=st.cm!=null&&st.cm!=='';
 el.innerHTML=own?'Comissão de <input type="text" inputmode="decimal" id="cqCm" class="cq-ci" value="'+esc(String(st.cm).replace('.',','))+'">% só nesta calculadora · <button type="button" id="cqCmR">usar a dos Ajustes ('+cqFmt(+cfg.comissao||0,1)+'%)</button>'
  :'Comissão de '+cqFmt(+cfg.comissao||0,1)+'% (dos Ajustes) · <button type="button" id="cqCmE">mudar só aqui</button>';
 const i=$('#cqCm');if(i)i.oninput=()=>{const s=cqSt();s.cm=i.value.trim()===''?'':cqNum(i.value);if(!isFinite(s.cm))s.cm='';LS.set('rt_calc',s);cqRes()};
 const e=$('#cqCmE');if(e)e.onclick=()=>{const s=cqSt();s.cm=+cfg.comissao||0;LS.set('rt_calc',s);cqCmTxt();cqRes();const j=$('#cqCm');if(j){j.focus();j.select()}};
 const rr=$('#cqCmR');if(rr)rr.onclick=()=>{const s=cqSt();s.cm=null;LS.set('rt_calc',s);cqCmTxt();cqRes()}}
function cqUI(){const st=cqSt(),F=$('#cqF');if(!F)return;
 $$('#cqM button').forEach(b=>{b.setAttribute('aria-checked',b.dataset.cm===st.m?'true':'false');b.onclick=()=>{const s=cqSt();s.m=b.dataset.cm;LS.set('rt_calc',s);cqUI()}});
 F.innerHTML=CQ_F[st.m].map(([k,l,h])=>'<div class="fld cq-f"><label for="cq_'+k+'">'+l+'</label><input type="text" inputmode="decimal" autocomplete="off" id="cq_'+k+'" data-k="'+k+'" value="'+esc(st.v[st.m+'.'+k]??'')+'"><small>'+h+'</small></div>').join('');
 F.querySelectorAll('input').forEach(i=>i.oninput=()=>{const s=cqSt();s.v[s.m+'.'+i.dataset.k]=i.value;LS.set('rt_calc',s);cqRes()});
 cqCmTxt();cqRes()}
/* se o app abriu direto na calculadora, a rota rodou antes deste módulo */
if(location.hash==='#calc'){try{cqUI()}catch(e){_ce(e)}}
