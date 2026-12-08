/* ===== 1.51 · Modelo ML por estratégia =====
   Regressão logística com regularização, treinada no backtest com as estatísticas de cada jogo, sem custo e no próprio app.
   Teste honesto: cada jogo testado é previsto por um modelo que nunca o viu (treino em ordem de tempo, "walk-forward").
   Só fica ligado onde erra menos que o modelo atual (e que a taxa média). Retreina toda semana; avisa se piorar.
   Nunca muda estratégia sozinho: vira o filtro "Prob. do modelo ML" e sugestões na Revisão com dados.
   (var/function: este arquivo é lido depois da primeira montagem da tela) */
var ML=null,mlBusy=false,mlProg='',ML_OOS=null;
var ML_VER=1,ML_DAYS=7,ML_ITER=90,ML_L2=2e-3,ML_MIN=600;
function mlVer(){return ML?String(ML.t||0):''}
function mlFeat(){return VK.filter(k=>k&&k[0]!=='_'&&!MKTM.has(k)&&!MLM.has(k)&&k!=='merc_casa'&&k!=='xg_cob_pct'&&k!=='p_over05')}
async function mlLoad(){if(ML)return ML;try{ML=(await idb.get('ml:meta'))||null}catch(e){_ce(e)}if(ML&&ML.v!==ML_VER)ML=null;
 try{const o=ML?await idb.get('ml:oos'):null;ML_OOS={};if(o)for(const id in o){const m=new Map();const f=o[id].f,p=o[id].p;for(let i=0;i<f.length;i++)m.set(+f[i],p[i]);ML_OOS[id]=m}}catch(e){_ce(e);ML_OOS={}}
 return ML}
/* probabilidade da estratégia dar Green fora da amostra (backtest), em % */
function mlOosP(sid,fid){if(!ML_OOS||!fid)return null;const m=ML_OOS[sid];if(!m)return null;const p=m.get(+fid);return p==null?null:p}
function mlModel(sid){const M=ML&&ML.s&&ML.s[sid];return M&&M.stat==='ok'?M:null}
/* probabilidade ao vivo (jogos de hoje), em %. Sem modelo ligado: null (o filtro passa e o sinal avisa) */
function mlProb(st,v){const M=mlModel(st.id);if(!M||!v)return null;let z=M.b;for(let j=0;j<M.feat.length;j++){const x=v[M.feat[j]];if(x==null||!isFinite(+x))continue;let q=(+x-M.mean[j])/(M.sd[j]||1);if(q>5)q=5;else if(q<-5)q=-5;z+=M.w[j]*q}
 return Math.round(1000/(1+Math.exp(-z)))/10}
/* valor contra o mercado: chance do ML menos a chance que a odd dá para a estratégia ganhar, em pontos */
function mlValor(st,v){const p=mlProb(st,v);if(p==null)return null;const fid=v&&v._fid;if(!fid)return null;try{const o=LS.get(OK(),{})[fid],k=mktKey(st),m=o&&o.m&&o.m[k]?+o.m[k].o:null;if(!(m>1))return null;
 const pm=100/m;return Math.round((p-(isLay(st)?100-pm:pm))*10)/10}catch(e){_ce(e);return null}}
