/* render */
let sortO='hora',top10=LS.get('rt_top10',false);
let lgF=LS.get('rt_lgf','all'),stF=(()=>{const v=LS.get('rt_stf2',null);if(Array.isArray(v))return v;const o=LS.get('rt_stf','all');return o&&o!=='all'?[o]:[]})();const histLg=a=>lgF==='all'?a:lgF==='cups'?a.filter(e=>isCupLabel(e.lg)):lgF==='ligas'?a.filter(e=>!isCupLabel(e.lg)):a.filter(e=>(e.lg||'Sem liga')===lgF);
let rows=[],sigs=[],filt=[],busy=false,view=innerWidth<900?'cards':LS.get('rt_view','mesa');const openK=new Set();
const perF=()=>LS.get('rt_per','30');
/* 1.55: Desempenho e Histórico mostram só os sinais das estratégias que existem hoje (as apagadas ficam guardadas, fora da tela) */
const inPer=d=>{const p=perF();if(p==='mes')return d>=day().slice(0,8)+'01';return p==='all'||d>=ymd(new Date(Date.now()-(+p-1)*864e5))};
const histF=a=>histLg(a).filter(e=>stAlive(e.s)&&inPer(e.d)&&(!stF.length||stF.includes(e.s))&&(!vF||histVal(e)===true));
const baseF=()=>histLg(Object.values(LS.get(BK2(),{}))).filter(e=>inPer(e.d));
const layOdd=st=>{const o=+st.odd_media;if(o>1)return o;const pl=String((st.resultado||{}).placar||'');return{'0,1':8,'1,0':6.5,'0,3':30,'1,1':7,'0,0':11}[pl]||12};
const layLoss=st=>{const S=st.resultado?.saidas;if(Array.isArray(S)&&S.length){const L=S.filter(e=>e.res<0).map(e=>-e.res);if(L.length)return L.reduce((a,b)=>a+b,0)/L.length/100}return(+st.perda_saida||50)/100};
/* perda média real dos Reds conferidos (inclui os jogos que viraram o placar do lay depois da saída = −100%) */
let _llC={t:0,m:{}};
/* 1.58 · resultado de uma entrada em unidades (back: 1 = valor apostado; lay: 1 = responsabilidade), o mesmo cálculo em
   Backtest, Desempenho, Validação e simulações. pl = resultado da saída em % (vem da conferência); odd = odd real quando existe */
function unitOf(st,r,pl,odd){if(!st||(r!=='g'&&r!=='r'))return null;const c=(+cfg.comissao||0)/100;if(pl!=null&&pl!==''&&isFinite(+pl)){const p=+pl;return p/100*(p>0?1-c:1)}
 if(isLay(st)){const o=odd>1?+odd:layOdd(st);return r==='g'?(1-c)/(o-1):-layLoss(st)}const o=odd>1?+odd:+st.odd_media;if(!(o>1))return null;return r==='g'?(o-1)*(1-c):-1}
const hasExit=st=>Array.isArray(st?.resultado?.saidas)&&st.resultado.saidas.length>0;
/* back com saída (1.53): perde só parte da entrada nas saídas */
function backLoss(st){return hasExit(st)?(layLossReal(st)??layLoss(st)):1}
function layLossReal(st){if(Date.now()-_llC.t>30e3){const m={},f0=faseIni();Object.values(hist()).forEach(e=>{if(e.r!=='r'||e.pl==null||!(e.pl<0)||f0&&e.d<f0)return;(m[e.s]=m[e.s]||[]).push(-e.pl/100)});_llC={t:Date.now(),m}}
 const a=_llC.m[st.id];return a&&a.length>=8?a.reduce((x,y)=>x+y,0)/a.length:null}
/* odd de referência: mediana das odds reais das suas entradas (banca) ou do mercado registradas no histórico; sem 10 delas, a odd média da estratégia */
let _orC={t:0,m:{}};
function oddRef(st){if(Date.now()-_orC.t>30e3){const m={},add=(id,o)=>{if(o>1)(m[id]=m[id]||[]).push(+o)};bets().forEach(b=>{if(b.sid&&b.oi>1&&b.res!=='v')add(b.sid,b.oi)});
  Object.values(hist()).forEach(e=>{if(!e.sh&&e.oe>1&&!(m[e.s]&&m[e.s].length>=60))add(e.s,e.oe)});_orC={t:Date.now(),m}}
 const a=(_orC.m[st.id]||[]).slice(-60).sort((x,y)=>x-y);return a.length>=10?{o:a[a.length>>1],n:a.length}:null}
function needed(st){const c=(+cfg.comissao||0)/100,r=oddRef(st);if(isLay(st)){const p=layLossReal(st)??layLoss(st),o=r?r.o:layOdd(st);return p/((1-c)/(o-1)+p)*100}const o=r?r.o:+st.odd_media||0,L=backLoss(st);return o>1?L/((o-1)*(1-c)+L)*100:null}
const NOFZ=new Set(['h_jogos_casa','a_jogos_fora','h_marcou_primeiro_casa_pct','api_over']);
function forca(s){const v=s.v,ms=s.st.condicoes.filter(c=>!c.opcional&&!NOFZ.has(c.m)&&v[c.m]!=null&&typeof c.v==='number'&&/^[<>]/.test(c.op));
 if(!ms.length)return null;const sc=ms.map(c=>{const d=(c.op[0]==='>'?v[c.m]-c.v:c.v-v[c.m])/Math.max(Math.abs(c.v),1);return Math.max(0,Math.min(.5,d))/.5});
 return Math.round(sc.reduce((a,b)=>a+b,0)/sc.length*100)}
const cutTxt=c=>c.op==='entre'?fmt(c.v[0],c.m)+'–'+fmt(c.v[1],c.m):(c.op[0]==='>'?'mín ':c.op[0]==='<'?'máx ':c.op+' ')+fmt(c.v,c.m);
const toast=t=>{const e=$('#toast');e.textContent=String(t).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]\uFE0F?\s*/gu,'');e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)};
const fmt=(v,m)=>v==null?'—':m==='api_over'?(v>0?'Over ':'Under ')+String(Math.abs(v)).replace('.',','):String(v).replace('.',',')+(m&&isP(m)?'%':'');
const rate=(g,n)=>n?Math.round(g/n*100)+'%':'—';
const until=sec=>{const m=Math.round(sec/60);return m<60?'em '+m+' min':'em '+Math.floor(m/60)+'h'+String(m%60).padStart(2,'0')};
/* 1.36 · escudo do time (baixado uma vez e guardado no computador) e bandeira da liga; sem imagem, ficam as iniciais */
function crest(t,cls){return'';const nm=String(t.name||''),W=nm.split(/[\s.\-]+/).filter(w=>w.length>2&&!/^(fc|cf|sc|ac|afc|ec|se|cr|ca|club|clube|de|do|da|del|the)$/i.test(w)),ini=((W.length>1?W[0][0]+W[1][0]:(W[0]||nm).slice(0,2))||'?').toUpperCase();
 const src=DESK?'escudo://t/'+t.id+'?n='+encodeURIComponent(nm):'https://media.api-sports.io/football/teams/'+t.id+'.png';
 return '<span class="crest'+(cls?' '+cls:'')+'" data-i="'+esc(ini)+'" aria-hidden="true"><img src="'+esc(src)+'" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>'}
const LGF=LS.get('rt_lgflag',{});
function lgFlag(f){return'';if(L.flag&&LGF[L.id]!==L.flag){LGF[L.id]=L.flag;try{LS.set('rt_lgflag',LGF)}catch(e){_ce(e)}}
 const u=LGF[L.id]||'https://media.api-sports.io/football/leagues/'+L.id+'.png';return '<img class="lgf'+(LGF[L.id]?'':' lgl')+'" src="'+esc(u)+'" alt="" aria-hidden="true" loading="lazy" decoding="async" onerror="this.remove()">'}
const nmHtml=(t,c)=>'<span class="nm">'+crest(t)+'<span class="nmt">'+esc(t.name)+'</span>'+motTag(c)+'</span>';
/* contexto da tabela só quando o time ainda disputa algo (título, vaga ou rebaixamento) */
const motTag=c=>c&&c.so===0&&c.lab&&c.tone&&c.tone!=='none'?'<small class="mot '+c.tone+'">'+esc(c.lab.replace(/^Na zona: /,'').toLowerCase())+'</small>':'';
/* 1.50.1: odds 1X2 antes do jogo (a última vista antes de começar). Sem odd: — */
function o1x2(fid){let o=null;try{const q=LS.get(OK(),{})[fid];o=q&&q.m}catch(e){_ce(e)}const B=typeof oddsMem!=='undefined'&&oddsMem?oddsMem.get(+fid):null;
 const g=k=>{const x=o&&o[k],v=+(x&&typeof x==='object'?x.o:x)||+(B&&B[k])||0;return v>1?v:null},h=g('home'),d=g('draw'),a=g('away');if(!h&&!d&&!a)return null;
 return{h,d,a,fav:h&&a?(h<a?'h':a<h?'a':null):null}}
const odC=(v,fav)=>'<i class="od'+(fav?' fv':'')+'"'+(v?' title="Odd de vitória antes do jogo'+(fav?' · favorito':'')+'"':'')+'>'+(v?oddBR(v):'—')+'</i>';
const odHd=()=>'<i class="od" title="Odd de vitória de cada time antes do jogo">Odd</i>';/* 1.50.2: empate só na visão em lista */
const cxHtml=(c,od)=>{const oc=odC(od&&od.v,od&&od.fav);if(!c)return'<span class="cx std">'+oc+'<i class="rk"></i><i class="ap"></i><span class="fm"></span></span>';
 const rk=c.rank?'<i class="rk '+(c.tone||'none')+'" title="'+esc((c.rank+'º na tabela')+(c.lab?' · '+c.lab:''))+'">'+c.rank+'º</i>':'<i class="rk"></i>';
 const ap=c.ap!=null?'<i class="ap" style="--h:'+Math.round(Math.max(0,Math.min(100,c.ap))*1.2)+'" title="Aproveitamento na liga: '+c.ap+'% dos pontos disputados">'+c.ap+'%</i>':'<i class="ap"></i>';
 const fm='<span class="fm" title="Últimos 5 jogos (mais recente à direita)">'+[...String(c.fm||'')].map(ch=>'<i class="'+(ch==='V'?'v':ch==='D'?'d':'e')+'">'+ch+'</i>').join('')+'</span>';
 return '<span class="cx std">'+oc+rk+ap+fm+'</span>'};
function altCtx(T){const L=T?.league,pl=L?.fixtures?.played?.total,W=L?.fixtures?.wins?.total,D=L?.fixtures?.draws?.total;if(!pl)return null;
 const ap=Math.round((3*(W||0)+(D||0))/(3*pl)*100);return{rank:null,ap,fm:fmBR(L.form),lab:'',tone:'none',so:null}}
