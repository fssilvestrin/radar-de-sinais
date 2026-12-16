/* ===== 1.48 · filtros mais exigentes =====
   Métricas novas (calculadas igual no ao vivo e no backtest, só com o que se sabia antes do jogo):
   - gols esperados (xG) dos últimos 6 jogos em casa/fora, com volta para gols quando a liga não tem xG;
   - forma ponderada pelo tempo e pela força do adversário;
   - casa e fora separados nos últimos 10 jogos;
   - mercado: probabilidade implícita, vantagem do modelo sobre o mercado e movimento da odd (nunca barram por falta de dado). */
const NEWM={
 h_xg_pro_casa:['xG casa (pró)','Gols esperados (xG) criados pelo mandante por jogo nos últimos 6 jogos em casa. Onde a liga não tem xG, usa os gols marcados'],
 h_xg_contra_casa:['xG casa (contra)','Gols esperados (xG) cedidos pelo mandante por jogo nos últimos 6 jogos em casa'],
 a_xg_pro_fora:['xG fora (pró)','Gols esperados (xG) criados pelo visitante por jogo nos últimos 6 jogos fora'],
 a_xg_contra_fora:['xG fora (contra)','Gols esperados (xG) cedidos pelo visitante por jogo nos últimos 6 jogos fora'],
 xg_jogo:['xG do jogo','Gols esperados do jogo pelo xG recente: (xG pró do mandante + xG contra do visitante)/2 + (xG pró do visitante + xG contra do mandante)/2'],
 xg_cob_pct:['Cobertura de xG','% dos jogos usados que tinham xG de verdade (o resto usou gols). 100 = só xG'],
 h_forma_pond:['Forma ponderada casa','Forma do mandante de 0 a 100 nos últimos 8 jogos: jogos recentes pesam mais e pontos contra times fortes valem mais'],
 a_forma_pond:['Forma ponderada fora','Mesmo cálculo, para o visitante'],
 dif_forma:['Dif. de forma','Forma ponderada do mandante menos a do visitante (positivo = mandante em melhor fase)'],
 h_ult10c_gols_pro:['Gols pró casa (últ. 10)','Gols marcados pelo mandante por jogo nos últimos 10 jogos em casa (mínimo 4)'],
 h_ult10c_gols_contra:['Gols contra casa (últ. 10)','Gols sofridos pelo mandante por jogo nos últimos 10 jogos em casa'],
 a_ult10f_gols_pro:['Gols pró fora (últ. 10)','Gols marcados pelo visitante por jogo nos últimos 10 jogos fora (mínimo 4)'],
 a_ult10f_gols_contra:['Gols contra fora (últ. 10)','Gols sofridos pelo visitante por jogo nos últimos 10 jogos fora'],
 mkt_prob:['Prob. do mercado','Probabilidade implícita na odd do mercado para o mercado da estratégia, %. Sem odd, o filtro não barra'],
 vant_mercado:['Vantagem sobre o mercado','Probabilidade do modelo menos a do mercado, em pontos (nos lays: mercado menos modelo). Positivo = o modelo vê valor. Sem odd, não barra'],
 odd_mov_pct:['Movimento da odd','Variação da odd desde a primeira vista, %. Negativo = caiu. Sem odd, não barra'],
 ml_prob:['Prob. do modelo ML','Chance de a estratégia dar Green pelo modelo ML (aprendido no backtest), %. Só vale onde o modelo está ligado em Análises; sem modelo, o filtro não barra e o sinal avisa'],
 ml_valor:['Valor do modelo ML','Chance do modelo ML menos a chance que a odd do mercado dá para a estratégia ganhar, em pontos. Positivo = o ML vê valor. Sem odd ou sem modelo, não barra'],
 merc_casa:['Mandante pelo mercado','Chance de vitória do mandante pela odd 1X2 antes do jogo, %. Acima de ~50 = mandante favorito; abaixo de ~35 = visitante favorito. Sem odd, usa a chance do modelo e o sinal avisa'],
 razao_03_02:['0x3 ÷ 0x2','Odd do placar 0x3 dividida pela odd do 0x2 (modelo). No Lay 0x3 · trading é o tamanho do red quando a zebra marca primeiro e você sai na odd do 0x2: red = razão − 1 stake. Quanto menor, melhor'],
 p_over05:['Over 0,5 (modelo)','Prob. (modelo) de sair pelo menos 1 gol no jogo, % — o inverso do placar 0x0']};