/* ---------- treino ---------- */
function mlSig(z){return 1/(1+Math.exp(-z))}
async function mlFit(X,F,rows,y,yield_){/* X: Float32Array n×F (NaN = sem dado); rows: índices de treino */
 const n=rows.length,mean=new Float64Array(F),sd=new Float64Array(F),cnt=new Float64Array(F);
 for(const r of rows){const o=r*F;for(let j=0;j<F;j++){const x=X[o+j];if(x===x){mean[j]+=x;cnt[j]++}}}
 for(let j=0;j<F;j++)mean[j]=cnt[j]?mean[j]/cnt[j]:0;
 for(const r of rows){const o=r*F;for(let j=0;j<F;j++){const x=X[o+j];if(x===x)sd[j]+=(x-mean[j])**2}}
 for(let j=0;j<F;j++)sd[j]=cnt[j]>1?Math.sqrt(sd[j]/(cnt[j]-1))||1:1;
 const Z=new Float32Array(n*F);let ty=performance.now();for(let i=0;i<n;i++){if(yield_&&(i&1023)===0&&performance.now()-ty>14){await new Promise(r=>setTimeout(r,0));ty=performance.now()}const o=rows[i]*F,q=i*F;for(let j=0;j<F;j++){const x=X[o+j];let z=x===x?(x-mean[j])/sd[j]:0;if(z>5)z=5;else if(z<-5)z=-5;Z[q+j]=z}}
 const Y=new Float32Array(n);let pos=0;for(let i=0;i<n;i++){Y[i]=y[rows[i]];pos+=Y[i]}
 const w=new Float64Array(F),m1=new Float64Array(F+1),m2=new Float64Array(F+1),g=new Float64Array(F);let b=Math.log((pos+1)/(n-pos+1)),t0=performance.now();
 const lr=.05,b1=.9,b2=.999,eps=1e-8;
 for(let it=1;it<=ML_ITER;it++){g.fill(0);let gb=0;for(let i=0;i<n;i++){const q=i*F;let z=b;for(let j=0;j<F;j++)z+=w[j]*Z[q+j];const e=mlSig(z)-Y[i];gb+=e;for(let j=0;j<F;j++)g[j]+=e*Z[q+j]}
  for(let j=0;j<F;j++){const gj=g[j]/n+ML_L2*w[j];m1[j]=b1*m1[j]+(1-b1)*gj;m2[j]=b2*m2[j]+(1-b2)*gj*gj;w[j]-=lr*(m1[j]/(1-b1**it))/(Math.sqrt(m2[j]/(1-b2**it))+eps)}
  {const gj=gb/n;m1[F]=b1*m1[F]+(1-b1)*gj;m2[F]=b2*m2[F]+(1-b2)*gj*gj;b-=lr*(m1[F]/(1-b1**it))/(Math.sqrt(m2[F]/(1-b2**it))+eps)}
  if(yield_&&performance.now()-t0>14){await new Promise(r=>setTimeout(r,0));t0=performance.now()}}
 return{w:Array.from(w,x=>+x.toFixed(5)),b:+b.toFixed(5),mean:Array.from(mean,x=>+x.toFixed(4)),sd:Array.from(sd,x=>+x.toFixed(4))}}
