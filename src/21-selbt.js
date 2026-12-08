/* ===== 1.52.1 · Backtest "Com a seleção do dia" =====
   Roda a mesma seleção automática do dia (18-limite) nos jogos do período recente do backtest (últimos 30% das datas)
   e compara os jogos escolhidos com os que teriam ficado de fora. Só estratégias ligadas e fora da sombra.
   Vantagem = chance de Green (previsão do ML feita sem ver o jogo, onde o modelo foi aprovado; senão o acerto da
   estratégia no período ANTIGO, para não usar o próprio resultado) menos o acerto que a odd do jogo exige.
   (var/function: este arquivo é lido depois da primeira montagem da tela) */
var _selBt=null,_selBtBusy=false;
function selBtKey(){const act=strats.filter(s=>s.ativo&&!s.sombra&&s.resultado);
 return[typeof btKey!=='undefined'?btKey:'',btModel||cfg.modelo,(btRecs||[]).length,capMax(),typeof oddsMem!=='undefined'&&oddsMem?oddsMem.size:0,typeof mlVer==='function'?mlVer():'',cfg.comissao,
  JSON.stringify(act.map(s=>[s.id,s.condicoes,s.forca_min,s.resultado,s.odd_media,s.saidas,nivOf(s)]))].join('|')}
/* escolhe os jogos de um dia com as mesmas faixas da seleção ao vivo (sem jogos já liberados) */
function selPick(games,mx){return selTake(games,0,mx)}
async function selBtRun(){if(!btRecs||!btRecs.length)return null;btFill();
 const B=btView(btModel||(cfg.modelo==='dc'?'dc':'s')).filter(x=>x.x&&x.res);if(B.length<200)return{few:true};
 const S=B.slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);S.forEach(x=>bvx(x));const cut=S[Math.floor(S.length*.7)].d,Rr=S.filter(x=>x.d>=cut),Tr=S.filter(x=>x.d<cut);
 const act=strats.filter(s=>s.ativo&&!s.sombra&&s.resultado);if(!act.length)return{none:true};
 const mx=capMax(),sig=[];/* sinais: {i,st,e,fz} */
 for(const st of act){await revYield();const m=revMask(st,st.condicoes||[],Rr),ml=!!mlModel(st.id);
  let acc=null;try{const o=revEval(st,st.condicoes||[],Tr.filter(x=>x.res[st.id]));if(o.n>=30)acc=o.acc}catch(e){_ce(e)}
  const lay=isLay(st),lim=lay?layOdd(st):(+st.odd_media>1?+st.odd_media:null);
  for(let i=0;i<Rr.length;i++){if(!m[i])continue;const x=Rr[i];if(!x.res[st.id])continue;
   let p=ml?mlOosP(st.id,x.fid):null;if(p==null)p=acc;
   let o=revOdd(st,x);if(o>1&&lim>1)o=lay?Math.min(o,lim):Math.max(o,lim);
   const nec=o>1?neededAt(st,o):needed(st),e=p!=null&&nec!=null?p-nec:.5;
   sig.push({i,st,nv:SEL_NIV[nivOf(st)],e,fz:(()=>{try{return forca({st,v:bvx(x)})??0}catch(e){return 0}})()})}}
 /* por dia, agrupa por jogo e escolhe */
 const byD=new Map();sig.forEach(s=>{const x=Rr[s.i],id=String(x.fid||x.d+'#'+s.i);let D=byD.get(x.d);if(!D)byD.set(x.d,D=new Map());let g=D.get(id);if(!g)D.set(id,g={id,nv:9,e:-1e9,fz:0,s:[]});g.s.push(s);if(s.nv<g.nv){g.nv=s.nv;g.e=s.e}else if(s.nv===g.nv&&s.e>g.e)g.e=s.e;if(s.fz>g.fz)g.fz=s.fz});
 const acc0=()=>({n:0,g:0,u:0,ok:true}),A={sel:acc0(),out:acc0(),all:acc0()},nSel=[],nAll=[],nNv=[[],[],[]];let k=0;
 const put=(T,s)=>{const x=Rr[s.i],r=x.res[s.st.id];T.n++;if(r==='g')T.g++;const u=btUnit(s.st,r,x.pl?x.pl[s.st.id]:null);if(u==null)T.ok=false;else T.u+=u};
 for(const[,D]of byD){if(++k%40===0)await revYield();const G=[...D.values()],take=selPick(G,mx);nSel.push(take.size);nAll.push(G.length);[0,1,2].forEach(v=>nNv[v].push(G.filter(g=>take.has(g.id)&&g.nv===v).length));
  /* 1.58: com "Uma entrada por jogo" (padrão), conta só o sinal que viraria entrada no jogo, como no ao vivo */
  /* 1.62: e a segunda entrada, quando o par está liberado em Ajustes */
  const one=g=>{if(cfg.umPorJogo===false)return g.s;const o=g.s.slice().sort((a,b)=>a.nv-b.nv||(+a.st.prio||9)-(+b.st.prio||9)||b.fz-a.fz),s2=o.slice(1).find(x=>par2Ok(x.st,o[0].st));return s2?[o[0],s2]:[o[0]]};
  G.forEach(g=>one(g).forEach(s=>{put(A.all,s);put(take.has(g.id)?A.sel:A.out,s)}))}
 const fin=T=>({n:T.n,g:T.g,acc:T.n?T.g/T.n*100:null,lucro:T.ok&&T.n?T.u:null,yld:T.ok&&T.n?T.u/T.n*100:null});
 const avg=a=>a.length?a.reduce((p,c)=>p+c,0)/a.length:0,p90=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.min(b.length-1,Math.floor(b.length*.9))]:0};
 return{d0:cut,d1:S[S.length-1].d,dias:byD.size,mx,sel:fin(A.sel),out:fin(A.out),all:fin(A.all),gSel:{m:avg(nSel),p90:p90(nSel),max:Math.max(0,...nSel)},gAll:{m:avg(nAll),p90:p90(nAll),max:Math.max(0,...nAll)},niv:nNv.map(a=>avg(a)),ml:act.some(s=>mlModel(s.id))}}