const teamsHtml=s=>{const O=o1x2(s.f.fixture.id);return'<div class="tms'+(s.ctx?.h?.rank||s.ctx?.a?.rank?'':' nork')+'"><div class="tm">'+nmHtml(s.f.teams.home)+cxHtml(s.ctx?.h,{v:O&&O.h,fav:O&&O.fav==='h'})+'</div><div class="tm">'+nmHtml(s.f.teams.away)+cxHtml(s.ctx?.a,{v:O&&O.a,fav:O&&O.fav==='a'})+'</div></div>'};
/* 1.75: cor fixa por estratégia (sem pares parecidos) e mais escura no tema claro, para ler no fundo branco */
const SCOL={e_o05ht3:'#9d4dff',e_o05ht2:'#f472b6',e_o05ht:'#a3e635',e_lay012:'#fb923c',e_lay01:'#e879f9',lay032:'#fca5a5',lay03t:'#4ade80',lay03:'#94a3b8',e_casa:'#7cc4ff',e_o15:'#ffc857',e_lay10:'#5eead4',e_o05ft:'#b8a4ff',btts_sim:'#d4a373',u25:'#5b8def',bttsn:'#e5e7eb'};
const SCOL_L={e_o05ht3:'#6a0090',e_o05ht2:'#db2777',e_o05ht:'#65a30d',e_lay012:'#ea580c',e_lay01:'#c026d3',lay032:'#9f1239',lay03t:'#15803d',lay03:'#64748b',e_casa:'#0284c7',e_o15:'#ca8a04',e_lay10:'#0d9488',e_o05ft:'#7c3aed',btts_sim:'#8b5e34',u25:'#1e40af',bttsn:'#111827'};
const scolDark=h=>{const n=parseInt(h.slice(1),16),f=x=>Math.round(x*.62).toString(16).padStart(2,'0');return'#'+f(n>>16&255)+f(n>>8&255)+f(n&255)};
const scol=st=>{if(!st)return'#9aa3a0';const L=document.documentElement.classList.contains('light');if(L&&SCOL_L[st.id])return SCOL_L[st.id];const c=SCOL[st.id]||COLORS[Math.max(0,strats.findIndex(x=>x.id===st.id))%COLORS.length];return L?scolDark(c):c};
/* ===== Hoje: um cartão por jogo ===== */
let viewDay=day(),compF=LS.get('rt_compf','all'),qF='',valF=LS.get('rt_valf',false),fimOpen=false;
const isToday=()=>viewDay===day();
const isCupF=f=>f._cup!=null?!!f._cup:isCupLabel(lgName(f));
function saidaTxt(st){const r=st.resultado||{};if(r.tipo!=='lay_placar'&&!hasExit(st))return'';if(r.trading)return'gol do mandante no 1º tempo: green · 0x0 no intervalo: sair com metade do green · gol da zebra no 1º tempo: sair na odd do 0x2';const p=(r.placar||[]).join('x'),o=[];
 if(Array.isArray(r.saidas)&&r.saidas.length){const G={};r.saidas.forEach(e=>{const k=e.tipo==='ht'?'no intervalo':'aos '+e.min+"'";(G[k]=G[k]||[]).push(e.placar.join('x')+' ('+(e.res>0?'+':'')+String(e.res).replace('.',',')+'%)')});
  return Object.entries(G).map(([k,a])=>k+': sair se '+a.join(' ou ')).join(' · ')}
 if(r.red_se_placar_no_minuto)o.push('sair se estiver '+p+' aos '+r.red_se_placar_no_minuto+"'");
 if(r.red_se_visitante_marcar_primeiro_ht)o.push('sair se o visitante marcar primeiro no 1º tempo');return o.join(' · ')}
const fzHtml=fz=>fz==null?'':'<span class="fz '+(fz>=70?'hi':fz>=40?'md':'lo')+'" title="Força: folga média do jogo em relação aos cortes da estratégia. 0 = passou raspando, 100 = muita sobra. Não é a chance de Green."><span>Força</span><b>'+fz+'</b><i><em style="width:'+fz+'%"></em></i></span>';
const NK=()=>'rt_notes'+sfx();let noteK=null;
const noteOf=k=>(LS.get(NK(),{})[k]||{}).t||'';
function noteHtml(s){const t=noteOf(s.k);
 if(noteK===s.k)return '<div class="ntf"><textarea id="ntT" rows="2" placeholder="Ex.: entrei mais tarde, odd não chegou, saí antes…">'+esc(t)+'</textarea><div class="row-btn"><button type="button" class="sm pri" data-nts="'+esc(s.k)+'">Salvar</button><button type="button" class="sm ghost" data-ntc="1">Cancelar</button>'+(t?'<button type="button" class="sm ghost" data-ntd="'+esc(s.k)+'">Apagar</button>':'')+'</div></div>';
 return t?'<div class="nts"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg><span>'+esc(t)+'</span></div>':''}
function sofaUrl(f){return 'https://duckduckgo.com/?q='+encodeURIComponent('\\ site:sofascore.com '+f.teams.home.name+' '+f.teams.away.name)}
function sinalTxt(k){const s=sigs.find(x=>x.k===k)||pastItems(viewDay).find(x=>x.k===k);if(!s)return'';const f=s.f,fj=fairOf(s),m=mktOf(s),lay=isLay(s.st),out=saidaTxt(s.st);
 return f.teams.home.name+' x '+f.teams.away.name+' — '+(f.fixture.timestamp?hm(f.fixture.timestamp)+' · ':'')+lgName(f)+'\n'+s.st.nome+' ('+(s.st.mercado||s.st.nome)+')'+
  (fj?'\n'+(lay?'Layar abaixo de ':'Entrar acima de ')+oddBR(fj):'')+(m?'\nMercado '+oddBR(m.o)+' ('+m.bk+')'+(fj?((lay?null:m.o>=fj)?' — tem valor':' — sem valor'):''):'')+(out?'\nSaída: '+out:'')+(s.fz!=null?'\nForça '+s.fz:'')}
async function copyTxt(t){try{await navigator.clipboard.writeText(t);return true}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.remove();return ok}}
function menuHtml(s){if(s.prev)return'';return '<details class="more"><summary title="Mais ações" aria-label="Mais ações">⋯</summary><div class="menu">'+
  '<button type="button" data-why="'+esc(s.k)+'">Ver por que entrou</button><button type="button" data-g="'+esc(s.k)+'">Marcar como Green</button><button type="button" data-r="'+esc(s.k)+'">Marcar como Red</button>'+
  '<button type="button" data-copy="'+esc(s.k)+'">Copiar sinal</button><button type="button" data-note="'+esc(s.k)+'">'+(noteOf(s.k)?'Editar anotação':'Anotação')+'</button>'+
  '<button type="button" data-bet="'+esc(s.k)+'">Anotar entrada na banca</button>'+(isLay(s.st)?'<button type="button" data-tr="'+esc(s.k)+'">Anotar odds do trade</button>':'')+(s.past?'':'<button type="button" data-h="'+esc(s.k)+'">Ocultar este sinal</button>')+'</div></details>'}
/* odd numa linha só: justa · exchange (colorida pelo valor) · selo de valor · movimento · força */
const fzMini=fz=>fz==null?'':'<span class="ol-f '+(fz>=70?'hi':fz>=40?'md':'lo')+'" title="Força '+fz+': folga média do jogo em relação aos cortes da estratégia (0 = passou raspando, 100 = muita sobra). Não é a chance de Green."><b>'+fz+'</b></span>';
function edgeHtml(s){const E=s.edge;if(!E||E.e==null)return'';return'<div class="kv edge"><span>Vantagem estimada</span><b class="'+(E.e>=SEL_CLARA?'pos':E.e>0?'':'neg')+'">'+(E.e>0?'+':'')+String(E.e).replace('.',',')+' pts</b><small>'+esc(E.src)+': '+String(E.p).replace('.',',')+'% de Green contra '+String(E.nec).replace('.',',')+'% necessários'+(E.odd?' (odd do jogo)':' (odd média)')+'</small></div>'}
function whyHtml(s,h){const v=s.v||{},e=h[s.k];
 const kv=(s.st.condicoes||[]).filter(x=>v[x.m]!=null&&!/jogos/.test(x.m)).map(x=>{const tight=typeof x.v==='number'&&/^[<>]/.test(x.op)&&Math.abs(v[x.m]-x.v)/Math.max(Math.abs(x.v),1)<.06;
  return '<div class="kv'+(tight?' tight':'')+'"><span>'+esc(LBL[x.m]||x.m)+'</span><b>'+esc(fmt(v[x.m],x.m))+'</b><small>'+esc(cutTxt(x))+(x.opcional?' · opc.':'')+'</small></div>'}).join('');
 const tags=[];
 if(v._cup&&(s.st.condicoes||[]).some(c=>MINJ.has(c.m)))tags.push(['Copa: mín. '+v._minC+' jogo'+(v._minC>1?'s':''),'']);
 if(!s.past&&skipLazy()&&(s.st.condicoes||[]).some(c=>LAZY.has(c.m))&&v.h_marcou_primeiro_casa_pct==null)tags.push(['Sem filtro “marcou 1º”','wa']);
 {const tgAt=LS.get('rt_tgat_'+s.f.fixture.id,0);if(tgAt&&LS.get('rt_tgav_'+viewDay,[]).includes(s.k))tags.push(['Telegram enviado '+new Date(tgAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),'ok'])}
 if(e?.r)tags.push([(e.r==='g'?'Green':'Red')+': '+(e.auto?e.motivo||'conferido':'marcado manualmente'),e.r==='g'?'ok':'bad']);
 const eh=edgeHtml(s);return '<div class="why-s"><div class="why-h"><span class="mk" style="--sc:'+scol(s.st)+'">'+esc(s.st.nome)+'</span>'+(kv||eh?'':'<span class="dim">Sem detalhes dos filtros para este sinal.</span>')+'</div>'+(kv||eh?'<div class="kvs">'+eh+kv+'</div>':'')+(tags.length?'<div class="tags">'+tags.map(t=>'<span class="tag '+t[1]+'">'+esc(t[0])+'</span>').join('')+'</div>':'')+'</div>'}
/* minuto dos gols, com o placar depois de cada gol */
const glTxt=(gl,hn,an)=>{let h=0,a=0;return gl.map(([m,sd])=>{sd==='h'?h++:a++;return'<span class="gl-'+sd+'" title="'+esc((sd==='h'?hn:an)||'')+'">'+m+"' <b>"+h+'–'+a+'</b></span>'}).join('')};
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
const sofaIco=f=>'<a class="sfi" href="'+esc(sofaUrl(f))+'" target="_blank" rel="noopener" title="Abrir no Sofascore" aria-label="Abrir no Sofascore"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>';
const lgHtml=(f,val,gr)=>'<div class="lgline">'+(gr&&gr.rank?'<span class="rkb" title="Nota '+gr.nota+' — força do sinal × confiança da estratégia no seu histórico">#'+gr.rank+'</span>':'')+lgFlag(f)+(isCupF(f)?'<span class="cupb">Copa</span>':'')+esc(lgName(f))+sofaIco(f)+(typeof tkBtn==='function'?tkBtn(f):'')+(val?'<span class="valb">Tem valor</span>':'')+'</div>';
/* nos lays a odd disponível é a da casa de apostas (paga menos que a Exchange no placar exato): não marca "valor" */
function valOf(s){const m=mktOf(s),fj=fairOf(s);if(!m||fj==null||isLay(s.st))return null;return m.o>=fj}
function gResult(gr,h){const rs=gr.ss.map(s=>h[s.k]?.r);if(rs.some(r=>!r))return'';return rs.every(r=>r==='g')?'g':rs.every(r=>r==='r')?'r':''}
/* card: um desenho só (o caminho antigo da lista não era mais alcançado: a lista usa item3) */
function card(gr,h,stm){const r=gResult(gr,h),O=o1x2(gr.id),one=t=>'<div class="tm">'+nmHtml(t.t,t.c)+cxHtml(t.c,O&&{v:t.t.id===gr.f.teams.home.id?O.h:O.a,fav:O.fav===(t.t.id===gr.f.teams.home.id?'h':'a')})+'</div>';return card3(gr,h,stm,one,r)}
/* escalação, calendário, desfalques e artilheiros: escondidos atrás de um botão, com um sinal quando há algo a olhar */
const xdOpen=new Set(),whyOpen=new Set();
/* ===== 1.40 · estratégia + odds (justa, entrar, mercado, inicial), jogo quente e gol em 10' ===== */
function iniOf(s){if(s.past)return null;const k=mktKey(s.st),o=LS.get(OK(),{})[s.f.fixture.id],m=o&&(o.m0||o.m);return k&&m&&m[k]?+m[k].o:null}
function oddsOf(s,h){const S=msState(s,h),now=S.m?S.m.o:null,ini=iniOf(s),dir=now&&ini?(now>ini*1.005?'up':now<ini*.995?'dn':''):'',lim=S.mn||(S.lay?layOdd(s.st):null);const O=Object.assign(S,{now,ini,dir,lim,inLim:lim&&now?(S.lay?now<=lim:now>=lim):null});
 /* 1.74: lay com odd ao vivo da casa bem abaixo da justa: não vale como dentro da entrada */if(S.lay&&S.m&&S.m.live&&now>1&&!s.past&&typeof covOf==='function'){const cv=covOf(s.st,s.f.fixture.id,now,s.v);if(cv)O.cov=cv}return O}