function mlPred(M,X,F,r){let z=M.b;const o=r*F;for(let j=0;j<F;j++){const x=X[o+j];if(x!==x)continue;let q=(x-M.mean[j])/(M.sd[j]||1);if(q>5)q=5;else if(q<-5)q=-5;z+=M.w[j]*q}return mlSig(z)}
function mlLL(p,y){p=Math.min(.99,Math.max(.01,p));return-(y?Math.log(p):Math.log(1-p))}
function mlAUC(P){const a=P.slice().sort((x,y)=>x[0]-y[0]);let rk=0,sp=0,np=0,nn=0;a.forEach((x,i)=>{if(x[1]){sp+=i+1;np++}else nn++});return np&&nn?(sp-np*(np+1)/2)/(np*nn):null}
/* chance da estratégia ganhar pelo modelo atual (o que o app já usa), para comparar */
function mlCurP(st,v){const pm=st.prob||((st.condicoes||[]).find(c=>/^p_placar_/.test(c.m))||{}).m;if(!pm||v[pm]==null)return null;const p=+v[pm]/100;if(!(p>=0&&p<=1))return null;return isLay(st)&&/^p_placar_/.test(pm)?1-p:p}
async function mlTrain(why){if(mlBusy||!btRecs||btRecs.length<2000)return false;mlBusy=true;const t00=Date.now();
 try{await mlLoad();try{await oddsLoad()}catch(e){_ce(e)}btFill();const feat=mlFeat(),F=feat.length,B=btView(cfg.modelo==='dc'?'dc':'s').filter(x=>x.x&&x.res).slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0),n=B.length;
  const X=new Float32Array(n*F).fill(NaN),V=new Array(n);let ty=performance.now();for(let i=0;i<n;i++){if(performance.now()-ty>14){await new Promise(r=>setTimeout(r,0));ty=performance.now()}const v=bvx(B[i]);V[i]=v;const o=i*F;for(let j=0;j<F;j++){const x=v[feat[j]];if(x!=null&&isFinite(+x))X[o+j]=+x}}
  /* dado com pouca cobertura sai (menos de 30% dos jogos) */
  const keep=[];for(let j=0;j<F;j++){let c=0;for(let i=0;i<n;i++)if(X[i*F+j]===X[i*F+j])c++;if(c>=n*.3)keep.push(j)}
  const F2=keep.length,X2=new Float32Array(n*F2);for(let i=0;i<n;i++)for(let k=0;k<F2;k++)X2[i*F2+k]=X[i*F+keep[k]];const feat2=keep.map(j=>feat[j]);
  const SS=strats.filter(s=>s.ativo&&s.resultado),out={},oos={},prev=ML&&ML.s?ML.s:{};let k=0;
  for(const st of SS){k++;mlProg='Treinando '+st.nome+' ('+k+' de '+SS.length+')';mlUI();const idx=[];for(let i=0;i<n;i++){const r=B[i].res[st.id];if(r==='g'||r==='r')idx.push(i)}
   if(idx.length<ML_MIN){out[st.id]={stat:'pouco',n:idx.length};continue}
   const y=new Uint8Array(n);idx.forEach(i=>{y[i]=B[i].res[st.id]==='g'?1:0});const cuts=[0,.2,.4,.6,.8,1].map((a,i)=>i===5?idx.length:Math.floor(idx.length*a));
   const pOos=new Float64Array(n).fill(NaN);
   for(let f=1;f<=4;f++){const tr=idx.slice(0,cuts[f]),te=idx.slice(cuts[f],cuts[f+1]);if(tr.length<300)continue;const M=await mlFit(X2,F2,tr,y,true);te.forEach(i=>{pOos[i]=mlPred(M,X2,F2,i)})}
   /* avaliação nos 40% mais recentes, todos previstos fora da amostra */
   const ev=idx.slice(cuts[3]).filter(i=>pOos[i]===pOos[i]),base=idx.slice(0,cuts[3]).reduce((a,i)=>a+y[i],0)/Math.max(1,cuts[3]);
   let ll=0,llB=0,br=0,nc=0,llC=0,llMc=0,nm=0,llM=0,llMm=0;const P=[];
   ev.forEach(i=>{const p=pOos[i],yy=y[i];ll+=mlLL(p,yy);llB+=mlLL(base,yy);br+=(p-yy)**2;P.push([p,yy]);const pc=isLay(st)?null:mlCurP(st,V[i]);if(pc!=null){nc++;llC+=mlLL(pc,yy);llMc+=mlLL(p,yy)}
    const o=revOdd(st,B[i]);if(o){const pm=isLay(st)?1-1/o:1/o;nm++;llM+=mlLL(pm,yy);llMm+=mlLL(p,yy)}});
   const ne=ev.length,E={n:ne,ll:ne?ll/ne:null,llB:ne?llB/ne:null,brier:ne?br/ne:null,auc:mlAUC(P),nc,llC:nc?llC/nc:null,llMc:nc?llMc/nc:null,nm,llM:nm?llM/nm:null,llMm:nm?llMm/nm:null};
   /* liga só se errar ao menos 1% menos que o modelo atual (onde ele existe) e que a taxa média */
   const vsC=E.llC?(1-E.llMc/E.llC)*100:null,vsB=E.llB?(1-E.ll/E.llB)*100:null;E.vsC=vsC;E.vsB=vsB;E.vsM=E.llM&&nm>=30?(1-E.llMm/E.llM)*100:null;
   const stat=ne<200?'pouco':(vsB!=null&&vsB>=1&&(vsC==null||nc<200||vsC>=1))?'ok':'off';
   const Mf=await mlFit(X2,F2,idx,y,true);out[st.id]=Object.assign({stat,n:idx.length,ev:E,feat:feat2},Mf);
   const fo=[],po=[];idx.forEach(i=>{if(pOos[i]===pOos[i]&&B[i].fid){fo.push(B[i].fid);po.push(Math.round(pOos[i]*1000)/10)}});oos[st.id]={f:fo,p:po}}
  const old=ML;ML={v:ML_VER,t:Date.now(),key:mlKey(),dur:Math.round((Date.now()-t00)/1000),nRec:n,why:why||'',s:out};
  await idb.set('ml:meta',ML);await idb.set('ml:oos',oos);ML_OOS={};for(const id in oos){const m=new Map();oos[id].f.forEach((f,i)=>m.set(+f,oos[id].p[i]));ML_OOS[id]=m}
  /* aviso quando um modelo que estava ligado deixa de superar o atual */
  const worse=Object.keys(out).filter(id=>prev[id]&&prev[id].stat==='ok'&&out[id].stat!=='ok').map(id=>(strats.find(s=>s.id===id)||{}).nome||id);
  if(worse.length){const usa=strats.filter(s=>worse.includes(s.nome)&&revUsesMl(s.condicoes)).map(s=>s.nome);
   const t='🤖 Modelo ML piorou em '+worse.join(', ')+': deixou de errar menos que o modelo atual e foi desligado nessas estratégias.'+(usa.length?' O filtro “Prob. do modelo ML” de '+usa.join(', ')+' não é conferido até ele voltar (o sinal avisa).':'');
   toast(t.slice(0,120));try{if(tgOk())await telegram(t)}catch(e){_ce(e)}LS.set('rt_ml_worse',{t:Date.now(),txt:t})}
  return true}catch(e){logErr('modelo ML',e);return false}finally{mlBusy=false;mlProg='';try{mlUI()}catch(e){_ce(e)}if($('#revB'))try{revUI()}catch(e){_ce(e)}}}
