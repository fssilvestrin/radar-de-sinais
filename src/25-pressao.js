/* ===== 1.74 · Pressão a cada 5 min, odd da casa nos lays, reação do mandante e chance de o placar seguir =====
   Tudo sai das fotos que o app já grava a cada leitura ao vivo (rt_lvlog, desde a 1.36):
   [ts, minuto, gols casa, gols fora, xG casa, xG fora, odds, expulsões, [chutes, no gol, esc. (casa), idem (fora)]].
   O xG da foto é o da API quando a liga tem; senão a estimativa por chutes e escanteios (xgOf).
   (var/function: este arquivo é lido depois da primeira montagem da tela) */
var COV_LIM=.25;
/* valor acumulado de um lado no minuto m: interpola entre as fotos vizinhas (sem atravessar buraco de mais de 6 min) */
function pzCum(S,m,sd){if(m<=0)return 0;const k=sd==='h'?4:5,last=S.at(-1);if(!last)return null;
 if(m>=+last[1])return last[k]==null?null:+last[k];
 let j=-1;for(let i=0;i<S.length;i++){if(+S.at(i)[1]<=m)j=i;else break}
 if(j<0)return null;const a=S.at(j),b=S.at(j+1);if(!b||a[k]==null||b[k]==null)return a[k]==null?null:+a[k];
 const ma=+a[1],mb=+b[1];if(mb-ma>6)return null;if(mb===ma)return+b[k];return+a[k]+(+b[k]-+a[k])*(m-ma)/(mb-ma)}
/* blocos de 5 min (0–90): quanto cada time produziu em cada bloco; null = sem foto para medir */
function presBlocks(fid,v){const S=lvSnaps(fid);if(S.length<2)return null;const el=Math.min(90,+S.at(-1)[1]||0);if(el<5)return null;
 const L=lamPre(v||{}),exp=L?{h:L.h*5/90,a:L.a*5/90}:{h:.07,a:.06},B=[];let n=0;
 for(let a=0;a<90;a+=5){if(a>=el){B.push(null);continue}const b=Math.min(a+5,el),c0={h:pzCum(S,a,'h'),a:pzCum(S,a,'a')},c1={h:pzCum(S,b,'h'),a:pzCum(S,b,'a')};
  if(c0.h==null||c1.h==null||c0.a==null||c1.a==null){B.push(null);continue}
  const f=(b-a)/5;B.push({a,b,h:Math.max(0,c1.h-c0.h),a2:Math.max(0,c1.a-c0.a),eh:exp.h*f,ea:exp.a*f});n++}
 return n>=2?{B,el,exp}:null}
const n2=x=>String(Math.round(x*100)/100).replace('.',',');
/* faixa de pressão (1.76, opção D): traços finos a cada 5 min, mandante para cima e visitante para baixo, sem legenda e sem fundo.
   Traço cheio = o time produziu 1,5x ou mais do esperado dele antes do jogo. Ponto amarelo = minuto atual; pontinhos no eixo = gols. */
function presStrip(g,compact){try{const v=(g.ss&&g.ss[0]&&g.ss[0].v)||null,P=presBlocks(g.id,v);if(!P)return'';
 const mx=Math.max(P.exp.h*2,P.exp.a*2,.12,...P.B.filter(Boolean).map(b=>Math.max(b.h,b.a2))),hn=esc(g.f.teams.home.name),an=esc(g.f.teams.away.name);
 const x=stats()[g.id],lv=LV[g.id];let gl=x&&x.gl;if(gl&&x.h!=null&&gl.length!==x.h+x.a)gl=null;
 const col=b=>{if(!b)return'<span class="pz-c"></span>';const ph=Math.round(b.h/mx*100),pa=Math.round(b.a2/mx*100),sh=b.h>=b.eh*1.5&&b.h>.05,sa=b.a2>=b.ea*1.5&&b.a2>.05;
  return'<span class="pz-c" title="'+b.a+"'–"+b.b+"' · "+hn+' '+n2(b.h)+' · '+an+' '+n2(b.a2)+' (gols esperados no trecho)"><span class="t">'+(b.h>.004?'<i class="h'+(sh?' s':'')+'" style="height:'+Math.max(8,ph)+'%"></i>':'')+'</span><span class="b">'+(b.a2>.004?'<i class="a'+(sa?' s':'')+'" style="height:'+Math.max(8,pa)+'%"></i>':'')+'</span></span>'};
 const pos=m=>Math.min(100,Math.max(0,m/90*100)).toFixed(2)+'%';
 const goals=(gl||[]).map(([m,sd])=>'<u class="pz-gl '+sd+'" style="left:'+pos(m)+'" title="Gol '+(sd==='h'?hn:an)+' aos '+m+'\'"></u>').join('');
 const live=lv&&LIVE.includes(lv.st),now=live?'<em class="pz-now" style="left:'+pos(lv.st==='HT'?45:Math.min(90,+lv.el||P.el))+'" title="Agora"></em>':'';
 return'<div class="pz'+(compact?' cp':'')+'"><div class="pz-g">'+P.B.map(col).join('')+'<span class="pz-ax"></span>'+goals+now+'</div>'+(compact?'':'<div class="pz-tk"><span>0\'</span><span>INT</span><span>90\'</span></div>')+'</div>'}catch(e){_ce(e);return''}}