Object.entries(NEWM).forEach(([k,[l,d]])=>{if(!(k in METRICS)){METRICS[k]=d;VK.push(k)}LBL[k]=l});
/* métricas de mercado: sem odd, a condição passa (não limita os jogos por falta de dado) */
const MKTM=new Set(['mkt_prob','vant_mercado','odd_mov_pct']);
/* 1.51: métricas do modelo ML (por estratégia). Sem modelo, a condição passa e o sinal avisa */
const MLM=new Set(['ml_prob','ml_valor']);
const isMktM=m=>MKTM.has(m);

/* ---------- xG por jogo: id do jogo → [xG mandante, xG visitante] (null = a liga não traz xG) ---------- */
let XG={},xgLoaded=false;
async function xgLoad(){if(xgLoaded)return XG;try{XG=(await idb.get('xg'))||{}}catch(e){_ce(e)}xgLoaded=true;return XG}
async function xgSave(){try{await idb.set('xg',XG)}catch(e){_ce(e)}}
function xgParse(r){(r||[]).forEach(x=>{const id=x.fixture&&x.fixture.id;if(!id)return;const S=x.statistics||[],g=tid=>{const t=S.find(s=>s.team&&s.team.id===tid),q=t&&(t.statistics||[]).find(s=>/expected.?goals/i.test(s.type||''));const v=q&&q.value!=null?parseFloat(q.value):NaN;return isFinite(v)?v:null};
 const h=g(x.teams&&x.teams.home&&x.teams.home.id),a=g(x.teams&&x.teams.away&&x.teams.away.id);XG[id]=h!=null&&a!=null?[h,a]:0})}
/* busca o xG dos jogos que faltam, 20 por requisição (o mesmo pedido traz as estatísticas do jogo) */
async function xgFetch(ids,max){await xgLoad();const need=[...new Set(ids)].filter(id=>id&&!(id in XG));let used=0;
 for(let i=0;i<need.length&&used<(max||40);i+=20){if(!budgetOk(2))break;try{xgParse(await api('fixtures?ids='+need.slice(i,i+20).join('-'),false,'xG'));used++}catch(e){logErr('xG',e);break}}
 if(used)await xgSave();return used}