function mlKey(){return(cfg.modelo||'simples')+'|'+(btRecs?Math.round(btRecs.length/500):0)+'|'+strats.filter(s=>s.ativo&&s.resultado).map(s=>s.id+':'+JSON.stringify(s.resultado)).join(',')}
/* retreino: sem modelo, a cada 7 dias, ou quando o backtest/modelo/estratégias mudam */
async function mlMaybe(){if(mlBusy||demo()||!btRecs||btRecs.length<2000)return;await mlLoad();if(!ML||Date.now()-ML.t>ML_DAYS*864e5||ML.key!==mlKey())await mlTrain(!ML?'primeiro treino':ML.key!==mlKey()?'dados mudaram':'semanal')}
/* ---------- Revisão: filtro do ML (limites pelos quantis da previsão; sem olhar o resultado) ---------- */
function mlRevCands(st,C,R,cur){if(!mlModel(st.id)||!ML_OOS||!ML_OOS[st.id]||(C||[]).some(c=>c.m==='ml_prob'))return[];
 const K=btConds(C),P=[];R.tr.forEach(x=>{const v=bvx(x);if(!K.every(c=>revOk(c,v)))return;const p=mlOosP(st.id,x.fid);if(p!=null)P.push(p)});if(P.length<80)return[];
 P.sort((a,b)=>a-b);const T=[...new Set([.2,.3,.4,.5].map(q=>Math.round(P[Math.floor(P.length*q)])))];return T.map(t=>({conds:C.concat([{m:'ml_prob',op:'>=',v:t}]),c:{m:'ml_prob',op:'>=',v:t}}))}
