/* ===== 1.73 · Aba Quase sinais =====
   Jogos barrados por um único filtro de uma estratégia ligada (fora da sombra), de ontem, hoje e da prévia de amanhã.
   Ninguém entra neles: o Green/Red e o lucro em % da banca são hipotéticos e não entram no Hoje, no Desempenho nem na Banca.
   Fontes: rt_games (jogos analisados ainda sem resultado), rt_base (jogos encerrados e conferidos) e a prévia de amanhã.
   (var/function: este arquivo é lido depois da primeira montagem da tela) */
var qsDay='t',qsSt=[],qsRs='';
/* valor do jogo no filtro que barrou: [valor, operador, corte] */
function nvOf(c,v){const x=c.m==='merc_casa'?(v.merc_casa??v.prob_casa):v[c.m];return[x==null||!isFinite(+x)?null:Math.round(+x*100)/100,c.op,c.v]}
function qsNum(x,m){if(x==null||!isFinite(+x))return'—';const r=Math.round(+x*100)/100;return String(r).replace('.',',')+(isP(m)?'%':'')}
function qsGap(val,op,thr,m){const L=(typeof LBL!=='undefined'&&LBL[m])||m;
 if(val==null)return{lbl:L,txt:'',prox:null};
 const t0=Array.isArray(thr)?thr:[thr];if(thr==null||t0.some(x=>x==null||!isFinite(+x)))return{lbl:L,txt:qsNum(val,m),prox:null};
 let gap=null,need='';
 if(op==='>='||op==='>'){gap=+thr-val;need=(op==='>='?'≥ ':'> ')+qsNum(thr,m)}
 else if(op==='<='||op==='<'){gap=val-+thr;need=(op==='<='?'≤ ':'< ')+qsNum(thr,m)}
 else if(op==='entre'){gap=val<+t0[0]?+t0[0]-val:val-+t0[1];need='entre '+qsNum(t0[0],m)+' e '+qsNum(t0[1],m)}
 else need=(op==='!='?'diferente de ':'igual a ')+qsNum(thr,m);
 let txt=qsNum(val,m)+' · precisa '+need;
 if(gap!=null&&gap>=0){const g=Math.round(gap*100)/100;txt+=' · faltou '+(g===0?'muito pouco':String(g).replace('.',',')+(isP(m)?' pts':''))}
 const base=Math.abs(+t0[0])||Math.abs(+t0[1]||0)||1,prox=gap==null?null:Math.max(.05,Math.min(1,1-Math.abs(gap)/base));
 return{lbl:L,txt,prox}}
/* nome do jogo: guardado no registro; nos registros antigos, procura no cache de jogos do dia e nos sinais */
function qsName(fid,d,rec,cache){if(rec&&rec.j)return rec.j;
 try{if(!cache.fx){const c=LS.get('rt_pre_'+d+sfx(),null);cache.fx=new Map(((c&&c.fx)||[]).map(f=>[f.fixture.id,f.teams.home.name+' x '+f.teams.away.name]))}const n=cache.fx.get(+fid);if(n)return n}catch(e){_ce(e)}
 try{if(!cache.h){cache.h=new Map();Object.values(hist()).forEach(e=>{if(e&&e.fid!=null&&e.j)cache.h.set(+e.fid,e.j)})}const n=cache.h.get(+fid);if(n)return n}catch(e){_ce(e)}
 return null}
