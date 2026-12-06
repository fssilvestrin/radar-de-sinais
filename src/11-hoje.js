/* render */
let sortO=LS.get('rt_sort','forca'),top10=LS.get('rt_top10',false);
let lgF=LS.get('rt_lgf','all'),stF=(()=>{const v=LS.get('rt_stf2',null);if(Array.isArray(v))return v;const o=LS.get('rt_stf','all');return o&&o!=='all'?[o]:[]})();const histLg=a=>lgF==='all'?a:lgF==='cups'?a.filter(e=>isCupLabel(e.lg)):lgF==='ligas'?a.filter(e=>!isCupLabel(e.lg)):a.filter(e=>(e.lg||'Sem liga')===lgF);
let rows=[],sigs=[],filt=[],busy=false,view=LS.get('rt_view','mesa');const openK=new Set();
const perF=()=>LS.get('rt_per','30');
const inPer=d=>{const p=perF();return p==='all'||d>=ymd(new Date(Date.now()-(+p-1)*864e5))};
const histF=a=>histLg(a).filter(e=>inPer(e.d)&&(!stF.length||stF.includes(e.s))&&(!vF||histVal(e)===true));
const baseF=()=>histLg(Object.values(LS.get(BK2(),{}))).filter(e=>inPer(e.d));
const layOdd=st=>{const o=+st.odd_media;if(o>1)return o;const pl=String((st.resultado||{}).placar||'');return{'0,1':8,'1,0':6.5,'0,3':30,'1,1':7,'0,0':11}[pl]||12};
const layLoss=st=>{const S=st.resultado?.saidas;if(Array.isArray(S)&&S.length){const L=S.filter(e=>e.res<0).map(e=>-e.res);if(L.length)return L.reduce((a,b)=>a+b,0)/L.length/100}return(+st.perda_saida||50)/100};
/* perda média real dos Reds conferidos (inclui os jogos que viraram o placar do lay depois da saída = −100%) */
let _llC={t:0,m:{}};
function layLossReal(st){if(Date.now()-_llC.t>30e3){const m={};Object.values(hist()).forEach(e=>{if(e.r!=='r'||e.pl==null||!(e.pl<0))return;(m[e.s]=m[e.s]||[]).push(-e.pl/100)});_llC={t:Date.now(),m}}
 const a=_llC.m[st.id];return a&&a.length>=8?a.reduce((x,y)=>x+y,0)/a.length:null}
/* odd de referência: mediana das odds reais das suas entradas (banca) ou do mercado registradas no histórico; sem 10 delas, a odd média da estratégia */
let _orC={t:0,m:{}};
function oddRef(st){if(Date.now()-_orC.t>30e3){const m={},add=(id,o)=>{if(o>1)(m[id]=m[id]||[]).push(+o)};bets().forEach(b=>{if(b.sid&&b.oi>1&&b.res!=='v')add(b.sid,b.oi)});
  Object.values(hist()).forEach(e=>{if(!e.sh&&e.oe>1&&!(m[e.s]&&m[e.s].length>=60))add(e.s,e.oe)});_orC={t:Date.now(),m}}
 const a=(_orC.m[st.id]||[]).slice(-60).sort((x,y)=>x-y);return a.length>=10?{o:a[a.length>>1],n:a.length}:null}
function needed(st){const c=(+cfg.comissao||0)/100,r=oddRef(st);if(isLay(st)){const p=layLossReal(st)??layLoss(st),o=r?r.o:layOdd(st);return p/((1-c)/(o-1)+p)*100}const o=r?r.o:+st.odd_media||0;return o>1?100/(1+(o-1)*(1-c)):null}
const NOFZ=new Set(['h_jogos_casa','a_jogos_fora','h_marcou_primeiro_casa_pct','api_over']);
function forca(s){const v=s.v,ms=s.st.condicoes.filter(c=>!c.opcional&&!NOFZ.has(c.m)&&v[c.m]!=null&&typeof c.v==='number'&&/^[<>]/.test(c.op));
 if(!ms.length)return null;const sc=ms.map(c=>{const d=(c.op[0]==='>'?v[c.m]-c.v:c.v-v[c.m])/Math.max(Math.abs(c.v),1);return Math.max(0,Math.min(.5,d))/.5});
 return Math.round(sc.reduce((a,b)=>a+b,0)/sc.length*100)}
const cutTxt=c=>c.op==='entre'?fmt(c.v[0],c.m)+'–'+fmt(c.v[1],c.m):(c.op[0]==='>'?'mín ':c.op[0]==='<'?'máx ':c.op+' ')+fmt(c.v,c.m);
const toast=t=>{const e=$('#toast');e.textContent=String(t).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]\uFE0F?\s*/gu,'');e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)};
const fmt=(v,m)=>v==null?'—':m==='api_over'?(v>0?'Over ':'Under ')+String(Math.abs(v)).replace('.',','):String(v).replace('.',',')+(m&&isP(m)?'%':'');
const rate=(g,n)=>n?Math.round(g/n*100)+'%':'—';
const until=sec=>{const m=Math.round(sec/60);return m<60?'em '+m+' min':'em '+Math.floor(m/60)+'h'+String(m%60).padStart(2,'0')};
function gstate(s,stm){const ko=s.f.fixture.timestamp,now=Date.now()/1000,x=stm[s.f.fixture.id];
 if(x&&FIN.includes(x.s))return{g:'fim',html:'<span class="stc fim">Encerrado <small>'+esc(x.h)+'–'+esc(x.a)+'</small></span>'};
 if(x&&VOID.includes(x.s))return{g:'fim',html:'<span class="stc fim">Adiado</span>'};
 if(x&&LIVE.includes(x.s)&&now-x.t/1000<3600)return{g:'live',html:'<span class="stc live">'+(x.s==='HT'?'Intervalo':esc(x.e)+"'")+' · '+esc(x.h)+'–'+esc(x.a)+' <small>atualizado '+esc(new Date(x.t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))+'</small></span>'};
 if(now<ko)return{g:'prox',html:'<span class="stc">'+esc(hm(ko))+' <small>'+esc(until(ko-now))+'</small></span>'};
 if(now<ko+115*60)return{g:'live',html:'<span class="stc live">Em andamento <small>'+(cfg.liveOn&&!demo()?'placar na próxima atualização':'começou '+esc(hm(ko)))+'</small></span>'};
 return{g:'fim',html:'<span class="stc fim">Encerrado <small>'+esc(hm(ko))+'</small></span>'}}
let crestN=0;const SH='M15 1.2 27.6 5.2V15.4C27.6 24 21.9 29.9 15 32.8 8.1 29.9 2.4 24 2.4 15.4V5.2Z';
function crest(t){return'';const L=teamLook(t.name),tx=lum(L.c1)>.6?'#111':'#fff',id='cs'+(++crestN),c2=L.c2;let h=0;for(const ch of String(t.name))h=(h*31+ch.charCodeAt(0))>>>0;
 const k=String(L.c1).toLowerCase()===String(c2).toLowerCase()?0:1+h%5;
 const P=['','<rect x="7" width="4.5" height="34" fill="'+c2+'"/><rect x="18.5" width="4.5" height="34" fill="'+c2+'"/>','<path d="M-4 27 26 -3H34L2 35H-4Z" fill="'+c2+'"/>','<rect width="30" height="10" fill="'+c2+'"/>','<rect x="15" width="15" height="34" fill="'+c2+'"/>','<path d="M0 21 15 12.5 30 21V26.5L15 18 0 26.5Z" fill="'+c2+'"/>'][k];
 const so=tx==='#fff'?'rgba(0,0,0,.55)':'rgba(255,255,255,.75)',code=String(L.code);
 return '<span class="crest" title="'+esc(t.name)+'"><svg viewBox="0 0 30 34" aria-hidden="true"><defs><clipPath id="'+id+'"><path d="'+SH+'"/></clipPath><linearGradient id="'+id+'g" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>'+
  '<g clip-path="url(#'+id+')"><rect width="30" height="34" fill="'+L.c1+'"/>'+P+'<rect width="30" height="34" fill="url(#'+id+'g)"/></g><path d="'+SH+'" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.1"/>'+
  '<text x="15" y="'+(code.length>3?19:19.6)+'" text-anchor="middle" font-size="'+(code.length>3?6.8:8.4)+'" font-weight="800" letter-spacing=".2" fill="'+tx+'" stroke="'+so+'" stroke-width="1.8" stroke-linejoin="round" paint-order="stroke" font-family="Inter,system-ui,sans-serif">'+esc(code)+'</text></svg></span>'}
const cxHtml=c=>{if(!c)return'<span class="cx std"><i class="rk"></i><i class="ap"></i><span class="fm"></span></span>';
 const rk=c.rank?'<i class="rk '+(c.tone||'none')+'" title="'+esc((c.rank+'º na tabela')+(c.lab?' · '+c.lab:''))+'">'+c.rank+'º</i>':'<i class="rk"></i>';
 const ap=c.ap!=null?'<i class="ap" style="--h:'+Math.round(Math.max(0,Math.min(100,c.ap))*1.2)+'" title="Aproveitamento na liga: '+c.ap+'% dos pontos disputados">'+c.ap+'%</i>':'<i class="ap"></i>';
 const fm='<span class="fm" title="Últimos 5 jogos (mais recente à direita)">'+[...String(c.fm||'')].map(ch=>'<i class="'+(ch==='V'?'v':ch==='D'?'d':'e')+'">'+ch+'</i>').join('')+'</span>';
 return '<span class="cx std">'+rk+ap+fm+'</span>'};
function altCtx(T){const L=T?.league,pl=L?.fixtures?.played?.total,W=L?.fixtures?.wins?.total,D=L?.fixtures?.draws?.total;if(!pl)return null;
 const ap=Math.round((3*(W||0)+(D||0))/(3*pl)*100);return{rank:null,ap,fm:fmBR(L.form),lab:'',tone:'none',so:null}}
