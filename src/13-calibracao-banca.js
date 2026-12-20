/* ===== calibração ===== */
const CALM=[['btts','Ambas marcam','btts_est',(a,b)=>a>0&&b>0],['o25','Over 2.5','p_over25',(a,b)=>a+b>2],['o15','Over 1.5','p_over15',(a,b)=>a+b>1],['ht','Gol no 1º tempo','p_gol_ht',(a,b,c,d)=>c==null?null:c+d>0],
 ['cs01','Placar 0x1','p_placar_01',(a,b)=>a===0&&b===1],['cs03','Placar 0x3','p_placar_03',(a,b)=>a===0&&b===3],['cs10','Placar 1x0','p_placar_10',(a,b)=>a===1&&b===0],['casa','Mandante vence','prob_casa',(a,b)=>a>b],['u35','Under 3.5','p_under35',(a,b)=>a+b<4],['cs00','Placar 0x0','p_placar_00',(a,b)=>a===0&&b===0],['cs11','Placar 1x1','p_placar_11',(a,b)=>a===1&&b===1],['g2t','Gol no 2º tempo','p_gol_2t',(a,b,c,d)=>c==null?null:a+b-c-d>0]];
let calSel='btts';
function calPts(list,key,fn){const P=[];list.forEach(([x,sc])=>{if(!x||!sc)return;const v=unpackV(x)[key];if(v==null)return;const o=fn(sc[0],sc[1],sc[2],sc[3]);if(o==null)return;P.push([v/100,o?1:0])});
 if(P.length<30)return{n:P.length};P.sort((a,b)=>a[0]-b[0]);const nb=Math.min(10,Math.max(4,Math.floor(P.length/60))),bins=[];
 for(let i=0;i<nb;i++){const q=P.slice(Math.floor(i*P.length/nb),Math.floor((i+1)*P.length/nb));if(q.length)bins.push([q.reduce((s,x)=>s+x[0],0)/q.length,q.reduce((s,x)=>s+x[1],0)/q.length,q.length])}
 const br=P.reduce((s,[p,o])=>s+(p-o)**2,0)/P.length,bias=(P.reduce((s,x)=>s+x[0],0)-P.reduce((s,x)=>s+x[1],0))/P.length*100;return{n:P.length,bins,br,bias}}
async function calUI(){const el=$('#calC');if(!el)return;
 if(!$('#calM').options.length)$('#calM').innerHTML=CALM.map(m=>'<option value="'+m[0]+'">'+m[1]+'</option>').join('');$('#calM').value=calSel;
 if(!btRecs.length&&!demo()){try{await btLoad(false)}catch(e){_ce(e)}}
 const M=CALM.find(m=>m[0]===calSel),sc=x=>{const f=x.fo;return f?[f.goals.home,f.goals.away,f.score.halftime.home,f.score.halftime.away]:null};
 const BQ=btRecs.some(x=>x.xd)?btRecs.filter(x=>x.xd):btRecs;const S=[['Simples · histórico','#7cc4ff',calPts(BQ.map(x=>[x.x,sc(x)]),M[2],M[3])],['Avançado · histórico','#2bff88',calPts(btRecs.map(x=>[x.xd,sc(x)]),M[2],M[3])],
  ['Seus jogos','#ffc857',calPts(Object.values(LS.get(BK2(),{})).map(x=>[x.x,x.sc]),M[2],M[3])]].filter(s=>s[2].bins);
 if(!S.length){el.innerHTML='<p class="note" style="margin:0">Ainda não há jogos suficientes. Baixe o histórico na aba Backtest, ou espere acumular jogos conferidos.</p>';$('#calT').innerHTML='';$('#calN').textContent='';return}
 const raw=Math.max(.04,...S.flatMap(s=>s[2].bins.flatMap(b=>[b[0],b[1]]))),stp=raw<.2?.04:.2,mx=Math.min(1,Math.ceil(raw*1.05/stp)*stp),W=340,Hh=260,pl=38,pb=28,X=p=>pl+p/mx*(W-pl-10),Y=p=>Hh-pb-p/mx*(Hh-pb-10),tk=[0,.25,.5,.75,1].map(t=>t*mx);
 el.innerHTML='<svg viewBox="0 0 '+W+' '+Hh+'" class="calsvg" role="img" aria-label="Gráfico de calibração">'+tk.map(t=>'<line x1="'+pl+'" x2="'+(W-10)+'" y1="'+Y(t)+'" y2="'+Y(t)+'" class="gl"/><text x="'+(pl-6)+'" y="'+(Y(t)+4)+'" text-anchor="end">'+Math.round(t*100)+'%</text><text x="'+X(t)+'" y="'+(Hh-8)+'" text-anchor="middle">'+Math.round(t*100)+'%</text>').join('')+
  '<line x1="'+X(0)+'" y1="'+Y(0)+'" x2="'+X(mx)+'" y2="'+Y(mx)+'" class="dg"/>'+
  S.map(s=>'<polyline fill="none" stroke="'+s[1]+'" stroke-width="2" points="'+s[2].bins.map(b=>X(b[0])+','+Y(b[1])).join(' ')+'"/>'+s[2].bins.map(b=>'<circle cx="'+X(b[0])+'" cy="'+Y(b[1])+'" r="3.5" fill="'+s[1]+'"><title>'+s[0]+': previsto '+Math.round(b[0]*100)+'% · aconteceu '+Math.round(b[1]*100)+'% ('+b[2]+' jogos)</title></circle>').join('')).join('')+'</svg>'+
  '<div class="callg">'+S.map(s=>'<span><i style="background:'+s[1]+'"></i>'+s[0]+'</span>').join('')+'<span><i class="dgi"></i>calibração perfeita</span></div><p class="note" style="margin:6px 0 0">Horizontal: o que o modelo previu · vertical: o que aconteceu.</p>';
 const best=S.slice().sort((a,b)=>a[2].br-b[2].br)[0],sm=S.find(s=>/^Simples/.test(s[0])),av=S.find(s=>/^Avançado/.test(s[0]));
 $('#calN').textContent=S.map(s=>s[2].n).reduce((a,b)=>Math.max(a,b),0)+' jogos';
 $('#calT').innerHTML='<table class="pt"><thead><tr><th>Fonte</th><th class="num">Jogos</th><th class="num">Erro (Brier)</th><th class="num">Viés</th></tr></thead><tbody>'+S.map(s=>'<tr><td><span class="nm"><i class="sw" style="background:'+s[1]+'"></i>'+s[0]+'</span></td><td class="num">'+s[2].n+'</td><td class="num'+(s===best&&S.length>1?' pos':'')+'">'+s[2].br.toFixed(4).replace('.',',')+'</td><td class="num">'+(s[2].bias>0?'+':'')+s[2].bias.toFixed(1).replace('.',',')+' pts</td></tr>').join('')+'</tbody></table>'+
  '<p class="note">Erro menor = previsões melhores. Viés positivo = o modelo promete mais do que acontece; negativo = promete menos.'+(sm&&av?' Neste mercado o '+(av[2].br<sm[2].br?'<b>Avançado</b>':'<b>Simples</b>')+' errou menos'+(Math.abs(av[2].br-sm[2].br)/sm[2].br<.005?' (diferença mínima)':'')+'. Você escolhe o modelo em Ajustes → Dados.':'')+'</p>'}