/* ---------- acumulador por liga/temporada: alimentado jogo a jogo, em ordem de data ---------- */
function formAcc(){const T={},tm=id=>T[id]||(T[id]={hl:[],al:[],all:[],pts:0,pl:0});
 const avg=(L,f)=>L.length?L.reduce((s,x)=>s+f(x),0)/L.length:null;
 /* gol ou xG de um jogo do ponto de vista do time (pró, contra); sem xG, usa o gol */
 const xgOf=(e,side)=>{const q=e.fid?XG[e.fid]:null;if(Array.isArray(q))return side==='h'?[q[0],q[1],1]:[q[1],q[0],1];return[e.f,e.a,0]};
 return{T,
  q(hid,aid){const H=tm(hid),A=tm(aid),v={};
   const h10=H.hl.slice(-10),a10=A.al.slice(-10);
   if(h10.length>=4){v.h_ult10c_gols_pro=avg(h10,x=>x.f);v.h_ult10c_gols_contra=avg(h10,x=>x.a)}
   if(a10.length>=4){v.a_ult10f_gols_pro=avg(a10,x=>x.f);v.a_ult10f_gols_contra=avg(a10,x=>x.a)}
   const h6=H.hl.slice(-6),a6=A.al.slice(-6);
   if(h6.length>=4&&a6.length>=4){const hx=h6.map(e=>xgOf(e,'h')),ax=a6.map(e=>xgOf(e,'a'));
    v.h_xg_pro_casa=avg(hx,x=>x[0]);v.h_xg_contra_casa=avg(hx,x=>x[1]);v.a_xg_pro_fora=avg(ax,x=>x[0]);v.a_xg_contra_fora=avg(ax,x=>x[1]);
    v.xg_jogo=(v.h_xg_pro_casa+v.a_xg_contra_fora)/2+(v.a_xg_pro_fora+v.h_xg_contra_casa)/2;v.xg_cob_pct=(hx.filter(x=>x[2]).length+ax.filter(x=>x[2]).length)/(hx.length+ax.length)*100}
   const fp=X=>{const L=X.all.slice(-8);if(L.length<4)return null;let s=0,w=0;L.forEach((e,i)=>{const wt=Math.pow(.8,L.length-1-i);s+=wt*e.p*(.5+e.o);w+=wt*3});return Math.max(0,Math.min(100,s/w*100))};
   const fh=fp(H),fa=fp(A);if(fh!=null)v.h_forma_pond=fh;if(fa!=null)v.a_forma_pond=fa;if(fh!=null&&fa!=null)v.dif_forma=fh-fa;
   for(const k in v)v[k]=r1(v[k]);return v},
  add(hid,aid,gh,ga,fid){const H=tm(hid),A=tm(aid),oh=A.pl?A.pts/(3*A.pl):.5,oa=H.pl?H.pts/(3*H.pl):.5,ph=gh>ga?3:gh===ga?1:0,pa=ga>gh?3:gh===ga?1:0;
   H.hl.push({f:gh,a:ga,fid});A.al.push({f:ga,a:gh,fid});H.all.push({p:ph,o:oh});A.all.push({p:pa,o:oa});H.pts+=ph;A.pts+=pa;H.pl++;A.pl++}}}
/* ids dos últimos 6 jogos em casa do mandante e fora do visitante (para buscar o xG) */
function xgNeedIds(acc,hid,aid){const H=acc.T[hid],A=acc.T[aid];return[...(H?H.hl.slice(-6):[]),...(A?A.al.slice(-6):[])].map(e=>e.fid).filter(Boolean)}

/* ---------- métricas de mercado, por estratégia ---------- */
function mktVals(st,v){try{const fid=v&&v._fid;if(!fid)return null;const k=mktKey(st);if(!k)return null;
  const o=LS.get(OK(),{})[fid];let m=o&&o.m&&o.m[k]?+o.m[k].o:null,m0=o&&(o.m0||o.m)&&(o.m0||o.m)[k]?+(o.m0||o.m)[k].o:null;
  if(!(m>1))return null;const r={mkt_prob:r1(100/m)};if(m0>1)r.odd_mov_pct=r1((m-m0)/m0*100);
  const pm=st.prob&&v[st.prob]!=null?+v[st.prob]:null;if(pm!=null)r.vant_mercado=r1(isLay(st)?r.mkt_prob-pm:pm-r.mkt_prob);return r}catch(e){_ce(e);return null}}
/* 1.50: chance de vitória do mandante pelo mercado (odd 1X2). Com empate e visitante, tira a margem da casa; só com a do mandante, desconta ~5% */
function favOf(o){if(!o)return null;const g=k=>{const x=o[k];return+(x&&typeof x==='object'?x.o:x)||0},h=g('home'),d=g('draw'),a=g('away');if(!(h>1))return null;
 if(d>1&&a>1){const s=1/h+1/d+1/a;return r1(100/h/s)}return r1(100/h/1.05)}