function selBtHtml(R){if(!R)return'';
 if(R.few)return'<p class="note">Seleção do dia: precisa de pelo menos 200 jogos no backtest para simular.</p>';
 if(R.none)return'<p class="note">Seleção do dia: nenhuma estratégia ligada fora da sombra.</p>';
 const f=(a,b)=>a==null?'—':nBR(a,b),dt=d=>d.split('-').reverse().join('/');
 const row=(nm,T,gd,cls)=>'<tr'+(cls?' class="'+cls+'"':'')+'><td>'+nm+'</td><td class="num">'+(gd==null?'—':String(Math.round(gd*10)/10).replace('.',','))+'</td><td class="num">'+T.n.toLocaleString('pt-BR')+'</td><td class="num big">'+pc0(T.acc)+'</td><td class="num '+(T.lucro==null?'':T.lucro>=0?'pos':'neg')+'">'+(T.lucro==null?'—':f(T.lucro)+' un.')+'</td><td class="num '+(T.yld==null?'':T.yld>=0?'pos':'neg')+'">'+(T.yld==null?'—':f(T.yld)+'%')+'</td></tr>';
 const gOut=R.gAll.m-R.gSel.m;
 return'<h2>Com a seleção do dia</h2><p class="note lead">O que a seleção automática teria escolhido de '+dt(R.d0)+' a '+dt(R.d1)+' ('+R.dias+' dias com sinal), só com as estratégias ligadas. Jogos por dia contam jogos diferentes (um jogo com duas estratégias conta 1); sinais contam cada estratégia. Principais primeiro, depois as secundárias e por último a reserva, até 20 jogos (o teto de '+R.mx+' só com vantagem alta das principais).</p>'+
  '<div class="bt-k sel-k"><div><span>Jogos por dia escolhidos</span><b>'+String(Math.round(R.gSel.m*10)/10).replace('.',',')+'</b><small>dia cheio: '+R.gSel.p90+' · máximo: '+R.gSel.max+'</small></div><div><span>Sem a seleção</span><b>'+String(Math.round(R.gAll.m*10)/10).replace('.',',')+'</b><small>dia cheio: '+R.gAll.p90+' · máximo: '+R.gAll.max+'</small></div>'+
  '<div><span>Escolhidos por nível</span><b>'+R.niv.map(x=>String(Math.round(x*10)/10).replace('.',',')).join(' · ')+'</b><small>principais · secundárias · reserva (por dia)</small></div><div><span>Acerto dos escolhidos</span><b>'+pc0(R.sel.acc)+'</b><small>de fora: '+pc0(R.out.acc)+'</small></div><div><span>Yield dos escolhidos</span><b class="'+(R.sel.yld==null?'':R.sel.yld>=0?'pos':'neg')+'">'+(R.sel.yld==null?'—':f(R.sel.yld)+'%')+'</b><small>de fora: '+(R.out.yld==null?'—':f(R.out.yld)+'%')+'</small></div></div>'+
  '<div class="panel scroll"><table class="pt sel-t"><thead><tr><th></th><th class="num">Jogos/dia</th><th class="num">Sinais</th><th class="num">Acerto</th><th class="num">Lucro</th><th class="num">Yield</th></tr></thead><tbody>'+
  row('Escolhidos',R.sel,R.gSel.m,'on')+row('Ficaram de fora',R.out,gOut)+row('Todos',R.all,R.gAll.m)+'</tbody></table></div>'+
  '<p class="note">Leia com cuidado: a previsão do ML usada aqui foi feita sem ver cada jogo'+(R.ml?'':' (nenhuma estratégia ligada tem modelo aprovado agora)')+', e o acerto da estratégia vem só do período antigo. Mesmo assim, os filtros das estratégias foram ajustados olhando estes mesmos anos, então o resultado tende a ser um pouco otimista. No backtest, o volume por dia depende das ligas e temporadas baixadas.</p>'}
async function selBtUI(){const el=$('#btSel');if(!el)return;const key=selBtKey();
 if(_selBt&&_selBt.k===key){el.innerHTML=selBtHtml(_selBt.r);return}
 el.innerHTML='<p class="note">Seleção do dia: calculando…</p>';if(_selBtBusy)return;_selBtBusy=true;
 try{const r=await selBtRun();_selBt={k:key,r};const e2=$('#btSel');if(e2)e2.innerHTML=selBtHtml(r)}catch(e){_ce(e);const e2=$('#btSel');if(e2)e2.innerHTML=''}finally{_selBtBusy=false}
 if(selBtKey()!==key)selBtUI()}