const ARW={up:'<i class="ar up" title="O mercado subiu desde a primeira odd vista">↑</i>',dn:'<i class="ar dn" title="O mercado caiu desde a primeira odd vista">↓</i>'};
function oddsRow(s,h,big,mo){const O=oddsOf(s,h),lim=O.lim,c=(l,v,cls)=>'<div class="oc '+cls+'"><small>'+l+'</small><b>'+v+'</b></div>';
 const jl=!s.past&&O.m&&O.m.live&&fairLive(s)!=null;
 return '<div class="odr'+(big?' big':'')+'">'+c(jl?'Justa ao vivo':'Justa',O.ref!=null?oddBR(O.ref):'—','fj')+'<div class="oc en"><small>Entrada</small><b>'+(lim?(O.lay?'≤ ':'≥ ')+oddBR(lim):'—')+'</b>'+entSub(s,h,O)+'</div>'+(agoraOn(s,h)?agoraCell(s,O):'')+(typeof tkCell==='function'?tkCell(s,O):'')+c('Inicial',O.ini?oddBR(O.ini)+(ARW[O.dir]||''):'—','ini')+(mo?moCell(s,h,O):'')+'</div>'}
/* 1.71: odd de agora (antes do jogo) ou ao vivo, em destaque, e "chegou a" quando a odd já tocou a entrada */
function agoraOn(s,h){const e=h[s.k];return!s.past&&!(e&&e.r)}
function agoraCell(s,O){const lv=!!(O.m&&O.m.live),L=LV[s.f.fixture.id],mi=L&&L.el!=null?(L.st==='HT'?'intervalo':(+L.el||0)+"'"):'',ko=+s.f.fixture.timestamp||0,jog=ko&&Date.now()/1000>=ko;
 /* jogo já começou e ainda sem odd ao vivo: não mostra a odd de antes do jogo como se fosse a de agora */
 if(jog&&!lv)return '<div class="oc ag" title="Sem odd ao vivo deste mercado na última atualização"><small>Ao vivo'+(mi?' · '+mi:'')+'</small><b>—</b></div>';
 return '<div class="oc ag'+(O.inLim?' in':O.inLim===false?' out':'')+'"'+(O.cov?' title="Odd ao vivo de casa de apostas, '+Math.round(O.cov.pct*100)+'% abaixo da justa ao vivo ('+oddBR(O.cov.f)+'): o app não conta como chegou"':'')+'><small>'+(lv?'Ao vivo'+(mi?' · '+mi:''):'Agora')+'</small><b>'+(O.now>1?oddBR(O.now):'—')+'</b></div>'}
/* 1.72: embaixo da Entrada: "✓ chegou · 25'" quando a odd tocou a entrada; senão, a melhor odd vista (máx. no back, mín. no lay) */
function entSub(s,h,O){try{const e=h[s.k]||LS.get(PK(),{})[s.k];if(!e)return'';const mm=m=>m?' · '+m+"'":' · antes do jogo';
 if(e.hit&&!e.hit.sem&&e.hit.o>1)return '<i class="ensub ok" title="Chegou na odd de entrada'+(e.hit.m?' aos '+e.hit.m+"'":' antes do jogo')+'">'+IC('<path d="M5 12.5l4.5 4.5L19 7.5"/>','i-ok')+'<span class="ens-w">chegou · </span>'+(e.hit.m?e.hit.m+"'":'antes do jogo')+'</i>';
 if(e.best&&e.best.o>1){const fim=!!e.r;return '<i class="ensub bst" title="Melhor odd vista pelo app (leitura a cada ~2 min, odds das casas)">'+(O.lay?'mín. ':'máx. ')+(fim?'':'até agora ')+oddBR(e.best.o)+mm(e.best.m)+'</i>'}return''}catch(x){_ce(x);return''}}
function hitLine(s,h){try{const e=h[s.k]||LS.get(PK(),{})[s.k];if(!e||!e.hit||e.hit.sem||!(e.hit.o>1))return'';const m=e.hit.m;
 return '<div class="hitl">'+IC('<path d="M5 12.5l4.5 4.5L19 7.5"/>','i-ok')+'Chegou a '+oddBR(e.hit.o)+(m?" aos "+m+"'":' antes do jogo')+'<span> · já conta no resultado</span></div>'}catch(e){_ce(e);return''}}
/* 1.71: na lista, uma bolinha por estratégia (sinais e depois secundárias, na ordem das linhas) no lugar da bolinha única do jogo */
function resDots(gr,h){try{let A=[];try{A=altOf(gr)}catch(x){_ce(x)}const L=gr.ss.concat(A).map(s=>{const e=h[s.k];if(!e||!e.r)return'';const nm=s.st.nome||'';
  if(e.nh)return '<i class="rdot m" title="'+esc(nm)+' · não conta ('+(e.os?'a odd não chegou à entrada':'sem odd para conferir')+')"></i>';
  if(e.r==='v')return '<i class="rdot m" title="'+esc(nm)+' · anulado"></i>';const q=sigPL(s.k,e,bets());
  return '<i class="rdot '+e.r+'" title="'+esc(nm)+' · '+(e.r==='g'?'Green':'Red')+(q?' · '+plTxt(q.pl)+' da banca':'')+'"></i>'}).filter(Boolean);
 return L.length?'<span class="rdots">'+L.join('')+'</span>':''}catch(e){_ce(e);return resDot(gr,h)}}
function hitMini(s,h){try{const e=h[s.k]||LS.get(PK(),{})[s.k];if(!e||!e.hit||e.hit.sem||!(e.hit.o>1))return'';const m=e.hit.m;return '<small class="hitm">'+IC('<path d="M5 12.5l4.5 4.5L19 7.5"/>','i-ok')+'Chegou a '+oddBR(e.hit.o)+(m?" aos "+m+"'":' antes do jogo')+'</small>'}catch(e){_ce(e);return''}}
/* estado neutro da entrada: a odd de agora (mercado ou ao vivo) está dentro ou fora da Entrada */
function entSt(s,h){try{const e=h[s.k];if(s.past||e&&e.r)return'';const O=oddsOf(s,h);if(O.inLim==null||O.inLim&&O.cov)return'';/* 1.76: odd da casa muito abaixo da justa (lay): fica verde, mas sem o status "Dentro da entrada" */{const ko=+s.f.fixture.timestamp||0;if(ko&&Date.now()/1000>=ko&&!(O.m&&O.m.live))return '<span class="ens na" title="O jogo começou e o mercado ainda não teve odd ao vivo na última atualização">Sem odd ao vivo</span>'}const t=(O.m&&O.m.live?'odd ao vivo ':'odd agora ')+oddBR(O.now);
 return '<span class="ens '+(O.inLim?'ok':'no')+'" title="'+esc(t)+' · Entrada '+(O.lay?'≤ ':'≥ ')+oddBR(O.lim)+'">'+(O.inLim?'Dentro da entrada':'Fora da entrada')+'</span>'}catch(e){return''}}
/* bolinha do resultado do jogo (lista e linhas da mesa); o % aparece ao passar o mouse */
function resDot(g,h){const{pl,any,nx,R}=gamePL(g,h);if(!R.length)return'';
 /* um resultado só: a cor dele; misto (Green e Red no mesmo jogo): a cor do saldo, ou cinza se não há odd real para somar */
 const mix=R.includes('g')&&R.includes('r'),r=!mix?R[0]:any?(pl>=0?'g':'r'):'m',gg=R.filter(x=>x==='g').length,rr=R.length-gg;
 return '<i class="rdot '+r+'" title="'+(mix?gg+' Green · '+rr+' Red':R[0]==='g'?'Green':'Red')+(any?' · '+plTxt(pl)+' da banca':'')+(nx?' · '+nx+' sem odd real':'')+'"></i>'}
function resChip(s,h){const e=h[s.k];if(!e||!e.r)return'';if(e.nh&&typeof nhChip==='function')return nhChip(e);const q=e.r!=='v'?sigPL(s.k,e,bets()):null;return '<span class="rsc '+e.r+'">'+(e.r==='g'?'Green':e.r==='r'?'Red':'Anulado')+(q?' · '+plTxt(q.pl):'')+'</span>'}
/* 1.75: o nome fica num span próprio, para as reticências funcionarem quando não cabe */
const stName=(s,big)=>'<span class="stn'+(big?' big':'')+'" style="--sc:'+scol(s.st)+'" title="'+esc(s.st.nome)+'"><i></i><span class="stt">'+esc(s.st.nome)+'</span></span>'+dicaI(s.st);
/* 1.84: "i" ao lado do nome com a tabela de odds da estratégia (passar o mouse, clicar ou Enter) */
function dicaI(st){return st&&st.dica&&Array.isArray(st.dica.c)?'<span class="dic" role="button" tabindex="0" data-dica="'+esc(st.id)+'" aria-label="Odds mínimas para entrar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.01"/></svg></span>':''}
var dicEl=null,dicFix=false,dicId=null;
function dicaHide(){if(dicEl)dicEl.hidden=true;dicFix=false;dicId=null}
function dicaShow(el){const st=strats.find(x=>x.id===el.dataset.dica);if(!st||!st.dica)return;if(!dicEl){dicEl=document.createElement('div');dicEl.className='dicp';dicEl.setAttribute('role','tooltip');document.body.appendChild(dicEl)}
 dicEl.innerHTML='<p>'+esc(st.dica.t||'')+'</p><table><thead><tr>'+st.dica.c.map(x=>'<th>'+esc(x[0])+'</th>').join('')+'</tr></thead><tbody><tr>'+st.dica.c.map(x=>'<td>'+oddBR(x[1])+'</td>').join('')+'</tr></tbody></table>';
 dicEl.hidden=false;dicId=st.id;const r=el.getBoundingClientRect(),w=dicEl.offsetWidth,h=dicEl.offsetHeight;
 dicEl.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';dicEl.style.top=(r.bottom+8+h>innerHeight?Math.max(8,r.top-h-8):r.bottom+8)+'px'}
{const at=e=>e.target&&e.target.closest&&e.target.closest('[data-dica]');
 document.addEventListener('mouseover',e=>{if(dicFix)return;const t=at(e);if(t)dicaShow(t);else if(dicId)dicaHide()});
 document.addEventListener('click',e=>{const t=at(e);if(!t){if(dicId)dicaHide();return}e.preventDefault();e.stopPropagation();if(dicFix&&dicId===t.dataset.dica)dicaHide();else{dicaShow(t);dicFix=true}},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dicId){dicaHide();return}const t=at(e);if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();if(dicFix)dicaHide();else{dicaShow(t);dicFix=true}}},true);
 document.addEventListener('scroll',()=>{if(dicId)dicaHide()},true)}