function mercNow(fid){if(!fid)return null;try{const o=LS.get(OK(),{})[fid];const v=o&&favOf(o.m);if(v!=null)return v}catch(e){_ce(e)}return typeof oddsMem!=='undefined'&&oddsMem?favOf(oddsMem.get(+fid)):null}
/* valores do backtest com a odd 1X2 do jogo, quando o app chegou a coletar (sem ela, o filtro usa o modelo) */
function bvx(x){const v=x._v||(x._v=unpackV(x.x));if(v.merc_casa===undefined&&x.fid&&typeof oddsMemAt!=='undefined'&&oddsMemAt){const m=favOf(oddsMem.get(+x.fid));v.merc_casa=m}return v}
/* valores do jogo para uma estratégia: os do jogo + os de mercado (quando a estratégia usa) */
function stVals(st,v){if(!v)return v;const C=st.condicoes||[];if(C.some(c=>MLM.has(c.m))&&typeof mlProb==='function'){v=Object.assign(Object.create(v),{ml_prob:mlProb(st,v),ml_valor:mlValor(st,v)})}if(C.some(c=>c.m==='merc_casa')&&v.merc_casa==null){const m=mercNow(v._fid);if(m!=null)v=Object.assign(Object.create(v),{merc_casa:m})}
 if(!C.some(c=>MKTM.has(c.m)))return v;const M=mktVals(st,v);return M?Object.assign(Object.create(v),M):v}

/* ---------- estatística: z ajustado por quantas estratégias são testadas ---------- */
function invNorm(p){/* aproximação de Acklam */const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416];
 const q=p<.5?p:1-p;let x;if(q<.02425){const t=Math.sqrt(-2*Math.log(q));x=(((((c[0]*t+c[1])*t+c[2])*t+c[3])*t+c[4])*t+c[5])/((((d[0]*t+d[1])*t+d[2])*t+d[3])*t+1)}else{const t=q-.5,r=t*t;x=(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*t/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)}return p<.5?x:-x}
/* quantas estratégias concorrem (ligadas + sombra): com mais tentativas, exige mais confiança para chamar de "acima" */
const nTests=()=>Math.max(1,strats.filter(s=>s.ativo).length);
function zMulti(){const k=nTests();return Math.max(1.96,-invNorm(.05/k/2))}
function wilZ(g,n,z){if(!n)return null;const p=g/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,m=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return[Math.max(0,(c-m)*100),Math.min(100,(c+m)*100)]}
const MIN_ACIMA=50;

/* ---------- validação cronológica: ajusta nos 70% mais antigos, testa nos 30% mais recentes ---------- */
function chronoVal(st,conds,fzMin){if(!btRecs||!btRecs.length)return null;btFill();const B=btView(cfg.modelo==='dc'?'dc':'s').filter(x=>x.res&&x.res[st.id]&&x.x);if(B.length<50)return null;
 const S=B.slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0),cut=S[Math.floor(S.length*.7)].d,tr=S.filter(x=>x.d<cut),te=S.filter(x=>x.d>=cut);
 const K=btConds(conds||st.condicoes),a=simEval(st,K,fzMin??st.forca_min,tr),b=simEval(st,K,fzMin??st.forca_min,te);
 /* 1.51: mesmo necessário da Revisão (odd de cada jogo quando o app tem; senão, a da estratégia) */
 let nec=needed(st);try{if(typeof revEval==='function'){const o=revEval(Object.assign({},st,{forca_min:fzMin??st.forca_min}),conds||st.condicoes,te);if(o.n&&o.nec!=null)nec=o.nec}}catch(e){_ce(e)}
 const acc=o=>o.n?o.g/o.n*100:null,w=b.n?wil(b.g,b.n):null;let ver='inc',txt;
 if(nec==null){ver='inc';txt='sem acerto necessário definido (falta a odd da estratégia)'}
 else if(b.n<30){ver='inc';txt='poucos sinais no período de teste ('+b.n+')'}
 else if(w&&w[1]<nec){ver='bad';txt='no período de teste acertou '+Math.round(acc(b))+'% em '+b.n+' sinais; precisa de '+Math.round(nec)+'%'}
 else if(acc(b)>=nec){ver='ok';txt='no período de teste acertou '+Math.round(acc(b))+'% em '+b.n+' sinais (precisa de '+Math.round(nec)+'%)'}
 else{ver='inc';txt='no período de teste ficou em '+Math.round(acc(b))+'% em '+b.n+' sinais, abaixo dos '+Math.round(nec)+'% mas ainda sem certeza'}
 return{ver,txt,tr:{n:a.n,acc:acc(a),roi:a.roi},te:{n:b.n,acc:acc(b),roi:b.roi,w},nec,cut}}