function qsDate(dk){return dk==='n'?tmrDay():dk==='y'?yDay():day()}
/* itens do dia: um por jogo × estratégia barrada */
function qsItems(dk){const d=qsDate(dk),out=[],cache={},okS=st=>st&&st.ativo&&!st.sombra;
 if(dk==='n'){const c=LS.get(TMK(),null);if(!c||!c.fx)return null;const act=strats.filter(s=>s.ativo);
  c.fx.forEach(f=>{const x=c.x&&c.x[f.fixture.id];if(!x)return;const v=unpackV(x);let pk={keep:[],drop:[]};try{pk=pickHits(act.filter(st=>okSt(st,v)),v)}catch(e){_ce(e)}
   act.forEach(st=>{if(!okS(st)||pk.keep.includes(st)||(pk.drop||[]).some(q=>q.st===st))return;try{if(!okSt(st,v)&&st.condicoes.every(c=>test(c,v)))return}catch(e){_ce(e)}
    const fl=st.condicoes.filter(c=>!test(c,v));if(fl.length!==1)return;const nv=nvOf(fl[0],v);
    out.push({fid:f.fixture.id,d,ts:f.fixture.timestamp,j:f.teams.home.name+' x '+f.teams.away.name,lg:(f.league&&f.league.label)||lgName(f),st,m:fl[0].m,val:nv[0],op:nv[1],thr:nv[2],stat:'pj',sc:null,mn:null,odd:null,pl:null})})});
  return out}
 const reg=LS.get(GK(),{}),base=LS.get(BK2(),{}),stm=stats(),seen=new Set();
 const add=(fid,rec,fin)=>{if(!rec||rec.d!==d||!rec.nm)return;Object.entries(rec.nm).forEach(([sid,m])=>{const st=strats.find(s=>s.id===sid);if(!okS(st))return;const key=fid+':'+sid;if(seen.has(key))return;seen.add(key);
  const c=(st.condicoes||[]).find(q=>q.m===m),nv=rec.nv&&rec.nv[sid];let val=nv?nv[0]:null,op=nv?nv[1]:c&&c.op,thr=nv?nv[2]:c&&c.v;
  if(val==null&&rec.x){const v=unpackV(rec.x);const x=m==='merc_casa'?(v.merc_casa??v.prob_casa):v[m];if(x!=null)val=x}
  let stat='pj',sc=null,mn=null;
  if(fin){const r=rec.res&&rec.res[sid];stat=r==='g'||r==='r'?r:'fim';sc=rec.sc&&rec.sc[0]!=null?[rec.sc[0],rec.sc[1]]:null}
  else{const z=stm[fid];if(z&&LIVE.includes(z.s)){stat='lv';mn=z.e;sc=[z.h,z.a]}else if(z&&FIN.includes(z.s)){stat='fim';sc=[z.h,z.a]}}
  let odd=null,pl=null;try{odd=oddOfEntry({s:sid,d,fid:+fid})}catch(e){_ce(e)}
  if(stat==='g'||stat==='r'){try{const q=sigPL('qs:'+fid+':'+sid,{s:sid,d,fid:+fid,r:stat,pl:rec.rp&&rec.rp[sid]!=null?rec.rp[sid]:null},[]);pl=q?q.pl:null}catch(e){_ce(e)}}
  out.push({fid:+fid,d,ts:rec.ts||null,j:qsName(fid,d,rec,cache),lg:rec.lg||'',st,m,val,op,thr,stat,sc,mn,odd,pl})})};
 Object.entries(base).forEach(([fid,rec])=>add(fid,rec,true));
 Object.entries(reg).forEach(([fid,rec])=>add(fid,rec,false));
 return out}
function qsStChip(it){const sc=it.sc?it.sc[0]+'–'+it.sc[1]:'';
 if(it.stat==='g')return'<span class="qs-r g">Green'+(sc?' · '+sc:'')+'</span>';
 if(it.stat==='r')return'<span class="qs-r r">Red'+(sc?' · '+sc:'')+'</span>';
 if(it.stat==='lv')return'<span class="qs-r lv">'+(it.mn!=null?it.mn+"' · ":'Ao vivo · ')+(sc||'')+'</span>';
 if(it.stat==='fim')return'<span class="qs-r pd" title="Encerrado; o Green/Red aparece depois de Conferir resultados">Encerrado'+(sc?' · '+sc:'')+'</span>';
 return'<span class="qs-r pd">A jogar</span>'}
function qsRow(it){const G=qsGap(it.val,it.op,it.thr,it.m),hr=it.ts?hm(it.ts):'—',nm=(it.j||'Jogo '+it.fid).split(' x ');
 return'<div class="qs-row" data-fid="'+it.fid+'"><span class="qs-h">'+esc(hr)+'</span>'+
  '<span class="qs-j"><b>'+esc(nm[0]||'')+(nm[1]?' × '+esc(nm[1]):'')+'</b><small>'+esc(it.lg||'')+'</small></span>'+
  '<span class="qs-s"><span class="qs-sn"><i class="cd" style="background:'+scol(it.st)+'"></i>'+esc(it.st.nome)+'</span><span class="qs-why"> · barrou: '+esc(G.lbl)+'</span>'+
  (G.txt?'<small>'+esc(G.txt)+'</small>':'<small class="dim">sem o valor guardado</small>')+(G.prox!=null?'<span class="qs-bar" title="Quanto mais cheia, mais perto do corte"><i style="width:'+Math.round(G.prox*100)+'%"></i></span>':'')+'</span>'+
  '<span class="qs-o" title="Odd do mercado antes do jogo">'+(it.odd>1?esc(oddBR(it.odd)):'—')+'</span>'+
  '<span class="qs-res">'+qsStChip(it)+(it.pl!=null?'<small class="'+(it.pl>0?'pos':it.pl<0?'neg':'')+'">'+esc(plTxt(it.pl))+'</small>':'')+'</span></div>'}