function altSig(s,h,big){const op=typeof altOpen==='function'&&altOpen(s),ek=esc(s.k);
 return '<div class="sgb alt'+(big?' big':'')+(op?' op':'')+'" data-k="'+ek+'"><button type="button" class="alt-t" data-altt="'+ek+'" aria-expanded="'+op+'" title="'+(op?'Recolher':'Ver odds e anotar entrada')+'">'+stName(s,big)+(op?resChip(s,h)+entSt(s,h):resChip(s,h)+(typeof altBet==='function'?altBet(s):''))+'<svg class="alt-ch" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'+
  (op?oddsRow(s,h,big,true)+layLvBox(s,h)+(isLay(s.st)?trHtml(s):'')+noteHtml(s):'')+'</div>'}
function sigBlock(s,h,big){if(s.alt)return altSig(s,h,big);return '<div class="sgb'+(big?' big':'')+'" data-k="'+esc(s.k)+'"><div class="sgb-h">'+stName(s,big)+resChip(s,h)+entSt(s,h)+'<span class="sgb-m">'+menuHtml(s)+'</span></div>'+oddsRow(s,h,big,true)+layLvBox(s,h)+(isLay(s.st)?trHtml(s):'')+noteHtml(s)+'</div>'}
/* 1.62: "também passou": estratégias que passaram no jogo mas perderam a entrada para outra. Ficam guardadas como alternativa (fora da conta do dia) */
let ALTM=null;
function altOf(gr,d0){const VD=d0||viewDay;if(!ALTM||ALTM.d!==VD){/* 1.68.1: secundária fora da conta (v1 desconsiderada pela v2, sombra ou jogo fora do limite) não aparece nem soma */
  const m={},add=(k,e)=>{if(!e||!noCardSecundaria(e)||e.d!==VD||!stAlive(e.s))return;const st=strats.find(x=>x.id===e.s);if(!st)return;const fid=String(e.fid??String(k).split(':')[0]);(m[fid]=m[fid]||{})[k]={k,e,st}};
  Object.entries(LS.get(PK(),{})).forEach(([k,e])=>add(k,e));Object.entries(hist()).forEach(([k,e])=>add(k,e));ALTM={d:VD,m}}
 const q=ALTM.m[String(gr.id)];if(!q)return[];const now=new Set(gr.ss.map(x=>x.k));
 return Object.values(q).filter(x=>!now.has(x.k)).map(({k,e,st})=>({k,alt:true,st,v:e.v||{},f:gr.f,ctx:gr.ctx,fz:e.fz,past:VD<day(),por:e.por}))}
const ALT_IC='<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>';
/* 1.71: a seção inteira de oportunidades secundárias fica recolhida; um clique no título abre (fica aberta se você anotou entrada numa delas) */
function secOpen(gr,a){try{const M=moSt(),o=(M.sec||(M.sec={}))[String(gr.id)];if(o!=null)return!!o;if(M.secAll)return true;const B=bets();return a.some(s=>B.some(b=>b.k===s.k))}catch(e){return false}}
function altSum(a,h){const r=a.map(s=>h[s.k]&&contaNoDia(h[s.k])?h[s.k].r:null),g=r.filter(x=>x==='g').length,d=r.filter(x=>x==='r').length;return g||d?' · '+(g?g+' green':'')+(g&&d?' · ':'')+(d?d+' red':''):''}
function altHead(gr,a,h,op){return '<button type="button" class="alt-h alt-hb" data-secg="'+esc(String(gr.id))+'" aria-expanded="'+op+'"><b>'+ALT_IC+'Oportunidades secundárias</b><span class="alt-n2">'+a.length+altSum(a,h)+'</span><svg class="alt-ch" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'}
function altBlock(gr,h,big){try{const a=altOf(gr);if(!a.length)return'';const op=secOpen(gr,a);return '<div class="alt3'+(op?' op':'')+'">'+altHead(gr,a,h,op)+(op?a.map(s=>sigBlock(s,h,big)).join(''):'')+'</div>'}catch(e){_ce(e);return''}}
function altRows(gr,h){try{const a=altOf(gr);if(!a.length)return'';const op=secOpen(gr,a);return '<button type="button" class="l3-alt-h alt-hb" data-secg="'+esc(String(gr.id))+'" aria-expanded="'+op+'">'+ALT_IC+'Oportunidades secundárias<span class="alt-n2">'+a.length+altSum(a,h)+'</span><svg class="alt-ch" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'+(op?a.map(s=>'<div class="l3-r l3-alt"><div class="l3-n">'+stName(s)+'</div>'+oddsRow(s,h)+'</div>').join(''):'')}catch(e){_ce(e);return''}}
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-secg]');if(!t)return;e.preventDefault();e.stopPropagation();const M=moSt(),S=M.sec||(M.sec={}),k=t.dataset.secg;S[k]=t.getAttribute('aria-expanded')==='true'?0:1;render()},true);
function hotTag(g){try{return hotOf(g)?'<span class="hot-tag">'+ICO.bolt+'Hot</span>':''}catch(e){return''}}
/* padrão do ao vivo: placar em destaque + selo amarelo do minuto */
const liveTxt=x=>x.s==='HT'?'Intervalo':x.s==='1H'?x.e+"' · 1º tempo":x.s==='2H'?x.e+"' · 2º tempo":x.s==='ET'?(x.e||'')+"' · prorrogação":x.s==='BT'?'Intervalo da prorrogação':x.s==='P'?'Pênaltis':x.s==='SUSP'?'Suspenso'+(x.e?' aos '+x.e+"'":''):x.s==='INT'?'Interrompido'+(x.e?' aos '+x.e+"'":''):(x.e||'')+"'";
const minShort=x=>x.s==='HT'?'Int.':x.s==='BT'?'Int.':x.s==='P'?'Pên.':x.s==='SUSP'?'Susp.':x.s==='INT'?'Interr.':(x.e||0)+"'";
const minChip=(x,short)=>'<span class="mnc">'+esc(short?minShort(x):liveTxt(x))+'</span>';
/* linha do tempo minimalista: 0' a 90', intervalo, minuto atual e os gols */
function tl2(g,stm){const fid=g.id,x=stm[fid];if(!x||!(LIVE.includes(x.s)||FIN.includes(x.s)))return'';let gl=x.gl;if(gl&&x.h!=null&&gl.length!==x.h+x.a)gl=null;
 const fin=FIN.includes(x.s),el=x.s==='HT'?45:Math.min(+(x.e||(LV[fid]&&LV[fid].el))||0,90),w=fin?100:Math.max(1,el/90*100);
 return '<div class="tl2'+(fin?' fin':'')+'"><div class="tl2-b"><i style="width:'+w.toFixed(1)+'%"></i><u style="left:50%" title="Intervalo"></u>'+(gl||[]).map(([m,sd])=>'<b class="'+sd+'" style="left:'+Math.min(100,m/90*100).toFixed(1)+'%" title="Gol '+esc(sd==='h'?g.f.teams.home.name:g.f.teams.away.name)+' aos '+m+'\'"></b>').join('')+'</div><span class="tl2-m">'+(fin?'Fim':x.s==='HT'?'Int.':el+"'")+'</span>'+(()=>{const L=LV[fid];if(fin||!L||!L.t)return'';const m=Math.floor((Date.now()-L.t)/60000);return m>=2?'<span class="tl2-a" title="Estatísticas ao vivo atualizadas há '+m+' min">dados de '+m+' min</span>':''})()+hotTag(g)+'</div>'}
/* faixa de informações: chance de gol em 10', gols com minuto e expulsões */
const G10IC='<svg class="ic-g10" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.8l2.4 1.6M9.5 3h5M12 3v2.5"/></svg>';
/* gols na ordem, com o placar depois de cada um: 21' 0-1 · 38' 1-1 */
function glScore(gl){let h=0,a=0;return gl.slice().sort((x,y)=>x[0]-y[0]).map(([m,sd])=>{sd==='h'?h++:a++;return m+"' "+h+'-'+a}).join(' · ')}
/* observação curta de escalação/calendário, quando há algo a olhar */
function xdNote(g){try{const f=g.f,K=keyOut(f),c=calHtml(f),i=injHtml(f),l=luHtml(f),t=[];
 if(K.length)t.push(K.some(k=>!k.duv)?'Artilheiro fora':'Artilheiro em dúvida');
 if(/rotw|rot wa/.test(l))t.push('Time mexido');
 if(i&&!/inj none/.test(i))t.push('Desfalques');
 if(/class="wa"/.test(c))t.push('Pouco descanso');
 return t.length?'<button type="button" class="is-n" data-xdgo="'+g.id+'" title="Ver escalação e calendário">'+ICO.warn+t.slice(0,2).join(' · ')+'</button>':''}catch(e){return''}}
function infoStrip(g,stm){const x=stm[g.id],lv=LV[g.id],p=g10Of(g),nm=sd=>esc(sd==='h'?g.f.teams.home.name:g.f.teams.away.name);let gl=x&&x.gl;if(gl&&x.h!=null&&gl.length!==x.h+x.a)gl=null;
 const G=gl&&gl.length?'<span class="is-g"><em>Gols</em>'+esc(glScore(gl))+'</span>':'';
 const live=lv&&LIVE.includes(lv.st),R=live&&lv.rm&&lv.rm.length?'<span class="is-r"><em>Expulsão</em>'+lv.rm.map(([m,sd])=>m+"' "+nm(sd)).join(' · ')+'</span>':live&&lv.red&&(lv.red.h||lv.red.a)?'<span class="is-r"><em>Expulsão</em>'+(lv.red.h?'mandante':'visitante')+'</span>':'';
 const N=xdNote(g),P=p!=null?'<span class="is-p" title="Estimativa do modelo ao vivo: ritmo do jogo, ajustado pelos últimos 10 minutos.">'+G10IC+'<b>'+Math.round(p*100)+'%</b><span>chance de gol nos próximos 10\'</span></span>':'';
 const HO=(()=>{try{const out=[];[...(g.ss||[]),...(typeof altOf==='function'?altOf(g)||[]:[])].forEach(s=>{if(!s||!s.st||!isLay(s.st)||s.past)return;const q=hist()[s.k];if(q&&q.r)return;const P=holdOf(s);if(!P)return;const t=Math.round(P.p*100)+'% de seguir '+P.pl+' até '+P.ate;if(!out.includes(t))out.push(t)});return out.map(t=>'<span class="is-h" title="Chance de o placar não mudar até a saída da estratégia">'+esc(t).replace(/^(\d+%)/,'<b>$1</b>')+'</span>').join('')}catch(e){_ce(e);return''}})();
 if(!P&&!G&&!R&&!N&&!HO)return'';return '<div class="istrip"><span class="is-l">'+P+HO+N+'</span>'+(G||R?'<span class="is-x">'+G+R+'</span>':'')+'</div>'}