/* ===== aba Backtest ===== */
let btSt=null;
/* exportação completa do backtest para análise externa: uma linha por jogo */
async function btExport(){const b=$('#btExp');if(b.disabled)return;b.disabled=true;const t0=b.textContent;b.textContent='Gerando…';
 try{if(!btRecs.length&&!demo()){try{await btLoad(false)}catch(e){_ce(e)}}if(!btRecs.length){toast('Baixe o backtest primeiro (botão Baixar e testar)');return}
  await btEvLoad();btFill();const m=cfg.modelo==='dc'?'dc':'simples',SS=strats.filter(s=>s.resultado);
  const DCK=VK.filter(k=>/^p_|^prob_|btts_est|media_gols_esperada|^dc_/.test(k));
  const cols=['data','liga','fixture_id','mandante','visitante','ht_casa','ht_fora','ft_casa','ft_fora','gols_minutos',...VK,...DCK.map(k=>'dc.'+k)];
  SS.forEach(st=>cols.push(st.id+'.passou',st.id+'.forca',st.id+'.res',st.id+'.pl'));
  const linhas=[];
  for(let i=0;i<btRecs.length;i++){const x=btRecs[i],f=x.fo,nm=x.nm||(btNm&&x.fid&&btNm[x.fid])||[null,null],g=btEv&&x.fid?btEv[x.fid]:null,vs=unpackV(x.x),vd=x.xd?unpackV(x.xd):null,vm=m==='dc'&&vd?vd:vs;
   const row=[x.d,x.lg,x.fid||null,nm[0],nm[1],f.score?.halftime?.home??null,f.score?.halftime?.away??null,f.goals.home,f.goals.away,g&&g.length===f.goals.home+f.goals.away?g.map(([mi,sd])=>mi+sd).join(' '):(g&&!g.length&&!(f.goals.home+f.goals.away)?'':null)];
   VK.forEach(k=>row.push(vs[k]??null));DCK.forEach(k=>row.push(vd?vd[k]??null:null));
   SS.forEach(st=>{const ok=btConds(st.condicoes).every(c=>vm[c.m]==null&&LAZY.has(c.m)?true:test(c,vm));row.push(ok?1:0,forca({st,v:vm})??null,x.res&&x.res[st.id]||null,x.pl&&x.pl[st.id]!=null?x.pl[st.id]:null)});
   linhas.push(row);if(i%3000===2999)await new Promise(r=>setTimeout(r,0))}
  const meta={app:'radar-de-sinais',tipo:'backtest',versao_app:(()=>{try{return window.radar.info().version}catch(e){return''}})(),gerado:new Date().toISOString(),modelo_usado_em_passou:m,comissao:+cfg.comissao||0,
   notas:'Uma linha por jogo. Métricas = valores antes do jogo (modelo simples); colunas dc.* = probabilidades do Dixon-Coles. <estrategia>.passou = passou nos filtros (sem a força mínima); .forca = força; .res = g/r do mercado nesse jogo (vale mesmo se não passou); .pl = % da responsabilidade nas saídas dos lays. gols_minutos = minuto+lado (h=mandante, a=visitante); vazio = 0x0; null = sem minutos.',
   estrategias:SS.map(st=>({id:st.id,nome:st.nome,mercado:st.mercado,ativo:!!st.ativo,sombra:!!st.sombra,forca_min:+st.forca_min||0,copas:st.copas!==false,odd_media:st.odd_media??null,odd_lay:isLay(st)?layOdd(st):null,condicoes:st.condicoes,resultado:st.resultado,necessario:needed(st)})),colunas:cols,linhas};
  const blob=new Blob([JSON.stringify(meta)]),gz=await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob();
  const a=document.createElement('a');a.href=URL.createObjectURL(gz);a.download='radar-backtest-'+day()+'.json.gz';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);
  toast('Arquivo gerado: '+linhas.length.toLocaleString('pt-BR')+' jogos · '+(gz.size/1048576).toFixed(1).replace('.',',')+' MB')}
 catch(e){toast('Não deu para gerar o arquivo: '+e.message)}finally{b.disabled=false;b.textContent=t0}}
function btPass(st,B){const conds=btConds(st.condicoes),fz=+st.forca_min||0,out=[];
 B.forEach(x=>{const r=x.res&&x.res[st.id];if(!r||!x.x)return;const v=typeof revV==='function'?revV(st,x,revUsesMl(st.condicoes)):bvx(x);
  if(!conds.every(c=>v[c.m]==null&&LAZY.has(c.m)?true:test(c,v)))return;const f=forca({st,v});if(fz&&(f??0)<fz)return;out.push({d:x.d,lg:x.lg,r,fz:f,pl:x.pl?x.pl[st.id]:null,x})});
 return out.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)}
function btUnit(st,r,pl){return unitOf(st,r,pl,null)}
function btStats(st,P){const n=P.length,g=P.filter(x=>x.r==='g').length;let cum=0,pk=0,dd=0,run=0,mr=0,ok=true;const curve=[];
 P.forEach(x=>{const u=btUnit(st,x.r,x.pl);if(u==null){ok=false;return}cum+=u;pk=Math.max(pk,cum);dd=Math.max(dd,pk-cum);curve.push([x.d,cum]);if(x.r==='r'){run++;mr=Math.max(mr,run)}else run=0});
 return{n,g,acc:n?g/n*100:null,w:wil(g,n),lucro:ok&&n?cum:null,yld:ok&&n?cum/n*100:null,dd,mr,curve}}
const nBR=(x,d)=>x==null?'—':(x>0?'+':'')+x.toFixed(d??1).replace('.',',');
/* marcas redondas no eixo Y, sempre passando pelo zero */
function niceTicks(mn,mx){const sp=(mx-mn)||1,raw=sp/4,p=Math.pow(10,Math.floor(Math.log10(raw))),st=[1,2,5,10].map(k=>k*p).find(k=>k>=raw);
 const a=Math.floor(mn/st+1e-9)*st,b=Math.ceil(mx/st-1e-9)*st,t=[];for(let v=a;v<=b+st/2;v+=st)t.push(Math.abs(v)<st/1e6?0:v);return{mn:a,mx:b,t,st}}
function svgLine(curve,col){col=ccol(col);if(curve.length<2)return'<p class="note">Poucos sinais para desenhar a curva.</p>';
 const ys=curve.map(c=>c[1]),NT=niceTicks(Math.min(0,...ys),Math.max(0,...ys)),W=1080,H=250,L=46,R=12,T=12,B=28,mn=NT.mn,mx=NT.mx,sp=(mx-mn)||1,X=i=>L+i/(curve.length-1)*(W-L-R),Y=v=>T+(1-(v-mn)/sp)*(H-T-B);
 const ticks=NT.t;let o='';
 ticks.forEach(t=>{o+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(t)+'" y2="'+Y(t)+'" class="gl"/><text x="'+(L-8)+'" y="'+(Y(t)+4)+'" text-anchor="end">'+nBR(t,0)+'</text>'});
 o+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(0)+'" y2="'+Y(0)+'" class="zl"/>';
 const idx=[0,Math.floor((curve.length-1)/2),curve.length-1];idx.forEach((i,k)=>{const d=curve[i][0];o+='<text x="'+X(i)+'" y="'+(H-8)+'" text-anchor="'+(k===0?'start':k===2?'end':'middle')+'">'+d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(2,4)+'</text>'});
 const pts=curve.map((c,i)=>X(i).toFixed(1)+','+Y(c[1]).toFixed(1)).join(' ');
 o+='<polygon points="'+X(0)+','+Y(0)+' '+pts+' '+X(curve.length-1)+','+Y(0)+'" fill="'+col+'" opacity=".09"/><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="2" stroke-linejoin="round"/>';
 const last=curve[curve.length-1][1];o+='<circle cx="'+X(curve.length-1)+'" cy="'+Y(last)+'" r="4" fill="'+col+'"/>';
 return '<svg viewBox="0 0 '+W+' '+H+'" class="btsvg" role="img" aria-label="Lucro acumulado">'+o+'</svg>'}