const teamsHtml=s=>'<div class="tms'+(s.ctx?.h?.rank||s.ctx?.a?.rank?'':' nork')+'"><div class="tm">'+crest(s.f.teams.home)+'<span class="nm">'+esc(s.f.teams.home.name)+'</span>'+cxHtml(s.ctx?.h)+'</div><div class="tm">'+crest(s.f.teams.away)+'<span class="nm">'+esc(s.f.teams.away.name)+'</span>'+cxHtml(s.ctx?.a)+'</div></div>';
const scol=st=>COLORS[Math.max(0,strats.findIndex(x=>x.id===st.id))%COLORS.length];
/* ===== Hoje: um cartão por jogo ===== */
let viewDay=day(),compF=LS.get('rt_compf','all'),qF='',valF=LS.get('rt_valf',false),fimOpen=false;
const isToday=()=>viewDay===day();
const isCupF=f=>f._cup!=null?!!f._cup:isCupLabel(lgName(f));
function saidaTxt(st){const r=st.resultado||{};if(r.tipo!=='lay_placar')return'';const p=(r.placar||[]).join('x'),o=[];
 if(Array.isArray(r.saidas)&&r.saidas.length){const G={};r.saidas.forEach(e=>{const k=e.tipo==='ht'?'no intervalo':'aos '+e.min+"'";(G[k]=G[k]||[]).push(e.placar.join('x')+' ('+(e.res>0?'+':'')+String(e.res).replace('.',',')+'%)')});
  return Object.entries(G).map(([k,a])=>k+': sair se '+a.join(' ou ')).join(' · ')}
 if(r.red_se_placar_no_minuto)o.push('sair se estiver '+p+' aos '+r.red_se_placar_no_minuto+"'");
 if(r.red_se_visitante_marcar_primeiro_ht)o.push('sair se o visitante marcar primeiro no 1º tempo');return o.join(' · ')}
const fzHtml=fz=>fz==null?'':'<span class="fz '+(fz>=70?'hi':fz>=40?'md':'lo')+'" title="Força: folga média do jogo em relação aos cortes da estratégia. 0 = passou raspando, 100 = muita sobra. Não é a chance de Green."><span>Força</span><b>'+fz+'</b><i><em style="width:'+fz+'%"></em></i></span>';
function liveOf(fid,stm){const x=stm[fid];return x&&LIVE.includes(x.s)&&Date.now()-x.t<3600e3?x:null}
function resBadge(s,e,stm){const r=e?.r;
 if(r){const q=sigPL(s.k,e);return '<span class="rb '+r+'" title="'+esc((e.auto?e.motivo||'':'Marcado manualmente')+(q?' · '+plTxt(q.pl)+' da banca pela '+q.src:''))+'">'+(r==='g'?'✓ Green':'✕ Red')+(q?' <em>'+plTxt(q.pl)+'</em>':'')+'</span>'}
 const x=liveOf(s.f.fixture.id,stm);
 if(x&&isLay(s.st)&&s.st.resultado?.placar){const[p,q]=s.st.resultado.placar;return x.h===p&&x.a===q?'<span class="rb wa" title="O placar agora é o do lay">No placar do lay</span>':'<span class="rb sf" title="O placar agora é diferente do placar do lay">Fora do placar</span>'}
 return ''}
const NK=()=>'rt_notes'+sfx();let noteK=null;
const noteOf=k=>(LS.get(NK(),{})[k]||{}).t||'';
function noteHtml(s){const t=noteOf(s.k);
 if(noteK===s.k)return '<div class="ntf"><textarea id="ntT" rows="2" placeholder="Ex.: entrei mais tarde, odd não chegou, saí antes…">'+esc(t)+'</textarea><div class="row-btn"><button type="button" class="sm pri" data-nts="'+esc(s.k)+'">Salvar</button><button type="button" class="sm ghost" data-ntc="1">Cancelar</button>'+(t?'<button type="button" class="sm ghost" data-ntd="'+esc(s.k)+'">Apagar</button>':'')+'</div></div>';
 return t?'<div class="nts"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg><span>'+esc(t)+'</span></div>':''}
function sofaUrl(f){return 'https://duckduckgo.com/?q='+encodeURIComponent('\\ site:sofascore.com '+f.teams.home.name+' '+f.teams.away.name)}
function sofaLink(f){return '<a class="sofa" href="'+esc(sofaUrl(f))+'" target="_blank" rel="noopener" title="Abre a página do jogo no Sofascore (primeiro resultado da busca)"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>Sofascore</a>'}
function sinalTxt(k){const s=sigs.find(x=>x.k===k)||pastItems(viewDay).find(x=>x.k===k);if(!s)return'';const f=s.f,fj=fairOf(s),m=mktOf(s),lay=isLay(s.st),out=saidaTxt(s.st);
 return f.teams.home.name+' x '+f.teams.away.name+' — '+(f.fixture.timestamp?hm(f.fixture.timestamp)+' · ':'')+lgName(f)+'\n'+s.st.nome+' ('+(s.st.mercado||s.st.nome)+')'+
  (fj?'\n'+(lay?'Layar abaixo de ':'Entrar acima de ')+oddBR(fj):'')+(m?'\nMercado '+oddBR(m.o)+' ('+m.bk+')'+(fj?((lay?null:m.o>=fj)?' — tem valor':' — sem valor'):''):'')+(out?'\nSaída: '+out:'')+(s.fz!=null?'\nForça '+s.fz:'')}
async function copyTxt(t){try{await navigator.clipboard.writeText(t);return true}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.remove();return ok}}
function menuHtml(s){if(s.prev)return'';return '<details class="more"><summary title="Mais ações" aria-label="Mais ações">⋯</summary><div class="menu">'+
  '<button type="button" data-why="'+esc(s.k)+'">Ver por que entrou</button><button type="button" data-g="'+esc(s.k)+'">Marcar como Green</button><button type="button" data-r="'+esc(s.k)+'">Marcar como Red</button>'+
  '<button type="button" data-copy="'+esc(s.k)+'">Copiar sinal</button><button type="button" data-note="'+esc(s.k)+'">'+(noteOf(s.k)?'Editar anotação':'Anotação')+'</button>'+
  '<button type="button" data-bet="'+esc(s.k)+'">Anotar entrada na banca</button>'+(isLay(s.st)?'<button type="button" data-tr="'+esc(s.k)+'">Anotar odds do trade</button>':'')+(s.past?'':'<button type="button" data-h="'+esc(s.k)+'">Ocultar este sinal</button>')+'</div></details>'}