/* "Filtros que mais barram": últimos 30 dias */
function nmTable(){const el=$('#nmB');if(!el)return;const lim=ymd(new Date(Date.now()-30*864e5)),B=Object.values(LS.get(BK2(),{})).filter(x=>x&&x.d>=lim),
  A=Object.values(hist()).filter(e=>e&&e.d>=lim&&contaNoDia(e)&&(e.r==='g'||e.r==='r')),R=[];
 strats.filter(s=>s.ativo&&!s.sombra).forEach(s=>{const sg=A.filter(x=>x.s===s.id),sgA=sg.length?sg.filter(x=>x.r==='g').length/sg.length*100:null,by={};
  B.forEach(x=>{const m=x.nm&&x.nm[s.id];if(!m||!x.res||!x.res[s.id])return;(by[m]=by[m]||{n:0,g:0});by[m].n++;if(x.res[s.id]==='g')by[m].g++});
  Object.entries(by).forEach(([m,o])=>R.push({s,m,n:o.n,g:o.g,sgA,sgN:sg.length}))});
 R.sort((a,b)=>b.n-a.n||a.s.nome.localeCompare(b.s.nome));
 el.closest('table').querySelector('thead').hidden=!R.length;
 el.innerHTML=R.length?R.map(r=>{const acc=r.g/r.n*100;let lt,cls;
  if(r.n<15){lt='Poucos jogos ainda';cls=''}else if(r.sgA==null){lt='Sem sinais para comparar';cls=''}else if(acc>=r.sgA-2){lt='Filtro pode estar rígido demais';cls='wa'}else if(acc<=r.sgA-10){lt='Filtro está ajudando';cls='ok'}else{lt='Diferença pequena';cls=''}
  return'<tr><td><span class="nm">'+esc(r.s.nome)+'</span></td><td>'+esc(LBL[r.m]||r.m)+'</td><td class="num">'+r.n+'</td><td class="num big">'+Math.round(acc)+'%</td><td class="num">'+pc0(r.sgA)+(r.sgN?' <small class="dim">n='+r.sgN+'</small>':'')+'</td><td><span class="sit '+cls+'">'+lt+'</span></td></tr>'}).join('')
  :'<tr><td colspan="6" class="dim">Ainda sem quase sinais conferidos nos últimos 30 dias. Os números aparecem quando os jogos barrados terminarem.</td></tr>'}