/* valores do jogo (do sinal na tela ou do registro do dia) */
function vOfFid(fid){const s0=(typeof sigs!=='undefined'&&sigs||[]).find(x=>String(x.f.fixture.id)===String(fid));if(s0&&s0.v)return s0.v;try{const g=LS.get(GK(),{})[fid];return g&&g.x?unpackV(g.x):null}catch(e){return null}}
/* odd ao vivo de casa de apostas bem abaixo da justa ao vivo num lay: não serve como preço de exchange */
function covOf(st,fid,o,v){try{if(!isLay(st)||!(o>1))return null;const lv=LV[fid];if(!lv||!LIVE.includes(lv.st))return null;v=v||vOfFid(fid);if(!v)return null;
 const p=pLiveC(st,v,lv);if(!(p>0)||p>=.995)return null;const f=1/p;return o<f*(1-COV_LIM)?{f,pct:1-o/f}:null}catch(e){_ce(e);return null}}
function covLine(s,h){try{const e=h[s.k];if(s.past||e&&e.r)return'';const O=oddsOf(s,h);if(!O.cov)return'';
 return'<div class="cvl" title="A odd ao vivo vem de uma casa de apostas, não da exchange. Nos lays ela pode ficar bem abaixo do que se consegue na exchange, então não conta como &quot;chegou&quot;.">Odd da casa '+Math.round(O.cov.pct*100)+'% abaixo da justa ao vivo ('+oddBR(O.cov.f)+') · não conta como "chegou"</div>'}catch(e){_ce(e);return''}}
/* reação do mandante: pressão dele depois do último gol sofrido contra os 10 min antes (lays de placar com o mandante sem gol) */
function reactOf(s){const r=s.st.resultado||{};if(r.tipo!=='lay_placar')return null;const[ph,pa]=r.placar||[];if(ph!==0)return null;
 const fid=s.f.fixture.id,lv=LV[fid];if(!lv||!LIVE.includes(lv.st)||lv.H!==0||!(lv.A>=1)||lv.A>pa)return null;const S=lvSnaps(fid);if(S.length<2)return null;
 let g=null;const x=stats()[fid];if(x&&Array.isArray(x.gl)){const A=x.gl.filter(q=>q[1]==='a');if(A.length)g=+A.at(-1)[0]}
 if(g==null)for(let i=1;i<S.length;i++)if(+S.at(i)[3]>+S.at(i-1)[3])g=+S.at(i)[1];if(g==null)return null;
 const el=+S.at(-1)[1];if(el-g<5)return{wait:true,g};const p0=Math.max(0,g-10),pl=g-p0;if(pl<5)return null;
 const a=pzCum(S,p0,'h'),b=pzCum(S,g,'h'),c=pzCum(S,el,'h');if(a==null||b==null||c==null)return null;
 const L=lamPre(s.v||{}),floor=L?.35*L.h/90:.004,pre=Math.max((b-a)/pl,floor),post=Math.max(0,(c-b)/(el-g));return{rm:post/pre,g,el}}
/* chance de o placar de agora seguir até a próxima saída da estratégia (ou até o fim, no placar do lay) */
function holdOf(s){const r=s.st.resultado||{};if(r.tipo!=='lay_placar')return null;const fid=s.f.fixture.id,lv=LV[fid];if(!lv||!LIVE.includes(lv.st)||lv.H==null)return null;
 const R=lvRates(s.v,lv);if(!R)return null;const H=lv.H,A=lv.A,same=p=>Array.isArray(p)&&p[0]===H&&p[1]===A,el=R.el;
 const ex=exitsOf(s.st).filter(e=>same(e.placar)&&(e.tipo==='ht'?lv.st==='1H':e.tipo==='min'&&+e.min>el)).map(e=>({m:e.tipo==='ht'?45:+e.min,ht:e.tipo==='ht'})).sort((a,b)=>a.m-b.m)[0];
 if(ex){const P=Math.exp(-(R.mh+R.ma)*Math.max(0,goalF(ex.m)-goalF(el)));return{p:P,pl:H+'x'+A,ate:ex.ht?'o intervalo':'a saída ('+ex.m+"')",m:ex.m}}
 if(same(r.placar)){const p=pLive(s.st,s.v,lv);return p==null?null:{p,pl:H+'x'+A,ate:'o fim',m:90}}return null}
function layLvBox(s,h){try{const e=h[s.k];if(s.past||e&&e.r||!isLay(s.st))return'';let out='';const hn=esc(s.f.teams.home.name);
 const R=reactOf(s);if(R&&!R.wait){const x=R.rm>=10?'10+':String(Math.round(R.rm*10)/10).replace('.',','),c=R.rm>=1.3?'ok':R.rm<.9?'no':'';
  out+='<div class="lvx"><span>Reação do '+hn+' depois do gol ('+R.g+'\')</span><b class="rx '+c+'" title="Pressão do mandante (gols esperados por minuto) depois do gol, comparada com os 10 min antes">'+x+'× '+(R.rm>=1?'mais':'da')+' pressão que antes · '+(R.rm>=1.3?'reagiu':R.rm<.9?'sem reação':'reação moderada')+'</b></div>'}
 return out?'<div class="lvxs">'+out+'</div>':''}catch(e){_ce(e);return''}}