function svgBars(items,nec){if(!items.length)return'';const W=1080,H=220,L=40,R=10,T=14,B=40,bw=(W-L-R)/items.length,Y=v=>T+(1-v/100)*(H-T-B);let o='';
 [0,25,50,75,100].forEach(t=>{o+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(t)+'" y2="'+Y(t)+'" class="gl"/><text x="'+(L-8)+'" y="'+(Y(t)+4)+'" text-anchor="end">'+t+'%</text>'});
 items.forEach((it,i)=>{const x=L+i*bw+bw*.18,w=bw*.64,v=it.v;if(v==null)return;const good=nec!=null&&v>=nec,cls=it.n<10?'b-dim':good?'b-ok':'b-no';
  o+='<rect x="'+x.toFixed(1)+'" y="'+Y(v).toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+(Y(0)-Y(v)).toFixed(1)+'" rx="3" class="'+cls+'"><title>'+esc(it.lab)+': '+Math.round(v)+'% em '+it.n+' sinais</title></rect>';
  if(items.length<=16)o+='<text x="'+(x+w/2).toFixed(1)+'" y="'+(Y(v)-5).toFixed(1)+'" text-anchor="middle" class="bv">'+Math.round(v)+'%</text>';
  if(items.length<=16||i%Math.ceil(items.length/12)===0)o+='<text x="'+(x+w/2).toFixed(1)+'" y="'+(H-22)+'" text-anchor="middle">'+esc(it.lab)+'</text><text x="'+(x+w/2).toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle" class="bn">'+it.n+'</text>'});
 if(nec!=null)o+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(nec)+'" y2="'+Y(nec)+'" class="nl"/>';
 return '<svg viewBox="0 0 '+W+' '+H+'" class="btsvg" role="img">'+o+'</svg>'}
function hBars(rows,nec){return '<div class="hb">'+rows.map(r=>{const good=nec!=null&&r.v>=nec;return '<div class="hb-r"><span class="hb-l" title="'+esc(r.lab)+'">'+esc(r.lab)+'</span><div class="hb-t"><i class="'+(r.n<10?'b-dim':good?'b-ok':'b-no')+'" style="width:'+Math.max(1,r.v)+'%"></i>'+(nec!=null?'<u style="left:'+nec+'%"></u>':'')+'</div><b>'+Math.round(r.v)+'%</b><small>'+r.n+'</small></div>'}).join('')+'</div>'}
/* lista de jogos do backtest com o minuto dos gols */
let btListN=30;
/* gols por faixa de minuto */
const GW=[[1,15,"1–15'"],[16,30,"16–30'"],[31,45,"31–45'"],[46,70,"46–70'"],[71,200,"71–90'"]];
function gwStats(recs){const W=GW.map(()=>({g:0,h:0,a:0,t:0})),first=GW.map(()=>0);let n=0,none=0;
 recs.forEach(x=>{const g=btEv&&x.fid?btEv[x.fid]:null;if(!g)return;const f=x.fo;if(g.length!==f.goals.home+f.goals.away)return;n++;
  GW.forEach(([a,b],i)=>{const q=g.filter(([m])=>m>=a&&m<=b);if(q.length)W[i].g++;if(q.some(z=>z[1]==='h'))W[i].h++;if(q.some(z=>z[1]==='a'))W[i].a++;W[i].t+=q.length});
  if(!g.length)none++;else{const i=GW.findIndex(([a,b])=>g[0][0]>=a&&g[0][0]<=b);if(i>=0)first[i]++}});
 return{n,W,first,none}}
function btGwHtml(st,P,BR){const S=gwStats(P.map(q=>q.x)),B=gwStats(BR),miss=P.filter(q=>q.x.fid&&!(btEv&&btEv[q.x.fid])).length,req=Math.ceil(miss/20);
 const pc=(a,n)=>n?Math.round(a/n*100):null,bar=(v,cls)=>'<span class="gw-b"><i class="'+(cls||'')+'" style="width:'+Math.max(1,v??0)+'%"></i></span>';
 let h='<div class="panel bt-c bt-wide"><div class="bt-ch"><b>Gols por faixa de minuto</b><span class="dim">sinais desta estratégia · minutos disponíveis em '+S.n.toLocaleString('pt-BR')+' de '+P.length.toLocaleString('pt-BR')+' jogos</span>'+
  (miss&&!demo()?'<button type="button" class="sm" data-btgw="1" style="margin-left:auto" title="Busca o minuto dos gols de todos os sinais desta estratégia que ainda não têm (1 consulta a cada 20 jogos). Fica guardado no computador.">Buscar minutos de todos ('+req+(req===1?' consulta':' consultas')+')</button>':'')+'</div>';
 if(S.n<10){h+='<p class="note">'+(S.n?'Poucos jogos com minuto dos gols ainda ('+S.n+').':'Ainda não há minuto dos gols para os sinais desta estratégia.')+' Use o botão acima para buscar.</p></div>';return h}
 const showB=B.n>=50;
 h+='<div class="scroll"><table class="pt gwt"><thead><tr><th>Faixa</th><th>Jogos com gol</th><th class="num" title="Jogos em que o mandante marcou na faixa">Mandante</th><th class="num" title="Jogos em que o visitante marcou na faixa">Visitante</th><th class="num">Gols/jogo</th><th title="Em que faixa saiu o primeiro gol do jogo">1º gol do jogo</th>'+(showB?'<th class="num" title="Todos os jogos baixados que têm minuto dos gols ('+B.n.toLocaleString('pt-BR')+')">Todos os jogos</th>':'')+'</tr></thead><tbody>'+
  GW.map(([a,b,l],i)=>{const w=S.W[i],v=pc(w.g,S.n),f=pc(S.first[i],S.n),bv=showB?pc(B.W[i].g,B.n):null;
   return '<tr><td><b>'+l+'</b></td><td><span class="gw-c">'+bar(v)+'<b>'+v+'%</b><small>'+w.g+'</small></span></td><td class="num">'+pc(w.h,S.n)+'%</td><td class="num">'+pc(w.a,S.n)+'%</td><td class="num">'+(w.t/S.n).toFixed(2).replace('.',',')+'</td>'+
    '<td><span class="gw-c">'+bar(f,'f')+'<b>'+f+'%</b><small>'+S.first[i]+'</small></span></td>'+(showB?'<td class="num">'+bv+'%'+(bv!=null&&v!=null&&Math.abs(v-bv)>=3?' <small class="'+(v>bv?'pos':'neg')+'">'+(v>bv?'+':'')+(v-bv)+'</small>':'')+'</td>':'')+'</tr>'}).join('')+
  '<tr class="tot"><td>Sem gols</td><td colspan="4" class="dim">'+pc(S.none,S.n)+'% dos jogos terminaram 0x0 ('+S.none+')</td><td></td>'+(showB?'<td class="num">'+pc(B.none,B.n)+'%</td>':'')+'</tr></tbody></table></div>'+
  '<p class="note" style="margin:8px 0 0">"Jogos com gol": em quantos jogos saiu pelo menos um gol na faixa. "Mandante"/"Visitante": em quantos jogos aquele time marcou na faixa. "1º gol do jogo": em que faixa saiu o primeiro gol. Acréscimos do 1º tempo contam em 31–45\' e os do 2º em 71–90\'. '+(showB?'"Todos" compara com a média de todos os jogos baixados que têm minuto; o número pequeno é a diferença em pontos.':'')+'</p></div>';
 return h}
function btGamesHtml(st,P){const L=P.slice().sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0),show=L.slice(0,btListN),miss=show.filter(q=>q.x.fid&&(!(btEv&&btEv[q.x.fid])||!q.x.nm&&!(btNm&&btNm[q.x.fid]))).map(q=>q.x.fid);
 const row=q=>{const x=q.x,f=x.fo,g=btEv&&x.fid?btEv[x.fid]:null,res=judge(st.resultado,btFo(x),true)||{},ht=f.score?.halftime,nm=x.nm||(btNm&&x.fid&&btNm[x.fid])||['Mandante','Visitante'];
  return '<tr><td>'+esc(new Date(x.d+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit'}))+'</td><td class="dim">'+esc(x.lg||'')+'</td><td>'+esc(nm[0]+' × '+nm[1])+'</td>'+
  '<td class="num">'+f.goals.home+'–'+f.goals.away+(ht&&ht.home!=null?' <small class="dim">('+ht.home+'–'+ht.away+')</small>':'')+'</td><td class="gls gls-t">'+(g&&g.length!==f.goals.home+f.goals.away?'<span class="dim" title="Os lances deste jogo vieram incompletos na API">incompleto</span>':g?(g.length?glTxt(g,nm[0],nm[1]):'<span class="dim">sem gols</span>'):'<span class="dim">—</span>')+'</td>'+
  '<td><span class="rb '+q.r+'" title="'+esc(res.m||'')+'">'+(q.r==='g'?'Green':'Red')+(q.pl!=null?' <em>'+(q.pl>0?'+':'')+String(q.pl).replace('.',',')+'%</em>':'')+'</span></td></tr>'};
 return '<div class="panel bt-c bt-wide"><div class="bt-ch"><b>Jogos</b><span class="dim">mais recentes primeiro · placar do intervalo entre parênteses · minuto de cada gol com o placar depois dele</span>'+
  (miss.length&&!demo()?'<button type="button" class="sm" data-btgl="1" style="margin-left:auto">Buscar minutos dos gols ('+Math.ceil(miss.length/20)+(Math.ceil(miss.length/20)===1?' consulta':' consultas')+')</button>':'')+'</div>'+
  '<div class="scroll"><table class="pt btgl"><thead><tr><th>Data</th><th>Liga</th><th>Jogo</th><th class="num">Placar</th><th>Gols</th><th>Resultado</th></tr></thead><tbody>'+show.map(row).join('')+'</tbody></table></div>'+
  (L.length>show.length?'<div class="row-btn"><button type="button" class="sm ghost" data-btmore="1">Mostrar mais 30 ('+show.length+' de '+L.length.toLocaleString('pt-BR')+')</button></div>':'')+'</div>'}
async function btGlFetch(all){const D=strats.find(s=>s.id===btSt);if(!D)return;await btEvLoad();const P0=btPass(D,btView(btModel||(cfg.modelo==='dc'?'dc':'s'))).sort((a,b)=>a.d<b.d?1:-1),P=all?P0:P0.slice(0,btListN),ids=P.filter(q=>q.x.fid&&(!btEv[q.x.fid]||!q.x.nm&&!btNm[q.x.fid])).map(q=>q.x.fid);let done=0;
 for(let i=0;i<ids.length;i+=20){if(!budgetOk(3)){toast('Parei para não estourar o limite de hoje');break}
  try{const r=await api('fixtures?ids='+ids.slice(i,i+20).join('-'),false,'Backtest');(r||[]).forEach(x=>{btEv[x.fixture.id]=goalsOf(x).map(q=>[q.min,q.sd]);btNm[x.fixture.id]=[x.teams?.home?.name,x.teams?.away?.name]});done+=20;
   if(all){const b=$('[data-btgw]');if(b)b.textContent='Buscando… '+Math.min(done,ids.length)+' de '+ids.length;if(done%400===0){try{await idb.set('btev',btEv);await idb.set('btnm',btNm)}catch(e){_ce(e)}}}}catch(e){toast(planBlocked(e)?'Os lances dos jogos antigos não vieram no seu plano da API':'Parei: '+e.message);break}}
 try{await idb.set('btev',btEv);await idb.set('btnm',btNm)}catch(e){_ce(e)}btKey='';btFill();btPage()}
function btPage(){const el=$('#btBody');if(!el)return;
 if(!btRecs.length){el.innerHTML=btBusy?'':'<div class="empty"><b>Nenhuma temporada baixada ainda</b><br>Escolha as temporadas acima e clique em “Baixar e testar”.</div>';return}
 btFill();const model=btModel||(cfg.modelo==='dc'?'dc':'s'),BR=btView(model),ss=strats.filter(s=>s.resultado);
 const R=ss.map(st=>{const P=btPass(st,BR),S=btStats(st,P),RO=(()=>{let n=0,u=0;if(typeof oddsMem!=='undefined'&&oddsMem.size)P.forEach(q=>{const v=roiOf(st,q.x,q.r);if(v!=null){n++;u+=v}});return{n,y:n?u/n*100:null}})(),nec=needed(st),B=BR.filter(x=>x.res&&x.res[st.id]),bg=B.filter(x=>x.res[st.id]==='g').length,[sit,cls]=verdict(S.n,S.g,nec);return{st,P,S,RO,nec,base:B.length?bg/B.length*100:null,sit,cls}});
 if(!btSt||!ss.some(s=>s.id===btSt))btSt=(R.slice().sort((a,b)=>(b.S.n>=30)-(a.S.n>=30)||(b.S.yld??-1e9)-(a.S.yld??-1e9))[0]||{}).st?.id||null;
 const ns=new Set(BR.map(x=>x.lg)).size,seas=new Set(BR.map(x=>x.d.slice(0,4))).size,okN=R.filter(r=>r.cls==='ok').length,yR=r=>r.RO&&r.RO.n>=100&&r.RO.y!=null?r.RO.y:r.S.yld,best=R.filter(r=>r.S.n>=30&&yR(r)!=null).sort((a,b)=>yR(b)-yR(a))[0];
 let h='<div class="kpis kpis4"><div class="kpi main"><span>Jogos testados</span><b>'+BR.length.toLocaleString('pt-BR')+'</b><small>'+ns+' ligas · '+seas+' anos de jogos · modelo '+(model==='dc'?'avançado':'simples')+(typeof oddsMem!=='undefined'&&oddsMem.size?' · '+BR.filter(x=>x.fid&&oddsMem.has(+x.fid)).length.toLocaleString('pt-BR')+' com odd real':'')+'</small></div>'+
  '<div class="kpi"><span>Acima do necessário</span><b>'+okN+' de '+R.length+'</b><small>confirmadas pela margem de erro</small></div>'+
  '<div class="kpi"><span>Melhor yield</span><b class="'+(best&&yR(best)>=0?'pos':'neg')+'">'+(best?nBR(yR(best))+'%':'—')+'</b><small>'+(best?esc(best.st.nome)+' · '+(best.RO&&best.RO.n>=100?'com odd real ('+best.RO.n+' jogos)':'odd fixa, tende a ser otimista'):'nenhuma com 30+ sinais')+'</small></div></div>';
 h+='<div id="btSel"></div>';
 h+='<h2>Resumo por estratégia</h2><p class="note lead">Clique numa linha para ver os gráficos dela. Lucro em unidades: no back, 1 unidade = o valor apostado (com a odd média da estratégia); no lay, 1 unidade = a responsabilidade (com a odd do lay e a perda na saída). <b>Com odd real</b>: o mesmo cálculo só nos jogos em que o app guardou a odd do mercado antes do jogo'+(typeof oddsMem!=='undefined'&&oddsMem.size?' ('+oddsMem.size.toLocaleString('pt-BR')+' jogos guardados'+(oddsFirst?' desde '+oddsFirst.split('-').reverse().join('/'):'')+')':'')+'. Essa base cresce sozinha todo dia e, com o tempo, é o número que vale.</p>'+
  '<div class="panel scroll"><table class="pt btt"><thead><tr><th>Estratégia</th><th class="num">Sinais</th><th class="num">Acerto</th><th class="num">Base</th><th class="num">Necessário</th><th class="num" title="Com a odd que você definiu na estratégia (odd fixa). Nos backs, os filtros escolhem favoritos e a odd real costuma ser menor: este número tende a ser otimista">Lucro<small class="ci">odd fixa</small></th><th class="num" title="Com a odd fixa da estratégia">Yield<small class="ci">odd fixa</small></th><th class="num" title="Yield só nos jogos em que o app guardou a odd real do mercado antes do jogo (a base de odds cresce todo dia)">Com odd real</th><th>Situação</th></tr></thead><tbody>'+
  R.map(r=>'<tr data-btst="'+esc(r.st.id)+'"'+(r.st.id===btSt?' class="on"':'')+'><td><span class="nm"><i class="sw" style="background:'+scol(r.st)+'"></i>'+esc(r.st.nome)+(r.st.sombra?' <span class="tag">sombra</span>':'')+(r.st.ativo?'':' <span class="dim">· desligada</span>')+'</span></td><td class="num">'+r.S.n+'</td><td class="num big">'+pc0(r.S.acc)+(r.S.n>=5?'<small class="ci">'+Math.round(r.S.w[0])+'–'+Math.round(r.S.w[1])+'%</small>':'')+'</td><td class="num">'+pc0(r.base)+'</td><td class="num">'+pc0(r.nec)+'</td><td class="num '+(r.S.lucro==null?'':sgc(r.S.lucro))+'">'+(r.S.lucro==null?'—':nBR(r.S.lucro)+' un.')+'</td><td class="num '+(r.S.yld==null?'':sgc(r.S.yld))+'">'+(r.S.yld==null?'—':nBR(r.S.yld)+'%')+'</td><td class="num '+(r.RO.n>=30&&r.RO.y!=null?sgc(r.RO.y):'dim')+'">'+(r.RO.n?nBR(r.RO.y)+'%<small class="ci">'+r.RO.n+' jogos</small>':'—')+'</td><td><span class="sit '+r.cls+'">'+r.sit+'</span></td></tr>').join('')+'</tbody></table></div>';
 const D=R.find(r=>r.st.id===btSt);
 if(D){const S=D.S,col=scol(D.st),P=D.P;
  h+='<h2 class="bt-dh"><i class="sw" style="background:'+col+'"></i>'+esc(D.st.nome)+'<span class="dim">'+esc(D.st.mercado||'')+'</span></h2>';
  h+='<div class="bt-k">'+[['Sinais',S.n,''],['Acerto',pc0(S.acc),S.n>=5?'margem '+Math.round(S.w[0])+'–'+Math.round(S.w[1])+'%':''],['Lucro',S.lucro==null?'—':nBR(S.lucro)+' un.',S.lucro==null?'defina a odd média':'',S.lucro==null?'':sgc(S.lucro)],['Yield',S.yld==null?'—':nBR(S.yld)+'%','lucro por entrada',S.yld==null?'':sgc(S.yld)],['Maior queda',S.lucro==null?'—':'−'+S.dd.toFixed(1).replace('.',',')+' un.','do pico ao fundo'],['Reds seguidos',S.mr,'maior sequência']].map(k=>'<div><span>'+k[0]+'</span><b class="'+(k[3]||'')+'">'+k[1]+'</b><small>'+k[2]+'</small></div>').join('')+'</div>';
  if(!P.length)h+='<div class="empty" style="margin-top:14px">Nenhum sinal desta estratégia nas temporadas baixadas.</div>';
  else{
   h+='<div class="bt-g"><div class="panel bt-c bt-wide"><div class="bt-ch"><b>Lucro acumulado</b><span class="dim">em unidades, sinal a sinal, na ordem das datas</span></div>'+(S.lucro==null?'<p class="note">Defina a odd média da estratégia (aba Estratégias) para ver o lucro.</p>':svgLine(S.curve,col))+'</div>';
   const byM={};P.forEach(x=>{const k=x.d.slice(0,7);(byM[k]=byM[k]||[]).push(x)});const mk=Object.keys(byM).sort();
   const mItems=mk.map(k=>({lab:k.slice(5)+'/'+k.slice(2,4),v:byM[k].filter(x=>x.r==='g').length/byM[k].length*100,n:byM[k].length}));
   h+='<div class="panel bt-c bt-wide"><div class="bt-ch"><b>Acerto por mês</b><span class="dim">número embaixo = sinais no mês · cinza = menos de 10 · traço amarelo = necessário ('+pc0(D.nec)+')</span></div>'+svgBars(mItems,D.nec)+'</div>';
   const byL={};P.forEach(x=>{(byL[x.lg]=byL[x.lg]||[]).push(x)});const lRows=Object.entries(byL).map(([k,a])=>({lab:k,v:a.filter(x=>x.r==='g').length/a.length*100,n:a.length})).sort((a,b)=>b.n-a.n).slice(0,14);
   h+='<div class="panel bt-c"><div class="bt-ch"><b>Por liga</b><span class="dim">acerto · sinais · traço = necessário</span></div>'+hBars(lRows,D.nec)+'</div>';
   const FB=[[0,25,'0–24'],[25,50,'25–49'],[50,75,'50–74'],[75,101,'75–100']],fItems=FB.map(([a,b,l])=>{const q=P.filter(x=>x.fz!=null&&x.fz>=a&&x.fz<b);return{lab:'Força '+l,v:q.length?q.filter(x=>x.r==='g').length/q.length*100:null,n:q.length}}).filter(x=>x.n);
   h+=btGwHtml(D.st,P,BR)+btGamesHtml(D.st,P);
   h+='<div class="panel bt-c"><div class="bt-ch"><b>Por força do sinal</b><span class="dim">sinais com mais folga acertam mais?</span></div>'+(fItems.length?hBars(fItems,D.nec):'<p class="note">Sem dados de força.</p>')+'</div></div>'}}
 h+='<p class="note" style="margin-top:18px">Aproximações: a probabilidade de vitória vem do modelo (não da previsão da API), “últimos 5” considera só jogos da liga, a “Previsão API” não existe no histórico (filtro ignorado) e “mandante marcou primeiro” conta como aprovado. Nos lays, a saída usa o minuto dos gols quando os lances já foram conferidos (linha “Saída dos lays” no topo); senão, é estimada pelo placar do intervalo e final. O lucro usa a odd média que você definiu, não a odd real de cada jogo — e os jogos filtrados costumam pagar menos que a média, então trate lucro e yield como teto.</p>';
 h+=btReval();h+=btHoldHtml(BR);
 el.innerHTML=h;try{selBtUI()}catch(e){_ce(e)}}

/* ===== Minha banca: entradas pessoais, tudo em % da banca ===== */
const BTK='rt_bets'+sfx(),BCK='rt_bank'+sfx();
let bkEdit=null,bkPer='all',bkDelArm=null,bkAll=false,bkInl=null;
const bkCfg=()=>Object.assign({valor:0,stake:2,lay:5,show:false},LS.get(BCK,{}));
const bets=()=>LS.get(BTK,[]);
/* mesmo padrão de sinal do resto do app: + e − (sinal de menos tipográfico) */
const pctBR=(x,d)=>{if(x==null||!isFinite(x))return'—';const t=Math.abs(x).toFixed(d??1).replace('.',',');return(+t.replace(',','.')===0?'':x>0?'+':'−')+t+'%'};
const pct0=(x,d)=>x==null||!isFinite(x)?'—':x.toFixed(d??1).replace('.',',')+'%';
/* lucro da entrada em % da banca */
function betPL(e){const c=(+cfg.comissao||0)/100,st=+e.st||0,oi=+e.oi,oo=+e.oo;if(!st||!(oi>1))return 0;let x=0;
 /* lay ligado a um sinal que saiu num cenário (ex.: 0x0 aos 70' = −10% da responsabilidade) */
 if(e.plp!=null&&(e.res==='g'||e.res==='r'))return st*e.plp/100*(e.plp>0?1-c:1);/* 1.54: vale também para back com saída (Over 0.5 FT: −50% da entrada) */
 if(e.tipo==='lay'){if(e.res==='g')x=st*(1-c)/(oi-1);else if(e.res==='r')x=-st;else if(e.res==='s'&&oo>1)x=st*(1-oi/oo)/(oi-1)}
 else{if(e.res==='g')x=st*(oi-1)*(1-c);else if(e.res==='r')x=-st;else if(e.res==='s'&&oo>1)x=st*(oi/oo-1)}
 if(e.res==='s'&&x>0)x*=1-c;return x}
const betDone=e=>['g','r','s'].includes(e.res);
const betWin=e=>e.res==='g'||e.res==='s'&&betPL(e)>0;
/* a entrada ligada a um sinal segue o resultado do histórico, inclusive correções feitas depois;
   se você mudou o resultado na própria banca (sync desligado), a banca manda */
function betsSync(){const B=bets(),h=hist();let ch=false;B.forEach(e=>{const H=e.k&&h[e.k];if(!H||!H.r)return;const lay=e.tipo==='lay',pl=H.pl!=null?H.pl:null;
  if(e.res==='a'){e.res=H.r;e.sync=1;if(pl!=null)e.plp=pl;ch=true}
  else if(e.sync&&(e.res!==H.r||(e.plp??null)!==pl)){e.res=H.r;if(pl!=null)e.plp=pl;else delete e.plp;ch=true}});if(ch)LS.set(BTK,B);return B}
function betsPer(B){if(bkPer==='all')return B;if(bkPer==='mes'){const m=day().slice(0,7);return B.filter(e=>e.d.slice(0,7)===m)}const lim=ymd(new Date(Date.now()-(+bkPer-1)*864e5));return B.filter(e=>e.d>=lim)}
/* soma simples em % da banca, a mesma regra do resultado do dia (antes multiplicava e não batia com a soma) */
function bankCurve(B){let b=1,pk=1,dd=0;const pts=[];B.filter(betDone).sort((a,c)=>a.d<c.d?-1:a.d>c.d?1:a.t-c.t).forEach(e=>{b+=betPL(e)/100;pk=Math.max(pk,b);dd=Math.max(dd,(pk-b)*100);pts.push([e.d,(b-1)*100])});return{b,dd,pts}}
/* cores dos gráficos legíveis no tema claro */
const LCOL={'#2bff88':'#0b9a55','#ff5d6c':'#d22c46'};
const ccol=c=>document.documentElement.classList.contains('light')&&LCOL[String(c).toLowerCase()]||c;
function svgMulti(series,yFmt,fixed,Wd,xl){series=series.map(x=>Object.assign({},x,{col:ccol(x.col)}));const all=series.flatMap(s=>s.pts.map(p=>p[1]));if(!all.length)return'';
 const W=Wd||1080,H=Wd?250:250,L=50,R=12,T=12,B=28,N=Math.max(...series.map(s=>s.pts.length));if(N<2)return'<p class="note">Poucas entradas para desenhar.</p>';
 let mn=fixed?fixed[0]:Math.min(0,...all),mx=fixed?fixed[1]:Math.max(0,...all);if(mx===mn)mx=mn+1;let TK=[0,1,2,3,4].map(k=>mn+(mx-mn)/4*k),DEC=0;if(!fixed){const NT=niceTicks(mn,mx);mn=NT.mn;mx=NT.mx;TK=NT.t;DEC=NT.st>=1?0:NT.st>=.1?1:2}const X=i=>L+i/(N-1)*(W-L-R),Y=v=>T+(1-(v-mn)/(mx-mn))*(H-T-B);let o='';
 TK.forEach(t=>{o+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(t)+'" y2="'+Y(t)+'" class="gl"/><text x="'+(L-8)+'" y="'+(Y(t)+4)+'" text-anchor="end">'+yFmt(t,DEC)+'</text>'});
 if(!fixed)o+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(0)+'" y2="'+Y(0)+'" class="zl"/>';
 o+='<text x="'+L+'" y="'+(H-8)+'">'+(xl?xl[0]:'1ª entrada')+'</text><text x="'+(W-R)+'" y="'+(H-8)+'" text-anchor="end">'+(xl?xl[1]:N+'ª')+'</text>';
 series.forEach(s=>{if(s.pts.length<1)return;const pts=s.pts.map((p,i)=>X(i).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ');
  if(s.fill)o+='<polygon points="'+X(0)+','+Y(Math.max(mn,0))+' '+pts+' '+X(s.pts.length-1)+','+Y(Math.max(mn,0))+'" fill="'+s.col+'" opacity=".09"/>';
  o+='<polyline points="'+pts+'" fill="none" stroke="'+s.col+'" stroke-width="2" stroke-linejoin="round"><title>'+esc(s.nome)+'</title></polyline><circle cx="'+X(s.pts.length-1)+'" cy="'+Y(s.pts[s.pts.length-1][1])+'" r="3.5" fill="'+s.col+'"/>';
  /* pontos com o valor ao passar o mouse */
  if(s.dots)s.pts.forEach((p,i)=>{o+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(p[1]).toFixed(1)+'" r="'+(N>40?2:3)+'" fill="'+s.col+'" class="pdot"><title>'+esc(String(p[0]))+' · '+yFmt(p[1],2)+'</title></circle>'})});
 return '<svg viewBox="0 0 '+W+' '+H+'" class="btsvg" role="img">'+o+'</svg>'+(series.length>1?'<div class="callg">'+series.map(s=>'<span><i style="background:'+s.col+'"></i>'+esc(s.nome)+'</span>').join('')+'</div>':'')}
function bkFormFill(e){const C=bkCfg();e=e||{};$('#bkD').value=e.d||day();$('#bkJ').value=e.jogo||'';$('#bkS').value=e.sid&&strats.some(s=>s.id===e.sid)?e.sid:'';$('#bkT').value=e.tipo||'back';
 $('#bkOi').value=e.oi??'';$('#bkOo').value=e.oo??'';$('#bkSt').value=e.st??(e.tipo==='lay'?C.lay:C.stake);$('#bkR').value=e.res||'a';$('#bkN').value=e.nota||'';$('#bkJ').dataset.k=e.k||'';
 $('#bkAdd').textContent=bkEdit?'Salvar alteração':'Anotar entrada';$('#bkCx').hidden=!bkEdit;bkHint()}
function bkHint(){const tp=$('#bkT').value,r=$('#bkR').value;$('#bkStL').textContent=tp==='lay'?'Responsabilidade (% da banca)':'Stake (% da banca)';
 const e={tipo:tp,oi:parseFloat(String($('#bkOi').value).replace(',','.')),oo:parseFloat(String($('#bkOo').value).replace(',','.')),st:parseFloat(String($('#bkSt').value).replace(',','.')),res:r};
 $('#bkPrev').innerHTML=betDone(e)&&e.oi>1&&e.st?'Resultado: <b class="'+(betPL(e)>=0?'pos':'neg')+'">'+pctBR(betPL(e),2)+' da banca</b>':r==='a'?($('#bkJ').dataset.k?'Em aberto: o resultado entra sozinho quando o app conferir o sinal':'Em aberto: edite a entrada depois para colocar o resultado'):''}
function mobUI(){const el=$('#mobUrls');if(!el||!DESK||!window.radar.mobInfo)return;const I=window.radar.mobInfo(),port=8787;
 const qr=u=>{try{const q=qrcode(0,'M');q.addData(u);q.make();return'<span class="mob-qr" title="Aponte a câmera do celular">'+q.createSvgTag({cellSize:4,margin:2,scalable:true})+'</span>'}catch(e){_ce(e);return''}};
 el.innerHTML=cfg.mobOn?(I.ips.length?I.ips.map((ip,i)=>{const u='http://'+ip+':'+port+'/?t='+I.tok;return'<div class="mob-u">'+(i===0?qr(u):'')+'<div><span class="dot ok"></span>No celular, abra: <b style="user-select:all">'+esc(u)+'</b>'+(i===0?'<small class="dim" style="display:block;margin-top:4px">Ou aponte a câmera do celular para o código. No celular, use "Adicionar à tela inicial" para abrir como app.</small>':'')+'</div></div>'}).join(''):'Não achei o endereço do PC na rede.'):'<span class="dot"></span>Desligado'}
function mobInit(){if(!DESK||!window.radar.mobSet)return;window.radar.mobSet(!!cfg.mobOn,8787);}
setTimeout(mobInit,1500);
function riskUI(){if(!$('#kOn'))return;$('#kOn').checked=cfg.kOn!==false;$('#kFrac').value=cfg.kFrac||.25;$('#kCapB').value=cfg.kCapB||3;$('#kCapL').value=cfg.kCapL||6;$('#expDia').value=cfg.expDia||20;$('#expCen').value=cfg.expCen||12;
 const E=expNow(),f=x=>String(+x.toFixed(1)).replace('.',',');$('#expNowT').innerHTML='<span class="dot '+(E.tot>(+cfg.expDia||20)?'wa':'ok')+'"></span>Aberto agora: <b>'+f(E.tot)+'%</b> da banca'+Object.entries(E.cen).filter(([c])=>c!=='outros').map(([c,v])=>' · '+c+' '+f(v)+'%').join('')}
function bankUI(){riskUI();const el=$('#bkBody');if(!el)return;const C=bkCfg(),all=betsSync(),B=betsPer(all).slice().sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:b.t-a.t),done=B.filter(betDone);
 if(!$('#bkS').options.length||$('#bkS').dataset.n!==String(strats.length)){$('#bkS').innerHTML='<option value="">Outra / sem estratégia</option>'+strats.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.nome)+'</option>').join('');$('#bkS').dataset.n=strats.length}
 {const dl=$('#bkJl'),it=sigs.filter(s=>!s.past).map(s=>s.f.teams.home.name+' x '+s.f.teams.away.name);dl.innerHTML=[...new Set(it)].map(x=>'<option value="'+esc(x)+'">').join('')}
 $$('#bkPerC button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bp===bkPer));
 $('#bkV').value=C.valor||'';$('#bkStk').value=C.stake;$('#bkLay').value=C.lay;
 const cur=bankCurve(all);$('#bkMoney').innerHTML=C.valor?(C.show?'Stake de hoje: <b>R$ '+(C.valor*cur.b*C.stake/100).toFixed(2).replace('.',',')+'</b> · responsabilidade no lay: <b>R$ '+(C.valor*cur.b*C.lay/100).toFixed(2).replace('.',',')+'</b> <button type="button" class="sm ghost" data-bkshow="0">Ocultar valores</button>':'<button type="button" class="sm ghost" data-bkshow="1">Mostrar quanto apostar em R$</button>'):'<span class="dim">Coloque o valor da banca para o app calcular quanto vale a stake (fica escondido até você pedir).</span>';
 const per=bankCurve(B),pl=done.reduce((s,e)=>s+betPL(e),0),stk=done.reduce((s,e)=>s+(+e.st||0),0),wn=done.filter(betWin).length;
 const k=[['Banca',pctBR((cur.b-1)*100),'soma desde o começo, em % da banca inicial',cur.b>=1?'pos':'neg'],['Lucro no período',pctBR(pl,1),'soma das entradas, sem juros compostos',sgc(pl)],['Winrate',done.length?pct0(wn/done.length*100,0):'—',done.length+' entradas fechadas',''],['ROI',stk?pctBR(pl/stk*100,1):'—','lucro ÷ total arriscado',sgc(pl)],['Maior queda',per.dd?'−'+per.dd.toFixed(1).replace('.',',')+'%':'0%','do pico ao fundo, em pontos da banca','']];
 let h='<div class="bt-k bk-k">'+k.map(x=>'<div><span>'+x[0]+'</span><b class="'+x[3]+'">'+x[1]+'</b><small>'+x[2]+'</small></div>').join('')+'</div>';
 if(done.length>=2){
  h+='<div class="bt-g"><div class="panel bt-c bt-wide"><div class="bt-ch"><b>Evolução da banca</b><span class="dim">crescimento em % sobre a banca do início do período</span></div>'+svgMulti([{nome:'Banca',col:(per.pts.length&&per.pts[per.pts.length-1][1]<0)?'#ff5d6c':'#2bff88',fill:1,pts:per.pts}],(t,dc)=>pctBR(t,dc))+'</div>';
  const bySt={};done.slice().reverse().forEach(e=>{const id=e.sid||'_';(bySt[id]=bySt[id]||[]).push(e)});
  const ser=Object.entries(bySt).map(([id,a])=>{const st=strats.find(s=>s.id===id);let c=0,g=0;return{id,nome:st?st.nome:'Outras',col:st?scol(st):'#9aa3a0',pl:a.map(e=>{c+=betPL(e);return[e.d,c]}),wr:a.map((e,i)=>{if(betWin(e))g++;return[e.d,g/(i+1)*100]}),a}});
  /* 1.75: os dois gráficos mostram só as estratégias escolhidas (de início, as 5 com mais entradas); o winrate só a partir de 5 entradas, para não pular de 0% a 100% */
  ser.sort((a,b)=>b.a.length-a.a.length||a.nome.localeCompare(b.nome));const ids=ser.map(s=>s.id);let pick=LS.get('rt_bkser',null);pick=Array.isArray(pick)?pick.filter(id=>ids.includes(id)):[];if(!pick.length)pick=ids.slice(0,5);
  const shown=ser.filter(s=>pick.includes(s.id)),wrS=shown.filter(s=>s.a.length>=5);
  h+='<div class="bk-ss bt-wide" role="group" aria-label="Estratégias nos gráficos"><span class="dim">Nos gráficos ('+shown.length+' de '+ser.length+'):</span>'+ser.map(s=>'<button type="button" data-bkser="'+esc(s.id)+'" aria-pressed="'+pick.includes(s.id)+'"><i style="background:'+s.col+'"></i>'+esc(s.nome)+' <span class="n">'+s.a.length+'</span></button>').join('')+'</div>';
  h+='<div class="panel bt-c"><div class="bt-ch"><b>Lucro por estratégia</b><span class="dim">acumulado, em % da banca</span></div>'+(shown.length?svgMulti(shown.map(s=>({nome:s.nome,col:s.col,pts:s.pl})),(t,dc)=>pctBR(t,dc),null,520):'<p class="note">Escolha ao menos uma estratégia acima.</p>')+'</div>';
  h+='<div class="panel bt-c"><div class="bt-ch"><b>Winrate por estratégia</b><span class="dim">acumulado, entrada a entrada · só com 5+ entradas</span></div>'+(wrS.length?svgMulti(wrS.map(s=>({nome:s.nome,col:s.col,pts:s.wr})),t=>Math.round(t)+'%',[0,100],520):'<p class="note">Nenhuma das estratégias escolhidas tem 5 entradas fechadas ainda.</p>')+'</div></div>';
  h+='<h2>Por estratégia</h2><div class="panel scroll"><table class="pt"><thead><tr><th>Estratégia</th><th class="num">Entradas</th><th class="num">Winrate</th><th class="num">Lucro</th><th class="num">ROI</th><th class="num">Odd média de entrada</th><th></th></tr></thead><tbody>'+
   ser.map(s=>{const p=s.a.reduce((x,e)=>x+betPL(e),0),sk=s.a.reduce((x,e)=>x+(+e.st||0),0),om=s.a.reduce((x,e)=>x+(+e.oi||0),0)/s.a.length,w=s.a.filter(betWin).length,st=strats.find(x=>x.id===s.id);
    return '<tr><td><span class="nm"><i class="sw" style="background:'+s.col+'"></i>'+esc(s.nome)+'</span></td><td class="num">'+s.a.length+'</td><td class="num">'+pct0(w/s.a.length*100,0)+'</td><td class="num '+(sgc(p))+'">'+pctBR(p)+'</td><td class="num '+(sgc(p))+'">'+(sk?pctBR(p/sk*100):'—')+'</td><td class="num">'+oddBR(om)+'</td><td>'+(st&&s.a.length>=5&&Math.abs((+st.odd_media||0)-om)>=.02?'<button type="button" class="sm ghost" data-bkodd="'+esc(st.id)+'" data-v="'+om.toFixed(2)+'" title="Usa a sua odd média real no cálculo do acerto necessário">Usar '+oddBR(om)+' na estratégia</button>':'')+'</td></tr>'}).join('')+'</tbody></table></div>'}
 h+='<h2>Entradas</h2>'+(B.length?'<div class="panel scroll"><table class="pt bkt"><thead><tr><th>Dia</th><th>Jogo</th><th>Estratégia</th><th class="num">Odd entrada</th><th class="num">Odd saída</th><th class="num">Stake</th><th>Resultado</th><th class="num">Lucro</th><th></th></tr></thead><tbody>'+
  (bkAll?B:B.slice(0,25)).map(e=>{const st=strats.find(s=>s.id===e.sid),p=betPL(e),R={g:['Green','ok'],r:['Red','bad'],s:['Saí antes',''],v:['Anulada',''],a:['Em aberto','wa']}[e.res]||['—',''];
   const c0='<tr'+(bkInl===e.id?' class="bk-ed"':'')+'><td class="dim bk-d">'+brDate(e.d).slice(0,5)+'</td><td><span class="bk-j">'+esc(e.jogo||'—')+'</span>'+(e.nota?'<small class="dim bk-n">'+esc(e.nota)+'</small>':'')+'</td><td class="bk-st"><span class="bk-stw"><span class="tag tg-'+(e.tipo==='lay'?'lay':'back')+'">'+(e.tipo==='lay'?'lay':'back')+'</span>'+(st?'<span class="nm" title="'+esc(st.nome)+'"><i class="sw" style="background:'+scol(st)+'"></i><span>'+esc(st.nome)+'</span></span>':'<span class="dim nm" title="'+esc(e.snome||'Outra')+'"><span>'+esc(e.snome||'Outra')+'</span></span>')+'</span></td>';
   /* 1.56: o lápis edita na própria linha (odd de entrada, odd de saída, stake e resultado) */
   if(bkInl===e.id){const v=x=>x==null?'':String(x).replace('.',','),RO=[['a','Em aberto'],['g','Green'],['r','Red'],['s','Saí antes do fim'],['v','Anulada']];
    return c0+'<td class="num"><input class="bk-in" data-bki="oi" inputmode="decimal" value="'+esc(v(e.oi))+'" aria-label="Odd de entrada"></td><td class="num"><input class="bk-in" data-bki="oo" inputmode="decimal" value="'+esc(v(e.oo))+'" placeholder="se saiu" aria-label="Odd de saída"></td><td class="num"><input class="bk-in" data-bki="st" inputmode="decimal" value="'+esc(v(e.st))+'" aria-label="Stake em % da banca"></td><td><select class="bk-in" data-bki="res" aria-label="Resultado">'+RO.map(([k,t])=>'<option value="'+k+'"'+(e.res===k?' selected':'')+'>'+t+'</option>').join('')+'</select></td><td class="num dim">—</td><td class="bk-a"><button type="button" class="ib ok" data-bkis="'+e.id+'" title="Salvar (Enter)" aria-label="Salvar"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button><button type="button" class="ib" data-bkic="1" title="Cancelar (Esc)" aria-label="Cancelar"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></td></tr>'}
   return c0+'<td class="num">'+(e.oi?oddBR(e.oi):'—')+'</td><td class="num">'+(e.oo?oddBR(e.oo):'—')+'</td><td class="num">'+pct0(+e.st,1)+'</td><td><span class="sit '+R[1]+'">'+R[0]+'</span></td><td class="num '+(betDone(e)?sgc(p):'')+'">'+(betDone(e)?pctBR(p,2):'—')+'</td><td class="bk-a"><button type="button" class="ib" data-bkedit="'+e.id+'" title="Editar" aria-label="Editar"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button><button type="button" class="ib'+(bkDelArm===e.id?' danger':'')+'" data-bkdel="'+e.id+'" title="'+(bkDelArm===e.id?'Clique de novo para apagar':'Apagar')+'" aria-label="Apagar">'+(bkDelArm===e.id?'Apagar?':'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>')+'</button></td></tr>'}).join('')+'</tbody></table></div>'+(B.length>25?'<div class="row-btn" style="margin-top:10px"><button type="button" class="ghost" data-bkall="1">'+(bkAll?'Mostrar só as 25 mais recentes':'Mostrar todas as '+B.length+' entradas')+'</button></div>':'')
  :'<div class="empty">Nenhuma entrada '+(bkPer==='all'?'anotada ainda':'neste período')+'. Use o formulário acima ou o menu ⋯ de um sinal → “Anotar entrada”.</div>');
 el.innerHTML=h;if(!bkEdit&&!$('#bkD').value)bkFormFill(null)}
function bkSave(){const num=id=>{const v=parseFloat(String($(id).value).replace(',','.'));return isFinite(v)?v:null};
 const e={id:bkEdit||('b'+Date.now().toString(36)),t:Date.now(),d:$('#bkD').value||day(),jogo:$('#bkJ').value.trim(),sid:$('#bkS').value,tipo:$('#bkT').value,oi:num('#bkOi'),oo:num('#bkOo'),st:num('#bkSt'),res:$('#bkR').value,nota:$('#bkN').value.trim(),k:$('#bkJ').dataset.k||''};
 const st=strats.find(s=>s.id===e.sid);e.snome=st?st.nome:'';
 if(!e.jogo){toast('Escreva o jogo');$('#bkJ').focus();return}if(!(e.oi>1)){toast('Coloque a odd de entrada');$('#bkOi').focus();return}if(!(e.st>0)){toast('Coloque a stake em %');$('#bkSt').focus();return}
 if(e.res==='s'&&!(e.oo>1)){toast('Coloque a odd em que você saiu');$('#bkOo').focus();return}
 const B=bets(),i=B.findIndex(x=>x.id===e.id);{const hk=e.k&&hist()[e.k];if(hk&&hk.r&&e.res===hk.r&&(i<0||B[i].sync||B[i].res==='a'))e.sync=1;if(e.tipo==='lay'&&hk&&hk.pl!=null&&e.res===hk.r)e.plp=hk.pl;else if(i>=0&&B[i].plp!=null&&B[i].res===e.res&&B[i].tipo===e.tipo)e.plp=B[i].plp}
 if(i>=0){e.t=B[i].t;if(B[i].snap)e.snap=B[i].snap;B[i]=e}else{if(e.k){const sn=entrySnap(e.k);if(sn)e.snap=sn}B.push(e)}LS.set(BTK,B);
 toast(bkEdit?'Entrada atualizada':'Entrada anotada');bkEdit=null;bkFormFill(null);bankUI()}
function bkFromSignal(k){const s=sigs.find(x=>x.k===k);const h=hist()[k],p=LS.get(PK(),{})[k];
 const st=s?s.st:strats.find(x=>x.id===(h||p||{}).s),jogo=s?s.f.teams.home.name+' x '+s.f.teams.away.name:(h||p||{}).j||'';
 const m=s?mktOf(s):null;bkEdit=null;location.hash='#banca';
 setTimeout(()=>{bkFormFill({jogo,sid:st?st.id:'',tipo:st&&isLay(st)?'lay':'back',oi:m?m.o:null,k,d:day(),res:h&&h.r?h.r:'a'});$('#bkOi').focus();$('#bkForm').scrollIntoView({behavior:'smooth',block:'start'})},60)}


/* 1.56 · edição na linha da Banca. Odd de saída preenchida = "Saí antes do fim" (o lucro sai das duas odds e a entrada deixa de seguir o sinal);
   odd de saída apagada = volta a seguir o resultado do sinal, se ele existir */
function bkInlSave(id){const row=document.querySelector('[data-bkis="'+id+'"]');if(!row)return;const tr=row.closest('tr'),g=n=>{const el=tr.querySelector('[data-bki="'+n+'"]');return el?el.value:''},num=n=>{const x=parseFloat(String(g(n)).trim().replace(',','.'));return isFinite(x)?x:null};
 const B=bets(),i=B.findIndex(x=>x.id===id);if(i<0)return;const e=Object.assign({},B[i]),oi=num('oi'),oo=num('oo'),st=num('st');let res=g('res');
 if(!(oi>1)){toast('Coloque a odd de entrada');return}if(!(st>0&&st<=100)){toast('Stake entre 0 e 100%');return}if(oo!=null&&!(oo>1)){toast('Odd de saída inválida');return}
 const hk=e.k&&hist()[e.k];
 if(oo>1){res='s'}else if(res==='s'){if(B[i].oo>1&&hk&&hk.r)res=hk.r;else{toast('Coloque a odd em que você saiu');return}}
 e.oi=oi;e.st=Math.round(st*100)/100;if(oo>1)e.oo=oo;else delete e.oo;e.res=res;
 if(hk&&hk.r&&res===hk.r){e.sync=1;if(hk.pl!=null)e.plp=hk.pl;else delete e.plp}else{delete e.sync;delete e.plp}
 B[i]=e;LS.set(BTK,B);bkInl=null;toast(res==='s'?'Entrada atualizada: saída a '+oddBR(oo):'Entrada atualizada');bankUI();try{render()}catch(x){_ce(x)}}

/* 1.75: escolher as estratégias dos gráficos da Banca */
document.addEventListener('click',e=>{const b=e.target.closest('[data-bkser]');if(!b)return;const id=b.dataset.bkser,all=[...document.querySelectorAll('[data-bkser]')].map(x=>x.dataset.bkser);let p=[...document.querySelectorAll('[data-bkser][aria-pressed="true"]')].map(x=>x.dataset.bkser);p=p.includes(id)?p.filter(x=>x!==id):p.concat(id);LS.set('rt_bkser',p.length?p:[]);try{bankUI()}catch(x){_ce(x)}});