function qsUI(){const sec=$('#vQs');if(!sec)return;const dk=qsDay,d=qsDate(dk);
 $$('#qsDays button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.qd===dk)));
 {const dt=new Date(d+'T12:00');$('#qsDt').textContent=dt.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+(dk==='n'?' · prévia':dk==='y'?' · dia encerrado':'')}
 {const ag=$('#allG');if(ag)ag.hidden=dk!=='t'}
 const I0=qsItems(dk),I=(I0||[]).slice().sort((a,b)=>(a.ts||0)-(b.ts||0)||a.st.nome.localeCompare(b.st.nome));
 /* resumo do dia (sem filtros) */
 {const n=I.length,cnt=s=>I.filter(x=>x.stat===s).length,g=cnt('g'),r=cnt('r'),lv=cnt('lv'),pj=cnt('pj'),fim=g+r+cnt('fim'),P=I.filter(x=>x.pl!=null),pl=P.reduce((a,x)=>a+x.pl,0),nx=g+r-P.length;
  const lim=ymd(new Date(Date.now()-30*864e5)),B=Object.values(LS.get(BK2(),{})).filter(x=>x&&x.d>=lim&&x.nm),ids=new Set(strats.filter(s=>s.ativo&&!s.sombra).map(s=>s.id));let bn=0,bg=0;
  B.forEach(x=>Object.keys(x.nm).forEach(sid=>{if(!ids.has(sid))return;const q=x.res&&x.res[sid];if(q==='g'||q==='r'){bn++;if(q==='g')bg++}}));
  const S=Object.values(hist()).filter(e=>e&&e.d>=lim&&ids.has(e.s)&&contaNoDia(e)&&(e.r==='g'||e.r==='r')),sg=S.filter(e=>e.r==='g').length;
  const K=(t,v,s,c)=>'<div class="kpi"><span>'+t+'</span><b'+(c?' class="'+c+'"':'')+'>'+v+'</b><small>'+s+'</small></div>';
  $('#qsK').innerHTML=K('Quase sinais',n,n?[fim?fim+(fim===1?' encerrado':' encerrados'):'',lv?lv+' ao vivo':'',pj?pj+' a jogar':''].filter(Boolean).join(' · '):'nenhum no dia')+
   K('Teriam dado',g+r?'<span class="qs-kg">'+g+'</span> · <span class="qs-kr">'+r+'</span>':'—',g+r?'Green · Red':'nenhum resultado ainda')+
   K('Acerto deles · 30 dias',bn?Math.round(bg/bn*100)+'%':'—',(S.length?'sinais: '+Math.round(sg/S.length*100)+'%':'sinais: —')+(bn?' · n='+bn:''))+
   K('Se tivesse entrado',P.length?esc(plTxt(pl)):'—',P.length?'% da banca, hipotético'+(nx>0?' · '+nx+' sem odd':''):'hipotético, sem resultado ainda',P.length?(pl>0?'pos':pl<0?'neg':''):'')}
 /* filtros */
 qsSt=qsSt.filter(id=>I.some(x=>x.st.id===id));
 {const ids=[...new Set(I.map(x=>x.st.id))],stOf=id=>I.find(x=>x.st.id===id).st,cs=s=>I.filter(x=>s==='g'||s==='r'||s==='lv'||s==='pj'?x.stat===s:false).length;
  const RS=[['g','Green'],['r','Red'],['lv','Ao vivo'],['pj','A jogar']];
  $('#qsF').innerHTML=I.length?'<button type="button" data-qsf="all" aria-pressed="'+!qsSt.length+'">Todas <span class="n">'+I.length+'</span></button>'+
   ids.map(id=>'<button type="button" data-qsf="'+esc(id)+'" aria-pressed="'+qsSt.includes(id)+'"><i class="cd" style="background:'+scol(stOf(id))+'"></i>'+esc(stOf(id).nome)+' <span class="n">'+I.filter(x=>x.st.id===id).length+'</span></button>').join('')+
   '<span class="qs-sep" aria-hidden="true"></span>'+RS.map(([k,t])=>'<button type="button" class="'+(cs(k)?'':'z')+'" data-qsr="'+k+'" aria-pressed="'+(qsRs===k)+'">'+t+' <span class="n">'+cs(k)+'</span></button>').join(''):''}
 /* lista */
 {const F=I.filter(x=>(!qsSt.length||qsSt.includes(x.st.id))&&(!qsRs||x.stat===qsRs));let h='';
  if(I0==null)h='<div class="empty qs-e">A prévia de amanhã ainda não foi calculada. Ela roda sozinha depois da 2ª análise do dia; também dá para calcular em Hoje → Amanhã.</div>';
  else if(!I.length)h='<div class="empty qs-e">'+(dk==='t'?'Nenhum quase sinal hoje. Eles aparecem depois da análise do dia.':dk==='y'?'Nenhum quase sinal registrado ontem.':'Nenhum quase sinal na prévia de amanhã.')+'</div>';
  else if(!F.length)h='<div class="empty qs-e">Nenhum jogo com esses filtros.</div>';
  else{const grp=[['Encerrados',F.filter(x=>x.stat==='g'||x.stat==='r'||x.stat==='fim'),''],['Ao vivo',F.filter(x=>x.stat==='lv'),'lv'],['A jogar',F.filter(x=>x.stat==='pj'),'pj']];
   h=grp.filter(g=>g[1].length).map(([t,L,c])=>'<div class="qs-gh '+c+'"><i></i>'+t+' <span>'+L.length+'</span></div>'+L.map(qsRow).join('')).join('');
   if(I.some(x=>x.val==null))h+='<p class="note">Nos jogos analisados antes da versão 1.73 sem o valor guardado, aparece só o filtro que barrou.</p>'}
  setHTML($('#qsL'),h)}
 nmTable()}
document.addEventListener('click',e=>{const t=e.target.closest('#vQs [data-qd],#vQs [data-qsf],#vQs [data-qsr]');if(!t)return;
 if(t.dataset.qd){if(qsDay!==t.dataset.qd){qsDay=t.dataset.qd;qsSt=[];qsRs=''}}
 else if(t.dataset.qsf){const id=t.dataset.qsf;if(id==='all')qsSt=[];else qsSt=qsSt.includes(id)?qsSt.filter(x=>x!==id):qsSt.concat(id)}
 else if(t.dataset.qsr){qsRs=qsRs===t.dataset.qsr?'':t.dataset.qsr}
 try{qsUI()}catch(x){_ce(x)}});