function g10Of(g){const lv=LV[g.id];/* só com a bola rolando: no intervalo, suspensão ou pênaltis não há "próximos 10 minutos" de jogo */if(!lv||!['1H','2H','ET','LIVE'].includes(lv.st))return null;const O=openSigs(g),s0=O[0]||g.ss[0];try{return p10Of(s0&&s0.v,lv,lvWin(g.id,10))}catch(e){return null}}
/* card */
function card3(gr,h,stm,one,r){const O=o1x2(gr.id);
 return '<article class="card c3'+(r?' r-'+r:'')+(gr.soon?' soon':'')+hotCls(gr)+'" data-fid="'+gr.id+'">'+
  '<div class="c2-hd"><div class="c2-l"><div class="c2-top">'+lgHtml(gr.f,false,null)+favBtn(gr.id)+'</div>'+'<div class="tms'+(gr.ctx?.h?.rank||gr.ctx?.a?.rank?'':' nork')+(O&&(O.h||O.a)?'':' nood')+'">'+'<div class="tm tmh"><span></span><span class="cx std cxh">'+odHd(o1x2(gr.id))+'<i class="rk">Pos.</i><i class="ap">Aprov.</i><span class="fm">Forma (5J)</span></span></div>'+one({t:gr.f.teams.home,c:gr.ctx?.h})+one({t:gr.f.teams.away,c:gr.ctx?.a})+'</div></div>'+scoreBox(gr,stm)+'</div>'+
  /* 1.65: linha do tempo, chance de gol e gols logo abaixo do placar */lvTop(gr,stm)+
  '<div class="sgs3">'+gr.ss.map(s=>sigBlock(s,h)).join('')+altBlock(gr,h)+'</div>'+'</article>'}
function lvTop(g,stm){const t=tl2(g,stm)+presStrip(g)+infoStrip(g,stm);return t?'<div class="lv-top">'+t+'</div>':''}
/* linha da lista */
function scoreCol(g,stm){const x=stm[g.id],f=g.f,ko=f.fixture.timestamp,now=Date.now()/1000;
 if(x&&LIVE.includes(x.s)&&now-x.t/1000<3600)return '<div class="scc live"><b>'+esc(x.h)+'–'+esc(x.a)+'</b>'+minChip(x,true)+hotTag(g)+'</div>';
 if(x&&FIN.includes(x.s))return '<div class="scc fim"><b>'+esc(x.h)+'–'+esc(x.a)+'</b><small>Encerrado</small></div>';
 if(g.past||g.st==='fim'){const H=hist(),e=g.ss.map(q=>H[q.k]).find(e=>e&&e.placar);return '<div class="scc fim"><b>'+(e?esc(String(e.placar).replace(/x/i,'–')):esc(hm(ko)))+'</b><small>Encerrado</small></div>'}
 return '<div class="scc"><b>'+esc(hm(ko))+'</b><small>'+(ko<=now?'em jogo':esc(until(ko-now)))+'</small></div>'}
function item3(gr,h,stm){const f=gr.f,p=g10Of(gr);
 return '<div class="li3'+(gr.soon?' soon':'')+hotCls(gr)+'" data-fid="'+gr.id+'">'+scoreCol(gr,stm)+
  '<div class="l3-g"><b title="'+esc(f.teams.home.name+' × '+f.teams.away.name)+'">'+esc(f.teams.home.name)+' × '+esc(f.teams.away.name)+'</b><small>'+(isCupF(f)?'Copa · ':'')+esc(lgName(f))+'</small>'+(()=>{const O=o1x2(f.fixture.id)||{};if(!(O.h>1||O.d>1||O.a>1))return'';/* 1.75: sem odds 1X2, sem a linha de traços */const b=(v,k)=>v?(O.fav===k?'<b>'+oddBR(v)+'</b>':oddBR(v)):'—';return'<span class="l3-o" title="Odds 1X2 antes do jogo (mandante · empate · visitante)">'+b(O.h,'h')+' · '+b(O.d,'x')+' · '+b(O.a,'a')+'</span>'})()+(p!=null?'<span class="l3-p">Gol em 10\' <b>'+Math.round(p*100)+'%</b></span>':'')+presStrip(gr,true)+'</div>'+
  '<div class="l3-s">'+gr.ss.map(s=>'<div class="l3-r"><div class="l3-n">'+stName(s)+'</div>'+oddsRow(s,h)+'</div>').join('')+altRows(gr,h)+'</div><span class="l3-e">'+resDots(gr,h)+favBtn(gr.id)+'</span></div>'}
/* mesa: os dois times lado a lado (posição, aproveitamento, forma) */
function xdParts(gr){const f=gr.f,k=keyHtml(f),c=calHtml(f),i=injHtml(f),l=luHtml(f),body=l+c+i+k;if(!body)return null;
 const warn=/class="(wa|rot wa)"|rotw/.test(c+l)||!!k||(i&&!/inj none/.test(i)),lu=!!l;
 return{body,lab:lu?'Escalação e calendário':'Calendário e desfalques',dot:warn?'<i class="xdot w" title="Tem algo a olhar: pouco descanso, desfalque, artilheiro fora ou time mexido"></i>':lu?'<i class="xdot ok" title="Escalações confirmadas"></i>':''}}
/* sinais de um dia já passado: montados a partir do histórico e dos pendentes */
function pastItems(d){const h=hist(),pend=LS.get(PK(),{}),m={};
 [...Object.entries(pend),...Object.entries(h)].forEach(([k,e])=>{if(!e||e.d!==d||!noCardPrincipal(e))return;const f0=e.fid??+String(k).split(':')[0],fid=Number.isFinite(f0)?f0:k,nm=String(e.j||'').split(' x ');
  const st=strats.find(x=>x.id===e.s)||{id:e.s,nome:e.n||e.s,mercado:e.mk||e.n||e.s,condicoes:[],resultado:e.rule};
  const s={k,past:true,st,v:e.v||{},f:{fixture:{id:fid,timestamp:e.ts||0},teams:{home:{name:e.hn||nm[0]||'?'},away:{name:e.an||nm[1]||'?'}},league:{label:e.lg||'Sem liga'},_cup:isCupLabel(e.lg)?1:0},ctx:e.cx||null};
  s.fz=e.fz??(st.condicoes.length?forca(s):null);m[k]=s});
 return Object.values(m)}
/* minutos dos gols de dias anteriores: busca uma vez os jogos que foram conferidos sem eles (1 consulta a cada 20 jogos) */
let glBfBusy=false;
async function glBackfill(d){if(glBfBusy||demo()||d>=day())return;const tk='rt_glbf_'+d+sfx();if(LS.get(tk,false))return;
 const h=hist(),need=[...new Set(Object.values(h).filter(e=>e&&e.d===d&&!e.sh&&e.r&&e.r!=='v'&&e.fid&&!e.gl).map(e=>String(e.fid)))];
 if(!need.length){LS.set(tk,true);return}if(!budgetOk(Math.ceil(need.length/20)+2))return;glBfBusy=true;
 try{const got={};for(let i=0;i<need.length;i+=20){const r=await api('fixtures?ids='+need.slice(i,i+20).join('-'),false,'Resultados');(r||[]).forEach(x=>{if(Array.isArray(x.events))got[x.fixture.id]=goalsOf(x).map(q=>[q.min,q.sd])})}
  const H=hist();let n=0;Object.values(H).forEach(e=>{if(e&&e.d===d&&got[e.fid]&&!e.gl){e.gl=got[e.fid];n++}});if(n)LS.set(HK(),H);LS.set(tk,true);if(n&&viewDay===d)render()}
 catch(e){_ce(e)}finally{glBfBusy=false}}