function sigRow(s,h,stm){const e=h[s.k],st=s.st,lay=isLay(st),fj=fairOf(s);
 let m=mktOf(s),at='';
 if(s.past){const o=e&&e.oe!=null?e.oe:oddOfEntry({s:st.id,d:viewDay,fid:s.f.fixture.id});if(o>1)m={o,bk:'Mercado'}}
 else{const ok=LS.get(OK(),{})[s.f.fixture.id];at=ok&&ok.t?new Date(ok.t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''}
 /* ao vivo: justa recalculada e odd do momento, quando houver */
 const fjL=s.past?null:fairLive(s),lo=s.past?null:lvOdd(s);if(lo)m={o:lo,bk:'Ao vivo',live:true};
 const ref=fjL??fj,mn=+st.odd_media>1?+st.odd_media:null,low=m&&mn?(lay?m.o>mn:m.o<mn):false;
 const val=m&&ref!=null?(lay?null:m.o>=ref&&!low):null,mv=oddMove(s),okR=s.past||s.prev?null:LS.get(OK(),{})[s.f.fixture.id];
 const tip=m?('Odd '+(m.live?'ao vivo':'do mercado')+(m.bk&&!m.live&&m.bk!=='Mercado'?' ('+m.bk+')':'')+(s.past?' registrada antes do jogo':at?' consultada às '+at:'')+(m.avg?' · média de '+m.n+' casas '+oddBR(m.avg):'')):(s.past?'Sem odd de mercado registrada':okR?'Mercado não oferecido para esta entrada':'A odd da exchange é consultada cerca de 1h antes do jogo');
 const w=mv?'<em class="ol-a '+(mv.fav?'fav':'contra')+'" title="Abriu '+oddBR(mv.a)+' → agora '+oddBR(mv.b)+' ('+(mv.pct>0?'+':'')+mv.pct.toFixed(0)+'%) · '+(mv.fav?'o mercado foi a favor da entrada':'o mercado foi contra a entrada')+'">'+(mv.pct>0?'↑':'↓')+'</em>':'';
 const bk=bets().find(q=>q.k===s.k),bb=bk&&bk.oi>1?'<span class="ol-b" title="Entrada anotada na Minha banca">Entrou '+oddBR(bk.oi)+'</span>':'';
 const fz='<span class="o fzc'+(s.fz!=null&&s.fz>=70?' hi':'')+'" title="Força: folga média do jogo em relação aos cortes da estratégia (0 = passou raspando, 100 = muita sobra). Não é a chance de Green."><small>Força</small><b>'+(s.fz==null?'—':s.fz)+'</b></span>',vd=vdOf(s,e,m,ref,low,val,lay);
 return '<div class="sg sg2'+(e?.r?' r-'+e.r:'')+'" data-k="'+esc(s.k)+'" style="--sc:'+scol(st)+'">'+
  '<span class="nm" title="'+esc((st.mercado||'')+(saidaTxt(st)?' · Saída '+saidaTxt(st):''))+'">'+esc(st.nome)+(vd?'<small class="vd '+vd.c+'" title="'+esc(vd.w)+'">'+ICO[vd.c==='ok'?'ok':vd.c==='bad'?'stop':vd.c==='warn'?'warn':'clock']+esc(vd.t)+(vd.k?'<em>'+esc(vd.k)+'</em>':'')+'</small>':'')+'</span>'+fz+'<i class="sp"></i>'+
  '<span class="o'+(fjL?' lvj':'')+'" title="'+(fjL?'Justa recalculada agora com placar, tempo, pressão e expulsões · antes do jogo era '+(fj!=null?oddBR(fj):'—'):'Odd justa do modelo')+': '+(lay?'layar até este valor':'entrar acima deste valor')+'"><small>'+(fjL?'Justa ao vivo':'Justa')+'</small><b>'+(ref!=null?oddBR(ref):'—')+'</b></span>'+
  '<span class="o mn" title="'+(lay?'Odd máxima para layar':'Odd mínima para entrar')+', a odd média definida na aba Estratégias"><small>'+(lay?'Máxima':'Mínima')+'</small><b>'+(mn?oddBR(mn):'—')+'</b></span>'+
  '<span class="o" title="'+esc((m&&m.live?'Odd ao vivo (casa de apostas, referência) · ':'')+(low?(lay?'Acima da máxima · ':'Abaixo da mínima · '):'')+(val===true?'Tem valor · ':val===false?'Sem valor · ':'')+tip)+'"><small>'+(m&&m.live?'Ao vivo':'Mercado')+'</small><b class="'+(val===true?'ok':low?'lo':'')+'">'+(m?oddBR(m.o):'—')+w+'</b></span>'+
  '<i class="sp"></i><span class="rsl">'+lvChip(s,e)+(bb||entBtn(s,e,m))+resBadge(s,e,stm)+'</span>'+menuHtml(s)+'</div>'+(lay?trHtml(s):'')+noteHtml(s)+(s.prev?'':'<div class="sg-why" data-wk="'+esc(s.k)+'"'+(whyOpen.has(s.k)?'':' hidden')+'>'+whyHtml(s,h)+'</div>')}
/* odd numa linha só: justa · exchange (colorida pelo valor) · selo de valor · movimento · força */
function oddLine(s,e){const st=s.st,fj=fairOf(s),lay=isLay(st);
 let m=mktOf(s),at='';
 if(s.past){const o=e&&e.oe!=null?e.oe:oddOfEntry({s:st.id,d:viewDay,fid:s.f.fixture.id});if(o>1)m={o,bk:'Mercado'}}
 else{const ok=LS.get(OK(),{})[s.f.fixture.id];at=ok&&ok.t?new Date(ok.t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''}
 if(s.past&&fj==null&&!m)return'';
 const val=m&&fj!=null?(lay?null:m.o>=fj):null,mv=oddMove(s);
 const okR=s.past||s.prev?null:LS.get(OK(),{})[s.f.fixture.id];
 const tip=m?('Odd '+(m.live?'ao vivo':'do mercado')+(m.bk&&!m.live&&m.bk!=='Mercado'?' ('+m.bk+')':'')+(s.past?' registrada antes do jogo':at?' consultada às '+at:'')+(m.avg?' · média de '+m.n+' casas '+oddBR(m.avg):'')):(s.past?'Sem odd de mercado registrada':okR?'Mercado não oferecido para esta entrada':'A odd da exchange é consultada cerca de 1h antes do jogo');
 const j=fj!=null?'<span class="ol-j" title="Odd justa do modelo: '+(lay?'layar até este valor':'entrar acima deste valor')+'"><small>'+(lay?'Layar até':'Justa')+'</small><b>'+oddBR(fj)+'</b></span>':'';
 const w=mv?'<i class="ol-a '+(mv.fav?'fav':'contra')+'" title="Abriu '+oddBR(mv.a)+' → agora '+oddBR(mv.b)+' ('+(mv.pct>0?'+':'')+mv.pct.toFixed(0)+'%) · '+(mv.fav?'o mercado foi a favor da entrada':'o mercado foi contra a entrada')+'">'+(mv.pct>0?'↑':'↓')+'</i>':'';
 const x=s.past&&!m?'':'<span class="ol-m'+(val===true?' ok':val===false?' no':'')+'" title="'+esc((val===true?'Tem valor · ':val===false?'Sem valor · ':'')+tip)+'"><small>'+esc(m?m.bk:'Exchange')+'</small><b>'+(m?oddBR(m.o):'—')+(val===true?' <span class="ol-ck">✓</span>':'')+'</b>'+w+'</span>';
 const v='';
 const bk=bets().find(q=>q.k===s.k),bb=bk&&bk.oi>1?'<span class="ol-b" title="Entrada anotada na Minha banca">Entrou '+oddBR(bk.oi)+'</span>':'';
 return '<span class="ol">'+j+x+bb+'</span>'}
const fzMini=fz=>fz==null?'':'<span class="ol-f '+(fz>=70?'hi':fz>=40?'md':'lo')+'" title="Força '+fz+': folga média do jogo em relação aos cortes da estratégia (0 = passou raspando, 100 = muita sobra). Não é a chance de Green."><b>'+fz+'</b></span>';
function whyHtml(s,h){const v=s.v||{},e=h[s.k];
 const kv=(s.st.condicoes||[]).filter(x=>v[x.m]!=null&&!/jogos/.test(x.m)).map(x=>{const tight=typeof x.v==='number'&&/^[<>]/.test(x.op)&&Math.abs(v[x.m]-x.v)/Math.max(Math.abs(x.v),1)<.06;
  return '<div class="kv'+(tight?' tight':'')+'"><span>'+esc(LBL[x.m]||x.m)+'</span><b>'+esc(fmt(v[x.m],x.m))+'</b><small>'+esc(cutTxt(x))+(x.opcional?' · opc.':'')+'</small></div>'}).join('');
 const tags=[];
 if(v._cup&&(s.st.condicoes||[]).some(c=>MINJ.has(c.m)))tags.push(['Copa: mín. '+v._minC+' jogo'+(v._minC>1?'s':''),'']);
 if(!s.past&&skipLazy()&&(s.st.condicoes||[]).some(c=>LAZY.has(c.m))&&v.h_marcou_primeiro_casa_pct==null)tags.push(['Sem filtro “marcou 1º”','wa']);
 {const tgAt=LS.get('rt_tgat_'+s.f.fixture.id,0);if(tgAt&&LS.get('rt_tgav_'+viewDay,[]).includes(s.k))tags.push(['Telegram enviado '+new Date(tgAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),'ok'])}
 if(e?.r)tags.push([(e.r==='g'?'Green':'Red')+': '+(e.auto?e.motivo||'conferido':'marcado manualmente'),e.r==='g'?'ok':'bad']);
 return '<div class="why-s"><div class="why-h"><span class="mk" style="--sc:'+scol(s.st)+'">'+esc(s.st.nome)+'</span>'+(kv?'':'<span class="dim">Sem detalhes dos filtros para este sinal.</span>')+'</div>'+(kv?'<div class="kvs">'+kv+'</div>':'')+(tags.length?'<div class="tags">'+tags.map(t=>'<span class="tag '+t[1]+'">'+esc(t[0])+'</span>').join('')+'</div>':'')+'</div>'}
/* minuto dos gols, com o placar depois de cada gol */
const glTxt=(gl,hn,an)=>{let h=0,a=0;return gl.map(([m,sd])=>{sd==='h'?h++:a++;return'<span class="gl-'+sd+'" title="'+esc((sd==='h'?hn:an)||'')+'">'+m+"' <b>"+h+'–'+a+'</b></span>'}).join('')};
function glHtml(gr,stm){const fid=gr.f.fixture.id,x=stm[fid];let gl=x&&x.gl;if(gl&&x.h!=null&&gl.length!==x.h+x.a)gl=null;if(!gl){const h=hist();for(const k in h){const e=h[k];if(String(e.fid)===String(fid)&&e.gl){gl=e.gl;break}}}
 if(!gl)return'';if(!gl.length)return'<div class="gls"><i>Gols</i><span class="dim">sem gols</span></div>';return'<div class="gls"><i>Gols</i>'+glTxt(gl,gr.f.teams.home.name,gr.f.teams.away.name)+'</div>'}
/* placar grande à direita + etiqueta de tempo */
function scoreBox(gr,stm){const f=gr.f,ko=f.fixture.timestamp,now=Date.now()/1000,x=stm[f.fixture.id],B=(b,t,c)=>'<div class="sb '+(c||'')+'"><b>'+b+'</b><span>'+t+'</span></div>';
 if(!ko)return B('—','Encerrado','fim');
 if(x&&VOID.includes(x.s))return B('—','Adiado','fim');
 if(x&&FIN.includes(x.s))return B(esc(x.h)+'–'+esc(x.a),'Encerrado','fim');
 if(x&&LIVE.includes(x.s)&&now-x.t/1000<3600){const t=x.s==='HT'?'Intervalo':x.s==='1H'?esc(x.e)+"' · 1º tempo":x.s==='2H'?esc(x.e)+"' · 2º tempo":esc(x.e)+"' · prorrogação";return B(esc(x.h)+'–'+esc(x.a),t,'live')}
 if(gr.past){const H=hist(),e=gr.ss.map(s=>H[s.k]).find(e=>e&&e.placar);if(e)return B(esc(String(e.placar).replace(/x/i,'–')),'Encerrado · '+esc(hm(ko)),'fim')}
 if(gr.past||now>=ko+115*60)return B(esc(hm(ko)),'Encerrado','fim');
 if(now>=ko)return B(esc(hm(ko)),'Em andamento','live');
 if(ko-now<=15*60)return B(esc(hm(ko)),'<i data-cd="'+ko+'">'+cdTxt(ko)+'</i>','soon');
 return B(esc(hm(ko)),esc(until(ko-now)),'')}
/* barra do tempo de jogo: avanço, gols, intervalo e 70' */
function tBar(gr,stm){const fid=gr.f.fixture.id,x=stm[fid];if(!x||!(LIVE.includes(x.s)||FIN.includes(x.s)))return'';
 let gl=x.gl;if(gl&&x.h!=null&&gl.length!==x.h+x.a)gl=null;const fin=FIN.includes(x.s),el=x.s==='HT'?45:Math.min(+(x.e||(LV[fid]&&LV[fid].el))||0,90),w=fin?100:Math.max(1,el/90*100);
 return '<div class="tbar'+(fin?' fin':'')+'"><i style="width:'+w.toFixed(1)+'%"></i>'+(fin||!el?'':'<s style="left:'+w.toFixed(1)+'%">'+el+"'</s>")+'<u style="left:50%" title="Intervalo"></u><u style="left:77.8%" title="70 minutos"></u>'+(gl||[]).map(([m,sd])=>'<b style="left:'+Math.min(100,m/90*100).toFixed(1)+'%" title="'+m+"' "+esc(sd==='h'?gr.f.teams.home.name:gr.f.teams.away.name)+'"></b>').join('')+'</div><div class="tlab"><span style="left:50%">HT</span><span style="left:77.8%">70\'</span></div>'}
function scoreHtml(gr,stm,big){const f=gr.f,ko=f.fixture.timestamp,now=Date.now()/1000,x=stm[f.fixture.id];if(!ko)return '<div class="sc fim"><b>—</b><small>Encerrado</small></div>';
 if(x&&VOID.includes(x.s))return '<div class="sc fim"><b>Adiado</b></div>';
 if(x&&FIN.includes(x.s))return '<div class="sc fim"><b>'+esc(x.h)+'–'+esc(x.a)+'</b><small>Encerrado</small></div>';
 if(x&&LIVE.includes(x.s)&&now-x.t/1000<3600)return '<div class="sc live"><b>'+esc(x.h)+'–'+esc(x.a)+'</b><small>'+(x.s==='HT'?'Intervalo':esc(x.e)+"'")+' · atualizado '+esc(new Date(x.t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))+'</small></div>';
 if(gr.past){const H=hist(),e=gr.ss.map(s=>H[s.k]).find(e=>e&&e.placar);if(e)return '<div class="sc fim"><b>'+esc(String(e.placar).replace(/x/i,'–'))+'</b><small>Encerrado · '+esc(hm(ko))+'</small></div>'}
 if(gr.past||now>=ko+115*60)return '<div class="sc fim"><b>'+esc(hm(ko))+'</b><small>Encerrado</small></div>';
 if(now>=ko)return '<div class="sc live"><b>'+esc(hm(ko))+'</b><small>'+(cfg.liveOn&&!demo()?'em andamento · placar na próxima atualização':'em andamento')+'</small></div>';
 if(ko-now<=15*60)return '<div class="sc soon"><b>'+esc(hm(ko))+'</b><small data-cd="'+ko+'">'+cdTxt(ko)+'</small></div>';
 return '<div class="sc"><b>'+esc(hm(ko))+'</b><small>'+esc(until(ko-now))+'</small></div>'}
const sofaIco=f=>'<a class="sfi" href="'+esc(sofaUrl(f))+'" target="_blank" rel="noopener" title="Abrir no Sofascore" aria-label="Abrir no Sofascore"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>';
const lgHtml=(f,val,gr)=>'<div class="lgline">'+(gr&&gr.rank?'<span class="rkb" title="Nota '+gr.nota+' — força do sinal × confiança da estratégia no seu histórico">#'+gr.rank+'</span>':'')+(isCupF(f)?'<span class="cupb">Copa</span>':'')+esc(lgName(f))+sofaIco(f)+(val?'<span class="valb">Tem valor</span>':'')+'</div>';
/* nos lays a odd disponível é a da casa de apostas (paga menos que a Exchange no placar exato): não marca "valor" */
function valOf(s){const m=mktOf(s),fj=fairOf(s);if(!m||fj==null||isLay(s.st))return null;return m.o>=fj}
function gResult(gr,h){const rs=gr.ss.map(s=>h[s.k]?.r);if(rs.some(r=>!r))return'';return rs.every(r=>r==='g')?'g':rs.every(r=>r==='r')?'r':''}
function card(gr,h,stm){const r=gResult(gr,h),one=t=>'<div class="tm">'+crest(t.t)+'<span class="nm">'+esc(t.t.name)+'</span>'+cxHtml(t.c)+'</div>';
 if(view!=='list')return card2(gr,h,stm,one,r);
 return '<article class="card'+(r?' r-'+r:'')+(gr.ss.length>1?' multi':'')+(gr.soon?' soon':'')+'" data-fid="'+gr.id+'">'+
  '<div class="c-top"><div>'+lgHtml(gr.f,gr.ss.some(s=>valOf(s)===true),gr)+'<div class="tms'+(gr.ctx?.h?.rank||gr.ctx?.a?.rank?'':' nork')+'">'+(gr.ctx?.h||gr.ctx?.a?'<div class="tm tmh"><span></span><span class="cx std cxh"><i class="rk">Posição</i><i class="ap">Aprov.</i><span class="fm">Forma recente</span></span></div>':'')+one({t:gr.f.teams.home,c:gr.ctx?.h})+one({t:gr.f.teams.away,c:gr.ctx?.a})+'</div>'+glHtml(gr,stm)+xdHtml(gr)+'</div>'+scoreHtml(gr,stm)+'</div>'+
  '<div class="sgs">'+gr.ss.map(s=>sigRow(s,h,stm)).join('')+'</div>'+corrHtml(gr)+'</article>'}
/* escalação, calendário, desfalques e artilheiros: escondidos atrás de um botão, com um sinal quando há algo a olhar */
const xdOpen=new Set(),whyOpen=new Set();
function xdHtml(gr){const f=gr.f,k=keyHtml(f),c=calHtml(f),i=injHtml(f),l=luHtml(f),body=l+c+i+k;if(!body)return'';
 const warn=/class="(wa|rot wa)"|rotw/.test(c+l)||!!k||(i&&!/inj none/.test(i)),lu=!!l;
 const dot=warn?'<i class="xdot w" title="Tem algo a olhar: pouco descanso, desfalque, artilheiro fora ou time mexido"></i>':lu?'<i class="xdot ok" title="Escalações confirmadas"></i>':'';
 return '<details class="xd" data-x="'+gr.id+'"'+(xdOpen.has(String(gr.id))?' open':'')+'><summary>'+(lu?'Escalação e calendário':'Calendário e desfalques')+dot+'</summary><div class="xd-b">'+l+c+i+k+'</div></details>'}
function card2(gr,h,stm,one,r){const xd=xdParts(gr),gl=glInner(gr,stm),row=gl||xd?(xd?'<details class="xd2" data-x="'+gr.id+'"'+(xdOpen.has(String(gr.id))?' open':'')+'><summary class="glr">'+(gl||'<span></span>')+'<span class="xl">'+xd.lab+xd.dot+'<i class="chev"></i></span></summary><div class="xd-b">'+xd.body+'</div></details>':'<div class="glr">'+gl+'</div>'):'';
 return '<article class="card c2'+(r?' r-'+r:'')+(gr.soon?' soon':'')+'" data-fid="'+gr.id+'">'+
  '<div class="c2-hd"><div class="c2-l">'+lgHtml(gr.f,gr.ss.some(s=>valOf(s)===true),gr)+'<div class="tms'+(gr.ctx?.h?.rank||gr.ctx?.a?.rank?'':' nork')+'">'+(gr.ctx?.h||gr.ctx?.a?'<div class="tm tmh"><span></span><span class="cx std cxh"><i class="rk">Pos.</i><i class="ap">Aprov.</i><span class="fm">Forma (5J)</span></span></div>':'')+one({t:gr.f.teams.home,c:gr.ctx?.h})+one({t:gr.f.teams.away,c:gr.ctx?.a})+'</div></div>'+scoreBox(gr,stm)+'</div>'+
  tBar(gr,stm)+lvBar(gr)+row+'<div class="sgs">'+gr.ss.map(s=>sigRow(s,h,stm)).join('')+'</div>'+corrHtml(gr)+'</article>'}
function glInner(gr,stm){const fid=gr.f.fixture.id,x=stm[fid];let gl=x&&x.gl;if(gl&&x.h!=null&&gl.length!==x.h+x.a)gl=null;if(!gl){const H=hist();for(const k in H){const e=H[k];if(String(e.fid)===String(fid)&&e.gl){gl=e.gl;break}}}
 if(!gl)return'';return '<span class="gls2"><em>Gols</em>'+(gl.length?glTxt(gl,gr.f.teams.home.name,gr.f.teams.away.name):'<span class="dim">sem gols</span>')+'</span>'}
function xdParts(gr){const f=gr.f,k=keyHtml(f),c=calHtml(f),i=injHtml(f),l=luHtml(f),body=l+c+i+k;if(!body)return null;
 const warn=/class="(wa|rot wa)"|rotw/.test(c+l)||!!k||(i&&!/inj none/.test(i)),lu=!!l;
 return{body,lab:lu?'Escalação e calendário':'Calendário e desfalques',dot:warn?'<i class="xdot w" title="Tem algo a olhar: pouco descanso, desfalque, artilheiro fora ou time mexido"></i>':lu?'<i class="xdot ok" title="Escalações confirmadas"></i>':''}}
function corrHtml(gr){if(gr.past||viewDay!==day())return'';const r=rows.find(x=>x.f.fixture.id===gr.id);if(!r||!r.corr||!r.corr.length)return'';
 return '<div class="corr">'+r.corr.filter(q=>!q.st.sombra).map(q=>'<span title="Mesma aposta ('+esc(CORR_NOME[q.g]||'mesmo mercado')+') que '+esc(q.por.nome)+', que tem mais força. Para não dobrar o risco no mesmo cenário, só a mais forte vira sinal.">Também passou: <b>'+esc(q.st.nome)+'</b> · mesma aposta que '+esc(q.por.nome)+'</span>').join('')+'</div>'}
function item(gr,h,stm){const fz=Math.max(...gr.ss.map(s=>s.fz??-1)),k='g'+gr.id;
 return '<details class="li'+(gr.soon?' soon':'')+'" data-k="'+k+'" data-fid="'+gr.id+'"'+(openK.has(k)?' open':'')+'><summary>'+scoreHtml(gr,stm)+
  '<div class="pair">'+crest(gr.f.teams.home)+'<span>'+esc(gr.f.teams.home.name)+' × '+esc(gr.f.teams.away.name)+'<small>'+(isCupF(gr.f)?'Copa · ':'')+esc(lgName(gr.f))+'</small></span></div>'+
  '<span class="pills">'+gr.ss.map(s=>'<span class="mk" style="--sc:'+scol(s.st)+'">'+esc(s.st.nome)+'</span>').join('')+'</span>'+
  '<span class="pv">'+(fz>=0?fzHtml(fz):'')+'</span>'+
  '<span class="rbs">'+gr.ss.map(s=>{const r=h[s.k]?.r;return '<i class="rd2 '+(r||'n')+'" title="'+esc(s.st.nome)+': '+(r==='g'?'Green':r==='r'?'Red':'aguardando')+'"></i>'}).join('')+'</span></summary>'+
  '<div class="li-body"><div class="sgs">'+gr.ss.map(s=>sigRow(s,h,stm)).join('')+'</div><div>'+sofaLink(gr.f)+'</div><div class="why-b">'+gr.ss.map(s=>whyHtml(s,h)).join('')+'</div></div></details>'}
/* sinais de um dia já passado: montados a partir do histórico e dos pendentes */
function pastItems(d){const h=hist(),pend=LS.get(PK(),{}),m={};
 [...Object.entries(pend),...Object.entries(h)].forEach(([k,e])=>{if(!e||e.d!==d||e.sh)return;const f0=e.fid??+String(k).split(':')[0],fid=Number.isFinite(f0)?f0:k,nm=String(e.j||'').split(' x ');
  const st=strats.find(x=>x.id===e.s)||{id:e.s,nome:e.n||e.s,mercado:e.mk||e.n||e.s,condicoes:[],resultado:e.rule};
  const s={k,past:true,st,v:e.v||{},f:{fixture:{id:fid,timestamp:e.ts||0},teams:{home:{name:e.hn||nm[0]||'?'},away:{name:e.an||nm[1]||'?'}},league:{label:e.lg||'Sem liga'},_cup:isCupLabel(e.lg)?1:0},ctx:e.cx||null};
  s.fz=e.fz??(st.condicoes.length?forca(s):null);m[k]=s});
 return Object.values(m)}
/* minutos dos gols de dias anteriores: busca uma vez os jogos que foram conferidos sem eles (1 consulta a cada 20 jogos) */
let glBfBusy=false;
async function glBackfill(d){if(glBfBusy||demo()||d>=day())return;const tk='rt_glbf_'+d+sfx();if(LS.get(tk,false))return;
 const h=hist(),need=[...new Set(Object.values(h).filter(e=>e&&e.d===d&&!e.sh&&e.r&&e.r!=='v'&&e.fid&&!e.gl).map(e=>String(e.fid)))];
 if(!need.length){LS.set(tk,true);return}if(!budgetOk(Math.ceil(need.length/20)+2))return;glBfBusy=true;
 try{const got={};for(let i=0;i<need.length;i+=20){const r=await api('fixtures?ids='+need.slice(i,i+20).join('-'));(r||[]).forEach(x=>{if(Array.isArray(x.events))got[x.fixture.id]=goalsOf(x).map(q=>[q.min,q.sd])})}
  const H=hist();let n=0;Object.values(H).forEach(e=>{if(e&&e.d===d&&got[e.fid]&&!e.gl){e.gl=got[e.fid];n++}});if(n)LS.set(HK(),H);LS.set(tk,true);if(n&&viewDay===d)render()}
 catch(e){}finally{glBfBusy=false}}
function dayList(){const h=hist(),pend=LS.get(PK(),{}),s=new Set([day()]);Object.values(h).forEach(e=>e?.d&&s.add(e.d));Object.values(pend).forEach(e=>e?.d&&s.add(e.d));return[...s].filter(d=>d<=day()).sort()}
const qMatch=f=>!qF||deacc(f.teams.home.name+' '+f.teams.away.name+' '+lgName(f)).includes(deacc(qF));
/* A5: durante um redesenho, histórico, banca e fila são lidos uma vez só (antes, uma vez por card) */
function render(){const top=!RPC;if(top)RPC={};try{renderCore()}finally{if(top)RPC=null}try{nilMark()}catch(e){}}
function renderCore(){
 setTimeout(trayStatus,0);meter();try{agoraUI()}catch(e){logErr('agora',e)}setTimeout(mobPush,0);
 if(viewDay>day()&&viewDay!==tmrDay())viewDay=day();
 const tmr=viewDay===tmrDay(),today=isToday(),h=hist(),stm=stats(),hidden=new Set(LS.get('rt_hide_'+day(),[]));
 if(!today&&!tmr)setTimeout(()=>glBackfill(viewDay),300);
 const base=today?sigs.filter(s=>!hidden.has(s.k)):tmr?tmrSigs:pastItems(viewDay),act=strats.filter(s=>s.ativo);
 base.forEach(s=>{if(s.fz===undefined)s.fz=forca(s)});
 const pre=base.filter(s=>(compF==='all'||(compF==='copa')===isCupF(s.f))&&qMatch(s.f)&&(!valF||valOf(s)===true));
 {const vb=$('.vtog');if(vb){vb.setAttribute('aria-pressed',String(!!valF));vb.hidden=!today||!base.some(s=>valOf(s)!=null)&&!valF}}
 /* cabeçalho do dia */
 {const ds=dayList(),dt=new Date(viewDay+'T12:00'),prev=ds.filter(d=>d<viewDay).pop()||'',next=ds.find(d=>d>viewDay)||'';
  $('#dt').textContent=dt.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+(today?'':tmr?' · prévia':' · dia encerrado');
  $('#hT').textContent=today?'Sinais de hoje':tmr?'Sinais de amanhã':viewDay===yDay()?'Sinais de ontem':'Sinais de '+dt.toLocaleDateString('pt-BR',{weekday:'long'}).replace(/-feira/,'');
  $('#dPrev').disabled=!tmr&&!prev;$('#dNext').disabled=tmr;$('#dToday').hidden=today;
  $('#dPrev').dataset.to=tmr?day():prev;$('#dNext').dataset.to=tmr?'':today?tmrDay():(next||day());
  $$('#dTabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dt==='t'?today:b.dataset.dt==='n'?tmr:viewDay===yDay())));tmrBarUI();
  $('#hAct').hidden=!today;$('.sub').hidden=!today;$('#allG').hidden=!today}
 {const hj0=Object.values(h).filter(x=>x.d===viewDay&&!x.sh),badge=sid=>{const e=sid==='all'?hj0:hj0.filter(x=>x.s===sid);if(!e.length)return'';const g=e.filter(x=>x.r==='g').length,p=Math.round(g/e.length*100);return'<span class="pc '+(p>=60?'g':p<40?'r':'')+'" title="'+g+' de '+e.length+' no dia">'+p+'%</span>'};
  const ids=[...new Set([...act.filter(s=>!s.sombra).map(s=>s.id),...pre.map(s=>s.st.id)])];
  const stOf=id=>strats.find(s=>s.id===id)||pre.find(s=>s.st.id===id)?.st||{id,nome:id},L=ids.map(id=>[id,stOf(id).nome,pre.filter(x=>x.st.id===id).length]).sort((a,b)=>(b[2]>0)-(a[2]>0));
  $('#seg').innerHTML=base.length?[['all','Todas',pre.length],...L].map(([id,n,c])=>'<button type="button" class="'+(c||id==='all'?'':'z')+'" data-f="'+esc(id)+'" aria-pressed="'+(id==='all'?!filt.length:filt.includes(id))+'" title="'+(id==='all'?'Mostrar todas':'Clique para filtrar; marque mais de uma para somar')+'">'+(id==='all'?'':'<i class="cd" style="background:'+scol(stOf(id))+'"></i>')+esc(n)+'<em>'+c+'</em>'+badge(id)+'</button>').join('')+(filt.length?'<span class="seg-n">'+(filt.length>1?'Somando ':'Só ')+'<b>'+esc(fNames())+'</b> nos números do dia <button type="button" data-f="all" class="lnk">limpar</button></span>':''):''}
 $$('.view button[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===view));document.documentElement.classList.toggle('mesa-on',view==='mesa');
 $$('.view button[data-o]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.o===sortO));
 $$('.view button[data-c]').forEach(b=>{const n=base.filter(s=>(b.dataset.c==='all'||(b.dataset.c==='copa')===isCupF(s.f))&&qMatch(s.f)).length;b.setAttribute('aria-pressed',b.dataset.c===compF);b.querySelector('em').textContent=n});
 const sel=pre.filter(s=>!filt.length||filt.includes(s.st.id));
 const G={};sel.forEach(s=>{const id=s.f.fixture.id;(G[id]=G[id]||{id,f:s.f,ctx:s.ctx,past:!!s.past,ss:[]}).ss.push(s)});
 const groups=Object.values(G);groups.forEach(g=>{g.fz=Math.max(...g.ss.map(s=>s.fz??-1));g.ss.sort((a,b)=>(b.fz??-1)-(a.fz??-1));
  const ko=g.f.fixture.timestamp,now=Date.now()/1000,x=stm[g.id];g.st=x&&(FIN.includes(x.s)||VOID.includes(x.s))||g.past||now>=ko+115*60?'fim':now>=ko?'live':'prox';g.soon=g.st==='prox'&&ko-now<=15*60});
 groups.forEach(g=>{g.nota=Math.max(...g.ss.map(s=>notaOf(s).n));g.rank=null});
 if(sortO==='melhor'){groups.filter(g=>g.st!=='fim').sort((a,b)=>b.nota-a.nota||a.f.fixture.timestamp-b.f.fixture.timestamp).forEach((g,i)=>g.rank=i+1)}
 const ord=(a,b)=>sortO==='melhor'?(b.nota-a.nota)||(a.f.fixture.timestamp-b.f.fixture.timestamp):sortO==='forca'?(b.fz-a.fz)||(a.f.fixture.timestamp-b.f.fixture.timestamp):(a.f.fixture.timestamp-b.f.fixture.timestamp)||(b.fz-a.fz);
 if(!groups.length&&busy&&today&&!qF&&!rows.length)$('#list').innerHTML='<div class="grp prox"><i></i>Analisando os jogos do dia…</div><div class="grid">'+'<div class="skel"></div>'.repeat(4)+'</div>';
 else if(!groups.length)$('#list').innerHTML='<div class="empty">'+(qF?'Nenhum jogo encontrado para “'+esc(qF)+'”.':compF!=='all'&&base.length?'Nenhum sinal em '+(compF==='copa'?'copas':'ligas')+(today?' hoje':' neste dia')+'.':tmr?(LS.get(TMK(),null)?'Nenhum jogo de amanhã passou nos filtros até agora.':'A prévia de amanhã ainda não foi calculada.'):!today?'Nenhum sinal registrado neste dia.':rows.length?'Nenhum jogo de hoje passou nos filtros'+(!filt.length?'':filt.length>1?' destas estratégias':' desta estratégia')+'.':leagueSet().size?'A análise roda sozinha no horário da agenda, ou clique em “Analisar agora”.':'Nenhuma liga escolhida. Abra Ajustes e marque as ligas.')+'</div>';
 else if(view==='mesa')$('#list').innerHTML=msHtml(groups,h,stm);
 else if(view==='tl')$('#list').innerHTML=tlHtml(groups,h);
 else $('#list').innerHTML=[['live','Ao vivo / em andamento'],['prox','Próximos'],['fim',today?'Encerrados':'Jogos do dia']].map(([g,t])=>{let it=groups.filter(x=>x.st===g).sort((a,b)=>sortO==='melhor'?ord(a,b):(b.soon?1:0)-(a.soon?1:0)||ord(a,b));if(!it.length)return'';
  const tot=it.length,cut=sortO==='melhor'&&top10&&g==='prox'&&tot>10;if(cut)it=it.filter(x=>x.rank<=10).slice(0,10);
  const tnote=sortO==='melhor'&&g==='prox'&&tot>10?'<button type="button" class="lnk topt" data-top="1">'+(top10?'mostrando os 10 melhores de '+tot+' · ver todos':'ver só os 10 melhores')+'</button>':'';
  const body=view==='list'?'<div class="lst">'+it.map(x=>item(x,h,stm)).join('')+'</div>':'<div class="grid">'+it.map(x=>card(x,h,stm)).join('')+'</div>';
  if(g==='fim'&&today){const rs=it.flatMap(x=>x.ss.map(q=>h[q.k]?.r)),gg=rs.filter(r=>r==='g').length,rr=rs.filter(r=>r==='r').length;
   return '<details class="fimg"'+(fimOpen?' open':'')+'><summary class="grp fim"><i></i>Encerrados <em>'+it.length+(it.length===1?' jogo':' jogos')+(gg+rr?' · '+gg+' Green · '+rr+' Red':'')+'</em><span class="fimt"></span></summary>'+body+'</details>'}
  const la=g==='live'?'<span class="grp-up">'+(LS.get('rt_live_at',0)?'Atualizado às '+new Date(LS.get('rt_live_at',0)).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'')+(cfg.liveOn&&!demo()?'<button type="button" class="grp-rf" data-liverf="1" title="Atualizar placares agora" aria-label="Atualizar placares agora"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg></button>':'')+'</span>':'';
  const ns=it.reduce((a,x)=>a+x.ss.length,0);
  return '<div class="grp '+g+'"><i></i>'+t+' <em>'+it.length+(it.length===1?' jogo':' jogos')+(ns>it.length?' · '+ns+' sinais':'')+'</em>'+la+tnote+'</div>'+body}).join('');
 /* KPIs */
 $('#kSt').textContent=today?'Sinais hoje':tmr?'Sinais previstos':'Sinais do dia';
 $('#kJ').textContent=rows.length;$('#kJl').textContent=rows.length?(n=>'em '+n+(n===1?' liga':' ligas'))([...new Set(rows.map(r=>r.f.league.id))].length):'';
 setNum($('#kS'),String(sel.length));
 $('#kSl').textContent=(groups.length?'em '+groups.length+(groups.length===1?' jogo':' jogos'):'passaram nos filtros')+(compF!=='all'?' · só '+(compF==='copa'?'copas':'ligas'):'');
 const all=Object.values(h),fs=filt.length?{nome:fNames()}:null,selK=new Set(sel.map(s=>s.k));
 $('#kPt').textContent=(today?'Acerto hoje':'Acerto do dia')+(fs?' · filtrado':'');
 const hj=Object.entries(h).filter(([k,x])=>x.d===viewDay&&!x.sh&&selK.has(k)).map(e=>e[1]),gh=hj.filter(x=>x.r==='g').length;
 $('#kP').textContent=rate(gh,hj.length);$('#kPl').textContent=hj.length?gh+' Green · '+(hj.length-gh)+' Red'+(sel.length>hj.length?' · '+(sel.length-hj.length)+' aguardando':''):(sel.length?'aguardando resultados':'sem sinais');
 if(tmr){const c=LS.get(TMK(),null),nx=sel.slice().sort((a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp)[0];$('#kPt').textContent='Jogos analisados';$('#kP').textContent=c?String(c.fx.length):'—';$('#kPl').textContent=c?'de '+c.n+' nas suas ligas amanhã':'prévia não calculada';
  $('#kNt').textContent='Primeiro sinal';$('#kN').textContent=nx?hm(nx.f.fixture.timestamp):'—';$('#kNl').textContent=nx?nx.f.teams.home.name+' × '+nx.f.teams.away.name:'sem sinais previstos'}
 else if(today){const now=Date.now()/1000,nx=sel.filter(s=>s.f.fixture.timestamp>now).sort((a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp)[0];
  $('#kNt').textContent='Próximo sinal';$('#kN').textContent=nx?hm(nx.f.fixture.timestamp):'—';$('#kNl').textContent=nx?nx.f.teams.home.name+' × '+nx.f.teams.away.name+' · '+until(nx.f.fixture.timestamp-now):'sem jogos pela frente'}
 else{const best=[...new Set(hj.map(x=>x.s))].map(id=>{const e=hj.filter(x=>x.s===id);return{id,n:e.length,g:e.filter(x=>x.r==='g').length}}).sort((a,b)=>b.g/b.n-a.g/a.n||b.n-a.n)[0];
  $('#kNt').textContent='Melhor estratégia';$('#kN').textContent=best?Math.round(best.g/best.n*100)+'%':'—';$('#kNl').textContent=best?(strats.find(s=>s.id===best.id)?.nome||best.id)+' · '+best.g+' de '+best.n:'sem resultados'}
 {const k=$('#kR');if(k){if(tmr){k.textContent='—';k.className='';$('#kRt').textContent='Resultado do dia';$('#kRl').textContent='prévia, ainda sem jogos';$('#kRes').title=''}else{const fs2=filt.length?{nome:fNames()}:null,D=dayPL(viewDay,null,'none',selK);$('#kRt').textContent='Resultado do dia'+(fs2||valF?' · filtrado':'');$('#kRes').dataset.f=fs2?fs2.nome:'';k.textContent=D.n?plTxt(D.pl):'—';k.className=D.n?(D.pl>0?'pos':D.pl<0?'neg':''):'';
   $('#kRl').textContent=D.n||D.ab?'% da banca · '+(D.n?D.n+(D.n===1?' fechado':' fechados'):'')+(D.n&&D.ab?' · ':'')+(D.ab?D.ab+' em aberto':''):'nenhum resultado ainda';
   $('#kRes').title=Object.entries(D.src).map(([s,n])=>n+' pela '+s).join(' · ')||''}}}
 {const km=$('#kM');if(km){const mo=viewDay.slice(0,7);let pl=0,n=0;dayList().filter(d=>d.startsWith(mo)&&d<=viewDay).forEach(d=>{const D=dayPL(d,null,'none');pl+=D.pl;n+=D.n});km.textContent=n?plTxt(pl):'—';km.className=n?(pl>0?'pos':pl<0?'neg':''):'';$('#kMl').textContent=n?n+' resultados no mês':'nenhum resultado no mês'}
  const ke=$('#kE');if(ke){const E=expNow(),lt=+cfg.expDia||20;ke.textContent=String(+E.tot.toFixed(1)).replace('.',',')+'%';ke.className=E.tot>lt?'neg':'';$('#kEl').textContent='limite '+lt+'%'}}
 $('#tb').innerHTML=rows.length?rows.map(r=>{const nm=Object.entries(r.nm||{}).map(([sid,m])=>(strats.find(s=>s.id===sid)?.nome||sid)+' (barrou: '+(LBL[m]||m)+')');
  return '<tr><td class="num">'+esc(hm(r.f.fixture.timestamp))+'</td><td>'+esc(r.f.teams.home.name)+' × '+esc(r.f.teams.away.name)+'<span class="lg">'+(isCupF(r.f)?'Copa · ':'')+esc(lgName(r.f))+'</span></td><td class="num">'+(r.ctx?.h?.rank&&r.ctx?.a?.rank?r.ctx.h.rank+'º × '+r.ctx.a.rank+'º':'—')+'</td>'+
  ['media_gols_esperada','btts_est','p_gol_ht','p_placar_01','p_placar_03','prob_casa'].map(m=>'<td class="num">'+esc(fmt(r.v[m],m))+'</td>').join('')+'<td>'+(r.hits.length?esc(r.hits.map(x=>x.nome+(x.sombra?' (sombra)':'')).join(', ')):'<span class="dim">—</span>')+(nm.length?'<span class="lg">quase: '+esc(nm.join(', '))+'</span>':'')+'</td></tr>'}).join(''):'<tr><td colspan="10" class="dim">Nada analisado ainda.</td></tr>';
 afterList(h,stm);
 renderDes(all);
}
/* animações: entrada da lista, números contando, resultado novo piscando, gol ao vivo, contagem regressiva */
let animNext=true;const prevR=new Map(),prevSc=new Map();let animInit=false;
function cdTxt(ko){const r=Math.round(ko-Date.now()/1000);if(r<=0)return'começando agora';const m=Math.floor(r/60),ss=String(r%60).padStart(2,'0');return'começa em '+m+':'+ss}
setInterval(()=>{$$('[data-cd]').forEach(el=>{el.textContent=cdTxt(+el.dataset.cd)})},1000);
let actx=null;
function beep(kind,force){if(!force&&(!DESK||cfg.somOn===false||deskPaused))return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();
 const t=actx.currentTime+.02,seq={kick:[[660,0,.14],[880,.16,.22]],green:[[784,0,.12],[1047,.12,.28]],red:[[392,0,.2],[262,.22,.34]]}[kind]||[];
 seq.forEach(([f,d,l])=>{const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.2,t+d+.02);g.gain.exponentialRampToValueAtTime(.001,t+d+l);o.connect(g).connect(actx.destination);o.start(t+d);o.stop(t+d+l+.05)})}catch(e){}}
function kickTick(){if(!DESK||demo()||!sigs.length)return;const now=Date.now()/1000,k='rt_snd_'+day(),done=LS.get(k,[]),hid=new Set(LS.get('rt_hide_'+day(),[]));
 const due=[...new Set(sigs.filter(s=>!hid.has(s.k)&&s.f.fixture.timestamp-now<=60&&s.f.fixture.timestamp-now>0).map(s=>s.f.fixture.id))].filter(id=>!done.includes(id));
 if(due.length){beep('kick');LS.set(k,done.concat(due))}}
setInterval(kickTick,1000);
function setNum(el,txt){if(!el)return;const m=/^(\d+)(%?)$/.exec(txt);if(!m){el.textContent=txt;delete el.dataset.v;return}
 const to=+m[1],from=el.dataset.v!=null?+el.dataset.v:0;el.dataset.v=to;if(from===to||matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=txt;return}
 const t0=performance.now(),dur=650,id=(el._an=(el._an||0)+1);
 const step=t=>{if(el._an!==id)return;const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=Math.round(from+(to-from)*e)+m[2];if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
function afterList(h,stm){const L=$('#list');
 if(animNext){L.classList.remove('anim');void L.offsetWidth;L.classList.add('anim');animNext=false}
 {let snd=null;$$('#list .sg[data-k]').forEach(el=>{const k=el.dataset.k,r=h[k]?.r||'';if(animInit&&prevR.has(k)&&!prevR.get(k)&&r){el.classList.add('flash-'+r);if(isToday())snd=snd==='red'?'red':(r==='r'?'red':'green')}prevR.set(k,r)});if(snd)beep(snd)}
 $$('#list [data-fid]').forEach(el=>{const x=stm[el.dataset.fid];if(!x||!LIVE.includes(x.s))return;const sc=x.h+'-'+x.a,old=prevSc.get(el.dataset.fid);if(animInit&&old&&old!==sc)el.querySelector('.sc b')?.classList.add('pop');prevSc.set(el.dataset.fid,sc)});
 animInit=true}
function goDay(d){if(!d)return;animNext=true;viewDay=d>day()&&d!==tmrDay()?day():d;if(viewDay===tmrDay())tmrBuild();openK.clear();render();window.scrollTo({top:0,behavior:'smooth'})}
function goGame(fid){if(location.hash!=='#hoje')location.hash='#hoje';viewDay=day();filt=[];compF='all';qF='';const q=$('#q');if(q)q.value='';render();
 setTimeout(()=>{const el=$('[data-fid="'+(+fid)+'"]');if(!el)return;if(el.tagName==='DETAILS')el.open=true;el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),2600)},120)}


/* 1.34 · veredito do sinal: a primeira coisa que se lê no card */
function vdOf(s,e,m,ref,low,val,lay){if(s.past||s.prev||e&&e.r||viewDay!==day())return null;const S=lvStatus(s);
 if(S&&S.lvl==='cancel')return{c:'bad',t:'Não entrar',w:S.why.join(' · ')||'o cenário mudou'};
 if(!m)return{c:'mute',t:'Aguardando odd',w:'A odd do mercado é consultada cerca de 1 hora antes do jogo'};
 if(low)return{c:'warn',t:lay?'Odd acima da máxima':'Odd abaixo da mínima',w:'Espere a odd chegar ao seu limite'};
 if(ref!=null&&(lay?m.o>ref:val===false))return{c:'warn',t:'Sem valor',w:lay?'A odd do lay está acima da justa':'A odd do mercado está abaixo da justa'};
 const sk=stakeOf(s,m.o),wa=S&&S.lvl==='warn';return{c:wa?'warn':'ok',t:wa?'Entrar com atenção':'Entrar',k:String(sk).replace('.',',')+'%',w:(lay?'Responsabilidade':'Stake')+' sugerida '+String(sk).replace('.',',')+'% da banca'+(wa?' · '+S.why.join(' · '):'')}}
/* ícones de traço (no lugar de emojis dentro do app) */
const IC=(d,c)=>'<svg class="ic'+(c?' '+c:'')+'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const ICO={ok:IC('<path d="M5 12.5l4.5 4.5L19 7.5"/>','i-ok'),warn:IC('<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.1"/>','i-warn'),stop:IC('<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>','i-stop'),clock:IC('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>','i-mute'),
 enter:IC('<path d="M4 12h12M11 6l6 6-6 6"/><path d="M20 4v16"/>','i-ok'),exit:IC('<path d="M14 4h5v16h-5"/><path d="M3 12h11M8 7l-5 5 5 5"/>','i-warn'),fire:IC('<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-3 5-3 8a6 6 0 0 0 6 6z"/>','i-stop'),down:IC('<path d="M3 7l6 6 4-4 8 8"/><path d="M21 11v6h-6"/>','i-stop')};

/* valor vazio nos números do topo: traço discreto */
function nilMark(){$$('.kpi b').forEach(b=>b.classList.toggle('nil',/^\s*—?\s*$/.test(b.textContent)))}
/* ===== 1.35 · mesa de operação: lista do dia · sinal selecionado · alertas ===== */
let msSel=LS.get('rt_mssel',null),msR=LS.get('rt_msr','auto');
/* estado de um sinal (o mesmo cálculo da linha do sinal, sem montar HTML) */
function msState(s,h){const e=h[s.k],st=s.st,lay=isLay(st),fj=fairOf(s);let m=mktOf(s);
 if(s.past){const o=e&&e.oe!=null?e.oe:oddOfEntry({s:st.id,d:viewDay,fid:s.f.fixture.id});m=o>1?{o}:null}
 const fjL=s.past?null:fairLive(s),lo=s.past?null:lvOdd(s);if(lo)m={o:lo,live:true};
 const ref=fjL??fj,mn=+st.odd_media>1?+st.odd_media:null,low=m&&mn?(lay?m.o>mn:m.o<mn):false,val=m&&ref!=null?(lay?null:m.o>=ref&&!low):null;
 return{e,lay,m,ref,mn,low,val,vd:vdOf(s,e,m,ref,low,val,lay)}}
function msPick(groups){const has=id=>groups.some(g=>String(g.id)===String(id));if(msSel!=null&&has(msSel))return groups.find(g=>String(g.id)===String(msSel));
 const now=Date.now()/1000,H=hist();
 const lv=groups.filter(g=>g.st==='live'),px=groups.filter(g=>g.st==='prox').sort((a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp);
 return lv.find(g=>g.ss.some(s=>lvEntered(s.k)==='e'&&!H[s.k]?.r))||px.find(g=>g.f.fixture.timestamp>now)||lv[0]||px[0]||groups[0]}
function msRow(g,h,stm,sel){const s=g.ss[0],S=msState(s,h),x=stm[g.id],f=g.f,ko=f.fixture.timestamp,now=Date.now()/1000,lv=x&&LIVE.includes(x.s)&&Date.now()-x.t<3600e3;
 let t1,t2;if(g.st==='fim'){const e=g.ss.map(q=>h[q.k]).find(e=>e&&e.placar);t1=x&&FIN.includes(x.s)?x.h+'–'+x.a:e?String(e.placar).replace(/x/i,'–'):hm(ko);t2=''}
 else if(lv){t1='<span class="ms-min">'+(x.s==='HT'?'Int.':esc(x.e)+"'")+'</span>';t2=esc(x.h)+'–'+esc(x.a)}
 else if(g.st==='live'){t1=esc(hm(ko));t2='em jogo'}
 else{t1=esc(hm(ko));t2=ko-now<=15*60?'<i data-cd="'+ko+'">'+cdTxt(ko)+'</i>':esc(until(ko-now))}
 let rt='',rs='';const B=bets();
 if(g.st==='fim'||g.ss.every(q=>h[q.k]?.r)){const pl=g.ss.reduce((a,q)=>{const e=h[q.k];if(!e||!e.r||e.r==='v')return a;const p=sigPL(q.k,e,B);return a+(p?p.pl:0)},0),r=gResult(g,h);
  rt='<b class="'+(pl>0?'pos':pl<0?'neg':'')+'">'+(g.ss.some(q=>h[q.k]?.r&&h[q.k].r!=='v')?plTxt(pl):'—')+'</b>';rs='<small class="'+(r==='g'?'pos':r==='r'?'neg':'')+'">'+(r==='g'?'Green':r==='r'?'Red':g.ss.some(q=>h[q.k]?.r==='v')?'Anulado':'')+'</small>'}
 else{const bk=B.find(q=>q.k===s.k);rt='<b class="'+(S.val===true?'':S.low?'dim':'')+'">'+(bk&&bk.oi>1?oddBR(bk.oi):S.m?oddBR(S.m.o):'—')+'</b>';
  rs=bk&&bk.oi>1?'<small class="ms-in">Entrou</small>':S.vd?'<small class="vdt '+S.vd.c+'">'+esc(S.vd.t)+'</small>':''}
 return '<button type="button" class="ms-row'+(sel?' on':'')+(lv?' lv':'')+'" data-msf="'+g.id+'" aria-pressed="'+sel+'"><span class="ms-t"><b>'+t1+'</b><small>'+t2+'</small></span>'+
  '<span class="ms-g"><b>'+esc(f.teams.home.name)+' × '+esc(f.teams.away.name)+'</b><small>'+esc(g.ss.map(q=>q.st.nome).join(' + '))+'</small></span><span class="ms-o">'+rt+rs+'</span></button>'}
/* comparação dos dois times com os números que o app já calculou */
function msCmp(g){const v=g.ss[0].v||{},hn=g.f.teams.home.name,an=g.f.teams.away.name,P=[['Aproveitamento','h_aprov_pct','a_aprov_pct','%'],['Marca (últ. 5)','h_ult5_gols_pro','a_ult5_gols_pro',''],['Sofre (últ. 5)','h_ult5_gols_contra','a_ult5_gols_contra',''],['Sem sofrer gol','h_clean_sheet_casa_pct','a_clean_sheet_fora_pct','%'],['Não marcou','h_falha_marcar_casa_pct','a_falha_marcar_fora_pct','%'],['Chance de vencer','prob_casa','prob_fora','%']].filter(p=>v[p[1]]!=null&&v[p[2]]!=null);
 const ctx=g.ctx||{},rk=ctx.h?.rank&&ctx.a?.rank;if(!P.length&&!rk)return'';
 const n=(x,u)=>u==='%'?Math.round(x)+'%':String((+x).toFixed(1)).replace('.',','),bar=(a,b,u,side)=>{const mx=u==='%'?100:Math.max(a,b,.1)*1.15,w=Math.max(2,Math.min(100,(side==='h'?a:b)/mx*100));return '<i class="ms-bar '+side+'"><u style="width:'+w.toFixed(0)+'%"></u></i>'};
 return '<section class="ms-p"><h3><span>'+esc(hn)+'</span><small>casa × fora</small><span>'+esc(an)+'</span></h3><div class="ms-cmp">'+
  (rk?'<b>'+ctx.h.rank+'º</b><i></i><span>Posição</span><i></i><b>'+ctx.a.rank+'º</b>':'')+
  P.map(([l,a,b,u])=>'<b>'+n(v[a],u)+'</b>'+bar(+v[a],+v[b],u,'h')+'<span>'+l+'</span>'+bar(+v[a],+v[b],u,'a')+'<b>'+n(v[b],u)+'</b>').join('')+'</div></section>'}
/* desempenho da estratégia no período */
function msStrat(s){const st=strats.find(x=>x.id===s.st.id);if(!st)return'';const H=hist(),lim=ymd(new Date(Date.now()-89*864e5)),E=Object.entries(H).filter(([k,e])=>e.s===st.id&&!e.sh&&e.r&&e.r!=='v'&&e.d>=lim),g=E.filter(([,e])=>e.r==='g').length,B=bets(),C=bkCfg(),d0=isLay(st)?+C.lay||5:+C.stake||2;
 const U=E.map(([k,e])=>{const q=sigPL(k,e,B);return q?q.pl/d0:null}).filter(x=>x!=null),u=U.length?U.reduce((a,b)=>a+b,0)/U.length*100:null,F=typeof fwdStats==='function'?fwdStats(st):null,nec=needed(st),N=FWDN();
 return '<section class="ms-p"><h3><span>'+esc(st.nome)+'</span><small>90 dias</small></h3><div class="ms-k3">'+
  '<div><small>Acerto</small><b>'+(E.length?Math.round(g/E.length*100)+'%':'—')+'</b><em>'+(nec!=null?'precisa '+Math.round(nec)+'%':'')+'</em></div>'+
  '<div><small>Por entrada</small><b class="'+(u>0?'pos':u<0?'neg':'')+'">'+(u==null?'—':(u>0?'+':u<0?'−':'')+Math.abs(u).toFixed(1).replace('.',',')+'%')+'</b><em>da stake</em></div>'+
  '<div><small>Teste congelado</small><b>'+(F?F.n:0)+'<span class="dim">/'+N+'</span></b><i class="ms-prog"><u style="width:'+Math.min(100,(F?F.n:0)/N*100).toFixed(0)+'%"></u></i></div></div></section>'}
function msMove(s){const mv=oddMove(s);if(!mv)return'';return '<span class="ms-mv '+(mv.fav?'pos':'neg')+'">Odd '+oddBR(mv.a)+' → '+oddBR(mv.b)+' ('+(mv.pct>0?'+':'')+mv.pct.toFixed(0)+'%) desde a abertura</span>'}
function msCenter(g,h,stm){if(!g)return '<div class="ms-empty">Escolha um jogo na lista.</div>';const f=g.f,ko=f.fixture.timestamp,xd=xdParts(g),gl=glInner(g,stm),x=stm[g.id];
 const stTxt=g.st==='fim'?'Encerrado':g.st==='live'?(x&&LIVE.includes(x.s)?(x.s==='HT'?'Intervalo':x.e+"'")+' · '+x.h+'–'+x.a:'Em andamento'):hm(ko)+' · '+until(ko-Date.now()/1000);
 return '<div class="ms-hd"><div><small>'+(isCupF(f)?'Copa · ':'')+esc(lgName(f))+' · '+esc(stTxt)+'</small><h2>'+esc(f.teams.home.name)+' × '+esc(f.teams.away.name)+'</h2></div>'+
  '<div class="ms-tags">'+g.ss.map(s=>'<span class="ms-tag st" style="--sc:'+scol(s.st)+'">'+esc(s.st.nome)+'</span>').join('')+(xd&&/xdot ok/.test(xd.dot)?'<span class="ms-tag ok">Escalação confirmada</span>':xd&&/xdot w/.test(xd.dot)?'<span class="ms-tag wa">Escalação: algo a olhar</span>':'')+(g.ss[0].past?'':msMove(g.ss[0]))+sofaIco(f)+'</div></div>'+
  '<div class="sgs ms-dec">'+g.ss.map(s=>sigRow(s,h,stm)).join('')+'</div>'+
  (x&&(LIVE.includes(x.s)||FIN.includes(x.s))?'<div class="ms-live">'+tBar(g,stm)+lvBar(g)+(gl?'<div class="glr">'+gl+'</div>':'')+'</div>':gl?'<div class="ms-live"><div class="glr">'+gl+'</div></div>':'')+corrHtml(g)+
  '<div class="ms-grid"><section class="ms-p"><h3><span>Por que é sinal</span></h3>'+g.ss.map(s=>whyHtml(s,h)).join('')+'</section>'+msCmp(g)+msStrat(g.ss[0])+
  (xd?'<section class="ms-p"><h3><span>'+esc(xd.lab)+'</span>'+xd.dot+'</h3><div class="xd-b">'+xd.body+'</div></section>':'')+'</div>'}
/* coluna de alertas: o que fazer agora + o que aconteceu no dia */
let AG={A:[],X:[],W:[],P:[],xp:''};
function msFeed(h){const out=[],Q=LS.get('rt_alq',{}),d=viewDay;
 Object.entries(h).forEach(([k,e])=>{if(e.d!==d||e.sh||!e.r||e.r==='v')return;const st=strats.find(x=>x.id===e.s),q=sigPL(k,e);out.push({t:(e.ts||0)+105*60,c:e.r==='g'?'g':'r',h:(e.r==='g'?'Green':'Red')+(q?' · '+plTxt(q.pl):''),b:(e.j||'')+' · '+(st?st.nome:e.n||e.s)})});
 Object.entries(Q).forEach(([k,q])=>{if(q.d!==d)return;const s=(sigs||[]).find(x=>x.k===k);q.a.forEach(a=>out.push({t:a[0]/1000,c:'o',h:'Odd boa ao vivo · '+oddBR(a[1]),b:(s?s.f.teams.home.name+' x '+s.f.teams.away.name+' · '+s.st.nome:k)+(a[3]===0?' · não durou':'')}))});
 return out.sort((a,b)=>b.t-a.t).slice(0,30)}
function msRight(h){const blk=(t,L,c)=>L.length?'<div class="ms-ab '+c+'"><h4>'+t+'</h4><ul>'+L.join('')+'</ul></div>':'',F=today2()?msFeed(h):[],now=AG.A.length+AG.X.length+AG.W.length;
 const body=blk('Sair',AG.X,'x')+blk('Entrar',AG.A,'e')+blk('Mudou o cenário',AG.W,'w')+blk('Próximos 30 min',AG.P,'p')+
  (F.length?'<div class="ms-ab f"><h4>Hoje</h4><ul>'+F.map(i=>'<li class="'+i.c+'"><i></i><div><b>'+esc(i.h)+'</b><span>'+esc(i.b)+'</span><small>'+(i.c==='o'?new Date(i.t*1000).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'fim do jogo')+'</small></div></li>').join('')+'</ul></div>':'');
 return '<div class="ms-rh"><b>Alertas</b>'+(now?'<em>'+now+'</em>':'')+AG.xp+'<button type="button" class="ms-rt" data-msr="1" title="Recolher ou abrir a coluna de alertas" aria-label="Recolher ou abrir a coluna de alertas"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button></div>'+
  '<div class="ms-rb">'+(body||'<p class="ms-none">Nada pendente. Os avisos de entrada, saída e mudança de cenário aparecem aqui.</p>')+'</div>'}
const today2=()=>viewDay===day();
function msHtml(groups,h,stm){const sel=msPick(groups);if(sel)msSel=sel.id;
 const L=[['live','Ao vivo'],['prox','Próximos'],['fim','Encerrados']].map(([k,t])=>{const it=groups.filter(g=>g.st===k).sort((a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp);return it.length?'<div class="ms-sec '+k+'">'+t+' <em>'+it.length+'</em></div>'+it.map(g=>msRow(g,h,stm,sel&&g.id===sel.id)).join(''):''}).join('');
 return '<div class="mesa ms-r-'+msR+'"><aside class="ms-l" aria-label="Sinais do dia">'+L+'</aside><section class="ms-c" aria-label="Sinal selecionado">'+msCenter(sel,h,stm)+'</section><aside class="ms-r" aria-label="Alertas">'+msRight(h)+'</aside></div>'}
function msRefreshRight(){const el=$('.mesa .ms-r');if(el)el.innerHTML=msRight(hist())}