/* ---------- painel em Análises ---------- */
function mlUI(){const el=$('#mlB');if(!el)return;const btn='<button type="button" class="sm" id="mlGo"'+(mlBusy?' disabled':'')+'>'+(mlBusy?'Treinando…':'Treinar agora')+'</button>';
 if(!btRecs||btRecs.length<2000){el.innerHTML='<p class="dim">O modelo ML aprende com o histórico de temporadas: baixe-o na aba Backtest (precisa de pelo menos 2.000 jogos).</p>';return}
 if(!ML){el.innerHTML='<div class="ml-top"><p class="dim">'+(mlBusy?esc(mlProg||'Treinando…'):'Ainda não treinado. O primeiro treino roda sozinho alguns minutos depois de abrir o app, ou agora pelo botão.')+'</p>'+btn+'</div>';return}
 const S=strats.filter(s=>s.ativo&&s.resultado),rows=S.map(st=>{const M=ML.s[st.id];if(!M)return'<tr><td><span class="nm"><i class="sw" style="background:'+scol(st)+'"></i>'+esc(st.nome)+'</span></td><td colspan="5" class="dim">Ainda não treinado (estratégia nova ou mudada)</td></tr>';
  const E=M.ev||{},pc=x=>x==null?'—':(x>0?'−':'+')+Math.abs(Math.round(x*10)/10).toString().replace('.',',')+'%',cl=x=>x==null?'':x>=1?'pos':x<=-1?'neg':'',
   chip=M.stat==='ok'?'<span class="sit ok">Ligado</span>':M.stat==='pouco'?'<span class="sit">Poucos jogos</span>':'<span class="sit bad">Não superou</span>';
  return'<tr><td><span class="nm"><i class="sw" style="background:'+scol(st)+'"></i>'+esc(st.nome)+(st.sombra?' <span class="tag">sombra</span>':'')+'</span></td><td class="num">'+(E.n||M.n||0).toLocaleString('pt-BR')+'</td>'+
   '<td class="num '+(isLay(st)?'':cl(E.vsC))+'" title="'+(isLay(st)?'Não comparável: o resultado do lay inclui as saídas, e o modelo atual só dá a chance do placar':'Erro do ML comparado ao do modelo atual nos mesmos jogos (negativo = o ML erra menos)')+'">'+(!isLay(st)&&E.vsC!=null&&E.nc>=200?pc(E.vsC):'—')+'</td>'+
   '<td class="num '+cl(E.vsB)+'" title="Erro do ML comparado a usar só a taxa média de acerto">'+pc(E.vsB)+'</td>'+
   '<td class="num '+cl(E.vsM)+'" title="Erro do ML comparado à odd do mercado, só nos jogos em que o app tem a odd">'+(E.vsM!=null?pc(E.vsM)+' <small>('+E.nm+')</small>':'—')+'</td><td>'+chip+'</td></tr>'}).join('');
 const dt=new Date(ML.t),w=LS.get('rt_ml_worse',null);
 el.innerHTML='<div class="ml-top"><p class="dim">Treinado em '+dt.toLocaleDateString('pt-BR')+' às '+dt.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' com '+(ML.nRec||0).toLocaleString('pt-BR')+' jogos · retreina sozinho toda semana'+(mlBusy?' · '+esc(mlProg):'')+'</p>'+btn+'</div>'+
  (w&&Date.now()-w.t<14*864e5?'<p class="ml-w">'+esc(w.txt)+'</p>':'')+
  '<div class="panel scroll"><table class="pt"><thead><tr><th>Estratégia</th><th class="num">Jogos de teste</th><th class="num">Erro vs modelo atual</th><th class="num">Erro vs taxa média</th><th class="num">Erro vs mercado</th><th>Situação</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
  '<p class="note">Erro = quanto as probabilidades erram (log loss) nos 40% mais recentes do backtest, sempre em jogos que o modelo não viu. “−3%” quer dizer que o ML erra 3% menos. Ligado = erra ao menos 1% menos que o modelo atual e que a taxa média; só aí o filtro “Prob. do modelo ML” vale e a Revisão sugere usar.</p>'}
document.addEventListener('click',e=>{if(e.target.closest('#mlGo')&&!mlBusy){mlTrain('manual')}});