function dayList(){const h=hist(),pend=LS.get(PK(),{}),s=new Set([day()]);Object.values(h).forEach(e=>e?.d&&s.add(e.d));Object.values(pend).forEach(e=>e?.d&&s.add(e.d));return[...s].filter(d=>d<=day()).sort()}
const qMatch=f=>!qF||deacc(f.teams.home.name+' '+f.teams.away.name+' '+lgName(f)).includes(deacc(qF));
/* A5: durante um redesenho, histórico, banca e fila são lidos uma vez só (antes, uma vez por card) */
/* janela oculta (bandeja/minimizada): redesenha no máximo 1 vez por minuto, mas bandeja, janela flutuante e celular seguem atualizados */
let _rhT=0,_rhP=false;document.addEventListener('visibilitychange',()=>{if(!document.hidden&&_rhP){_rhP=false;render()}});
function render(){if(document.hidden&&DESK){if(Date.now()-_rhT<60000){_rhP=true;setTimeout(()=>{try{trayStatus();mobPush()}catch(e){_ce(e)}},0);return}_rhT=Date.now()}const top=!RPC;if(top)RPC={};try{renderCore()}finally{if(top)RPC=null}try{nilMark()}catch(e){_ce(e)}}
function renderCore(){
 ALTM=null;
 /* 1.69: grava quando a odd chega à entrada e tira da conta o que não chegou */if(typeof hitScan==='function'){hitScan();hitSettle()}
 try{avisosUI()}catch(e){_ce(e)}
 setTimeout(trayStatus,0);meter();try{agoraUI()}catch(e){logErr('agora',e)}setTimeout(mobPush,0);
 if(viewDay>day()&&viewDay!==tmrDay())viewDay=day();
 const tmr=viewDay===tmrDay(),today=isToday(),h=hist(),stm=stats(),hidden=new Set(LS.get('rt_hide_'+viewDay,[]));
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
  $('#hAct').hidden=!today;$('.sub').hidden=!today}
 /* 1.66: oportunidades secundárias dos jogos da tela entram nas contagens dos filtros e no filtro por estratégia */
 const preAlt=(()=>{const P={};pre.forEach(s=>{const id=s.f.fixture.id;(P[id]=P[id]||{id,f:s.f,ctx:s.ctx,ss:[]}).ss.push(s)});return Object.values(P).flatMap(g=>altOf(g))})();
 {const hj0=Object.values(h).filter(x=>x.d===viewDay&&contaNoDia(x)),badge=sid=>{const e=(sid==='all'?hj0:hj0.filter(x=>x.s===sid)).filter(x=>x.r==='g'||x.r==='r');/* 1.60: antes contava os jogos ainda sem resultado como erro (0% antes do apito) */if(!e.length)return'';const g=e.filter(x=>x.r==='g').length,p=Math.round(g/e.length*100);return'<span class="pc '+(p>=60?'g':p<40?'r':'')+'" title="Acerto do dia: '+g+' Green em '+e.length+' conferidos">'+p+'%</span>'};
  const ids=[...new Set([...act.filter(s=>!s.sombra).map(s=>s.id),...pre.map(s=>s.st.id),...preAlt.map(s=>s.st.id)])];
  const stOf=id=>strats.find(s=>s.id===id)||pre.find(s=>s.st.id===id)?.st||{id,nome:id},L=ids.map(id=>[id,stOf(id).nome,pre.filter(x=>x.st.id===id).length+preAlt.filter(x=>x.st.id===id).length]).sort((a,b)=>(b[2]>0)-(a[2]>0));
  $('#seg').innerHTML=base.length?[['all','Todas',pre.length+preAlt.length],...L].map(([id,n,c])=>'<button type="button" class="'+(c||id==='all'?'':'z')+'" data-f="'+esc(id)+'" aria-pressed="'+(id==='all'?!filt.length:filt.includes(id))+'" title="'+(id==='all'?'Mostrar todas':'Clique para filtrar; marque mais de uma para somar')+'">'+(id==='all'?'':'<i class="cd" style="background:'+scol(stOf(id))+'"></i>')+esc(n)+'<em>'+c+'</em>'+badge(id)+'</button>').join('')+(filt.length?'<span class="seg-n">'+(filt.length>1?'Somando ':'Só ')+'<b>'+esc(fNames())+'</b> nos números do dia <button type="button" data-f="all" class="lnk">limpar</button></span>':''):''}
 $$('.view button[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===view));document.documentElement.classList.toggle('mesa-on',view==='mesa');
 $$('.view button[data-o]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.o===sortO));
 const baseAlt=(()=>{const P={};base.forEach(s=>{const id=s.f.fixture.id;(P[id]=P[id]||{id,f:s.f,ctx:s.ctx,ss:[]}).ss.push(s)});return Object.values(P).flatMap(g=>altOf(g))})();
 $$('.view button[data-c]').forEach(b=>{const cm=s=>(b.dataset.c==='all'||(b.dataset.c==='copa')===isCupF(s.f))&&qMatch(s.f),n=base.filter(cm).length+baseAlt.filter(cm).length;b.setAttribute('aria-pressed',b.dataset.c===compF);b.querySelector('em').textContent=n});
 const sel=pre.filter(s=>!filt.length||filt.includes(s.st.id));
 /* jogo em que a estratégia filtrada só aparece como secundária também vai para a tela (com os sinais do jogo, que não contam no filtro) */
 const altF=filt.length?new Set(preAlt.filter(s=>filt.includes(s.st.id)).map(s=>String(s.f.fixture.id))):null,show=altF&&altF.size?pre.filter(s=>sel.includes(s)||altF.has(String(s.f.fixture.id))):sel;
 const G={};show.forEach(s=>{const id=s.f.fixture.id;(G[id]=G[id]||{id,f:s.f,ctx:s.ctx,past:!!s.past,ss:[]}).ss.push(s)});
 const groups=Object.values(G);groups.forEach(g=>{g.fz=Math.max(...g.ss.map(s=>s.fz??-1));g.ss.sort((a,b)=>(b.fz??-1)-(a.fz??-1));
  const ko=g.f.fixture.timestamp,now=Date.now()/1000,x=stm[g.id];g.st=x&&(FIN.includes(x.s)||VOID.includes(x.s))||g.past||now>=ko+115*60?'fim':now>=ko?'live':'prox';g.soon=g.st==='prox'&&ko-now<=15*60});
 groups.forEach(g=>{g.nota=Math.max(...g.ss.map(s=>notaOf(s).n));g.rank=null});
 if(sortO==='melhor'){groups.filter(g=>g.st!=='fim').sort((a,b)=>b.nota-a.nota||a.f.fixture.timestamp-b.f.fixture.timestamp).forEach((g,i)=>g.rank=i+1)}
 const ord=(a,b)=>sortO==='melhor'?(b.nota-a.nota)||(a.f.fixture.timestamp-b.f.fixture.timestamp):sortO==='forca'?(b.fz-a.fz)||(a.f.fixture.timestamp-b.f.fixture.timestamp):(a.f.fixture.timestamp-b.f.fixture.timestamp)||(b.fz-a.fz);
 if(!groups.length&&busy&&today&&!qF&&!rows.length)$('#list').innerHTML='<div class="grp prox"><i></i>Analisando os jogos do dia…</div><div class="grid">'+'<div class="skel"></div>'.repeat(4)+'</div>';
 else if(!groups.length)$('#list').innerHTML='<div class="empty">'+(qF?'Nenhum jogo encontrado para “'+esc(qF)+'”.':compF!=='all'&&base.length?'Nenhum sinal em '+(compF==='copa'?'copas':'ligas')+(today?' hoje':' neste dia')+'.':tmr?(LS.get(TMK(),null)?'Nenhum jogo de amanhã passou nos filtros até agora.':'A prévia de amanhã ainda não foi calculada.'):!today?'Nenhum sinal registrado neste dia.':rows.length?'Nenhum jogo de hoje passou nos filtros'+(!filt.length?'':filt.length>1?' destas estratégias':' desta estratégia')+'. '+rows.length+(rows.length===1?' jogo analisado':' jogos analisados')+' — a lista completa está em Análises → Jogos analisados hoje.':leagueSet().size?'A análise roda sozinha no horário da agenda, ou clique em “Analisar agora”.':'Nenhuma liga escolhida. Abra Ajustes e marque as ligas.')+'</div>';
 else if(view==='mesa')setHTML($('#list'),msHtml(groups,h,stm));
  else{const SEC=[['fav','Acompanhando'],['live','Ao vivo / em andamento'],['prox','Próximos'],['fim',today?'Encerrados':'Jogos do dia']],inS=(x,k)=>k==='fav'?x.st!=='fim'&&isFav(x.id):k==='fim'?x.st==='fim':x.st===k&&!isFav(x.id);
  setHTML($('#list'),SEC.map(([g,t])=>{const it=groups.filter(x=>inS(x,g)).sort((a,b)=>(b.soon?1:0)-(a.soon?1:0)||ord(a,b));if(!it.length)return'';
  const body=view==='list'?'<div class="lst3">'+it.map(x=>item3(x,h,stm)).join('')+'</div>':'<div class="grid">'+it.map(x=>card(x,h,stm)).join('')+'</div>';
  if(g==='fim'&&today){const rs=it.flatMap(x=>x.ss.concat(altOf(x)).map(q=>h[q.k]&&contaNoDia(h[q.k])?h[q.k].r:null)),gg=rs.filter(r=>r==='g').length,rr=rs.filter(r=>r==='r').length;
   return '<details class="fimg"'+(fimOpen?' open':'')+'><summary class="grp fim"><i></i>Encerrados <em>'+it.length+(it.length===1?' jogo':' jogos')+(gg+rr?' · '+gg+' Green · '+rr+' Red':'')+'</em><span class="fimt"></span></summary>'+body+'</details>'}
  const la=g==='live'?'<span class="grp-up">'+(LS.get('rt_live_at',0)?'Atualizado às '+new Date(LS.get('rt_live_at',0)).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'')+(cfg.liveOn&&!demo()?'<button type="button" class="grp-rf" data-liverf="1" title="Atualizar placares agora" aria-label="Atualizar placares agora"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg></button>':'')+'</span>':'';
  const ns=it.reduce((a,x)=>a+x.ss.length+altOf(x).length,0);
  return '<div class="grp '+(g==='fav'?'fvg':g)+'"><i></i>'+t+' <em>'+it.length+(it.length===1?' jogo':' jogos')+(ns>it.length?' · '+ns+' sinais':'')+'</em>'+la+'</div>'+body}).join(''))}
 /* KPIs */
 $('#kSt').textContent=today?'Sinais hoje':tmr?'Sinais previstos':'Sinais do dia';
 $('#kJ').textContent=rows.length;$('#kJl').textContent=rows.length?(n=>'em '+n+(n===1?' liga':' ligas'))([...new Set(rows.map(r=>r.f.league.id))].length):'';
 /* 1.64: oportunidades secundárias dos jogos nos cards contam como sinais do dia */
 const altS=groups.flatMap(g=>altOf(g)).filter(s=>!filt.length||filt.includes(s.st.id)),nS=sel.length+altS.length;
 setNum($('#kS'),String(nS));
 $('#kSl').textContent=(groups.length?(n=>[n.live?n.live+' ao vivo':'',n.prox?n.prox+(n.prox===1?' próximo':' próximos'):'',n.fim?n.fim+(n.fim===1?' encerrado':' encerrados'):''].filter(Boolean).join(' · '))(groups.reduce((o,g)=>(o[g.st]=(o[g.st]||0)+1,o),{})):'passaram nos filtros')+(compF!=='all'?' · só '+(compF==='copa'?'copas':'ligas'):'');
 const all=Object.values(h).filter(e=>e&&stAlive(e.s)),fs=filt.length?{nome:fNames()}:null,selK=new Set(sel.map(s=>s.k).concat(altS.map(s=>s.k)));
 $('#kPt').textContent=(today?'Acerto hoje':'Acerto do dia')+(fs?' · filtrado':'');
 const hj=Object.entries(h).filter(([k,x])=>x.d===viewDay&&contaNoDia(x)&&selK.has(k)).map(e=>e[1]),gh=hj.filter(x=>x.r==='g').length;
 $('#kP').textContent=rate(gh,hj.length);$('#kPl').textContent=hj.length?gh+' Green · '+(hj.length-gh)+' Red'+(nS>hj.length?' · '+(nS-hj.length)+' aguardando':''):(nS?'aguardando resultados':'sem sinais');
 if(tmr){const c=LS.get(TMK(),null),nx=sel.slice().sort((a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp)[0];$('#kPt').textContent='Jogos analisados';$('#kP').textContent=c?String(c.fx.length):'—';$('#kPl').textContent=c?'de '+c.n+' nas suas ligas amanhã':'prévia não calculada';
  $('#kNt').textContent='Primeiro sinal';$('#kN').textContent=nx?hm(nx.f.fixture.timestamp):'—';$('#kNl').textContent=nx?nx.f.teams.home.name+' × '+nx.f.teams.away.name:'sem sinais previstos'}
 else if(today){const now=Date.now()/1000,nx=sel.filter(s=>s.f.fixture.timestamp>now).sort((a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp)[0];
  $('#kNt').textContent='Próximo sinal';$('#kN').textContent=nx?hm(nx.f.fixture.timestamp):'—';$('#kNl').textContent=nx?nx.f.teams.home.name+' × '+nx.f.teams.away.name+' · '+until(nx.f.fixture.timestamp-now):'sem jogos pela frente'}
 else{const best=[...new Set(hj.map(x=>x.s))].map(id=>{const e=hj.filter(x=>x.s===id);return{id,n:e.length,g:e.filter(x=>x.r==='g').length}}).sort((a,b)=>b.g/b.n-a.g/a.n||b.n-a.n)[0];
  $('#kNt').textContent='Melhor estratégia';$('#kN').textContent=best?Math.round(best.g/best.n*100)+'%':'—';$('#kNl').textContent=best?(strats.find(s=>s.id===best.id)?.nome||best.id)+' · '+best.g+' de '+best.n:'sem resultados'}
 {const k=$('#kR');if(k){if(tmr){k.textContent='—';k.className='';$('#kRt').textContent='Resultado do dia';$('#kRl').textContent='prévia, ainda sem jogos';$('#kRes').title=''}else{const fs2=filt.length?{nome:fNames()}:null,D=dayPL(viewDay,null,'none',selK);$('#kRt').textContent='Resultado do dia'+(fs2||valF?' · filtrado':'');$('#kRes').dataset.f=fs2?fs2.nome:'';k.textContent=D.n?plTxt(D.pl):'—';k.className=D.n?(sgc(D.pl)):'';
   {const Hh=hist(),Bb=bets(),hid=new Set(LS.get('rt_hide_'+viewDay,[])),nx=Object.entries(Hh).filter(([kk,e])=>e.d===viewDay&&!hid.has(kk)&&selK.has(kk)&&noRealOdd(kk,e,Bb)).length;
   $('#kRl').textContent=D.n||D.ab||nx?'% da banca · '+[D.n?D.n+(D.n===1?' fechado':' fechados'):'',D.ab?D.ab+' em aberto':'',nx?nx+' sem odd real':''].filter(Boolean).join(' · '):'nenhum resultado ainda';
   $('#kRes').dataset.nx=nx}
   $('#kRes').title=Object.entries(D.src).map(([s,n])=>n+' pela '+s).join(' · ')||''}}}
 {const km=$('#kM');if(km){const mo=viewDay.slice(0,7);let pl=0,n=0;dayList().filter(d=>d.startsWith(mo)&&d<=viewDay).forEach(d=>{const D=dayPL(d,null,'none');pl+=D.pl;n+=D.n});km.textContent=n?plTxt(pl):'—';km.className=n?(sgc(pl)):'';$('#kMl').textContent=n?n+(n===1?' resultado no mês':' resultados no mês'):'nenhum resultado no mês'}
  const ke=$('#kE');if(ke){const gg=hj.filter(x=>x.r==='g').length,rr=hj.filter(x=>x.r==='r').length,n=gg+rr;const w=n>=5?wil(gg,n):null;ke.textContent=n?Math.round(gg/n*100)+'%':'—';ke.className=n?(gg>=rr?'pos':'neg'):'';$('#kEl').textContent=n?(w?'margem '+Math.round(w[0])+'–'+Math.round(w[1])+'% · ':'')+gg+' Green · '+rr+' Red':'nenhum resultado hoje';$('#kEl').title=n?'Com '+n+' resultados, o acerto real provável fica nessa margem (95% de confiança). Com poucos jogos, ela é larga.':''}}
 $('#tb').innerHTML=rows.length?rows.map(r=>{const nm=Object.entries(r.nm||{}).map(([sid,m])=>(strats.find(s=>s.id===sid)?.nome||sid)+' (barrou: '+(LBL[m]||m)+')');
  return '<tr><td class="num">'+esc(hm(r.f.fixture.timestamp))+'</td><td>'+esc(r.f.teams.home.name)+' × '+esc(r.f.teams.away.name)+'<span class="lg">'+(isCupF(r.f)?'Copa · ':'')+esc(lgName(r.f))+'</span></td><td class="num">'+(r.ctx?.h?.rank&&r.ctx?.a?.rank?r.ctx.h.rank+'º × '+r.ctx.a.rank+'º':'—')+'</td>'+
  ['media_gols_esperada','btts_est','p_gol_ht','p_placar_01','p_placar_03','prob_casa'].map(m=>'<td class="num">'+esc(fmt(r.v[m],m))+'</td>').join('')+'<td>'+((r.hits||[]).length?esc(r.hits.map(x=>x.nome+(x.sombra?' (sombra)':'')).join(', ')):'<span class="dim">—</span>')+(nm.length?'<span class="lg">quase: '+esc(nm.join(', '))+'</span>':'')+'</td></tr>'}).join(''):'<tr><td colspan="10" class="dim">Nada analisado ainda.</td></tr>';
 afterList(h,stm);
 /* 1.59: Desempenho, Histórico e Análises só são calculados quando estão abertos (antes, a cada atualização de qualquer tela) */
 if(['#desempenho','#historico','#analises'].includes(location.hash)){renderDes(all);renderDes.dirty=false}else renderDes.dirty=true;if(location.hash==='#quase'){try{qsUI()}catch(e){_ce(e)}}
}
/* animações: entrada da lista, números contando, resultado novo piscando, gol ao vivo, contagem regressiva */
let animNext=true;const prevR=new Map(),prevSc=new Map();let animInit=false;
function cdTxt(ko){const r=Math.round(ko-Date.now()/1000);if(r<=0)return'começando agora';const m=Math.floor(r/60),ss=String(r%60).padStart(2,'0');return'começa em '+m+':'+ss}
setInterval(()=>{if(document.hidden)return;$$('[data-cd]').forEach(el=>{el.textContent=cdTxt(+el.dataset.cd)})},1000);
let actx=null;
function beep(kind,force){if(!force&&(!DESK||cfg.somOn===false||deskPaused))return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();
 const t=actx.currentTime+.02,seq={kick:[[660,0,.14],[880,.16,.22]],green:[[784,0,.12],[1047,.12,.28]],red:[[392,0,.2],[262,.22,.34]]}[kind]||[];
 seq.forEach(([f,d,l])=>{const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.2,t+d+.02);g.gain.exponentialRampToValueAtTime(.001,t+d+l);o.connect(g).connect(actx.destination);o.start(t+d);o.stop(t+d+l+.05)})}catch(e){_ce(e)}}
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
/* ícones de traço (no lugar de emojis dentro do app) */
const IC=(d,c)=>'<svg class="ic'+(c?' '+c:'')+'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const ICO={ok:IC('<path d="M5 12.5l4.5 4.5L19 7.5"/>','i-ok'),warn:IC('<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.1"/>','i-warn'),stop:IC('<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>','i-stop'),clock:IC('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>','i-mute'),
 enter:IC('<path d="M4 12h12M11 6l6 6-6 6"/><path d="M20 4v16"/>','i-ok'),exit:IC('<path d="M14 4h5v16h-5"/><path d="M3 12h11M8 7l-5 5 5 5"/>','i-warn'),fire:IC('<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-3 5-3 8a6 6 0 0 0 6 6z"/>','i-stop'),down:IC('<path d="M3 7l6 6 4-4 8 8"/><path d="M21 11v6h-6"/>','i-stop'),bolt:IC('<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>','i-bolt')};