/* ---------- importância de cada filtro (no backtest, período de teste) ---------- */
function filterImpact(st){if(!btRecs||!btRecs.length)return null;btFill();const B=btView(cfg.modelo==='dc'?'dc':'s').filter(x=>x.res&&x.res[st.id]&&x.x);if(B.length<50)return null;
 const S=B.slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0),te=S.slice(Math.floor(S.length*.5)),C=btConds(st.condicoes),nec=needed(st),fz=+st.forca_min||0;
 const base=simEval(st,C,fz,te),acc0=base.n?base.g/base.n*100:null;
 const rows=C.map((c,i)=>{if(MKTM.has(c.m))return null;const others=C.filter((_,j)=>j!==i);let n=0,g=0;
  te.forEach(x=>{const r=x.res[st.id],v=typeof revV==='function'?revV(st,x,revUsesMl(st.condicoes)):bvx(x);const okO=others.every(q=>v[q.m]==null&&LAZY.has(q.m)?true:test(q,v));if(!okO)return;const okC=v[c.m]==null&&LAZY.has(c.m)?true:test(c,v);if(okC)return;if(fz&&(forca({st,v})??0)<fz)return;n++;if(r==='g')g++});
  const acc=n?g/n*100:null,w=n?wil(g,n):null;let ver='poucos',lt='Poucos jogos barrados';
  if(n>=15&&acc0!=null){if(nec!=null&&acc>=nec&&acc>=acc0-2){ver='bad';lt='Corta jogos bons'}else if(acc<=acc0-8||(nec!=null&&w&&w[1]<nec)){ver='ok';lt='Ajuda'}else{ver='neu';lt='Pouca diferença'}}
  return{c,i,n,g,acc,ver,lt}}).filter(Boolean);
 return{n0:base.n,acc0,nec,rows}}

/* ---------- faixa de odd em que a estratégia lucra ---------- */
function oddBand(st){const P=[];/* resultados reais com odd do mercado */
 Object.entries(hist()).forEach(([k,e])=>{if(e.s!==st.id||!e.r||e.r==='v'||e.sh)return;/* 1.67: com entrada anotada, vale a odd e a stake em que você entrou */const q=sigPL(k,e);if(q&&q.odd>1)P.push([q.odd,q.pl/(q.st>0?q.st:(isLay(st)?(+bkCfg().lay||5):(+bkCfg().stake||2)))])});
 /* backtest com odd real gravada */
 if(btRecs&&btRecs.length&&oddsMem&&oddsMem.size){const k=mktKey(st);btRecs.forEach(x=>{const r=x.res&&x.res[st.id];if(!r||!x.fid)return;const o=oddsMem.get(+x.fid),od=o&&k?o[k]:null;if(!(od>1))return;if(!btRecPass(st,x,x.x))return;const u=roiOf(st,x,r);if(u!=null)P.push([od,u])})}
 if(P.length<40)return{n:P.length};P.sort((a,b)=>a[0]-b[0]);const nb=Math.min(6,Math.floor(P.length/15)),bins=[];
 for(let i=0;i<nb;i++){const sl=P.slice(Math.floor(i*P.length/nb),Math.floor((i+1)*P.length/nb));bins.push({lo:sl[0][0],hi:sl[sl.length-1][0],n:sl.length,roi:sl.reduce((s,x)=>s+x[1],0)/sl.length*100})}
 /* melhor sequência de faixas vizinhas com lucro somado */
 let best=null;for(let i=0;i<bins.length;i++){let s=0,n=0;for(let j=i;j<bins.length;j++){s+=bins[j].roi*bins[j].n;n+=bins[j].n;if(s>0&&n>=30&&(!best||s>best.s))best={i,j,s,n}}}
 return{n:P.length,bins,best:best?{lo:bins[best.i].lo,hi:bins[best.j].hi,n:best.n,roi:best.s/best.n}:null}}