/* valor vazio nos números do topo: traço discreto */
function nilMark(){$$('.kpi b').forEach(b=>b.classList.toggle('nil',/^\s*—?\s*$/.test(b.textContent)))}
/* ===== 1.35 · mesa de operação: lista do dia · sinal selecionado · alertas ===== */
let msSel=LS.get('rt_mssel',null);
/* estado de um sinal (o mesmo cálculo da linha do sinal, sem montar HTML) */
function msState(s,h){const e=h[s.k],st=s.st,lay=isLay(st),fj=fairOf(s);let m=mktOf(s);
 if(s.past){const o=e&&e.oe!=null?e.oe:oddOfEntry({s:st.id,d:viewDay,fid:s.f.fixture.id});m=o>1?{o}:null}
 const fjL=s.past?null:fairLive(s),lo=s.past?null:lvOdd(s);if(lo)m={o:lo,live:true};
 const ref=fjL??fj,mn=+st.odd_media>1?+st.odd_media:null,low=m&&mn?(lay?m.o>mn:m.o<mn):false,val=m&&ref!=null?(lay?null:m.o>=ref&&!low):null;
 return{e,lay,m,ref,mn,low,val}}
function msPick(groups){const has=id=>groups.some(g=>String(g.id)===String(id));if(msSel!=null&&has(msSel))return groups.find(g=>String(g.id)===String(msSel));
 const now=Date.now()/1000,H=hist();
 const lv=groups.filter(g=>g.st==='live'),px=groups.filter(g=>g.st==='prox').sort((a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp);
 return lv.find(g=>g.ss.some(s=>lvEntered(s.k)==='e'&&!H[s.k]?.r))||px.find(g=>g.f.fixture.timestamp>now)||lv[0]||px[0]||groups[0]}
/* 1.37 · favoritos ("Acompanhando"): ficam no topo da lista; apagados depois de 3 dias */
let favs=LS.get('rt_fav',{}),msFim=false;const msdOpen=new Set();
const isFav=id=>!!favs[String(id)];
function favToggle(id){id=String(id);if(favs[id])delete favs[id];else favs[id]=day();const lim=ymd(new Date(Date.now()-3*864e5));for(const k in favs)if(favs[k]<lim)delete favs[k];LS.set('rt_fav',favs)}
const STAR='<svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>';
const favBtn=(id,big)=>'<button type="button" class="fav'+(isFav(id)?' on':'')+(big?' big':'')+'" data-fav="'+id+'" aria-pressed="'+isFav(id)+'" aria-label="'+(isFav(id)?'Tirar dos acompanhados':'Acompanhar este jogo')+'" title="'+(isFav(id)?'Tirar dos acompanhados':'Acompanhar (fica no topo da lista)')+'">'+STAR+'</button>';
/* palavra curta do veredito, para a lista */
const VDS={'Odd abaixo da mínima':'Esperar','Odd acima da máxima':'Esperar','Entrar com atenção':'Atenção','Aguardando odd':'Sem odd','Não entrar':'Não entrar','Sem valor':'Sem valor','Entrar':'Entrar'};
const vdCls=c=>c==='ok'?'go':c==='bad'?'bad':c==='warn'?'warn':'mute';
function msRow(g,h,stm,sel){const s=g.ss[0],S=msState(s,h),x=stm[g.id],f=g.f,ko=f.fixture.timestamp,now=Date.now()/1000,lv=x&&LIVE.includes(x.s)&&Date.now()-x.t<3600e3;
 let t1,t2;if(g.st==='fim'){const e=g.ss.map(q=>h[q.k]).find(e=>e&&e.placar);t1=x&&FIN.includes(x.s)?x.h+'–'+x.a:e?String(e.placar).replace(/x/i,'–'):hm(ko);t2=''}
 else if(lv){t1=esc(x.h)+'–'+esc(x.a);t2=minChip(x,true)}
 else if(g.st==='live'){t1=esc(hm(ko));t2='em jogo'}
 else{t1=esc(hm(ko));t2=ko<=now?'agora':esc(until(ko-now))}
 let rt='',rs='';const B=bets();
 if(g.st==='fim'){const{pl,any}=gamePL(g,h,B),r=gResult(g,h),res=g.ss.some(q=>h[q.k]?.r&&h[q.k].r!=='v');
  rt=res&&!any?'<b class="dim" title="Sem odd real do mercado: fica fora do resultado">sem odd</b>':'<b class="'+(sgc(pl))+'">'+(res?plTxt(pl):'—')+'</b>';rs='<small class="'+(r==='g'?'pos':r==='r'?'neg':'')+'">'+(r==='g'?'Green':r==='r'?'Red':g.ss.some(q=>h[q.k]?.r==='v')?'Anulado':'')+'</small>'}
 else{rt='';rs=resDot(g,h)}
 const ht=hotOf(g);
 return '<div class="ms-row'+(sel?' on':'')+(lv?' lv':'')+(ht?' hot':'')+'"><button type="button" class="ms-hit" data-msf="'+g.id+'" aria-pressed="'+sel+'" aria-label="'+esc(f.teams.home.name+' × '+f.teams.away.name)+'"></button><span class="ms-t"><b>'+t1+'</b><small>'+t2+(ht?'<i class="ms-hot">'+ICO.bolt+'</i>':'')+'</small></span>'+
  '<span class="ms-g" title="'+esc(f.teams.home.name+' × '+f.teams.away.name)+'"><b>'+esc(f.teams.home.name)+' × '+esc(f.teams.away.name)+'</b><small class="ms-st">'+g.ss.map(q=>'<i style="--sc:'+scol(q.st)+'"></i>'+esc(q.st.nome)).join(' + ')+'</small></span><span class="ms-o">'+rt+rs+'</span>'+favBtn(g.id)+'</div>'}
/* casa × fora: em cada linha, o lado melhor em verde (onde menor é melhor, inverte) */
function msCmp(g){const v=g.ss[0].v||{},P=[['Aproveitamento','h_aprov_pct','a_aprov_pct','%',1],['Marca (últ. 5)','h_ult5_gols_pro','a_ult5_gols_pro','',1],['Sofre (últ. 5)','h_ult5_gols_contra','a_ult5_gols_contra','',-1],['Sem sofrer gol','h_clean_sheet_casa_pct','a_clean_sheet_fora_pct','%',1],['Não marcou','h_falha_marcar_casa_pct','a_falha_marcar_fora_pct','%',-1],['Chance de vencer','prob_casa','prob_fora','%',1]].filter(p=>v[p[1]]!=null&&v[p[2]]!=null);
 const ctx=g.ctx||{},rk=ctx.h?.rank&&ctx.a?.rank;if(!P.length&&!rk)return'';
 const n=(x,u)=>u==='%'?Math.round(x)+'%':String((+x).toFixed(1)).replace('.',','),cl=(a,b,d,side)=>{const x=(side==='h'?a-b:b-a)*d;return Math.abs(a-b)<1e-9?'':x>0?' mb':' mw'};
 const bar=(a,b,u,side,d)=>{const mx=u==='%'?100:Math.max(a,b,.1)*1.15,w=Math.max(2,Math.min(100,(side==='h'?a:b)/mx*100));return '<i class="ms-bar '+side+cl(a,b,d,side)+'"><u style="width:'+w.toFixed(0)+'%"></u></i>'};
 return '<div class="ms-cmp">'+(rk?'<b class="'+cl(ctx.h.rank,ctx.a.rank,-1,'h')+'">'+ctx.h.rank+'º</b><i></i><span>Posição</span><i></i><b class="'+cl(ctx.h.rank,ctx.a.rank,-1,'a')+'">'+ctx.a.rank+'º</b>':'')+
  P.map(([l,a,b,u,d])=>{const A=+v[a],Bv=+v[b];return '<b class="'+cl(A,Bv,d,'h')+'">'+n(A,u)+'</b>'+bar(A,Bv,u,'h',d)+'<span>'+l+'</span>'+bar(A,Bv,u,'a',d)+'<b class="'+cl(A,Bv,d,'a')+'">'+n(Bv,u)+'</b>'}).join('')+'</div>'}
/* números da estratégia nos últimos 90 dias */
let _msdC={t:0,m:{}};
function msStratD(s){if(Date.now()-_msdC.t>800)_msdC={t:Date.now(),m:{}};const ck=s.st.id;if(ck in _msdC.m)return _msdC.m[ck];return(_msdC.m[ck]=msStratD0(s))}
function msStratD0(s){const st=strats.find(x=>x.id===s.st.id);if(!st)return null;const H=hist(),lim=ymd(new Date(Date.now()-89*864e5)),E=Object.entries(H).filter(([k,e])=>e.s===st.id&&!e.sh&&e.r&&e.r!=='v'&&e.d>=lim),g=E.filter(([,e])=>e.r==='g').length,B=bets(),C=bkCfg(),d0=isLay(st)?+C.lay||5:+C.stake||2;
 const U=E.map(([k,e])=>{const q=sigPL(k,e,B);return q?q.pl/d0:null}).filter(x=>x!=null),u=U.length?U.reduce((a,b)=>a+b,0)/U.length*100:null,F=typeof fwdStats==='function'?fwdStats(st):null;
 return{st,n:E.length,acc:E.length?Math.round(g/E.length*100):null,nec:needed(st),u,F,N:FWDN()}}
function msStrat(s){const D=msStratD(s);if(!D)return'';const{acc,nec,u,F,N}=D;
 return '<div class="ms-k3"><div><small>Acerto</small><b>'+(acc!=null?acc+'%':'—')+'</b><em>'+(nec!=null?'precisa '+Math.round(nec)+'%':'')+'</em></div>'+
  '<div><small>Por entrada</small><b class="'+(sgc(u))+'">'+(u==null?'—':(u>0?'+':u<0?'−':'')+Math.abs(u).toFixed(1).replace('.',',')+'%')+'</b><em>da stake</em></div>'+
  '<div><small>Teste congelado</small><b>'+(F?F.n:0)+'<span class="dim">/'+N+'</span></b><i class="ms-prog"><u style="width:'+Math.min(100,(F?F.n:0)/N*100).toFixed(0)+'%"></u></i></div></div>'}
/* faixa de decisão: um veredito e quatro números */
/* detalhes recolhidos: uma linha cada, abre ao clicar */
/* explicação da força do sinal */
function fzExpl(q){const z=q.fz;if(z==null)return'';const t=z>=60?'passou com folga boa nos filtros':z>=35?'passou nos filtros com folga média':'passou nos filtros, mas perto dos limites';
 return '<p class="msd-x"><b>Força '+z+' de 100</b> · '+esc(q.st.nome)+' '+t+'. A força mede o quanto o jogo ficou longe dos limites de cada filtro: quanto maior, mais sobra; acima de 60 é folga boa.</p>'}
function msDet(g,h){const s=g.ss[0],xd=xdParts(g),D=msStratD(s),cmp=msCmp(g),row=(id0,t,sum,body,warn)=>{const id=id0+':'+g.id;return body?'<details class="msdt" data-msd="'+id+'"'+(msdOpen.has(id)||warn&&!msdOpen.has('!'+id)?' open':'')+'><summary><b>'+t+'</b><span class="'+(warn?'warn':'')+'">'+sum+'</span></summary><div class="msdt-b">'+body+'</div></details>':''};
 const xw=xd&&/xdot w/.test(xd.dot);
 return '<div class="msdts">'+row('why','Por que é sinal','',g.ss.map(q=>fzExpl(q)+whyHtml(q,h)).join(''))+
  row('cmp','Casa × fora','',cmp)+
  row('st','Estratégia · 90 dias','',(D?'<p class="msd-x">'+(D.acc!=null?'Acerto de '+D.acc+'% em '+D.n+(D.n===1?' sinal':' sinais')+' nos últimos 90 dias'+(D.nec!=null?'; esta estratégia precisa de '+Math.round(D.nec)+'% para dar lucro.':'.'):'Ainda sem resultados nos últimos 90 dias.')+'</p>':'')+msStrat(s))+
  (xd?row('xd',esc(xd.lab),'','<div class="xd-b">'+xd.body+'</div>',false):'')+'</div>'}
function msCenter(g,h,stm){if(!g)return '<div class="ms-empty">Escolha um jogo na lista.</div>';const f=g.f,c=g.ctx||{},O=o1x2(g.id),one=t=>'<div class="tm">'+nmHtml(t.t,t.c)+cxHtml(t.c,O&&{v:t.t.id===f.teams.home.id?O.h:O.a,fav:O.fav===(t.t.id===f.teams.home.id?'h':'a')})+'</div>';
 return '<div class="ms-hd2"><div class="c2-l"><div class="c2-top">'+lgHtml(f,false,null)+favBtn(g.id)+'</div><div class="tms'+(c.h?.rank||c.a?.rank?'':' nork')+(O&&(O.h||O.a)?'':' nood')+'">'+'<div class="tm tmh"><span></span><span class="cx std cxh">'+odHd(o1x2(g.id))+'<i class="rk">Pos.</i><i class="ap">Aprov.</i><span class="fm">Forma (5J)</span></span></div>'+one({t:f.teams.home,c:c.h})+one({t:f.teams.away,c:c.a})+'</div></div>'+scoreBox(g,stm)+'</div>'+
  '<div class="ms-lv">'+tl2(g,stm)+presStrip(g)+infoStrip(g,stm)+'</div><div class="msds">'+g.ss.map(s=>sigBlock(s,h,true)).join('')+altBlock(g,h,true)+'</div>'+msDet(g,h)}
/* coluna da direita: só o que ainda vai acontecer; some quando não há nada */
let AG={A:[],X:[],W:[],P:[],xp:''};
const msPend=()=>AG.A.length+AG.X.length+AG.W.length+AG.P.length;
function msRight(h){const blk=(t,L,c)=>L.length?'<div class="ms-ab '+c+'"><h4>'+t+'</h4><ul>'+L.join('')+'</ul></div>':'',now=AG.A.length+AG.X.length+AG.W.length;
 return '<div class="ms-rh"><b>Pendentes</b>'+(now?'<em>'+now+'</em>':'')+'</div><div class="ms-rb">'+blk('Sair',AG.X,'x')+blk('Entrar',AG.A,'e')+blk('Mudou o cenário',AG.W,'w')+blk('Próximos 30 min',AG.P,'p')+'</div>'}
const today2=()=>viewDay===day();
/* seções do dia (as mesmas nas três formas): acompanhando, ao vivo, próximos e encerrados recolhidos */
function hojeSecs(groups,h,stm,rowFn,wrap,fimOpen){const byT=(a,b)=>a.f.fixture.timestamp-b.f.fixture.timestamp,W=x=>wrap?'<div class="'+wrap+'">'+x+'</div>':x;
 const fav=groups.filter(g=>g.st!=='fim'&&isFav(g.id)).sort(byT),sec=(it,t,k)=>it.length?'<div class="ms-sec '+k+'">'+t+' <em>'+it.length+'</em></div>'+W(it.map(rowFn).join('')):'';
 const L=sec(fav,'Acompanhando','fv')+[['live','Ao vivo'],['prox','Próximos']].map(([k,t])=>sec(groups.filter(g=>g.st===k&&!isFav(g.id)).sort(byT),t,k)).join('');
 const fim=groups.filter(g=>g.st==='fim').sort(byT),B=bets(),fpl=fim.reduce((a,g)=>a+gamePL(g,h,B).pl,0),o=msFim||fimOpen;
 const F=fim.length?'<button type="button" class="ms-fim" data-msfim="1" aria-expanded="'+o+'" title="Soma só dos jogos encerrados. O Resultado do dia, no topo, inclui também sinais já resolvidos de jogos em andamento."><span>Encerrados <em>'+fim.length+'</em>'+(fim.some(g=>g.ss.some(q=>h[q.k]?.r&&h[q.k].r!=='v'))?' · <b class="'+(sgc(fpl))+'">'+plTxt(fpl)+'</b>':'')+'</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'+(o?W(fim.map(rowFn).join('')):''):'';
 return L+F}
function msHtml(groups,h,stm){const sel=msPick(groups);if(sel)msSel=sel.id;
 const L=hojeSecs(groups,h,stm,g=>msRow(g,h,stm,sel&&g.id===sel.id),'',sel&&sel.st==='fim');
 return '<div class="mesa ms-r-none"><aside class="ms-l" aria-label="Sinais do dia">'+L+'</aside><section class="ms-c'+(sel&&hotOf(sel)?' hot-sel':'')+'" aria-label="Jogo selecionado">'+msCenter(sel,h,stm)+'</section></div>'}
function msRefreshRight(){return;const m=$('.mesa');if(!m)return;const el=m.querySelector('.ms-r');if(el)el.innerHTML=msRight(hist());m.classList.toggle('ms-r-none',!(msPend()&&today2()))}
