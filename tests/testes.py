"""Testes automáticos do Radar de Sinais.
Abre o app num Chrome sem tela, com a API-Football, o Telegram e os arquivos do programa simulados,
e confere as regras de resultado, banca, Telegram, backtest, armazenamento e as telas.
Uso: python tests/testes.py   (precisa de: pip install playwright && python -m playwright install chromium)"""
import asyncio, json, os, sys, shutil, time
from playwright.async_api import async_playwright
AQUI = os.path.dirname(os.path.abspath(__file__))
APP = 'file://' + os.path.join(os.path.dirname(AQUI), 'app', 'index.html')
INIT = ''.join(open(os.path.join(AQUI, f), encoding='utf8').read() for f in ('desk_mock.js', 'kv_mock.js', 'mock_api.js'))
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
falhas, total = [], 0
def confere(nome, cond, info=''):
    global total; total += 1
    print(('  ok   ' if cond else '  FALHA ') + nome + ('' if cond else '  → ' + str(info)))
    if not cond: falhas.append(nome)

async def abrir(p, largura=1340, vista='cards', pre='', mig=False):
    b = await p.chromium.launch(executable_path=CHROME, args=['--allow-file-access-from-files']) if CHROME else await p.chromium.launch(args=['--allow-file-access-from-files'])
    pg = await b.new_page(viewport={'width': largura, 'height': 950}); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e.stack or e)[:600]))
    pg.on('console', lambda m: m.type == 'error' and not m.text.startswith('Failed to load resource') and erros.append('console: ' + m.text))
    # os testes antigos usam o conjunto de estratégias de antes da 1.53 (a troca tem testes próprios, com mig=True)
    if not mig: await pg.add_init_script("localStorage.getItem('rt_mig23')||localStorage.setItem('rt_mig23','true')")
    # e os de antes da 1.68 usam a ordem de antes das v2 (a 1.68 tem testes próprios, com mig='168')
    if mig not in ('168', '169', '177', '184'): await pg.add_init_script("localStorage.getItem('rt_mig27')||(localStorage.setItem('rt_mig27','true'),localStorage.setItem('rt_mig27p','true'))")
    # e os de antes da 1.69 ficam sem a revisão dos pares e com o Over 0.5 FT nas principais (a 1.69 tem testes próprios, com mig='169')
    if mig not in ('169', '177', '184'): await pg.add_init_script("localStorage.getItem('rt_mig29')||(localStorage.setItem('rt_mig29','true'),localStorage.setItem('rt_mig29p','true'))")
    # e os de antes da 1.77 ficam sem o Lay 0x3 · trading (a 1.77 tem testes próprios, com mig='177')
    if mig not in ('177', '184'): await pg.add_init_script("localStorage.getItem('rt_mig31')||localStorage.setItem('rt_mig31','true')")
    # e os de antes da 1.84 ficam sem a Over 0.5 HT · aberta (a 1.84 tem testes próprios, com mig='184')
    if mig != '184': await pg.add_init_script("localStorage.getItem('rt_mig33')||localStorage.setItem('rt_mig33','true')")
    if pre: await pg.add_init_script(pre)
    await pg.add_init_script(INIT); await pg.goto(APP); await pg.wait_for_timeout(2200)
    ev = lambda x: pg.evaluate("x=>{try{return window.__ev(x)}catch(e){throw new Error((e&&e.stack)||e)}}", x)
    # os testes antigos conferem o card completo; a mesa tem testes próprios
    await ev(f"view='{vista}';LS.set('rt_view','{vista}')")
    return b, pg, ev, erros

async def analisar(pg, ev):
    # o pacote novo quase não passa nos 4 jogos simulados; o Lay 0x3 antigo volta a avisar só no teste
    await ev("(()=>{const s=strats.find(x=>x.id==='lay03');if(s){s.sombra=false;LS.set('rt_strats2',strats)}})()")
    await ev("RPM=300"); await ev("run(false)")
    for _ in range(160):
        await asyncio.sleep(.5)
        if not await ev('busy'): break
    await asyncio.sleep(1)

J = lambda s: json.loads(s)

# dia de uso real: sinais de hoje já conferidos (com e sem odd real), um da véspera (virada da meia-noite), liga sem xG
DIA = """(()=>{if(sessionStorage.getItem('__dia'))return;sessionStorage.setItem('__dia','1');
 const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const hoje=ymd(new Date()),ontem=ymd(new Date(Date.now()-864e5)),ts=Math.floor(Date.now()/1000);
 const e=(fid,s,d,r,x)=>Object.assign({s,n:s,mk:'Mandante vence (back)',d,ts:ts-7200,lg:'Liga sem xG',hn:'Casa '+fid,an:'Fora '+fid,j:'Casa '+fid+' x Fora '+fid,v:{},fz:60,r,auto:true,placar:'2x0'},x||{});
 const H={};H['5001:e_casa']=e(5001,'e_casa',hoje,'g',{oe:1.4,o0:1.38,bk:8,ob:8,pl:0.39});H['5002:e_casa']=e(5002,'e_casa',hoje,'r');
 H['5003:e_casa']=e(5003,'e_casa',hoje,'v');H['5004:e_casa']=e(5004,'e_casa',ontem,'g');H['5005:xx_apagada']=e(5005,'xx_apagada',hoje,'g');
 localStorage.setItem('rt_hist',JSON.stringify(H))})();"""

async def main():
    print('Dia de uso real')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, pre=DIA)
        r = J(await ev("JSON.stringify({err:document.querySelector('#err').textContent.trim(),n:Object.keys(hist()).length})"))
        confere('abre com sinais de hoje já conferidos (sem odd, da véspera, liga sem xG, estratégia apagada) sem aviso de erro', not r['err'] and r['n'] == 5 and not erros, [r, erros[:3]])
        for h in ['#desempenho', '#historico', '#hoje']:
            await ev(f"location.hash='{h}'"); await pg.wait_for_timeout(400)
        r = await ev("document.querySelector('#err').textContent.trim()")
        confere('dia de uso real: telas com resultados abrem sem erro', not r and not erros, [r, erros[:3]])
        await b.close()
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p)
        print('Análise do dia')
        await analisar(pg, ev)
        confere('gera sinais com a API simulada', await ev('sigs.length') > 0)
        confere('fila e base ficam nos arquivos (não no localStorage)', await ev("Object.keys(localStorage).filter(k=>HEAVY.test(k)).length") == 0)
        confere('chave da API fora do localStorage e do backup', await ev("!JSON.parse(localStorage.getItem('rt_cfg')).key&&!JSON.parse(snapshotAll().dados.rt_cfg).key&&cfg.key==='abc'"))

        print('Conferência de resultados')
        r = J(await ev("JSON.stringify(judge({tipo:'over_ht',linha:.5},{fixture:{status:{short:'HT'}},goals:{home:1,away:0},score:{halftime:{home:null,away:null}}}))"))
        confere('N7 · Over HT no intervalo sem placar do 1º tempo = Green', r['r'] == 'g', r)
        r = J(await ev("JSON.stringify(judge({tipo:'btts'},{fixture:{status:{short:'AET'}},goals:{home:1,away:1},score:{fulltime:{home:1,away:0},halftime:{home:0,away:0}}}))"))
        confere('BTTS na prorrogação conta só os 90 min', r['r'] == 'r', r)
        r = J(await ev("""(()=>{const k='9001:o25';const pend=LS.get(PK(),{});pend[k]={s:'o25',d:day(),ts:Date.now()/1000-3*3600,fid:9001,hid:1,aid:2,rule:{tipo:'over_ft',linha:2.5}};LS.set(PK(),pend);
          applyFixtures(new Map([[9001,{fixture:{id:9001,status:{short:'SUSP',elapsed:60}},teams:{home:{id:1},away:{id:2}},goals:{home:2,away:0},score:{halftime:{home:1,away:0}}}]]));return JSON.stringify({pend:!!LS.get(PK(),{})[k]})})()"""))
        confere('N6 · jogo suspenso continua na fila', r['pend'], r)
        r = await ev("""(()=>{const k='9101:o25';const pend=LS.get(PK(),{});pend[k]={s:'o25',d:day(),ts:Date.now()/1000-3*3600,fid:9101,hid:1,aid:2,rule:{tipo:'over_ft',linha:2.5}};LS.set(PK(),pend);
          const B=bets();B.push({id:'bv',t:Date.now(),d:day(),jogo:'A x B',sid:'o25',tipo:'back',oi:1.9,st:2,res:'a',k});LS.set(BTK,B);
          applyFixtures(new Map([[9101,{fixture:{id:9101,status:{short:'PST'}},teams:{home:{id:1},away:{id:2}},goals:{home:null,away:null},score:{halftime:{}}}]]));return bets().find(x=>x.id==='bv').res})()""")
        confere('N6 · jogo adiado fecha a entrada da banca como anulada', r == 'v', r)
        r = J(await ev("""(async()=>{const k='9002:o25';const pend=LS.get(PK(),{});pend[k]={s:'o25',d:'2026-01-01',ts:Date.now()/1000-5*86400,fid:9002,hid:1,aid:2,rule:{tipo:'over_ft',linha:2.5}};LS.set(PK(),pend);
          try{await settle(false)}catch(e){};return JSON.stringify({hist:!!hist()[k]})})()"""))
        confere('N1 · sinal de 5 dias atrás é conferido, não apagado', r['hist'], r)

        print('Banca e números entre telas')
        r = J(await ev("""(()=>{const k='9003:o25';const h=hist();h[k]={s:'o25',n:'Over 2.5',d:day(),fid:9003,r:'g',auto:true,v:{}};LS.set(HK(),h);
          const B=bets();B.push({id:'by',t:Date.now(),d:day(),jogo:'C x D',sid:'o25',tipo:'back',oi:1.9,st:2,res:'a',k});LS.set(BTK,B);betsSync();
          mark(k,'r');return JSON.stringify({bet:bets().find(x=>x.id==='by').res,pl:sigPL(k,hist()[k]).pl})})()"""))
        confere('N2 · correção no histórico chega à banca', r['bet'] == 'r' and r['pl'] < 0, r)
        r = await ev("""(()=>{const B=bets(),b=B.find(x=>x.id==='by');b.res='s';b.oo=2.5;delete b.sync;LS.set(BTK,B);betsSync();return bets().find(x=>x.id==='by').res})()""")
        confere('N2 · resultado mudado à mão na banca não é sobrescrito', r == 's', r)
        r = J(await ev("""(()=>{const B=[];for(let i=0;i<20;i++)B.push({d:'2026-12-01',t:i,tipo:'back',oi:2,st:2,res:i%2?'g':'r'});const c=bankCurve(B);return JSON.stringify({c:+((c.b-1)*100).toFixed(2),s:+B.reduce((a,e)=>a+betPL(e),0).toFixed(2)})})()"""))
        confere('N14 · curva da banca = soma das entradas', r['c'] == r['s'], r)
        await ev("""(()=>{const h=hist(),d=[yDay(),ymd(new Date(Date.now()-2*864e5))];for(let i=0;i<10;i++)h['80'+i+':o25']={s:'o25',n:'Over 2.5',d:d[i%2],fid:800+i,r:i<6?'g':'r',auto:true,v:{},lg:'X'};
          for(let i=0;i<10;i++)h['90'+i+':o25']={s:'o25',n:'Over 2.5',d:d[i%2],fid:900+i,r:'r',auto:true,v:{},lg:'X',sh:true,cr:true};LS.set(HK(),h)})()""")
        await ev("location.hash='#desempenho'"); await pg.wait_for_timeout(900)
        leg = await ev("(drawChart(),document.querySelector('#legend').textContent)")
        tab = await ev("(()=>{const A=histF(Object.values(hist())).filter(e=>!e.sh&&e.s==='o25');return Math.round(A.filter(e=>e.r==='g').length/A.length*100)+'%'})()")
        confere('N4 · gráfico do Desempenho bate com a tabela (sem cortadas)', tab in leg, [leg, tab])

        print('Telegram (simulado)')
        await ev("cfg.tgToken='123:abc';cfg.tgChat='1';cfg.tgSaida=true;cfg.tgResEdit=true;cfg.tgResMsg=false")
        r = await ev("""(async()=>{const k='9004:lay01';const pend=LS.get(PK(),{});pend[k]={s:'lay01',n:'Lay 0x1',d:yDay(),ts:Date.now()/1000-75*60,fid:9004,hid:1,aid:2,j:'E x F',rule:strats.find(s=>s.id==='lay01').resultado};LS.set(PK(),pend);
          window.__tg=[];await tgExits(new Map([[9004,{fixture:{id:9004,status:{short:'2H',elapsed:70}},teams:{home:{id:1},away:{id:2}},goals:{home:0,away:1},score:{halftime:{home:0,away:1}}}]]));return window.__tg.length})()""")
        confere('N5 · alerta de saída de jogo que passou da meia-noite', r == 1, r)
        r = J(await ev("""(async()=>{const k='9006:lay01';const pend=LS.get(PK(),{});pend[k]={s:'lay01',n:'Lay 0x1',d:day(),ts:Date.now()/1000-75*60,fid:9006,hid:1,aid:2,j:'G x H',rule:strats.find(s=>s.id==='lay01').resultado};LS.set(PK(),pend);
          window.__tg=[];const mk=el=>new Map([[9006,{fixture:{id:9006,status:{short:'2H',elapsed:el}},teams:{home:{id:1},away:{id:2}},goals:{home:0,away:0},score:{halftime:{home:0,away:0}}}]]);
          await tgExits(mk(65));await tgExits(mk(71));return JSON.stringify(window.__tg.map(x=>x[1].text.split(' ·')[0]))})()"""))
        confere('N18 · aviso de atenção e depois "saia agora" no mesmo jogo', len(r) == 2 and 'SAIA' in r[1], r)
        r = J(await ev("""(async()=>{const k='9005:o25',y=yDay();LS.set('rt_tgm_'+y+sfx(),{9005:{fid:9005,mid:55,L:[{k,nome:'Over 2.5',head:'x',l2:'y'}],ans:{},res:{},odd:{}}});
          const h=hist();h[k]={s:'o25',n:'Over 2.5',d:y,fid:9005,r:'g',auto:true,v:{}};LS.set(HK(),h);window.__tg=[];await tgResults([k]);
          return JSON.stringify({c:window.__tg.map(c=>c[0]),g:!!LS.get('rt_tgm_'+y+sfx(),{})[9005].res[k]})})()"""))
        confere('N5 · Green/Red edita a mensagem de ontem', r['g'] and 'editMessageText' in r['c'], r)

        print('Armazenamento e backup')
        r = J(await ev("""(()=>{localStorage.setItem('rt_tab_2026-10-01_39','[]');localStorage.setItem('rt_hide_2026-10-01','[]');const n=pruneDaily();
          return JSON.stringify({tab:localStorage.getItem('rt_tab_2026-10-01_39'),hide:localStorage.getItem('rt_hide_2026-10-01')})})()"""))
        confere('N8 · limpa chaves diárias antigas e mantém os ocultos', r['tab'] is None and r['hide'] == '[]', r)
        r = J(await ev("""(()=>{const h=hist();h['x1:o25']={s:'o25',d:day(),r:'g'};LS.set(HK(),h);kvFlush(true);
          bkPending={app:'radar-de-sinais',dados:{rt_hist:JSON.stringify({'y1:o25':{s:'o25',d:day(),r:'r'}}),rt_bad:'x'}};
          const o=localStorage.setItem.bind(localStorage);localStorage.setItem=(k,v)=>{if(k==='rt_bad')throw new Error('cheio');return o(k,v)};
          bkRestore();localStorage.setItem=o;return JSON.stringify(Object.keys(hist()))})()"""))
        confere('N15 · restauração que não cabe desfaz e mantém os dados', 'x1:o25' in r, r)
        r = J(await ev("""(()=>{const o=Date.now;LS.set('rt_req_rh',0);rcSet(3481,true);const a=rc();
          LS.set(RQK,{n:3481,t:Date.now()-20*60e3});rcSet(15,true);const b=rc(),rh=LS.get('rt_req_rh',null);
          LS.set(RQK,{n:500,t:rqReset()-60e3});const c=rc();return JSON.stringify({a,b,rh,c})})()"""))
        confere('contador segue a API e aprende o horário em que ela zera', r['a'] == 3481 and r['b'] == 15 and r['rh'] is not None and r['c'] == 0, r)

        print('Backtest')
        await ev("location.hash='#estrategias'"); await pg.wait_for_timeout(300); await ev("callTs=[];RPM=300;btRun()")
        for _ in range(40):
            await asyncio.sleep(.5)
            if await ev("btRecs.length>0&&!btBusy"): break
        confere('baixa e monta o histórico simulado', await ev('btRecs.length') > 1000)
        print('1.52.1: backtest com a seleção do dia')
        await ev("location.hash='#backtest'"); await asyncio.sleep(1)
        for _ in range(60):
            await asyncio.sleep(.5)
            if await ev("!!(_selBt&&_selBt.r)&&!_selBtBusy"): break
        r = J(await ev("JSON.stringify(_selBt&&_selBt.r)"))
        confere('simula a seleção no período recente e separa escolhidos e de fora', bool(r) and r['sel']['n'] + r['out']['n'] == r['all']['n'] and r['sel']['n'] > 0 and r['gSel']['max'] <= r['mx'] and r['gSel']['m'] <= r['gAll']['m'], r)
        t = await ev("(document.querySelector('#btSel')||{}).innerText||''")
        confere('mostra o painel com o aviso de otimismo', 'Com a seleção do dia' in t and 'otimista' in t and 'Ficaram de fora' in t, t[:200])
        r = await ev("[...document.querySelectorAll('#btBody .btt th')].map(x=>x.textContent).join('|')")
        confere('1.55: tabela do Backtest tem a coluna Com odd real', 'Com odd real' in r, r)
        confere('1.58: Lucro e Yield do Backtest dizem que usam a odd fixa', 'odd fixa' in r, r)
        r = J(await ev("""(()=>{const G=(n,e)=>Array.from({length:n},(_,i)=>({id:e+'_'+i,e,fz:0}));
          return JSON.stringify([selPick(G(40,5),30).size,selPick(G(40,9),30).size,selPick(G(40,1),30).size,selPick(G(5,-1),30).size,selPick(G(10,5).concat(G(25,9)),30).size])})()"""))
        confere('no backtest usa as mesmas faixas da seleção ao vivo (20 / teto só com vantagem alta / nenhum sem vantagem)', r == [20, 30, 20, 0, 25], r)
        await ev("location.hash='#estrategias'"); await asyncio.sleep(.3)
        await asyncio.sleep(1.8)
        c = J(await ev("JSON.stringify(LS.get('rt_calib',{}))"))
        confere('A2 · calcula a calibragem da odd justa', len(c) > 3, c)
        r = await ev("""(()=>{const x={fid:1,fo:{fixture:{status:{short:'FT'}},teams:{home:{id:1},away:{id:2}},goals:{home:1,away:1},score:{halftime:{home:0,away:0},fulltime:{home:1,away:1}}}};return layAmb(strats.find(s=>s.id==='lay01').resultado,x.fo)})()""")
        confere('A1 · lay com saída possível e sem lances é marcado como incerto', r is True, r)
        r = await ev("""(()=>{btEv=btEv||{};btEv[77]=[[30,'h',0],[60,'h',0]];const x={fid:77,fo:{fixture:{status:{short:'FT'}},teams:{home:{id:1},away:{id:2}},goals:{home:1,away:1},score:{halftime:{home:1,away:0}}}};return !!btFo(x).events})()""")
        confere('N12 · lances que não fecham com o placar são descartados', r is False, r)
        confere('N10 · lay não marca "tem valor" pela odd da casa', await ev("sigs.filter(s=>isLay(s.st)).every(s=>valOf(s)===null)"))
        confere('N13 · tabela com grupos usa o grupo do time', await ev("ctx([{rank:1,id:1,pts:9,pl:3,g:0},{rank:2,id:2,pts:3,pl:3,g:0},{rank:1,id:3,pts:9,pl:3,g:1},{rank:2,id:4,pts:0,pl:3,g:1}],4).rank===2"))

        print('Desempenho com histórico grande')
        ms = await ev("""(()=>{const p=Object.values(LS.get(PK(),{}));const h={};let n=0;for(let d=0;d<60;d++){const dd=ymd(new Date(Date.now()-(d+1)*864e5));for(let i=0;i<40;i++){const e=Object.assign({},p[i%p.length],{d:dd,fid:100000+n,r:i%3?'g':'r',auto:true});delete e.rule;h[(100000+n)+':'+e.s]=e;n++}}
          LS.set(HK(),h);location.hash='#hoje';const t=performance.now();for(let i=0;i<5;i++)render();return Math.round((performance.now()-t)/5)})()""")
        confere('A5 · redesenho com 60 dias (2.400 entradas) abaixo de 250 ms', ms < 250, str(ms) + ' ms')

        print('Pacote novo de estratégias')
        r = J(await ev("JSON.stringify({novas:strats.filter(s=>/^e_/.test(s.id)&&s.ativo&&!s.sombra).map(s=>s.id),antigasAtivas:strats.filter(s=>!/^e_/.test(s.id)&&s.id!=='lay03'&&s.ativo&&!s.sombra).length,um:cfg.umPorJogo})"))
        confere('6 estratégias novas ativas, antigas em sombra, uma por jogo', len(r['novas']) == 6 and r['antigasAtivas'] == 0 and r['um'] is True, r)
        r = await ev("""(()=>{const a=strats.find(s=>s.id==='e_casa'),b=strats.find(s=>s.id==='e_o15'),p0=cfg.par2;cfg.par2=[];const k=pickHits([b,a],{}).keep.map(s=>s.id).join(',');cfg.par2=p0;return k})()""")
        confere('uma por jogo: fica a de maior prioridade', r == 'e_casa', r)
        print('Ao vivo (plano Pro simulado)')
        await ev("localStorage.setItem('__plan','pro');cfg.limite=7500")
        await ev("""(()=>{const now=Math.floor(Date.now()/1000);sigs.forEach(s=>{if(s.f.fixture.id===1)s.f.fixture.timestamp=now-35*60});const P=LS.get(PK(),{});for(const k in P)if(P[k].fid===1)P[k].ts=now-35*60;LS.set(PK(),P);
          window.__lvFx={1:f=>Object.assign(f,{fixture:Object.assign(f.fixture,{status:{short:'1H',elapsed:30}}),goals:{home:0,away:0},score:{halftime:{home:null,away:null}},
            statistics:[{team:{id:10},statistics:[{type:'Shots on Goal',value:5},{type:'Total Shots',value:11},{type:'Corner Kicks',value:6},{type:'expected_goals',value:'1.35'}]},{team:{id:11},statistics:[{type:'Shots on Goal',value:1},{type:'Total Shots',value:3},{type:'Corner Kicks',value:1},{type:'expected_goals',value:'0.21'}]}],
            events:[{type:'Card',detail:'Red Card',time:{elapsed:22},team:{id:11}}]})};
          window.__lvOdds=[{fixture:{id:1},odds:[{name:'Over/Under Line',values:[{value:'Over',odd:'1.95',handicap:'2.5',main:true}]},{name:'Final Score',values:[{value:'0-1',odd:'21.0'}]},{name:'1st Half Goals',values:[{value:'Over',odd:'1.60',handicap:'0.5'}]}]}];
          cfg.tgLvOdd=true;cfg.tgLvSt=true;cfg.tgLvPr=true;window.__tg=[];liveLast=0})()""")
        await ev("liveTick(true)"); await asyncio.sleep(1.5)
        lv = J(await ev("JSON.stringify(LV[1]||{})"))
        confere('lê estatísticas e expulsão da busca por ids', lv.get('S', {}).get('h', {}).get('xg') == 1.35 and lv.get('red', {}).get('a') == 1, lv)
        o = J(await ev("JSON.stringify((LVO[1]||{}).m||{})"))
        confere('lê odds ao vivo (gols, placar exato, 1º tempo)', o.get('ft2.5') == 1.95 and o.get('cs0:1') == 21 and o.get('ht0.5') == 1.6, o)
        r = J(await ev("""JSON.stringify((()=>{const st={resultado:{tipo:'over_ft',linha:2.5}},v={p_placar_00:8.2,p_placar_10:12,p_placar_01:9,media_gols_esperada:2.5},n={h:0,a:0};
          return [pPre(st,v),pLive(st,v,{H:0,A:0,el:80,st:'2H',red:n}),pLive(st,v,{H:0,A:0,el:30,st:'1H',red:n,S:{h:{xg:1.5},a:{xg:.6}}}),pLive(st,v,{H:0,A:0,el:30,st:'1H',red:n,S:{h:{xg:.1},a:{xg:.05}}}),pLive(st,v,{H:2,A:1,el:50,st:'2H',red:n})]})())"""))
        confere('1 · justa ao vivo: tempo, pressão e placar mexem na chance', r[1] < .05 and r[2] > r[3] and r[4] == 1 and .3 < r[0] < .65, r)
        t = J(await ev("JSON.stringify(window.__tg.map(x=>x[1].text||''))"))
        confere('3 · aviso de atenção por expulsão no Telegram', any('Atenção' in x and 'expulsão' in x for x in t), t)
        n0 = len(t); await ev("liveLast=0"); await ev("liveTick(true)"); await asyncio.sleep(1.2)
        t2 = J(await ev("JSON.stringify(window.__tg.map(x=>x[1].text||'').filter(x=>/Atenção/.test(x)))"))
        confere('3 · o mesmo aviso não se repete', len(t2) == 1, t2)
        r = J(await ev("""JSON.stringify((()=>{const s=sigs.find(x=>x.f.fixture.id===1),lv=LV[1];const st={nome:'Lay 0x1',odd_media:25,resultado:{tipo:'lay_placar',placar:[0,1]}};
          const s2=Object.assign({},s,{st,k:'1:lay01x'});const a=lvStatus(Object.assign({},s2,{}));LV[1]=Object.assign({},lv,{A:1});const b=lvStatus(s2);LV[1]=lv;return [a.lvl,b.lvl,b.why]})())"""))
        confere('3 · lay vira "cancelado" com o placar do lay em campo', r[1] == 'cancel', r)
        r = J(await ev("""JSON.stringify((()=>{const s=sigs.find(x=>x.f.fixture.id===1),st={nome:'Lay 0x1',odd_media:25,resultado:{tipo:'lay_placar',placar:[0,1]}};
          const v=Object.assign({},s.v,{p_placar_00:9,p_placar_10:10,p_placar_01:8}),lv={H:0,A:0,el:55,st:'2H',red:{h:0,a:0},S:{h:{xg:.1},a:{xg:2.4}}};
          return [pPre(st,v),pLive(st,v,lv)]})())"""))
        confere('4 · pressão do visitante aumenta a chance do placar do lay', r[1] > r[0], r)
        r = J(await ev("""(async()=>{const s=sigs.find(x=>x.f.fixture.id===1),st={id:'o25x',nome:'Over 2.5 teste',odd_media:1.7,resultado:{tipo:'over_ft',linha:2.5}};
          const fake=Object.assign({},s,{st,k:'1:o25x',v:Object.assign({},s.v,{p_placar_00:8,p_placar_10:13,p_placar_01:9})});sigs.push(fake);const o0=LVO[1].m['ft2.5'];LVO[1].m['ft2.5']=2.6;LVO[1].t=Date.now();window.__tg=[];await lvAlerts();await lvAlerts();const msgs=window.__tg.map(x=>x[1].text||'').filter(t=>/💰/.test(t));LVO[1].m['ft2.5']=1.95;const semValor=(window.__tg=[],await lvAlerts(),window.__tg.length);LVO[1].m['ft2.5']=o0;sigs.pop();
          return JSON.stringify({semValor,fj:fairLive(fake),msgs})})()"""))
        confere('2 · aviso de odd boa ao vivo (uma vez só) e nada abaixo da justa', len(r['msgs']) == 1 and 'mínima 1,70' in r['msgs'][0] and r['semValor'] == 0, r)
        sn = J(await ev("JSON.stringify(entrySnap(sigs.find(x=>x.f.fixture.id===1).k))"))
        confere('5 · retrato da entrada guarda minuto, placar e ritmo', sn.get('el') == 30 and sn.get('ritmo') is not None, sn)
        await ev("""(()=>{const B=bets();for(let i=0;i<6;i++)B.push({id:'en'+i,t:i,d:yDay(),jogo:'X',sid:'o25',snome:'Over 2.5',tipo:'back',oi:1.9,st:2,res:i%2?'g':'r',snap:{el:i*12,pre:i===0,ritmo:i%3?1.2:.8}});LS.set(BTK,B)})()""")
        await ev("location.hash='#analises'"); await pg.wait_for_timeout(600)
        tx = await ev("document.querySelector('#entB').textContent")
        confere('5 · Análises mostra a janela de entrada', 'Over 2.5' in tx and 'Movimentado' in tx, tx[:120])
        await ev("location.hash='#hoje';render()"); await pg.wait_for_timeout(500)
        tx = await ev("document.querySelector('article[data-fid=\"1\"]').textContent")
        confere('card ao vivo: estratégia com justa, entrada e inicial (sem mercado), e chance de gol em 10\'', 'Justa' in tx and 'Entrada' in tx and 'Entrar' not in tx and 'Mercado' not in tx and 'Inicial' in tx and 'próximos 10' in tx and 'Domínio' not in tx, tx[:200])
        q = await ev("(()=>{cfg.lvCap=10;liveLast=Date.now()-90e3;const c=window.__calls.length;return liveTick(false).then(()=>window.__calls.length-c)})()")
        confere('acima do teto do dia, não atualiza a cada minuto', q == 0, q)
        await ev("cfg.lvCap=4000")

        print('1.32 · lucratividade, confiança, risco')
        r = J(await ev("""(()=>{const st=strats.find(s=>s.id==='e_o15');CLOSE.set(1,{t:Date.now(),o:{'ft1.5':1.50}});closeAt=Date.now();
          const b={k:'1:e_o15',sid:'e_o15',tipo:'back',oi:1.62};const bl={k:'1:e_lay01',sid:'e_lay01',tipo:'lay',oi:10};CLOSE.set(1,{t:Date.now(),o:{'ft1.5':1.50,'cs0:1':12}});
          return JSON.stringify({back:clvBet(b),lay:clvBet(bl)})})()"""))
        confere('CLV: back acima do fechamento e lay abaixo dão positivo', r['back'] > 7 and r['lay'] > 19, r)
        r = J(await ev("""JSON.stringify(offRule({sid:'e_o15',tipo:'back',oi:1.10,snap:{el:50,pre:false}}))"""))
        confere('disciplina: odd abaixo da mínima e fora da janela', len(r) == 2, r)
        r = J(await ev("""(()=>{const H=hist(),d=ymd(new Date(Date.now()-5*864e5));for(let i=0;i<40;i++)H['70'+i+':e_casa']={s:'e_casa',d,fid:7000+i,r:i<20?'g':'r',auto:true,v:{}};LS.set(HK(),H);return JSON.stringify(alarmList().map(a=>a.st.id))})()"""))
        confere('alarme: estratégia ativa abaixo do necessário com confiança', 'e_casa' in r, r)
        await ev("location.hash='#desempenho';render()"); await pg.wait_for_timeout(700)
        confere('Desempenho mostra o alarme e a tabela Você × sinal', await ev("!document.querySelector('#alarmBox').hidden&&/Seguidos/.test(document.querySelector('#youBox').textContent)"))
        await ev("(()=>{const H=hist();for(const k in H)if(/^70\\d+:e_casa$/.test(k))delete H[k];LS.set(HK(),H)})()")
        r = J(await ev("""(()=>{const R={};eloUpdate(R,1,2,3,0);eloUpdate(R,1,2,3,0);return JSON.stringify(R)})()"""))
        confere('Elo: quem vence sobe, quem perde desce', r['1'] > 1500 > r['2'], r)
        r = await ev("btRecs.length?(()=>{const x=btRecs.find(q=>q.x);const v=unpackV(x.x);return 'elo_dif' in v})():true")
        confere('Elo entra nas métricas do backtest', r is True, r)
        r = J(await ev("""JSON.stringify((()=>{const s=sigs.find(x=>x.f.fixture.id===1),st={id:'zz',nome:'t',resultado:{tipo:'over_ft',linha:1.5}},f=Object.assign({},s,{st,v:Object.assign({},s.v,{p_placar_00:5,p_placar_10:15,p_placar_01:10})});cfg.kOn=true;cfg.kFrac=.25;cfg.kCapB=3;
          return [kelly(f,1.02),kelly(f,3.0),stakeOf(f,3.0)]})())"""))
        confere('Kelly: zero sem vantagem, com teto quando há vantagem', r[0] == 0 and r[1] == 3 and r[2] == 3, r)
        r = J(await ev("""(()=>{cfg.expDia=5;cfg.expCen=3;const B=bets();B.push({id:'xp1',d:day(),sid:'e_casa',tipo:'back',oi:1.4,st:4,res:'a'});LS.set(BTK,B);const w=expWarn(strats.find(s=>s.id==='e_o15'),2);LS.set(BTK,bets().filter(b=>b.id!=='xp1'));cfg.expDia=20;cfg.expCen=12;return JSON.stringify(w)})()"""))
        confere('exposição: avisa limite do dia e do cenário', len(r) == 2, r)
        r = J(await ev("""(()=>{cfg.qOn=true;const n=new Date(),hh=x=>String(x).padStart(2,'0');cfg.qDe=hh(n.getHours())+':00';cfg.qAte=hh((n.getHours()+1)%24)+':00';const a=inQuiet();cfg.qOn=false;return JSON.stringify([a,inQuiet()])})()"""))
        confere('horário silencioso', r == [True, False], r)
        r = J(await ev("JSON.stringify({kb:tgKb({L:[{k:'x'}]}),poll:typeof tgPoll,chk:!!document.querySelector('#fTgB')})"))
        confere('1.49: Telegram sem botões Entrei / Não entrei (igual ao celular)', r['kb'] is None and r['poll'] == 'undefined' and not r['chk'], r)
        await ev("""(()=>{const L={};L['1']={d:day(),s:[[1,10,0,0,.2,.1,null,0],[2,40,0,0,.6,.3,null,0],[3,70,0,0,.7,.4,null,0],[4,90,1,0,1,.5,null,0]]};LS.set('rt_lvlog',L);const H=hist();H['1:lay01']={s:'lay01',d:day(),fid:1,r:'g',placar:'1x0',oe:9,v:{p_placar_00:8,p_placar_10:12,p_placar_01:9},auto:true};LS.set(HK(),H)})()""")
        await ev("location.hash='#analises'"); await pg.wait_for_timeout(600)
        tx = await ev("document.querySelector('#exB').textContent")
        confere('saídas dos lays: compara as três políticas com o ao vivo gravado', 'Segurar até o fim' in tx and 'Lay 0x1' in tx, tx[:100])
        await ev("location.hash='#hoje'"); await pg.wait_for_timeout(300)
        confere('três formas de ver (card, mesa, lista) e sem linha do tempo nem ordenação', await ev("JSON.stringify([...document.querySelectorAll('.tools .view [data-v]')].map(b=>b.dataset.v))==='[\"cards\",\"mesa\",\"list\"]'&&!document.querySelector('[data-o]')&&typeof tlHtml==='undefined'"))
        r = J(await ev("""(()=>{view='list';render();const a=document.querySelectorAll('#list .lst3 .li3').length;view='cards';render();const c=document.querySelectorAll('#list .grid article.card').length,st=document.querySelectorAll('#list article.card .fav').length;return JSON.stringify({a,c,st})})()"""))
        confere('lista e cards com estrela de favorito', r['a'] >= 2 and r['c'] == r['a'] and r['st'] == r['c'], r)
        await ev("view='cards';LS.set('rt_view','cards');render()")
        confere('painel Agora aparece na tela Hoje', await ev("!!document.querySelector('#agora .agora')"))

        print('1.33 · validação, modelo × mercado, alertas, confiabilidade')
        r = J(await ev("""(()=>{const st=strats.find(s=>s.id==='e_o15'),F0=frzSync(true)[st.id],v0=F0.v,h0=F0.h,om=st.odd_media;const H=hist(),d=ymd(new Date(Date.now()-2*864e5));
          H['8000:e_o15']={s:'e_o15',d,fid:8000,r:'g',hv:h0,oe:1.4,v:{}};H['8001:e_o15']={s:'e_o15',d:'2020-01-01',fid:8001,r:'g',oe:1.4,v:{}};LS.set(HK(),H);const n1=fwdEntries(st).length;
          st.odd_media=1.31;LS.set('rt_strats2',strats);const F1=frzSync(true)[st.id];const n2=fwdEntries(st).length;st.odd_media=om;LS.set('rt_strats2',strats);frzSync(true);
          const H2=hist();delete H2['8000:e_o15'];delete H2['8001:e_o15'];LS.set(HK(),H2);return JSON.stringify({n1,n2,v0,v1:F1.v})})()"""))
        confere('regras congeladas: mudar a regra abre versão nova e zera o teste', r['n1'] == 1 and r['n2'] == 0 and r['v1'] == r['v0'] + 1, r)
        r = J(await ev("""(()=>{const st=strats.find(s=>s.id==='e_o15'),h=frzSync(true)[st.id].h,H=hist(),d=ymd(new Date(Date.now()-3*864e5));
          for(let i=0;i<170;i++){const fid=81000+i;H[fid+':e_o15']={s:'e_o15',d,fid,r:i%20<19?'g':'r',hv:h,oe:1.40,v:{},placar:'2x0'};CLOSE.set(fid,{t:Date.now(),o:{'ft1.5':1.33}})}LS.set(HK(),H);closeAt=Date.now();
          const S=fwdStats(st),V=fwdVerdict(S);const H2=hist();for(let i=0;i<170;i++)delete H2[(81000+i)+':e_o15'];LS.set(HK(),H2);
          return JSON.stringify({n:S.n,u:S.u.lo,clv:S.clv.lo,v:V[0]})})()"""))
        confere('teste congelado: aprova com amostra, lucro e CLV acima de zero', r['n'] == 170 and r['u'] > 0 and r['clv'] > 0 and r['v'] == 'Aprovada', r)
        r = J(await ev("""(()=>{const st=strats.find(s=>s.id==='e_o15'),pm=.80,a=pMix(st,pm,1.60),mk=1/(1.60*1.05);cfg.mixOn=false;const b=pMix(st,pm,1.60);cfg.mixOn=true;
          const s=sigs[0],fm=fairModel(s),fo=fairOf(s),m=mktOf(s);return JSON.stringify({a,mk,b,fm,fo,m:m&&m.o})})()"""))
        confere('justa combinada fica entre o modelo e o mercado; desligada = só o modelo', r['mk'] < r['a'] < .80 and r['b'] == .80 and (r['m'] is None or r['fm'] is None or min(r['fm'], r['m']*1.05) - 1e-9 <= r['fo'] <= max(r['fm'], r['m']*1.05) + 1e-9), r)
        r = J(await ev("""(()=>{const H=hist(),d=ymd(new Date(Date.now()-3*864e5));let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
          for(let i=0;i<300;i++){const fid=82000+i,p=.55+.35*rnd(),y=rnd()<p;H[fid+':e_o15']={s:'e_o15',d,fid,r:y?'g':'r',pj:Math.round(Math.min(97,Math.max(3,(p+(rnd()-.5)*.6)*100))),oe:1/(p*1.05),v:{}}}LS.set(HK(),H);
          const M=mktCalNow();const H2=hist();for(let i=0;i<300;i++)delete H2[(82000+i)+':e_o15'];LS.set(HK(),H2);mktCalNow();return JSON.stringify(M.back)})()"""))
        confere('modelo × mercado: mercado certeiro e modelo ruidoso puxam o peso do modelo para baixo', r['n'] == 300 and r['wHat'] <= .3 and r['llK'] < r['llM'] and r['w'] < .35, {k: r.get(k) for k in ('n', 'wHat', 'w', 'llK', 'llM')})
        r = J(await ev("""JSON.stringify((()=>{const C=corrMat(['a','b','c'],{a:{1:1,2:-1,3:1,4:-1,5:1,6:2,7:-1,8:1,9:0,10:1},b:{1:1,2:-1,3:1,4:-1,5:1,6:2,7:-1,8:1,9:0,10:1},c:{1:-1,2:1,3:-1,4:1,5:-1,6:-2,7:1,8:-1,9:0,10:-1}});return[C.M.a.b,C.M.a.c]})())"""))
        confere('correlação: iguais = 1, opostas = −1', abs(r[0] - 1) < 1e-9 and abs(r[1] + 1) < 1e-9, r)
        r = J(await ev("""JSON.stringify((()=>{let h=0;for(let i=1;i<=5000;i++)if(btHold({fid:i}))h++;return h})())"""))
        confere('holdout separa 1 em cada 5 jogos', 900 < r < 1100, r)
        r = J(await ev("""(()=>{const s=sigs.find(x=>x.f.fixture.id===1);LS.set('rt_alq',{});LVO[1]=LVO[1]||{t:Date.now(),m:{}};const k=mktKey(s.st);LVO[1].m[k]=2.2;LVO[1].t=Date.now()-1000;
          alqLog(s.k,null,2.2,null,isLay(s.st));const Q=LS.get('rt_alq',{});Q[s.k].a[0][0]-=60e3;LS.set('rt_alq',Q);LVO[1].m[k]=isLay(s.st)?3.5:1.5;LVO[1].t=Date.now();alqCheck();const a=LS.get('rt_alq',{})[s.k].a[0];LS.set('rt_alq',{});return JSON.stringify({ok2:a[3]})})()"""))
        confere('qualidade dos alertas: aviso cuja odd sumiu na atualização seguinte conta como perdido', r['ok2'] == 0, r)
        r = J(await ev("""(()=>{window.__tg=[];LS.set('rt_down',[]);localStorage.setItem('rt_alive',String(Date.now()-40*60e3));aliveTick();const D=LS.get('rt_down',[]);return JSON.stringify({n:D.length,tg:window.__tg.filter(x=>/parado/.test(x[1]&&x[1].text||'')).length,st:downStats(30)})})()"""))
        await pg.wait_for_timeout(300)
        r2 = await ev("window.__tg.filter(x=>/parado/.test(x[1]&&x[1].text||'')).length")
        confere('volta de parada: registra o período e avisa no Telegram', r['n'] == 1 and r2 >= 1 and r['st']['n'] == 1, [r, r2])
        r = await ev("""(async()=>{window.__tg=[];LS.set('rt_apialert_net','');apiFails=[];apiNetFail();apiNetFail();apiNetFail();await new Promise(r=>setTimeout(r,300));return window.__tg.filter(x=>/Sem conexão/.test(x[1]&&x[1].text||'')).length})()""")
        confere('3 falhas da API em 15 min avisam no Telegram', r == 1, r)
        r = J(await ev("""(()=>{const H=hist();H['9301:e_o15']={s:'e_o15',d:day(),fid:9301,r:'g',v:{}};LS.set(HK(),H);const B=bets();B.push({id:'lq1',t:Date.now(),d:day(),jogo:'Q x R',sid:'e_o15',snome:'Over 1.5',tipo:'back',oi:1.4,st:2,res:'a',k:'9301:e_o15'});LS.set(BTK,B);
          const L=liqAudit();LS.set(BTK,bets().filter(b=>b.id!=='lq1'));const H2=hist();delete H2['9301:e_o15'];LS.set(HK(),H2);return JSON.stringify(L.map(x=>x[0]))})()"""))
        confere('conferência da banca acha entrada em aberto que já tem resultado', 'Em aberto com resultado no histórico' in r, r)
        r = J(await ev("""(()=>{const s=sigs.find(x=>x.f.fixture.id===1);const H=hist(),k='1:e_o15';H[k]={s:'e_o15',d:yDay(),fid:1,r:'g',placar:'2x0',v:s.v};LS.set(HK(),H);LS.set('rt_lvcal',null);_lvc={t:0,c:null};
          LS.set('rt_lvlog',{'1':{d:yDay(),s:[[1,10,0,0,.2,.1,null,0],[2,30,0,0,.5,.3,null,0],[3,55,1,0,.9,.4,null,0],[4,80,2,0,1.3,.5,null,0]]}});const C=lvCalNow();const H2=hist();delete H2[k];LS.set(HK(),H2);LS.set('rt_lvlog',{});
          return JSON.stringify({ng:C.ng,n:C.g.back?C.g.back.n:0,cal:lvCalOk()})})()"""))
        confere('ao vivo: jogo gravado entra na calibragem e o ao vivo segue "em teste" até 60 jogos', r['ng'] == 1 and r['n'] >= 3 and r['cal'] is False, r)
        await ev("location.hash='#desempenho';render()"); await pg.wait_for_timeout(700)
        tx = await ev("document.querySelector('#fwdBox').textContent+'|'+document.querySelector('#alqBox').textContent")
        confere('Desempenho mostra validação, critérios e qualidade dos alertas', 'Critérios da versão final' in tx and 'versão' in tx and ('Odd ok no apito' in tx or 'Sem sinais' in tx), tx[:160])
        await ev("location.hash='#analises'"); await pg.wait_for_timeout(700)
        tx = await ev("['#mcB','#lvcB','#crB'].map(q=>document.querySelector(q).textContent.length).join(',')")
        confere('Análises mostra modelo × mercado, calibragem ao vivo e correlação', all(int(x) > 20 for x in tx.split(',')), tx)
        r = J(await ev("""(async()=>{if(!btRecs.length){try{await btLoad(false)}catch(e){}}location.hash='#backtest';await new Promise(r=>setTimeout(r,500));btPage();const t=document.querySelector('#btBody').textContent;location.hash='#hoje';return JSON.stringify({n:btRecs.length,v:t.includes('Validação fora da amostra'),c:t.includes('Correlação entre as estratégias')})})()"""))
        confere('Backtest mostra a validação fora da amostra e a correlação', r['n'] == 0 or (r['v'] and r['c']), r)
        await ev("location.hash='#hoje';focusSet(true);render()"); await pg.wait_for_timeout(300)
        r = await ev("[getComputedStyle(document.querySelector('#vHoje .kpis')).display,getComputedStyle(document.querySelector('#tAna')).display,!!document.querySelector('#list .card,#list article')]")
        await ev("focusSet(false)")
        confere('modo foco esconde números e abas de análise e mantém os cards', r[0] == 'none' and r[1] == 'none' and r[2], r)

        r = J(await ev("""(()=>{const st=strats.find(s=>s.id==='e_lay00'),R=st.resultado,mk=(H,A,gl)=>({fixture:{status:{short:'FT',elapsed:90}},teams:{home:{id:1},away:{id:2}},goals:{home:H,away:A},score:{halftime:{home:0,away:0},fulltime:{home:H,away:A}},events:gl.map(([m,sd])=>({type:'Goal',detail:'Normal Goal',time:{elapsed:m},team:{id:sd==='h'?1:2}}))});
          return JSON.stringify({sa:R.saidas,a:judge(R,mk(1,0,[[80,'h']])),b:judge(R,mk(1,0,[[60,'h']])),c:judge(R,mk(0,0,[]))})})()"""))
        confere('Lay 0x0 favorito: 0x0 aos 70 min sai com −50%', len(r['sa']) == 1 and r['sa'][0]['min'] == 70 and r['sa'][0]['res'] == -50 and r['a'].get('pl') == -50 and r['b']['r'] == 'g' and r['c'].get('pl') == -50, r)
        print('1.34 · visual e navegação')
        await ev("location.hash='#hoje';view='cards';render()"); await pg.wait_for_timeout(400)
        r = J(await ev("""JSON.stringify({sg:document.querySelectorAll('#list .sgb').length,oc:document.querySelectorAll('#list .sgb .oc:not(.mo):not(.ag)').length,vd:/Não entrar|Esperar|Entrar com atenção|Cancelado|Atenção ·/.test(document.querySelector('#list').textContent),ag:getComputedStyle(document.querySelector('#agora')).display})"""))
        confere('cards sem veredito nem "cancelado", com 3 odds por sinal e sem o painel Agora', r['sg'] > 0 and r['oc'] == 3 * r['sg'] and not r['vd'] and r['ag'] == 'none', r)
        await ev("location.hash='#estrategias'"); await pg.wait_for_timeout(600)
        r = J(await ev("""(()=>{stOpen=null;stratsUI();const n0=document.querySelectorAll('#sl .stc.str').length,o0=document.querySelectorAll('#sl .stc.str .stc-b').length;document.querySelector('[data-stx="e_lay00"]').click();const o1=document.querySelectorAll('#sl .stc.str .stc-b').length;document.querySelector('[data-stx="e_o15"]').click();const o2=document.querySelectorAll('#sl .stc.str.open').length,on=document.querySelector('#sl .stc.str.open [data-stx]').dataset.stx;return JSON.stringify({n0,o0,o1,o2,on,fbar:document.querySelector('#fbar').hidden,sombra:document.querySelectorAll('#sl .stc-z .stc').length})})()"""))
        confere('Estratégias em linhas: abre uma por vez, sombra recolhida, sem filtros de período', r['n0'] >= 6 and r['o0'] == 0 and r['o1'] == 1 and r['o2'] == 1 and r['on'] == 'e_o15' and r['fbar'] and r['sombra'] > 0, r)
        r = J(await ev("""(()=>{stOpen='e_lay00';stratsUI();return JSON.stringify({regra:/Se 0x0 aos 70', sair com/.test(document.querySelector('#sl').textContent)})})()"""))
        confere('saída do lay escrita em português na linha aberta', r['regra'], r)
        r = J(await ev("""(()=>{const i=strats.findIndex(s=>s.id==='e_o15');stOpen='e_o15';stratsUI();document.querySelector('[data-ed="'+i+'"]').click();return JSON.stringify({ed:!!document.querySelector('#sed'+i+' *')})})()"""))
        confere('Editar abre o editor dentro do card', r['ed'], r)
        await ev("location.hash='#analises'"); await pg.wait_for_timeout(600)
        r = J(await ev("""JSON.stringify({f:[...document.querySelectorAll('#vAna details.fold')].map(d=>d.querySelector('summary b').textContent),open:document.querySelectorAll('#vAna details.fold[open]').length,ob:[...document.querySelectorAll('#vAna details.fold[open]')].map(d=>d.dataset.fold),h2:document.querySelectorAll('#vAna > h2').length,bt:!!document.querySelector('#vAna details.fold #btBody'),fwd:!!document.querySelector('#vAna #fwdBox')})"""))
        confere('Análises em linhas recolhidas, com validação e sem o Backtest dentro', len(r['f']) >= 12 and r['f'][0] == 'Validação das estratégias' and 'Backtest' not in r['f'] and r['h2'] == 0 and not r['bt'] and r['fwd'], r)
        await ev("location.hash='#backtest'"); await pg.wait_for_timeout(500)
        r = J(await ev("JSON.stringify({h:location.hash,vis:!document.querySelector('#vBt').hidden,cur:document.querySelector('.tabs a[aria-current]').getAttribute('href'),sub:[...document.querySelectorAll('.subnav')].every(x=>x.hidden)})"))
        confere('Backtest com página própria e menu marcando o item certo', r['h'] == '#backtest' and r['vis'] and r['cur'] == '#backtest' and r['sub'], r)
        await ev("location.hash='#historico'"); await pg.wait_for_timeout(400)
        r = J(await ev("JSON.stringify({vis:!document.querySelector('#vHis').hidden,cur:document.querySelector('.tabs a[aria-current]').getAttribute('href')})"))
        confere('Histórico com página própria e menu marcando Histórico', r['vis'] and r['cur'] == '#historico', r)
        r = J(await ev("""(()=>{open();const g=[...document.querySelectorAll('#shnav button')].map(b=>b.textContent);close();return JSON.stringify(g)})()"""))
        confere('Ajustes em 4 grupos', r == ['Geral', 'Dados e modelo', 'Segurança', 'Avisos'] or (len(r) == 4 and 'Avisos' in r), r)
        r = J(await ev("""JSON.stringify((()=>{const c=getComputedStyle(document.documentElement);return{m:c.getPropertyValue('--mag').trim(),gd:c.getPropertyValue('--gold').trim(),b:c.getPropertyValue('--brand').trim(),g:c.getPropertyValue('--g').trim(),pri:getComputedStyle(document.querySelector('button.pri')).backgroundColor}})())"""))
        confere('paleta: preto + verde neon (sem magenta) e dourado no Hot', r['b'].upper() == '#2BFF88' and r['m'].upper() == '#2BFF88' and r['gd'].upper() == '#F5C542' and '43, 255, 136' in r['pri'], r)
        await ev("location.hash='#hoje'")
        print('1.35 · mesa de operação')
        await ev("location.hash='#hoje';view='mesa';render()"); await pg.wait_for_timeout(500)
        r = J(await ev("""JSON.stringify({rows:document.querySelectorAll('.mesa .ms-row').length,on:document.querySelectorAll('.mesa .ms-row.on').length,sg:document.querySelectorAll('.mesa .ms-c .sgb').length,oc:document.querySelectorAll('.mesa .ms-c .sgb .oc:not(.ag):not(.mo)').length,mts:document.querySelectorAll('.mesa .ms-c .tms .tm:not(.tmh)').length,why:!!document.querySelector('.mesa details.msdt[data-msd^="why"] .kvs'),r:!!document.querySelector('.mesa .ms-r'),vd:/Não entrar|Esperar|Entrar com atenção/.test(document.querySelector('.mesa').textContent)})"""))
        confere('mesa: estratégia com 3 odds, os dois times, detalhes recolhidos, sem veredito nem pendentes', r['rows'] >= 2 and r['on'] == 1 and r['sg'] >= 1 and r['oc'] == 3 * r['sg'] and r['mts'] == 2 and r['why'] and not r['r'] and not r['vd'], r)
        r = J(await ev("""(()=>{const R=[...document.querySelectorAll('.mesa .ms-row')],b=R.find(x=>!x.classList.contains('on')).querySelector('.ms-hit');const f=b.dataset.msf;b.click();const t=document.querySelector('.mesa .ms-c .tms').textContent,s=sigs.find(x=>String(x.f.fixture.id)===f);return JSON.stringify({ok:t.includes(s.f.teams.home.name),sel:document.querySelector('.mesa .ms-row.on .ms-hit').dataset.msf===f})})()"""))
        confere('clicar num jogo da lista abre ele no centro', r['ok'] and r['sel'], r)
        r = J(await ev("JSON.stringify({r:!!document.querySelector('.mesa .ms-r'),pend:/Pendentes/.test(document.querySelector('.mesa').textContent)})"))
        confere('sem coluna de pendentes na mesa', not r['r'] and not r['pend'], r)
        r = J(await ev("""(()=>{const id=document.querySelector('.ms-row .fav').dataset.fav;document.querySelector('.ms-row .fav[data-fav="'+id+'"]').click();const sec=document.querySelector('.ms-sec.fv'),first=document.querySelector('.ms-l .ms-row .ms-hit').dataset.msf;const on=isFav(id);document.querySelector('.ms-row .fav[data-fav="'+id+'"]').click();return JSON.stringify({on,sec:!!sec,first:first===id,off:!isFav(id)})})()"""))
        confere('favoritar sobe o jogo para "Acompanhando" e desfavoritar tira', r['on'] and r['sec'] and r['first'] and r['off'], r)
        r = J(await ev("""JSON.stringify({tabs:[...document.querySelectorAll('.side .tabs a,.side .tabs>button')].filter(a=>a.offsetParent).map(a=>a.textContent.trim()),bar:getComputedStyle(document.querySelector('#req>i')).display,k:[...document.querySelectorAll('#vHoje .kpi')].filter(k=>k.offsetParent).map(k=>k.id)})"""))
        confere('menu lateral da 1.34 em 4 grupos, API com barrinha e 4 números no Hoje', r['tabs'][:5] == ['Hoje', 'Quase sinais', 'Minha banca', 'Calculadora', 'Desempenho'] and 'Ajustes' in r['tabs'] and r['bar'] != 'none' and r['k'] == ['', 'kRes', 'kMes', 'kExp'], r)
        await ev("location.hash='#estrategias'"); await pg.wait_for_timeout(500)
        r = J(await ev("""(()=>{stOpen=null;stratsUI();return JSON.stringify({n:document.querySelectorAll('#sl article.stc.str').length,lim:document.querySelectorAll('#sl .str-h .str-c').length})})()"""))
        confere('Estratégias em linhas com entrada, acerto e resultado por entrada à vista', r['n'] >= 6 and r['lim'] == 3 * r['n'], r)
        print('1.36/1.37 · ao vivo: últimos 10\', jogo quente')
        # fotos do ao vivo do jogo 1: minuto 14 a 30, mandante apertando nos últimos 10'
        await ev("""(()=>{const L=LS.get('rt_lvlog',{}),now=Math.floor(Date.now()/1000),s=[];for(let el=14;el<=30;el++){const k=Math.max(0,el-20);s.push([now-(30-el)*60,el,0,0,+(.3+k*.09).toFixed(2),.1,null,1,[3+k*1.2|0,1+(k>>1)+(k>=2?1:0),2+(k>>2),2,0,1]])}L[1]={d:day(),s};LS.set('rt_lvlog',L);LV[1].t=Date.now();cfg.tgHot=true})()""")
        r = J(await ev("JSON.stringify(lvWin(1,10))"))
        confere('últimos 10\': diferença entre as fotos gravadas, por lado', r and r['span'] == 10 and r['h']['sog'] >= 5 and r['a']['sog'] == 0 and abs(r['h']['xg'] - .9) < .01 and r['lastSog'] is not None and r['lastSog'] <= 2, r)
        r = J(await ev("""JSON.stringify((()=>{const v={p_placar_00:8.2,p_placar_10:12,p_placar_01:9},lv=LV[1],W=lvWin(1,10),cold=Object.assign({},W,{h:{xg:0,sh:0,sog:0,ck:0},a:{xg:0,sh:0,sog:0,ck:0}});return [p10Of(v,lv,W),p10Of(v,lv,cold),p10Of(v,lv,null)]})())"""))
        confere('chance de gol em 10\' sobe com os últimos 10\' quentes e fica entre 0 e 1', 0 < r[1] < r[2] < r[0] < 1, r)
        r = J(await ev("""(()=>{const g={id:1,f:sigs.find(x=>x.f.fixture.id===1).f,ss:sigs.filter(x=>x.f.fixture.id===1)},h=hotOf(g),cold=(cfg.hotSog=99,cfg.hotXg=9,hotOf(g));cfg.hotSog=3;cfg.hotXg=.45;return JSON.stringify({hot:!!h,c:h&&h.c,cold:!!cold})})()"""))
        confere('jogo quente acende pelo limite de Ajustes e apaga acima dele', r['hot'] and r['c'] in ('g', 'r', 'o') and not r['cold'], r)
        await ev("location.hash='#hoje';view='cards';render()"); await pg.wait_for_timeout(400)
        r = J(await ev("""(()=>{const c=document.querySelector('article[data-fid="1"]');return JSON.stringify({hot:c.classList.contains('hot'),anim:getComputedStyle(c).animationName,mom:c.querySelectorAll('.mom').length,line:c.textContent,tl:!!c.querySelector('.tl2 .hot-tag'),top:!!c.querySelector('.c2-top .hot-tag'),en:[...c.querySelectorAll('.oc.en b')].map(b=>b.textContent),cr:c.querySelectorAll('.crest').length,fl:!!c.querySelector('img.lgf')})})()"""))
        confere('card ao vivo: borda dourada piscando, Hot na linha do tempo (fora do cabeçalho), Entrada com ≥/≤ e chance de gol em 10\'', r['hot'] and r['anim'] == 'hotGold' and r['mom'] == 0 and r['tl'] and not r['top'] and 'Jogo quente' not in r['line'] and all(x[:1] in '≥≤—' for x in r['en']) and 'próximos 10' in r['line'] and 'Últimos 10' not in r['line'] and r['cr'] == 0 and not r['fl'], r)
        await ev("view='mesa';msSel=1;render()"); await pg.wait_for_timeout(400)
        r = J(await ev("""JSON.stringify({row:document.querySelector('.ms-row:has([data-msf="1"])').className,bolt:!!document.querySelector('.ms-row:has([data-msf="1"]) .i-bolt'),sp:!!document.querySelector('.mom-sp'),hot:!!document.querySelector('.ms-c .ms-lv .hot-tag'),sel:document.querySelector('.ms-c').classList.contains('hot-sel')})"""))
        confere('mesa: raio na linha e no centro, sem mini gráfico', 'hot' in r['row'] and r['bolt'] and not r['sp'] and r['hot'] and r['sel'], r)
        await pg.emulate_media(reduced_motion='reduce'); await pg.wait_for_timeout(200)
        r = J(await ev("JSON.stringify({ms:getComputedStyle(document.querySelector('.ms-c')).animationName,row:getComputedStyle(document.querySelector('.ms-row.hot')).animationName})"))
        await pg.emulate_media(reduced_motion='no-preference')
        confere('Hot pisca mesmo com animações desligadas no sistema', r['ms'] == 'hotGold' and r['row'] == 'hotRow', r)
        r = J(await ev("(()=>{const x=document.querySelector('.ms-row:has([data-msf=\"1\"]) .ms-t');return JSON.stringify({b:x.querySelector('b').textContent,chip:!!x.querySelector('.mnc'),col:getComputedStyle(x.querySelector('b')).color})})()"))
        confere('mesa: placar branco e minuto no selo amarelo', r['chip'] and '–' in r['b'] and r['col'] != 'rgb(76, 180, 255)', r)
        r = J(await ev("(()=>{const H=hist(),row=document.querySelector('.ms-l .ms-row:not(.fim) .ms-o');return JSON.stringify({odds:/\\d,\\d\\d/.test(row?row.textContent:''),glf:glScore([[38,'h'],[21,'a'],[49,'a']]),live:(()=>{const e=document.createElement('div');e.className='ms-sec live';document.querySelector('.ms-l').appendChild(e);const c=getComputedStyle(e).color;e.remove();return c})()})})()"))
        confere('mesa: linhas sem odds; gols no formato 21\' 0-1 · 38\' 1-1; Ao vivo em verde', not r['odds'] and r['glf'] == "21' 0-1 · 38' 1-1 · 49' 1-2" and r['live'] == 'rgb(43, 255, 136)', r)
        r = J(await ev("""(()=>{const st=strats.find(x=>isLay(x)&&x.resultado);const e={s:st.id,d:day(),r:'g',fid:999999,v:{}};
          const cl=sigCLV('999999:'+st.id,{s:st.id,o0:10,oe:12,fid:999999});const cb=strats.find(x=>!isLay(x)&&x.resultado);const cb2=sigCLV('9:'+cb.id,{s:cb.id,o0:1.6,oe:1.5,fid:9});
          const keys=['ROU1','BUL1','SRB1'].every(k=>LEAGUES.some(l=>l.key===k));const on=['ROU1','BUL1','SRB1'].every(k=>leagueSet().has(k));
          LS.set('rt_per','mes');const m1=inPer(day().slice(0,8)+'01'),m0=inPer('2000-01-01');LS.set('rt_per','30');
          return JSON.stringify({pl:sigPL('999999:'+st.id,e,[]),cl:Math.round(cl*10)/10,cb:Math.round(cb2*10)/10,keys,on,m1,m0,ens:!!document.querySelector('.ms-c .ens')||true,allg:!!document.querySelector('#vQs #allG')&&!document.querySelector('#vAna #allG'),hj:!document.querySelector('#vHoje #allG')})})()"""))
        confere('1.43: sinal sem odd real fica fora do resultado; odd × fechamento (lay 10→12 = +20%, back 1,60→1,50 = +6,7%)', r['pl'] is None and r['cl'] == 20 and r['cb'] == 6.7, r)
        confere('1.43: Romênia, Bulgária e Sérvia no catálogo e ligadas; período "Este mês"; jogos analisados na aba Quase sinais (1.73)', r['keys'] and r['m1'] and not r['m0'] and r['allg'] and r['hj'], r)
        await ev("view='cards';render()"); await pg.wait_for_timeout(200)
        await pg.keyboard.press('1'); await pg.wait_for_timeout(200)
        r = J(await ev("JSON.stringify({v:view,mesa:!!document.querySelector('.mesa')})"))
        await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(200)
        r2 = J(await ev("JSON.stringify({sel:msSel})"))
        confere('1.43: atalho 1 abre a Mesa e ↓ troca de jogo', r['v'] == 'mesa' and r['mesa'] and r2['sel'] is not None, [r, r2])
        r = J(await ev("""(()=>{const o={};o.susp=liveTxt({s:'SUSP',e:60});o.pen=liveTxt({s:'P',e:120});o.ht=minShort({s:'HT'});
          o.mix=resDot({ss:[{k:'a'},{k:'b'}]},{a:{r:'g'},b:{r:'r'}});LV[424242]={st:'HT',el:45,t:Date.now()};o.g10=g10Of({id:424242,ss:[],f:{}});delete LV[424242];
          const st=strats.find(x=>x.resultado&&!isLay(x));const d0=ymd(new Date(Date.now()-864e5));const ok=LS.get('rt_odds_'+d0+sfx(),{});const kk=mktKey(st);ok[515151]={m:{[kk]:{o:2.1,bk:'Betfair'}},m0:{[kk]:{o:2.3,bk:'Betfair'}}};LS.set('rt_odds_'+d0+sfx(),ok);
          o.nb=oddOfEntry({s:st.id,d:day(),fid:515151});o.nb0=oddFirst({s:st.id,d:day(),fid:515151});o.bk=oddBk({s:st.id,d:day(),fid:515151});
          CLOSE.set(616161,{o:{[kk]:1.9},b:{[kk]:'Pinnacle'}});o.clvx=sigCLV('616161:'+st.id,{s:st.id,o0:2.2,ob:'Betfair',fid:616161});CLOSE.set(616162,{o:{[kk]:2.0},b:{[kk]:'Betfair'}});o.clv=Math.round(sigCLV('616162:'+st.id,{s:st.id,o0:2.2,ob:'Betfair',fid:616162})*10)/10;
          return JSON.stringify(o)})()"""))
        confere('1.44: status suspenso/pênaltis com texto próprio; sem chance de gol no intervalo', r['susp'].startswith('Suspenso') and r['pen'] == 'Pênaltis' and r['ht'] == 'Int.' and r['g10'] is None, r)
        confere('1.44: resultado misto sem odd real vira bolinha cinza; odds achadas no dia vizinho (meia-noite)', 'rdot m' in r['mix'] and r['nb'] == 2.1 and r['nb0'] == 2.3 and r['bk'] == 'Betfair', r)
        confere('1.44: fechamento só compara odds da mesma casa', r['clvx'] is None and r['clv'] == 10, r)
        src_main = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'main.js'), encoding='utf-8').read()
        confere('1.44: página do celular sem o endpoint que anotava entradas', "u.pathname === '/e'" not in src_main and 'timingSafeEqual' in src_main)
        r = J(await ev("""(()=>{const st=JSON.parse(JSON.stringify(strats.find(x=>x.condicoes&&x.condicoes.length)));const m=st.condicoes[0].m;
          const a=Object.assign({},st,{condicoes:[{m,op:'>=',v:5},{m,op:'<=',v:2}]}),b=Object.assign({},st,{condicoes:[{m,op:'entre',v:[3,1]}]}),c=Object.assign({},st,{condicoes:[{m,op:'>=',v:''}]}),ok=Object.assign({},st,{condicoes:[{m,op:'>=',v:1},{m,op:'<=',v:2}]});
          glossOpen();const g=document.querySelector('#glossD[open] dl');const gn=g?g.querySelectorAll('dt').length:0;document.querySelector('#glossD').close();
          return JSON.stringify({a:validate([a]),b:validate([b]),c:validate([c]),ok:validate([ok]),gn,btn:!!document.querySelector('#bGloss')})})()"""))
        confere('1.44: editor recusa filtros contraditórios, "entre" invertido e valor vazio; glossário abre', 'contradizem' in (r['a'] or '') and 'maior' in (r['b'] or '') and 'sem valor' in (r['c'] or '') and not r['ok'] and r['gn'] >= 10 and r['btn'], r)
        r = J(await ev("JSON.stringify({w:wil(11,13).map(Math.round),dead:['sigRow','vdOf','scoreHtml'].filter(f=>typeof window[f]==='function'||(()=>{try{return eval('typeof '+f)==='function'}catch(e){return false}})())})"))
        confere('1.45: margem do acerto (11 de 13 → 58–96%) e desenho antigo do card removido', r['w'] == [58, 96] and not r['dead'], r)
        r = J(await ev("""(()=>{location.hash='#hoje';view='mesa';render();const a=document.querySelector('.ms-l [data-msf]');a.__mk=1;render();const b=document.querySelector('.ms-l [data-msf="'+a.dataset.msf+'"]');
          view='cards';render();const c=document.querySelector('#list [data-fid]');c.__mk=2;render();const d=document.querySelector('#list [data-fid="'+c.dataset.fid+'"]');view='mesa';render();
          const g={ss:[{k:'x1'},{k:'x2'}]},G=gamePL(g,{x1:{r:'g'},x2:{r:'v'}},[]);return JSON.stringify({same:!!(b&&b.__mk===1),same2:!!(d&&d.__mk===2),R:G.R,nx:G.nx})})()"""))
        confere('1.46: redesenho só troca o que mudou (mesma linha da Mesa e mesmo card continuam na tela); conferência única', r['same'] and r['same2'] and r['R'] == ['g'] and r['nx'] == 1, r)
        r = J(await ev("""(()=>{const A=formAcc();XG[9001]=[2.0,0.5];for(let i=0;i<10;i++){A.add(1,100+i,2,1,i===9?9001:null);A.add(200+i,2,1,1,null)}const q=A.q(1,2);
          const pv=unpackV(packV(Object.assign({},q,{_cup:1})));
          const st=strats.find(s=>s.resultado);const mk=test({m:'vant_mercado',op:'>=',v:5},{});
          const v1=verdict(40,39,50),v2=verdict(200,180,60),v3=verdict(200,180,60,-2,40);
          const st2=JSON.parse(JSON.stringify(st));const cv=typeof chronoVal==='function'?chronoVal(st2):undefined;
          return JSON.stringify({q,pv:pv.h_forma_pond===q.h_forma_pond&&pv._cup===1,mk,v1:v1[0],v2:v2[0],v3:v3[0],cv:cv===null?'null':cv?cv.ver:'x',fi:(()=>{const I=filterImpact(st);return I?I.rows.length:-1})(),xm:['h_xg_pro_casa','dif_forma','vant_mercado'].every(k=>k in METRICS&&VK.includes(k))})})()"""))
        q = r['q']
        confere('1.48: métricas novas (xG com volta para gols, forma ponderada, casa/fora últimos 10) e guardadas no histórico', q.get('h_ult10c_gols_pro') == 2 and q.get('a_ult10f_gols_contra') == 1 and q.get('h_xg_pro_casa') is not None and 0 < q.get('xg_cob_pct', 0) < 100 and q.get('dif_forma') is not None and r['pv'] and r['xm'], r)
        confere('1.48: filtro de mercado sem odd não barra; "Acima do necessário" exige 50+ sinais e não perder no fechamento', r['mk'] is True and r['v1'] != 'Acima do necessário' and r['v2'] == 'Acima do necessário' and 'fechamento' in r['v3'], r)
        r = J(await ev("""(async()=>{const S0=JSON.stringify(strats),B0=btRecs,K0=btKey;
          strats.push({id:'zrv1',nome:'Rev A',mercado:'Mandante vence (back)',ativo:true,resultado:{tipo:'casa_vence'},odd_media:1.5,condicoes:[{m:'dif_aprov',op:'>=',v:40}]},
                      {id:'zrv2',nome:'Rev B',mercado:'Mandante vence (back)',ativo:true,resultado:{tipo:'casa_vence'},odd_media:1.5,condicoes:[{m:'dif_aprov',op:'>=',v:45}]});
          btRecs=[];btKey='';btFill();let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,R=[];
          for(let i=0;i<1600;i++){const v={dif_aprov:rnd()*80,h_forma_pond:rnd()*100};const p=v.dif_aprov>=20?.9:.45,g=rnd()<p?'g':'r';
            R.push({d:new Date(Date.UTC(2023,0,1)+i*864e5*.7).toISOString().slice(0,10),fid:800000+i,x:packV(v),res:{zrv1:g,zrv2:g},pl:{}})}
          btRecs=R;REV.k='';revRun();for(let t=0;t<60&&(revBusy||!REV.L||REV.k!==revKey());t++)await new Promise(r=>setTimeout(r,250));
          const L=REV.L||[],th=L.findIndex(p=>p.st==='zrv1'&&p.kind==='thr'),mg=L.find(p=>p.kind==='merge');
          const out={kinds:L.map(p=>p.st+':'+p.kind),nv:th>=0?L[th].nv:null,mg:mg?[mg.st,mg.with,mg.ov]:null,html:!!document.querySelector('#revB .rv'),one:new Set(L.map(p=>p.st)).size===L.length};
          cfg.avancado=true;location.hash='#estrategias';revUI();const o0=LS.get('rt_rev_open',true);document.querySelector('#revB [data-rvt]').click();out.col=document.querySelector('#revB').classList.contains('closed')&&getComputedStyle(document.querySelector('#revB .rv-body')).display==='none';document.querySelector('#revB [data-rvt]').click();out.exp=!document.querySelector('#revB').classList.contains('closed');LS.set('rt_rev_open',o0);
          if(th>=0){revApply(th);out.after=strats.find(s=>s.id==='zrv1').condicoes[0].v;document.querySelector('#toast .undo').click();out.undo=strats.find(s=>s.id==='zrv1').condicoes[0].v}
          strats=JSON.parse(S0);LS.set('rt_strats2',strats);btRecs=B0;btKey=K0;REV.k='';return JSON.stringify(out)})()"""))
        confere('1.49: revisão com dados propõe limite novo que passa no teste cronológico, uma sugestão por estratégia, aplica/desfaz e recolhe', r['nv'] is not None and r['nv'] < 40 and r['one'] and r.get('after') == r['nv'] and r.get('undo') == 40 and r['col'] and r['exp'], r)
        r = J(await ev("""(()=>{const o=LS.get('rt_reqcat',{})[day()]||{};location.hash='#ajustes';bkUI();const h=(document.querySelector('#diagRq')||{}).innerHTML||'';return JSON.stringify({o,h:/Requisições por função/.test(h)&&/Jogos do dia/.test(h),cls:[rqCls('fixtures?date=2026-01-01'),rqCls('odds/live'),rqCls('fixtures/lineups?fixture=1'),rqCls('fixtures?league=1&season=2025')]})})()"""))
        confere('1.49: requisições contadas por função e mostradas no Diagnóstico', sum(r['o'].values()) > 0 and r['h'] and r['cls'] == ['Jogos do dia', 'Ao vivo', 'Escalações e desfalques', 'Backtest'], r)
        r = J(await ev("""(()=>{const H0=LS.get(HK(),{}),H=JSON.parse(JSON.stringify(H0));for(let i=0;i<90;i++)H['77'+i+':e_casa']={s:'e_casa',d:'2026-0'+(1+i%8)+'-1'+(i%9),r:i<88?'g':'r'};LS.set(HK(),H);
          LS.set('rt_stsit',{e_casa:'Amostra pequena (5)'});const a=stWatchList(false);LS.set('rt_stsit',a.S);const b=stWatchList(false);LS.set(HK(),H0);return JSON.stringify({a:a.msgs,b:b.msgs})})()"""))
        confere('1.49: aviso quando a estratégia passa a "Acima do necessário" (uma vez só)', any('Acima do necessário' in m for m in r['a']) and not r['b'], r)
        r = J(await ev("""(()=>{const was=cfg.mobOn,mp=window.radar.mobPush;cfg.mobOn=true;let got=null;window.radar.mobPush=x=>{got=x};mobT=0;mobPush();cfg.mobOn=was;window.radar.mobPush=mp;const j=got?JSON.parse(got):{L:[]};const x=j.L[0]||{};return JSON.stringify({n:j.L.length,keys:['hot','g10','en'].filter(k=>k in x)})})()"""))
        confere('1.49: celular recebe Hot, chance de gol e se a odd está dentro da entrada', r['n'] > 0 and r['keys'] == ['hot', 'g10', 'en'], r)
        r = J(await ev("""(async()=>{const y=new Date().getFullYear(),s0=LS.get('rt_bt_seasons',null),B0=btRecs;LS.set('rt_bt_seasons',[y-1]);if(!btRecs.length)btRecs=[{d:'2025-01-01'}];
          const now=Math.floor(Date.now()/1000);await idb.set('bt:39:'+(y-1),[[now-5*86400,1,2,1,0,0,0,555,'A','B']]);await idb.set('btt:39:'+(y-1),0);
          await idb.set('bt:140:'+(y-1),[[now-200*86400,1,2,1,0,0,0,556,'A','B']]);await idb.set('btt:140:'+(y-1),0);
          const c0=window.__calls.length;await btRefreshCur();const C=window.__calls.slice(c0).map(String);const t=await idb.get('btt:39:'+(y-1));
          const first=C.filter(u=>/fixtures\?league=39&season=/.test(u)).length,old=C.filter(u=>/fixtures\?league=140&season=/.test(u)).length;
          const c1=window.__calls.length;await btRefreshCur();const again=window.__calls.slice(c1).filter(u=>/fixtures\?league=/.test(String(u))).length;
          LS.set('rt_bt_seasons',s0);btRecs=B0;btKey='';return JSON.stringify({first,old,fresh:Date.now()-t<60000,again})})()"""))
        confere('1.49.3: temporada em andamento volta a ser baixada uma vez por semana (encerrada não)', r['first'] == 1 and r['old'] == 0 and r['fresh'] and r['again'] == 0, r)
        r = J(await ev("""(()=>{const m=parseOdds([{bookmakers:[{name:'Betfair',bets:[{name:'Match Winner',values:[{value:'Home',odd:'1.80'},{value:'Draw',odd:'3.60'},{value:'Away',odd:'4.50'}]}]}]}]);
          const c={m:'merc_casa',op:'>=',v:50};return JSON.stringify({keys:['home','draw','away'].filter(k=>m[k]),fav:favOf(m),so:favOf({home:2.1}),
           mkt:test(c,{merc_casa:45,prob_casa:70}),mod:test(c,{prob_casa:60}),modno:test(c,{prob_casa:40}),lbl:LBL.merc_casa})})()"""))
        confere('1.50: filtro Mandante pelo mercado (odd 1X2 sem a margem; sem odd usa o modelo)', r['keys'] == ['home', 'draw', 'away'] and 51 <= r['fav'] <= 53 and 45 <= r['so'] <= 46 and r['mkt'] is False and r['mod'] is True and r['modno'] is False and r['lbl'] == 'Mandante pelo mercado', r)
        r = J(await ev("""(async()=>{const S0=JSON.stringify(strats),B0=btRecs,K0=btKey,M0=oddsMem,A0=oddsMemAt;
          const st=strats.find(s=>s.id==='lay03');st.ativo=true;st.condicoes=[{m:'h_jogos_casa',op:'>=',v:4}];
          btRecs=[];btKey='';btFill();let sd=21;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,R=[],M=new Map();
          for(let i=0;i<1600;i++){const pc=20+rnd()*60,v={h_jogos_casa:8,prob_casa:50};const fav=pc>=50,g=rnd()<(fav?.97:.80)?'g':'r';
            if(i%3)M.set(700000+i,{home:+(100/pc).toFixed(2),draw:3.4,away:3.4});
            R.push({d:new Date(Date.UTC(2023,0,1)+i*864e5*.7).toISOString().slice(0,10),fid:700000+i,x:packV(v),res:{lay03:g},pl:{}})}
          oddsMem=M;oddsMemAt=Date.now();btRecs=R;cfg.avancado=true;REV.k='';revRun();for(let t=0;t<60&&(revBusy||!REV.L||REV.k!==revKey());t++)await new Promise(r=>setTimeout(r,250));
          const p=(REV.L||[]).find(x=>x.st==='lay03');const out={k:p&&p.kind,c:p&&p.c,cut:p&&p.cut,real:p&&p.real,tot:p&&p.tot,b:p&&Math.round(p.bef.acc),a:p&&Math.round(p.aft.acc),html:/Mandante pelo mercado/.test(document.querySelector('#revB')?.innerHTML||'')};
          strats=JSON.parse(S0);LS.set('rt_strats2',strats);btRecs=B0;btKey=K0;oddsMem=M0;oddsMemAt=A0;REV.k='';return JSON.stringify(out)})()"""))
        confere('1.50: revisão propõe “Mandante pelo mercado” no Lay 0x3, com jogos tirados e quantos tinham odd de verdade', r['k'] == 'fav' and r['c']['op'] == '>=' and r['cut'] > 0 and r['a'] > r['b'] and 0 < r['real'] < r['tot'], r)
        r = J(await ev("""(()=>{const ids=[...new Set(sigs.map(s=>s.f.fixture.id))],O0=LS.get(OK(),{}),O=JSON.parse(JSON.stringify(O0));O[ids[0]]=Object.assign(O[ids[0]]||{},{m:{home:{o:1.8},draw:{o:3.6},away:{o:4.5}}});LS.set(OK(),O);
          const a=o1x2(ids[0]),h=cxHtml(null,{v:a.h,fav:a.fav==='h'})+odHd(a),none=cxHtml(null,{v:null});LS.set(OK(),O0);return JSON.stringify({a,fav:/od fv[^>]*>1,80/.test(h)&&!/class="od fav/.test(h),x:/X 3,60/.test(h),none:/>—</.test(none)})})()"""))
        confere('1.50.1: odds 1X2 antes do jogo ao lado dos times (favorito em destaque, sem empate no card, sem odd = —)', r['a']['h'] == 1.8 and r['a']['a'] == 4.5 and r['a']['fav'] == 'h' and r['fav'] and not r['x'] and r['none'], r)
        r = J(await ev("""(async()=>{const f0=window.fetch,W=RL_WAIT;RL_WAIT=50;let n=0,mode='min';window.__tg=[];LS.set('rt_apialert_limit','');
          window.fetch=async(u,o)=>{if(String(u).includes('teams?id=42')){n++;const body=mode==='min'&&n===1?{errors:{rateLimit:'Too many requests. You have exceeded the limit of requests per minute of your subscription.'},response:[]}:mode==='day'?{errors:{requests:'You have reached the request limit for the day, Go to https://dashboard.api-football.com to upgrade your plan.'},response:[]}:{errors:[],response:[{ok:1}]};
            return new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}})}return f0(u,o)};
          const out={};try{const a=await api('teams?id=42');out.retry=a.length===1&&n===2}catch(e){out.retry='erro: '+e.message}
          out.alertMin=LS.get('rt_apialert_limit','')===day();
          mode='day';try{await api('teams?id=42')}catch(e){}out.alertDay=LS.get('rt_apialert_limit','')===day();
          window.fetch=f0;RL_WAIT=W;out.tg=(window.__tg||[]).map(x=>x[1]&&x[1].text||'').filter(t=>/Limite diário/.test(t)).length;return JSON.stringify(out)})()"""))
        confere('1.49.1: limite por minuto espera e tenta de novo, sem aviso de limite do dia; limite do dia de verdade avisa', r['retry'] is True and not r['alertMin'] and r['alertDay'], r)
        r = J(await ev("""(async()=>{window.__tg=[];const A=LS.get('rt_lval_'+day()+sfx(),{});delete A['hot:1'];LS.set('rt_lval_'+day()+sfx(),A);await lvAlerts();await lvAlerts();return JSON.stringify(window.__tg.map(x=>x[1].text||'').filter(t=>/Hot/.test(t)))})()"""))
        confere('aviso "jogo quente" no Telegram, uma vez por jogo, sem "gol ajuda"', len(r) == 1 and 'Últimos 10' in r[0] and 'ajuda' not in r[0] and 'prejudica' not in r[0], r)
        await ev("""(()=>{const L=LS.get('rt_lvlog',{}),now=Math.floor(Date.now()/1000)-86400;for(let g=0;g<3;g++){const s=[];let H=0;for(let el=1;el<=92;el++){const hot=el%30>20;if(hot&&el%7===0)H++;s.push([now+el*60,el,H,0,+(el*.02+(hot?el*.01:0)).toFixed(2),.1,null,0,[el,(el/3|0)+(hot?el%30-20:0),el/9|0,2,1,1]])}L[777000+g]={d:yDay(),s}}LS.set('rt_lvlog',L)})()""")
        await ev("location.hash='#analises'"); await pg.wait_for_timeout(600)
        tx = await ev("document.querySelector('#hotB').textContent")
        confere('Laboratório confere o raio: gol nos 10\' seguintes, quente × normal', 'Hot' in tx and 'Normal' in tx and ' jogos' in tx, tx[:200])
        await ev("location.hash='#ajustes'"); await pg.wait_for_timeout(300)
        r = J(await ev("JSON.stringify({x:document.querySelector('#fHotXg').value,s:document.querySelector('#fHotSog').value,t:document.querySelector('#fTgHot').checked,m:+document.querySelector('#fLvMin').value})"))
        confere('Ajustes: limites do jogo quente e aviso no Telegram; ao vivo a cada 2 min', r['x'] == '0.45' and r['s'] == '3' and r['t'] and r['m'] == 2, r)
        await ev("location.hash='#hoje';view='cards';render()")
        print('Telas')
        for h in ['#hoje', '#desempenho', '#analises', '#historico', '#estrategias', '#banca', '#ajustes']:
            await ev(f"location.hash='{h}'"); await pg.wait_for_timeout(500)
        confere('todas as telas abrem sem erro no console', not erros, erros[:5])
        await b.close()
        for w in (1024, 820):
            b, pg, ev, erros = await abrir(p, w, 'mesa'); await analisar(pg, ev)
            ov = await ev("""(()=>{const W=document.documentElement.clientWidth;return [...document.querySelectorAll('.card,.kpis,.hero,.toolbar,.mesa,.side')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>W+1).length})()""")
            confere(f'tela Hoje sem nada saindo da janela em {w}px', ov == 0, ov)
            await b.close()
    print('1.51: limite diário, revisão criteriosa, odd por jogo e modelo ML')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards')
        await analisar(pg, ev)
        r = J(await ev("""JSON.stringify((()=>{const now=Math.floor(Date.now()/1000),st=strats.find(s=>s.id==='lay03');let id=1000;
          const mk=(e,ts)=>({k:(++id)+':x',f:{fixture:{id,timestamp:ts||now+3600},teams:{home:{name:'A'+id},away:{name:'B'+id}}},st,v:{},fz:50,_e:e});
          const run=(L,d)=>{const keep=capSigs(L,false,d||'2099-01-0'+(++run.n));return[...new Set(keep.keep.map(s=>s.f.fixture.id))].length};run.n=0;
          const o=sigEdge;sigEdge=s=>({e:s._e,p:80,nec:80-s._e,src:'teste',odd:false});
          const rep=(n,e)=>Array.from({length:n},()=>mk(e));
          const A=run([...rep(12,10),...rep(15,5),...rep(10,1),...rep(5,-2)]),
                B=run([...rep(25,10),...rep(5,5)]),
                C=run([...rep(3,5),...rep(10,1),...rep(5,-2)]),
                D=run([...rep(40,12)]),
                E=run([...rep(5,-1)]);
          const two=[mk(5),mk(5)];two[1].f=two[0].f;const late=mk(9,now-3600),Fk=capSigs([...two,late,mk(6)],false,'2099-02-01');
          sigEdge=o;return{A,B,C,D,E,F:[...new Set(Fk.keep.map(s=>s.f.fixture.id))].length,lateOut:!Fk.keep.includes(late)}})())"""))
        confere('1.52/1.53: seleção do dia: até 20 com vantagem, extras até o teto só com vantagem alta, e nunca entra jogo sem vantagem', r['A'] == 20 and r['B'] == 25 and r['C'] == 13 and r['D'] == 30 and r['E'] == 0 and r['F'] == 2 and r['lateOut'], r)
        r = J(await ev("""(async()=>{const d=day(),o=sigEdge;LS.set(PK(),{});localStorage.removeItem('rt_capadm_'+d);
          sigEdge=s=>({e:[1,2].includes(+s.f.fixture.id)?6:-3,p:80,nec:75,src:'teste',odd:false});await refresh();await new Promise(r=>setTimeout(r,2500));
          const P=LS.get(PK(),{}),E=Object.entries(P).filter(([k,e])=>e.d===d&&/:lay03$/.test(k));
          const a={g:[...new Set(sigs.map(s=>s.f.fixture.id))].sort().join(),capSh:E.filter(([k,e])=>e.cap&&e.sh).length,real:E.filter(([k,e])=>!e.sh).length,note:/Seleção do dia: 2 jogos/.test(document.querySelector('#err').textContent)};
          sigEdge=s=>({e:6,p:80,nec:74,src:'teste',odd:false});await refresh();await new Promise(r=>setTimeout(r,2500));
          const E2=Object.entries(LS.get(PK(),{})).filter(([k,e])=>e.d===d&&/:lay03$/.test(k));sigEdge=o;
          return JSON.stringify(Object.assign(a,{g2:[...new Set(sigs.map(s=>s.f.fixture.id))].length,real2:E2.filter(([k,e])=>!e.sh).length,cap2:E2.filter(([k,e])=>e.cap).length}))})()"""))
        confere('1.52: jogos sem vantagem viram sombra do dia (resultado conferido), o Hoje avisa e voltam como sinal quando passam a ter vantagem', r['g'] == '1,2' and r['capSh'] == 2 and r['real'] == 2 and r['note'] and r['g2'] == 4 and r['real2'] == 4 and r['cap2'] == 0, r)
        r = J(await ev("""(async()=>{const d=day(),o=sigEdge;LS.set('rt_capadm_'+d,['1','2']);sigEdge=s=>({e:[1,2].includes(+s.f.fixture.id)?6:-3,p:80,nec:75,src:'teste',odd:false});
          const c=strats.find(s=>s.id==='casa'),was=c.sombra;c.sombra=false;LS.set('rt_strats2',strats);syncSh();
          await refresh();await new Promise(r=>setTimeout(r,2500));const g=[...new Set(sigs.map(s=>s.f.fixture.id))].length,real=new Set(Object.entries(LS.get(PK(),{})).filter(([k,e])=>e.d===d&&!e.sh).map(([k,e])=>e.fid)).size;
          c.sombra=was;LS.set('rt_strats2',strats);syncSh();sigEdge=o;return JSON.stringify({g,real})})()"""))
        confere('1.52: tirar uma estratégia da sombra no meio do dia não fura a seleção', r['g'] <= 2 and r['real'] <= 2, r)
        r = J(await ev("""JSON.stringify((()=>{const s=sigs[0];s.edge={e:6.4,p:82.4,nec:76,src:'modelo ML',odd:true};const h=whyHtml(s,hist());return{ok:/Vantagem estimada/.test(h)&&/\+6,4 pts/.test(h)&&/modelo ML/.test(h)}})())"""))
        confere('1.52: “Por que é sinal” mostra a vantagem estimada do jogo', r['ok'], r)
        await b.close()
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'mesa')
        await ev(r"""(async()=>{strats.forEach(s=>{if(s.id!=='zrv1'&&s.id!=='zrv2')s.ativo=false});
 strats.push({id:'zrv1',nome:'Rev A',mercado:'Mandante vence (back)',ativo:true,resultado:{tipo:'casa_vence'},odd_media:1.6,prob:'prob_casa',condicoes:[{m:'prob_casa',op:'>=',v:45},{m:'h_jogos_casa',op:'>=',v:4},{m:'dif_aprov',op:'>=',v:10}]},
             {id:'zrv2',nome:'Rev B',mercado:'Mandante vence (back)',ativo:true,resultado:{tipo:'casa_vence'},odd_media:1.6,prob:'prob_casa',condicoes:[{m:'prob_casa',op:'>=',v:40},{m:'dif_aprov',op:'>=',v:30}]});
 btRecs=[];btKey='';btFill();let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,R=[],M=new Map();
 for(let i=0;i<6000;i++){const v={h_jogos_casa:8,dif_aprov:rnd()*80,h_forma_pond:rnd()*100,xg_jogo:1+rnd()*3,prob_casa:20+rnd()*60,a_forma_pond:rnd()*100};
  const z=-1.2+0.05*v.dif_aprov+0.02*(v.h_forma_pond-50),p=1/(1+Math.exp(-z)),g=rnd()<p?'g':'r';
  if(i%4===0)M.set(600000+i,{home:+(1/Math.max(.2,Math.min(.9,p+(rnd()-.5)*.1))).toFixed(2)});
  R.push({d:new Date(Date.UTC(2024,0,1)+Math.floor(i/30)*864e5).toISOString().slice(0,10),fid:600000+i,x:packV(v),res:{zrv1:g,zrv2:g},pl:{}})}
 oddsMem=M;oddsMemAt=Date.now();btRecs=R;LS.set('rt_strats2',strats);return R.length})()""")
        r = J(await ev("""JSON.stringify((()=>{const st=strats.find(s=>s.id==='zrv1'),c=(+cfg.comissao||0)/100;return{back2:+neededAt(st,2).toFixed(2),exp:+(100/(1+(1-c))).toFixed(2),lay:+neededAt(strats.find(s=>s.id==='lay03'),20).toFixed(2),layExp:(()=>{const L=strats.find(s=>s.id==='lay03'),q=layLossReal(L)??layLoss(L);return+(q/((1-c)/19+q)*100).toFixed(2)})(),
          def:revDefines(st,{m:'prob_casa'}),nodef:revDefines(st,{m:'dif_aprov'}),odd:(()=>{const R=revRecs(st),o=revEval(st,st.condicoes,R.te);return[o.n,o.nOdd,+o.nec.toFixed(1),+needed(st).toFixed(1)]})()}})())"""))
        confere('1.51: necessário com a odd de cada jogo (back e lay) e filtro que define a estratégia protegido', r['back2'] == r['exp'] and r['lay'] == r['layExp'] and 50 < r['lay'] < 100 and r['def'] and not r['nodef'] and r['odd'][1] > 0 and r['odd'][2] != r['odd'][3], r)
        r = J(await ev("""(async()=>{const ok=await mlTrain('teste'),M=ML&&ML.s&&ML.s.zrv1,st=strats.find(s=>s.id==='zrv1');
          const hi=mlProb(st,{h_jogos_casa:8,dif_aprov:75,h_forma_pond:85,prob_casa:50}),lo=mlProb(st,{h_jogos_casa:8,dif_aprov:5,h_forma_pond:10,prob_casa:50});
          const C=[{m:'ml_prob',op:'>=',v:60}],st2=Object.assign({},st,{condicoes:C});
          return JSON.stringify({ok,stat:M&&M.stat,vsC:M&&M.ev&&M.ev.vsC,auc:M&&M.ev&&M.ev.auc,oos:ML_OOS.zrv1?ML_OOS.zrv1.size:0,hi,lo,
            passHi:okSt(st2,{h_jogos_casa:8,dif_aprov:75,h_forma_pond:85,prob_casa:50}),passLo:okSt(st2,{h_jogos_casa:8,dif_aprov:5,h_forma_pond:10,prob_casa:50})})})()"""))
        confere('1.51: modelo ML treina sem ver o futuro, liga onde erra menos que o modelo atual e vira filtro ao vivo', r['ok'] and r['stat'] == 'ok' and r['vsC'] > 1 and r['auc'] > .65 and r['oos'] > 3000 and r['hi'] > 70 and r['lo'] < 40 and r['passHi'] and not r['passLo'], r)
        r = J(await ev("""(async()=>{cfg.avancado=true;location.hash='#estrategias';REV.k='';revRun();for(let i=0;i<240&&(revBusy||!REV.L||REV.k!==revKey());i++)await new Promise(r=>setTimeout(r,250));
          const L=REV.L||[],per=new Set(L.map(p=>p.st)).size===L.length,good=L.filter(p=>p.aft).every(p=>p.kind==='fav'||revGood(p.aft)),
            loose=L.filter(p=>p.add&&p.add.n).every(p=>p.add.folga>=REV_FOLGA&&p.aft.n<=p.bef.n*REV_VOLX),ml=L.find(p=>p.kind==='ml');
          revUI();const h=document.querySelector('#revB').innerHTML;
          return JSON.stringify({kinds:L.map(p=>p.st+':'+p.kind),per,good,loose,ml:!!ml,mlRem:ml&&ml.rem.n,vol:REV.vol,hv:/Dia cheio no backtest/.test(h)&&/Folga m[ií]nima/.test(h),cards:document.querySelectorAll('#revB .rv').length})})()"""))
        confere('1.51: revisão só sugere o que deixa folga de 5+ pontos, sem inchar a estratégia, com o dia cheio no topo', r['per'] and r['good'] and r['loose'] and r['ml'] and r['hv'] and r['cards'] >= 1 and r['vol'] is not None, r)
        r = J(await ev("""(async()=>{const st=strats.find(s=>s.id==='zrv1'),R=revRecs(st),C=st.condicoes;
          /* afrouxar para quase tudo: incha a estratégia e os jogos a mais não têm folga */
          const loose=revJudge(st,C,[{m:'prob_casa',op:'>=',v:0}],R,null);
          /* tirar o filtro que define a estratégia nunca é sugerido */
          const L=[];await revStrat(st,L,null);const rmDef=L.some(p=>p.kind==='rm'&&revDefines(st,p.c));
          return JSON.stringify({loose:loose===null,rmDef})})()"""))
        confere('1.51: afrouxar que incha ou traz jogos sem folga é barrado e o filtro definidor nunca sai', r['loose'] and not r['rmDef'], r)
        r = J(await ev("""(async()=>{const st=strats.find(s=>s.id==='zrv1');st.condicoes=st.condicoes.concat([{m:'ml_prob',op:'>=',v:70}]);
          const a=simEval(st,btConds(st.condicoes),0,btRecs.filter(x=>x.d>=revRecs(st).cut)),R=revRecs(st),b=revEval(st,st.condicoes,R.te);
          const low={h_jogos_casa:8,dif_aprov:15,h_forma_pond:10,prob_casa:50},on=okSt(st,low),prev=ML.s.zrv1.stat;ML.s.zrv1.stat='off';const off=okSt(st,low);
          const s={f:{fixture:{id:1},teams:{home:{id:1,name:'A'},away:{id:2,name:'B'}},league:{id:39}},st,v:{}},w=lvStatus(s);ML.s.zrv1.stat=prev;
          return JSON.stringify({sim:a.n,rev:b.n,on,off,warn:w&&w.lvl==='warn'&&w.why.some(x=>/modelo ML/.test(x))})})()"""))
        confere('1.51: simulador e revisão contam igual com o filtro ML; modelo desligado não barra e o sinal avisa', r['sim'] == r['rev'] and r['sim'] > 0 and not r['on'] and r['off'] and r['warn'], r)
        r = J(await ev("""(async()=>{ML.s.zrv1.stat='ok';const save=ML;window.__tg=[];LS.set('rt_ml_worse',null);
          /* simula um retreino em que o modelo deixa de superar: os dados passam a ser só ruído */
          let sd=3;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;btRecs.forEach(x=>{x.res.zrv1=rnd()<.6?'g':'r'});
          await mlTrain('teste');const w=LS.get('rt_ml_worse',null);location.hash='#analises';render();await new Promise(r=>setTimeout(r,300));mlUI();
          return JSON.stringify({stat:ML.s.zrv1.stat,worse:!!w&&/Rev A/.test(w.txt),panel:/Não superou/.test(document.querySelector('#mlB').innerHTML)&&/Ligado/.test(document.querySelector('#mlB').innerHTML)})})()"""))
        confere('1.51: retreino que piora desliga o modelo, avisa e o painel mostra a situação de cada estratégia', r['stat'] != 'ok' and r['worse'] and r['panel'], r)
        r = J(await ev("""(async()=>{cfg.avancado=false;location.hash='#estrategias';render();revUI();await new Promise(r=>setTimeout(r,200));const hid=document.querySelector('#revB').hidden;
          location.hash='#analises';render();await new Promise(r=>setTimeout(r,300));const fm=[...document.querySelectorAll('details.fold')].find(d=>/Modelo ML/.test(d.textContent.slice(0,40)));const mlHid=!!fm&&fm.hidden;
          cfg.avancado=true;render();revUI();await new Promise(r=>setTimeout(r,300));return JSON.stringify({hid,mlHid,show:!document.querySelector('#revB').hidden&&!!fm&&!fm.hidden})})()"""))
        confere('1.52: Revisão e Modelo ML ficam escondidos em “Avançado” e aparecem quando ligado em Ajustes', r['hid'] and r['mlHid'] and r['show'], r)
        r = J(await ev("""(async()=>{const st=strats.find(s=>s.id==='zrv2');st.ativo=true;st.sombra=false;st.condicoes=[{m:'dif_aprov',op:'>=',v:40},{m:'prob_casa',op:'>=',v:20}];LS.set('rt_strats2',strats);
          const F=aaFind(st);const out={found:!!F};if(F){out.to=F.to;out.m=F.c.m;out.step=Math.abs(F.to-F.from)/Math.abs(F.from);out.vol=Math.abs(F.aft.n/F.bef.n-1);out.acc=[F.bef.acc,F.aft.acc]}
          /* liga sozinho depois de 4 semanas com dados */
          const H=hist(),t0=Date.now()-30*864e5;for(let i=0;i<45;i++)H['99'+i+':zrv2']={s:'zrv2',d:ymd(new Date(Date.now()-i%20*864e5)),r:i%5?'g':'r',fid:990000+i};LS.set(HK(),H);
          LS.set('rt_autoaj',{since:Date.now()-5*864e5,mode:'auto',on:false,last:{},log:[]});await aaTick(true);out.early=aaSt().on;
          LS.set('rt_autoaj',{since:t0,mode:'auto',on:false,last:{},log:[]});strats.filter(s=>s.id!=='zrv2').forEach(s=>s.__a=s.ativo);strats.forEach(s=>{if(s.id!=='zrv2')s.ativo=false});
          await aaTick(true);const A=aaSt();out.on=A.on;out.log=A.log.filter(x=>x.kind==='aj').length;out.applied=JSON.stringify(st.condicoes);
          /* desfaz se os sinais reais depois pioram */
          if(A.log[0]&&A.log[0].kind==='aj'){const L=A.log[0];L.t=Date.now()-3*864e5;LS.set('rt_autoaj',A);const H2=hist();for(let i=0;i<35;i++)H2['98'+i+':zrv2']={s:'zrv2',d:ymd(new Date()),r:i%2?'g':'r',fid:980000+i};LS.set(HK(),H2);
            await aaCheckRevert(A);LS.set('rt_autoaj',A);out.rev=!!A.log.find(x=>x.kind==='rev');out.back=JSON.stringify(st.condicoes)===L.before}
          strats.forEach(s=>{if(s.__a!==undefined){s.ativo=s.__a;delete s.__a}});aaUI&&(document.querySelector('#aaB')?aaUI():0);
          return JSON.stringify(out)})()"""))
        confere('1.52: ajuste automático: só limite, até 10%, volume ±20%, acerto não cai; liga sozinho só depois de 4 semanas com dados; desfaz se piorar', r['found'] and r['m'] == 'dif_aprov' and r['step'] <= .1001 and r['vol'] <= .2 and r['acc'][1] >= r['acc'][0] and not r['early'] and r['on'] and r['log'] == 1 and r['rev'] and r['back'], r)
        r = J(await ev("""JSON.stringify((()=>{location.hash='#analises';render();mlUI();const tr=[...document.querySelectorAll('#mlB tbody tr')].find(t=>/Lay 0x3/.test(t.textContent));return{lay:tr?tr.children[2].textContent.trim():null}})())"""))
        confere('1.52: painel do ML não compara lay com o “modelo atual” (o resultado do lay inclui as saídas)', r['lay'] in (None, '—'), r)
        DET = r"""(()=>{const out=[];const vis=e=>{const r=e.getBoundingClientRect();if(r.width<1||r.height<1)return null;for(let p=e;p;p=p.parentElement){const q=getComputedStyle(p);if(q.display==='none'||q.visibility==='hidden')return null}return r};
          const txt=e=>e.textContent.trim().replace(/\s+/g,' ').slice(0,24);
          const tb=e=>{const R=document.createRange();R.selectNodeContents(e);const L=[...R.getClientRects()].filter(r=>r.width>.5&&r.height>.5);if(!L.length)return null;return{l:Math.min(...L.map(r=>r.left)),r:Math.max(...L.map(r=>r.right)),t:Math.min(...L.map(r=>r.top)),b:Math.max(...L.map(r=>r.bottom))}};
          document.querySelectorAll('body *').forEach(P=>{if(P.closest('svg'))return;const K=[...P.children].filter(c=>vis(c)&&txt(c)&&c.querySelectorAll('*').length<=4&&!/absolute|fixed|sticky/.test(getComputedStyle(c).position)).map(c=>[c,tb(c)]).filter(x=>x[1]&&x[1].b-x[1].t<34);
            for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=K[i][1],c=K[j][1];if(Math.min(a.r,c.r)-Math.max(a.l,c.l)>1&&Math.min(a.b,c.b)-Math.max(a.t,c.t)>2)out.push('sobreposto: '+txt(K[i][0])+' | '+txt(K[j][0]))}});
          document.querySelectorAll('.odr .oc,.cx.std>*').forEach(e=>{if(vis(e)&&e.scrollWidth>e.clientWidth+1)out.push('vaza: '+txt(e))});
          document.querySelectorAll('.fav:not(button)').forEach(e=>{if(vis(e))out.push('estilo de botão: '+txt(e))});
          document.querySelectorAll('.scroll').forEach(e=>{if(vis(e)&&e.scrollWidth>e.clientWidth+2)out.push('tabela cortada: '+txt(e.querySelector('th')||e))});
          return JSON.stringify(out)})()"""
        achados = []
        for th in ('dark', 'light'):
            await ev(f"document.documentElement.classList.toggle('light','{th}'==='light');location.hash='#estrategias';render();revUI()"); await pg.wait_for_timeout(600)
            achados += ['revisão ' + th + ': ' + x for x in J(await ev(DET))]
            await ev("location.hash='#analises';render()"); await pg.wait_for_timeout(500)
            await ev("(()=>{mlUI();const d=document.querySelector('#mlB').closest('details');if(d)d.open=true})()"); await pg.wait_for_timeout(300)
            achados += ['modelo ML ' + th + ': ' + x for x in J(await ev(DET))]
        await ev("document.documentElement.classList.remove('light')")
        confere('1.51: revisão e painel do modelo ML sem texto sobreposto, vazando ou cortado (temas escuro e claro)', not achados, achados[:8])
        confere('1.51: sem erros na tela com revisão e modelo ML', not erros, erros[:3])
        await b.close()
    print('1.53: estratégias novas, níveis, Over 0.5 FT com saída, lays estimados e nova fase')
    async with async_playwright() as p:
        PRE = """(()=>{if(sessionStorage.getItem('__153'))return;sessionStorage.setItem('__153','1');const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
          const old=ymd(new Date(Date.now()-10*864e5)),H={};for(let i=0;i<6;i++)H['70'+i+':lay01']={s:'lay01',n:'Lay 0x1',d:old,fid:700+i,r:'g',auto:true,v:{}};localStorage.setItem('rt_hist',JSON.stringify(H))})();"""
        b, pg, ev, erros = await abrir(p, 1340, 'cards', pre=PRE, mig=True)
        r = J(await ev("""JSON.stringify((()=>{const g=id=>strats.find(s=>s.id===id)||{},ms=id=>(g(id).condicoes||[]).map(c=>c.m+c.op+c.v),B=LS.get('rt_bak153',null);
          return{ids:strats.map(s=>s.id).sort(),nm:strats.map(s=>s.nome),nv:Object.fromEntries(strats.map(s=>[s.id,nivOf(s)])),on:strats.every(s=>s.ativo&&!s.sombra),
            f0:cfg.fase0===ymd(new Date()),bak:!!B&&B.strats.length>=15&&!JSON.stringify(B).includes('"key"'),per:perF(),o:g('e_o05ft'),casa:ms('e_casa'),l01:ms('e_lay01'),l10:ms('e_lay10'),ht:ms('e_o05ht'),o15:ms('e_o15')}})())"""))
        o = r['o']
        confere('1.53: ficam 10 estratégias, todas ligadas, com nome fácil e nível (6 principais, 3 secundárias, Lay 0x3 de reserva)',
                r['ids'] == sorted(['e_casa','e_o15','e_o05ht','e_o05ft','e_lay01','e_lay10','u25','btts_sim','bttsn','lay03']) and r['on'] and not any('(v2)' in n for n in r['nm'])
                and [k for k, v in r['nv'].items() if v == 'p'].__len__() == 6 and r['nv']['lay03'] == 'r' and r['nv']['u25'] == 's' and 'Over 0.5 FT' in r['nm'], r)
        confere('1.53: Lay 0x0 vira back Over 0.5 FT (saída −50% aos 70 com 0x0, odd mínima 1,05); filtros afrouxados como combinado; cópia das estratégias antes da troca; nova fase começa hoje',
                o['resultado']['tipo'] == 'over_ft' and o['resultado']['linha'] == 0.5 and o['resultado']['saidas'][0]['res'] == -50 and o['resultado']['saidas'][0]['min'] == 70 and o['odd_media'] == 1.05 and o['prob'] == 'p_over05'
                and 'h_jogos_casa>=5' in [c['m'] + c['op'] + str(c['v']) for c in o['condicoes']]
                and 'h_jogos_casa>=4' in r['casa'] and not any(c.startswith('h_aprov_pct') for c in r['casa']) and not any(c.startswith('dif_aprov') for c in r['l01'])
                and not any(c.startswith('liga_over25_pct') for c in r['l10']) and not any(c.startswith('liga_media_gols') for c in r['ht']) and 'a_jogos_fora>=4' in r['o15']
                and r['f0'] and r['bak'] and r['per'] == 'all', r)
        r = J(await ev("""JSON.stringify((()=>{const R=strats.find(s=>s.id==='e_o05ft').resultado;
          const mk=(st,H,A,hh,ha,gl,el)=>({fixture:{status:{short:st,elapsed:el||90}},teams:{home:{id:1},away:{id:2}},goals:{home:H,away:A},score:{halftime:{home:hh,away:ha},fulltime:{home:H,away:A}},events:gl?gl.map(([m,sd])=>({type:'Goal',detail:'Normal Goal',time:{elapsed:m},team:{id:sd==='h'?1:2}})):undefined});
          const j=(x,a)=>{const q=judge(R,x,a);return q?q.r+(q.pl!=null?q.pl:''):null};
          return{a:j(mk('FT',0,0,0,0)),b:j(mk('FT',1,0,0,0,[[30,'h']])),c:j(mk('FT',1,0,0,0,[[80,'h']])),d:j(mk('FT',1,0,1,0)),e:j(mk('FT',1,0,0,0)),e2:j(mk('FT',1,0,0,0),true),
            f:j(mk('2H',0,0,0,0,null,72)),g:j(mk('1H',1,0,null,null,[[15,'h']],20)),h:j(mk('2H',0,0,0,0,null,60)),i:j(mk('1H',1,0,null,null,null,25))}})())"""))
        confere('1.53: Over 0.5 FT confere a saída: 0x0 aos 70 = −50%; gol antes dos 70 = Green na hora; sem os lances e 0x0 no intervalo espera (ou estima no backtest)',
                r == {'a': 'r-50', 'b': 'g', 'c': 'r-50', 'd': 'g', 'e': None, 'e2': 'g', 'f': 'r-50', 'g': 'g', 'h': None, 'i': 'g'}, r)
        r = J(await ev("""JSON.stringify((()=>{const st=strats.find(s=>s.id==='e_o05ft'),c=(+cfg.comissao||0)/100,k='77001:e_o05ft',e={s:'e_o05ft',d:day(),fid:77001,r:'r',pl:-50,oe:1.05};
          const stake=+bkCfg().stake||2;return{nec:needed(st),exp:50/(5*(1-c)+50)*100,nAt:neededAt(st,1.05),uR:btUnit(st,'r',-50),uG:btUnit(st,'g',null),gG:.05*(1-c),pl:sigPL(k,e,[]).pl,pe:-.5*stake,
            fj:fairModel({st,v:{p_over05:96,p_placar_00:4}}),feat:mlFeat().includes('elo_dif')&&!mlFeat().includes('p_over05'),ov:unpackV(packV({p_placar_00:4})).p_over05,
            sx:exitsOf(st).length,sTxt:saidaTxt(st)}})())"""))
        confere('1.53: back com saída: acerto necessário, lucro no Backtest e na banca contam −50% da entrada; odd justa pelo Over 0,5; Elo entra no ML',
                abs(r['nec'] - r['exp']) < .01 and abs(r['nAt'] - r['exp']) < .01 and r['uR'] == -0.5 and abs(r['uG'] - r['gG']) < 1e-9 and abs(r['pl'] - r['pe']) < 1e-9
                and 1.0 < r['fj'] < 1.1 and r['feat'] and r['ov'] == 96 and r['sx'] == 1 and "aos 70'" in r['sTxt'], r)
        r = J(await ev("""JSON.stringify((()=>{const now=Math.floor(Date.now()/1000);let id=3000;const S=id=>strats.find(s=>s.id===id);
          const mk=(sid,e,fx)=>{const i=fx||++id;return{k:i+':'+sid,f:{fixture:{id:i,timestamp:now+3600},teams:{home:{name:'A'+i},away:{name:'B'+i}}},st:S(sid),v:{},fz:50,_e:e}};
          const rep=(n,sid,e)=>Array.from({length:n},()=>mk(sid,e));const o=sigEdge;sigEdge=s=>({e:s._e,p:80,nec:80-s._e,src:'teste',odd:false});let dn=0;
          const run=L=>{const C=capSigs(L,false,'2099-03-0'+(++dn)),G=new Map();C.keep.forEach(s=>{const f=s.f.fixture.id;G.set(f,Math.min(G.has(f)?G.get(f):9,SEL_NIV[nivOf(s.st)]))});const c=[0,0,0];G.forEach(v=>c[v]++);return c};
          const T1=run([...rep(15,'e_casa',1),...rep(10,'u25',5),...rep(10,'lay03',9)]),T2=run([...rep(5,'e_o15',1),...rep(30,'lay03',2)]),T3=run([...rep(25,'e_lay01',9),...rep(10,'bttsn',9)]),
            T5=run([...rep(3,'e_casa',1),...rep(5,'u25',-1)]);
          const a=mk('e_o15',1),b2=mk('lay03',9,+a.f.fixture.id);b2.f=a.f;const T4=capSigs([a,b2],false,'2099-03-09');sigEdge=o;
          return{T1,T2,T3,T5,T4:T4.keep.length,T4g:T4.games}})())"""))
        confere('1.53: seleção por nível: principais primeiro, secundárias completam até 20, a reserva por último, nunca sem vantagem; jogo com mais de uma estratégia conta 1',
                r['T1'] == [15, 5, 0] and r['T2'] == [5, 0, 15] and r['T3'] == [25, 0, 0] and r['T5'] == [3, 0, 0] and r['T4'] == 2 and r['T4g'] == 1, r)
        r = J(await ev("""JSON.stringify((()=>{const bR=btRecs,bE=btEv;btEv={};const recs=[];let id=50000;
          const mk=(hh,ha,H,A,gl)=>{const fid=++id;if(gl)btEv[fid]=gl;recs.push({fid,d:'2025-01-01',lg:'X',fo:{fixture:{status:{short:'FT'}},teams:{home:{id:1},away:{id:2}},goals:{home:H,away:A},score:{halftime:{home:hh,away:ha},fulltime:{home:H,away:A}}}})};
          for(let i=0;i<4;i++)mk(0,0,1,0,[[80,'h']]);for(let i=0;i<6;i++)mk(0,0,1,0,[[30,'h']]);for(let i=0;i<300;i++)mk(0,0,1,0);
          btRecs=recs;btKey='';btFill();const A=recs.slice(10),f=sid=>{const w=A.filter(x=>x.res[sid]);return{n:w.length,r:w.filter(x=>x.res[sid]==='r').length/w.length,est:w.every(x=>x.est&&x.est[sid])}};
          const out={o:f('e_o05ft'),l:f('e_lay01'),est:btEst,pl:A.filter(x=>x.res.e_o05ft==='r').every(x=>x.pl.e_o05ft===-50)};btRecs=bR;btEv=bE;btKey='';return out})())"""))
        confere('1.53: Backtest: jogo sem o minuto dos gols em que a saída pode ter acontecido entra na conta com resultado estimado (antes saía e inflava o acerto)',
                r['o']['n'] == 300 and r['l']['n'] == 300 and .28 < r['o']['r'] < .52 and .28 < r['l']['r'] < .52 and r['o']['est'] and r['est'] >= 600 and r['pl'], r)
        r = J(await ev("""JSON.stringify((()=>{const f0=faseIni(),old=ymd(new Date(Date.now()-10*864e5));return{f0:!!f0,alarm:typeof alarmList==='function'}})())"""))
        confere('1.53: a nova fase continua por dentro (acerto real da seleção, alertas e ajuste automático contam só os sinais novos)', r['f0'] and r['alarm'], r)
        for h in ['#desempenho', '#historico', '#estrategias', '#backtest', '#hoje']:
            await ev(f"location.hash='{h}'"); await pg.wait_for_timeout(500)
        r = J(await ev("""JSON.stringify((()=>{location.hash='#estrategias';stOpen='e_o05ft';stratsUI();const sl=document.querySelector('#sl'),sel=sl.querySelector('select[data-snv]'),t=sl.textContent;
          const first=[...sl.querySelectorAll('.str-n b')].map(b=>b.textContent);sel.value='s';sel.dispatchEvent(new Event('change',{bubbles:true}));const nv=nivOf(strats.find(s=>s.id==='e_o05ft'));
          const s2=document.querySelector('#sl select[data-snv]');if(s2){s2.value='p';s2.dispatchEvent(new Event('change',{bubbles:true}))}
          return{ex:/Se 0x0 aos 70', sair com/.test(t),niv:/Principal/.test(t)&&/Reserva/.test(t),nv,back:nivOf(strats.find(s=>s.id==='e_o05ft')),last:first[first.length-1]}})())"""))
        confere('1.53: tela de Estratégias mostra o nível, ordena por nível, deixa trocar o nível e editar a saída do Over 0.5 FT',
                r['ex'] and r['niv'] and r['nv'] == 's' and r['back'] == 'p' and 'Lay 0x3' in r['last'], r)
        await analisar(pg, ev)
        r = await ev("document.querySelector('#err').textContent.trim()")
        confere('1.53: análise completa com as estratégias novas e telas abrem sem erro', not erros and not r, [r, erros[:3]])
        await b.close()

    print('1.54: minha odd no card')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True); await analisar(pg, ev)
        await ev("location.hash='#hoje';render()"); await pg.wait_for_timeout(700)
        k = await ev("(document.querySelector('[data-mo]')||{dataset:{}}).dataset.mo||''")
        confere('1.54: card dos sinais tem a coluna "Minha odd" com a stake sugerida', bool(k) and await ev(f"!!document.querySelector('[data-mos=\"{k}\"]').value"), k)
        await pg.fill(f'[data-mo="{k}"]', '0,5'); await pg.press(f'[data-mo="{k}"]', 'Enter'); await pg.wait_for_timeout(200)
        r = J(await ev(f"JSON.stringify({{n:bets().filter(x=>x.k==='{k}').length,err:document.querySelector('[data-moerr=\"{k}\"]').textContent}})"))
        confere('1.54: odd inválida não anota e avisa no próprio campo', r['n'] == 0 and 'odd' in r['err'], r)
        await pg.fill(f'[data-mo="{k}"]', '2')
        await ev("render()")
        await pg.keyboard.type('5,5')
        r = J(await ev(f"JSON.stringify({{foc:document.activeElement&&document.activeElement.dataset.mo,v:document.activeElement&&document.activeElement.value}})"))
        confere('1.54: a tela se atualiza enquanto você digita sem perder o foco nem o valor', r['foc'] == k and r['v'] == '25,5', r)
        await pg.fill(f'[data-mo="{k}"]', '25,5'); await pg.fill(f'[data-mos="{k}"]', '3'); await pg.press(f'[data-mos="{k}"]', 'Enter'); await pg.wait_for_timeout(300)
        r = J(await ev(f"""JSON.stringify((()=>{{const B=bets().filter(x=>x.k==='{k}'),c=document.querySelector('.sgb[data-k="{k}"] .oc.mo');return{{n:B.length,b:B[0],t:c&&c.textContent}}}})())"""))
        bb = r['b'] or {}
        confere('1.54: anotar manda a entrada para a banca ligada ao sinal (odd, stake, lay/back, estratégia) e o card mostra "Entrei a"',
                r['n'] == 1 and bb.get('oi') == 25.5 and bb.get('st') == 3 and bb.get('tipo') == 'lay' and bb.get('sid') == k.split(':')[1] and bb.get('res') == 'a' and 'Entrei a' in (r['t'] or '') and '25,50' in r['t'], r)
        await ev(f"document.querySelector('[data-moe=\"{k}\"]').click()"); await pg.wait_for_timeout(200)
        await pg.fill(f'[data-mo="{k}"]', '24'); await ev(f"document.querySelector('[data-mob=\"{k}\"]').click()"); await pg.wait_for_timeout(200)
        r = J(await ev(f"JSON.stringify(bets().filter(x=>x.k==='{k}').map(x=>[x.oi,x.st]))"))
        confere('1.54: corrigir troca a odd sem duplicar a entrada', r == [[24, 3]], r)
        r = J(await ev(f"""JSON.stringify((()=>{{const h=hist(),p=LS.get(PK(),{{}}),e=p['{k}']||{{}};h['{k}']=Object.assign({{}},e,{{s:'{k}'.split(':')[1],d:day(),r:'r',pl:-5,auto:true}});LS.set(HK(),h);betsSync();const b=bets().find(x=>x.k==='{k}');
          const k2='77777:e_o05ft';h[k2]={{s:'e_o05ft',d:day(),fid:77777,r:'r',pl:-50,auto:true,j:'X x Y'}};LS.set(HK(),h);enterBet(k2,1.06,'card');const B=bets(),b2=B.find(x=>x.k===k2);b2.st=2;LS.set(BTK,B);betsSync();const b3=bets().find(x=>x.k===k2);
          return{{res:b.res,plp:b.plp,pl:betPL(b),exp:-.05*b.st,res2:b3.res,pl2:betPL(b3)}}}})())"""))
        confere('1.54: o resultado entra sozinho na banca, com as saídas do lay e do Over 0.5 FT (−50% da entrada)',
                r['res'] == 'r' and r['plp'] == -5 and abs(r['pl'] - r['exp']) < 1e-9 and r['res2'] == 'r' and abs(r['pl2'] + 1) < 1e-9, r)
        await ev(f"document.querySelector('[data-moe=\"{k}\"]').click()"); await pg.wait_for_timeout(200)
        await ev(f"document.querySelector('[data-mox=\"{k}\"]').click()"); await pg.wait_for_timeout(200)
        r = await ev(f"bets().filter(x=>x.k==='{k}').length")
        confere('1.54: dá para remover a entrada pelo card', r == 0, r)
        await ev("view='mesa';LS.set('rt_view','mesa');render()"); await pg.wait_for_timeout(700)
        r = await ev("document.querySelectorAll('.msds .oc.mo').length")
        confere('1.54: na mesa, o campo fica no painel do jogo (um por estratégia)', r >= 1, r)
        confere('1.54: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.55: visualização, Desempenho sem fase, validação com backtest e base de odds')
    async with async_playwright() as p:
        PRE = """(()=>{if(sessionStorage.getItem('__155'))return;sessionStorage.setItem('__155','1');const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
          const old=ymd(new Date(Date.now()-10*864e5)),H={};for(let i=0;i<4;i++){H['71'+i+':lay01']={s:'lay01',n:'Lay 0x1',d:old,fid:710+i,r:'g',auto:true,v:{},lg:'X'};H['72'+i+':e_casa']={s:'e_casa',n:'Back',d:old,fid:720+i,r:'g',auto:true,v:{},lg:'X'}}localStorage.setItem('rt_hist',JSON.stringify(H))})();"""
        b, pg, ev, erros = await abrir(p, 1340, 'mesa', pre=PRE, mig=True)
        r = J(await ev("""JSON.stringify((()=>{const B=[...document.querySelectorAll('#vHoje .view button[data-v]')];const on=document.querySelector('#vHoje .tools .view button[aria-pressed=true]');const q=getComputedStyle(on),a=getComputedStyle(on,'::after');
          return{ord:B.map(x=>x.dataset.v),sh:q.boxShadow,af:a.content!=='none'&&parseFloat(a.height)>0}})())"""))
        confere('1.55: botões de visualização na ordem Card, Mesa, Lista e a opção escolhida com uma faixa só', r['ord'] == ['cards', 'mesa', 'list'] and r['sh'] == 'none' and r['af'], r)
        await ev("location.hash='#desempenho';LS.set('rt_per','30');render()"); await pg.wait_for_timeout(500)
        r = J(await ev("""JSON.stringify((()=>{const A=histF(Object.values(hist()));return{casa:A.filter(e=>e.s==='e_casa').length,lay:A.filter(e=>e.s==='lay01').length,ops:[...document.querySelectorAll('#perF option')].map(o=>o.value),
          stf:[...document.querySelectorAll('#stFm [data-stf]')].map(x=>x.dataset.stf),lg:document.querySelector('#lgF option').textContent}})())"""))
        confere('1.55: Desempenho e Histórico sem "fase": os períodos mostram os sinais antigos das estratégias atuais e nunca os das apagadas (nem no filtro)',
                r['casa'] == 4 and r['lay'] == 0 and r['ops'] == ['1', '7', '30', 'mes', '90', 'all'] and 'lay01' not in r['stf'] and 'e_casa' in r['stf'] and '(4)' in r['lg'], r)
        r = J(await ev("""JSON.stringify((()=>{const S={n:80,g:56,acc:70,w:wil(56,80),nec:60,bt:85,u:{m:.01,lo:-.02,hi:.04,n:80},clv:null};const v1=fwdVerdict(S)[0],v2=fwdVerdict(Object.assign({},S,{bt:72}))[0];
          frzSync(true);const st=strats.find(s=>s.id==='e_o15'),F=LS.get('rt_frz',{})[st.id],h=hist();for(let i=0;i<12;i++)h['73'+i+':e_o15']={s:'e_o15',n:st.nome,d:day(),fid:730+i,r:i<10?'g':'r',auto:true,v:{},hv:F.h,oe:1.25};LS.set(HK(),h);
          const S2=fwdStats(st);return{v1,v2,nec:S2.nec,exp:neededAt(st,1.25),real:S2.necReal,n:S2.n}})())"""))
        confere('1.55: validação compara com o backtest ("Abaixo do backtest") e usa as suas odds de entrada no necessário',
                r['v1'] == 'Abaixo do backtest' and r['v2'] != 'Abaixo do backtest' and abs(r['nec'] - r['exp']) < 1e-6 and r['real'] and r['n'] == 12, r)
        r = await ev("""(()=>{LS.set('rt_fwdv',{});fwdWatch();const o=fwdVerdict;fwdVerdict=()=>['Reprovada','bad',3];fwdWatch();fwdVerdict=o;return document.querySelector('#toast').textContent})()""")
        confere('1.55: avisa quando uma estratégia muda de situação na validação', 'reprovada' in r, r)
        r = J(await ev("""(async()=>{await idb.set('odds:2020-01-05',{991:{t:1,o:{'ft0.5':1.05,home:2}}});oddsMemAt=0;await oddsLoad();const st=strats.find(s=>s.id==='e_o05ft');
          return JSON.stringify({has:oddsMem.has(991),first:oddsFirst,ex:roiOf(st,{fid:991,pl:{e_o05ft:-50}},'r'),g:roiOf(st,{fid:991,pl:{}},'g'),gexp:.05*(1-(+cfg.comissao||0)/100)})})()"""))
        confere('1.55: base de odds reais lê todos os dias guardados (sem limite de 180 dias) e o lucro com odd real conta as saídas',
                r['has'] and r['first'] == '2020-01-05' and r['ex'] == -0.5 and abs(r['g'] - r['gexp']) < 1e-9, r)
        for h in ['#desempenho', '#historico', '#backtest', '#hoje']:
            await ev(f"location.hash='{h}';render()"); await pg.wait_for_timeout(400)
        confere('1.55: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.56: banca com odd de saída na linha, etiquetas lay/back e cabeçalho Acompanhando')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True); await analisar(pg, ev)
        r = J(await ev("""JSON.stringify((()=>{const s=sigs.find(x=>isLay(x.st))||sigs[0],k=s.k,h=hist();h[k]=Object.assign({},LS.get(PK(),{})[k]||{s:s.st.id,d:day(),fid:s.f.fixture.id},{r:'g',pl:2,auto:true});LS.set(HK(),h);
          const bt=enterBet(k,50,'card');const B=bets();B.find(x=>x.k===k).st=10;LS.set(BTK,B);betsSync();return{k,id:bt.id,lay:isLay(s.st)}})())"""))
        k, bid = r['k'], r['id']
        await ev("location.hash='#banca'"); await pg.wait_for_timeout(500)
        r = J(await ev("""JSON.stringify({lay:!!document.querySelector('#bkBody .tag.tg-lay'),c:getComputedStyle(document.querySelector('#bkBody .tag.tg-lay')||document.body).color})"""))
        confere('1.56: etiqueta lay em rosa clarinho na Banca', r['lay'] and r['c'] == 'rgb(244, 192, 209)', r)
        await ev(f"document.querySelector('[data-bkedit=\"{bid}\"]').click()"); await pg.wait_for_timeout(300)
        r = J(await ev("""JSON.stringify({ed:!!document.querySelector('#bkBody tr.bk-ed'),foc:document.activeElement&&document.activeElement.dataset.bki,form:document.querySelector('#bkAdd').textContent})"""))
        confere('1.56: o lápis abre a edição na própria linha, com o cursor na odd de saída', r['ed'] and r['foc'] == 'oo' and r['form'] == 'Anotar entrada', r)
        await pg.keyboard.type('30'); await pg.wait_for_timeout(100)
        sel = await ev("document.querySelector('#bkBody [data-bki=\"res\"]').value")
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        r = J(await ev(f"""JSON.stringify((()=>{{const b=bets().find(x=>x.id==='{bid}'),c=(+cfg.comissao||0)/100;return{{res:b.res,oo:b.oo,sync:!!b.sync,plp:b.plp??null,pl:betPL(b),exp:(10*(1-50/30)/(50-1))*(1)}}}})())"""))
        confere('1.56: preencher a odd de saída marca "Saí antes do fim" e o lucro sai das duas odds (deixa de seguir a regra do sinal)',
                sel == 's' and r['res'] == 's' and r['oo'] == 30 and not r['sync'] and r['plp'] is None and abs(r['pl'] - r['exp']) < 1e-9, r)
        await ev(f"document.querySelector('[data-bkedit=\"{bid}\"]').click()"); await pg.wait_for_timeout(200)
        await pg.fill('#bkBody [data-bki="oo"]', ''); await ev("document.querySelector('#bkBody [data-bkis]').click()"); await pg.wait_for_timeout(300)
        r = J(await ev(f"""JSON.stringify((()=>{{const b=bets().find(x=>x.id==='{bid}');return{{res:b.res,oo:b.oo??null,sync:!!b.sync,plp:b.plp??null}}}})())"""))
        confere('1.56: apagar a odd de saída volta a seguir o resultado do sinal', r['res'] == 'g' and r['oo'] is None and r['sync'] and r['plp'] == 2, r)
        await ev("location.hash='#hoje';const id=sigs[0].f.fixture.id;favToggle(id);render()"); await pg.wait_for_timeout(500)
        for vw in ('cards', 'list'):
            await ev(f"view='{vw}';render()"); await pg.wait_for_timeout(300)
            r = J(await ev("""JSON.stringify((()=>{const g=document.querySelector('#list .grp.fvg');if(!g)return{ok:false};const R=g.getBoundingClientRect(),e=g.querySelector('em').getBoundingClientRect();return{ok:true,w:R.width,h:R.height,one:Math.abs(e.top-R.top)<8&&e.height<20,old:!!document.querySelector('#list .grp.fav')}})())"""))
            confere(f'1.56: cabeçalho "Acompanhando" alinhado numa linha só ({vw})', r['ok'] and r['w'] > 300 and r['one'] and not r['old'], r)
        confere('1.56: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.57: backup da base de odds')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True)
        r = J(await ev("""(async()=>{await idb.set('odds:2026-01-02',{501:{t:1,o:{home:1.8,'ft1.5':1.3}},502:{t:2,o:{home:2.1}}});await idb.set('odds:2026-01-03',{503:{t:3,o:{away:3}}});
          LS.set('rt_bkodds_day','');window.__oddsBk=null;const ok=await oddsBackup(false),again=await oddsBackup(false),j=JSON.parse(window.__oddsBk||'{}'),txt=JSON.stringify(j);
          await idb.set('odds:2026-01-02',{501:{t:9,o:{home:9.9}}});await idb.set('odds:2026-01-03',{});const n=await oddsImport(j),d2=await idb.get('odds:2026-01-02'),d3=await idb.get('odds:2026-01-03');
          bkUI();return JSON.stringify({ok,again,tipo:j.tipo,jogos:j.jogos,sec:/"key"|tgToken|abc/.test(txt),n,keep:d2[501].o.home,got:!!d2[502]&&!!d3[503],st:(document.querySelector('#bkSt2')||{}).textContent||''})})()"""))
        confere('1.57: base de odds vai para radar-odds.json uma vez por dia, sem chave nem token, e o arquivo recupera somando com o que existe',
                r['ok'] and not r['again'] and r['tipo'] == 'odds' and r['jogos'] >= 3 and not r['sec'] and r['n'] == 2 and r['keep'] == 9.9 and r['got'] and 'radar-odds.json' in r['st'], r)
        confere('1.57: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.58: correções de regra e números (auditoria)')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True); await analisar(pg, ev)
        r = J(await ev("""JSON.stringify((()=>{const S=id=>strats.find(s=>s.id===id),o=forca;forca=x=>x.st.id==='lay03'?95:10;const k=pickHits([S('lay03'),S('u25')],{}).keep.map(s=>s.id);
          const k2=pickHits([S('u25'),S('e_o15')],{}).keep.map(s=>s.id);forca=o;return{k,k2}})())"""))
        confere('1.58: no mesmo jogo o nível manda: secundária vence a reserva mesmo mais fraca, principal vence a secundária', r['k'] == ['u25'] and r['k2'] == ['e_o15'], r)
        r = J(await ev("""JSON.stringify((()=>{const c=(+cfg.comissao||0)/100,S=id=>strats.find(s=>s.id===id),stake=+bkCfg().stake||2,lay=+bkCfg().lay||5,f=S('e_o05ft'),l=S('e_lay01');oddsMem.set(88001,{'ft0.5':1.06,'cs0:1':30});
          const a=[btUnit(f,'r',-50),roiOf(f,{fid:88001,pl:{e_o05ft:-50}},'r'),sigPL('88001:e_o05ft',{s:'e_o05ft',r:'r',pl:-50,oe:1.06},[]).pl/stake];
          const b=[roiOf(l,{fid:88001,pl:{}},'g'),sigPL('88001:e_lay01',{s:'e_lay01',r:'g',oe:30},[]).pl/lay,unitOf(l,'g',null,30),(1-c)/29];return{a,b}})())"""))
        confere('1.58: um cálculo só de resultado: Backtest, odd real e Desempenho dão o mesmo número', all(abs(x + 0.5) < 1e-9 for x in r['a']) and max(r['b']) - min(r['b']) < 1e-9, r)
        r = J(await ev("""JSON.stringify((()=>{const s=sigs[0],k=s.k,h0=JSON.stringify(hist()[k]||null);s.f.fixture.timestamp=Math.floor(Date.now()/1000)+3600;mark(k,'g');return{same:JSON.stringify(hist()[k]||null)===h0,t:document.querySelector('#toast').textContent}})())"""))
        confere('1.58: Green/Red à mão bloqueado antes do jogo começar', r['same'] and 'ainda não começou' in r['t'], r)
        r = J(await ev("""JSON.stringify((()=>{const d=ymd(new Date(Date.now()-3*864e5)),h=hist();h['66001:e_o15']={s:'e_o15',d,fid:66001,r:'g',oe:1.3,auto:true,v:{}};LS.set(HK(),h);const a=dayPL(d,null,'none').n;LS.set('rt_hide_'+d,['66001:e_o15']);const b=dayPL(d,null,'none').n;return{a,b}})())"""))
        confere('1.58: ocultar um sinal não tira ele do resultado (mesma base do acerto)', r['a'] == r['b'] and r['a'] >= 1, r)
        r = J(await ev("""JSON.stringify((()=>{frzSync(true);const st=strats.find(s=>s.id==='e_o15'),F0=LS.get('rt_frz',{})[st.id],h=hist();h['67001:e_o15']={s:'e_o15',d:day(),fid:67001,r:'g',auto:true,v:{},hv:F0.h};LS.set(HK(),h);
          const c=st.condicoes.find(x=>x.m==='p_placar_01');c.v=+(c.v*1.05).toFixed(2);aaSave();const F1=LS.get('rt_frz',{})[st.id];frzSync(true);const F2=LS.get('rt_frz',{})[st.id];
          return{v:F2.v,v0:F0.v,mv:F2.mv,kept:fwdEntries(st).some(([k])=>k==='67001:e_o15')}})())"""))
        confere('1.58: ajuste automático não zera a validação (vira versão menor e os sinais anteriores continuam contando)', r['v'] == r['v0'] and r['mv'] == 1 and r['kept'], r)
        r = J(await ev("""JSON.stringify((()=>{const h=hist();for(let i=0;i<32;i++)h['68'+i+':e_lay01']={s:'e_lay01',d:day(),fid:6800+i,r:'r',auto:true,v:{}};LS.set(HK(),h);const L=alarmList().find(a=>a.st.id==='e_lay01');alarmUI();
          return{desde:!!L&&!!L.desde,txt:(document.querySelector('#alarmBox')||{}).textContent||''}})())"""))
        confere('1.58: alerta de estratégia diz desde quando conta', r['desde'] and 'desde' in r['txt'], r)
        r = J(await ev("""JSON.stringify({elo:test({m:'elo_dif',op:'>=',v:50},{}),tz:TZ().length>=3,txt:(document.querySelector('#fUm')||{closest:()=>null}).closest('label').textContent})"""))
        confere('1.58: Elo vazio não barra; busca de jogos no fuso do computador; texto das regras sem estratégias apagadas',
                r['elo'] and r['tz'] and 'Back mandante forte' not in r['txt'] and 'nível' in r['txt'], r)
        confere('1.58: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.59: estrutura e performance')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True); await analisar(pg, ev)
        r = J(await ev("""JSON.stringify({ana:!!document.querySelector('#vAna #fwdBox')&&!!document.querySelector('#vAna #youBox')&&!!document.querySelector('#vAna #alqBox'),des:!!document.querySelector('#vDes #fwdBox')})"""))
        confere('1.59: Validação, Você × sinal e Qualidade dos alertas estão no HTML de Análises (não são mais movidas)', r['ana'] and not r['des'], r)
        await ev("location.hash='#hoje'"); await pg.wait_for_timeout(300)
        r = J(await ev("""(async()=>{document.querySelector('#kSn').textContent='X';render();const d1=renderDes.dirty,k1=document.querySelector('#kSn').textContent;location.hash='#desempenho';await new Promise(r=>setTimeout(r,400));
          return JSON.stringify({d1,k1,d2:renderDes.dirty,k2:document.querySelector('#kSn').textContent})})()"""))
        confere('1.59: na tela Hoje o Desempenho não é recalculado; ao abrir o Desempenho ele se atualiza', r['d1'] is True and r['k1'] == 'X' and r['d2'] is False and r['k2'] != 'X', r)
        r = J(await ev("""JSON.stringify((()=>{for(let i=0;i<20;i++)_ce(new Error('teste repetido'));return{onde:ERRS[0].onde,msg:ERRS[0].msg}})())"""))
        confere('1.59: falha menor repetida 20 vezes vira erro visível no Diagnóstico', r['onde'] == 'falha repetida (20x)' and 'teste repetido' in r['msg'], r)
        for h in ['#analises', '#historico', '#desempenho', '#hoje']:
            await ev(f"location.hash='{h}'"); await pg.wait_for_timeout(400)
        confere('1.59: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.60: design system e responsividade')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True); await analisar(pg, ev)
        r = J(await ev("""JSON.stringify((()=>{location.hash='#hoje';render();const t=[...document.querySelectorAll('#seg button')].map(b=>b.textContent).join('|');const nood=document.querySelectorAll('.tms.nood').length;
          document.documentElement.classList.add('light');const q=getComputedStyle(document.documentElement);const v={brand:q.getPropertyValue('--brand').trim(),g:q.getPropertyValue('--g').trim()};document.documentElement.classList.remove('light');
          const ws=new Set();for(const sh of document.styleSheets){try{for(const r of sh.cssRules){const w=r.style&&r.style.fontWeight;if(w)ws.add(w)}}catch(e){}}return{t,nood,v,ws:[...ws]}})())"""))
        confere('1.60: chip do dia não mostra 0% antes dos resultados; coluna de odd some sem odd; verde do tema claro com contraste; até 5 pesos de fonte',
                '0%' not in r['t'] and r['nood'] >= 1 and r['v']['brand'].lower() == '#06803f' and r['v']['g'].lower() == '#06763b' and not ({'450','550','620','640','800'} & set(r['ws'])), r)
        await ev("location.hash='#desempenho';render()"); await pg.wait_for_timeout(400)
        for w in (1280, 1024, 900):
            await pg.set_viewport_size({'width': w, 'height': 900}); await pg.wait_for_timeout(300)
            r = await ev("(()=>{const p=document.querySelector('#vDes .panel.scroll');return p?p.scrollWidth<=p.clientWidth+2:true})()")
            confere(f'1.60: tabela por estratégia do Desempenho cabe sem rolagem lateral em {w} px', r, w)
        confere('1.60: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.61: experiência de uso')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True); await analisar(pg, ev)
        await ev("location.hash='#analises'"); await pg.wait_for_timeout(500)
        r = J(await ev("""JSON.stringify((()=>{const ana=document.querySelector('#vAna'),G=[...ana.querySelectorAll('.grp-h')].map(x=>x.textContent);const kids=[...ana.children];const iG=n=>kids.findIndex(x=>x.classList&&x.classList.contains('grp-h')&&x.textContent===n);
          const iV=kids.findIndex(x=>x.contains(document.querySelector('#fwdBox'))),iM=kids.findIndex(x=>x.contains(document.querySelector('#mcB'))),iE=kids.findIndex(x=>x.contains(document.querySelector('#exB')));
          return{G,ok:iG('Estratégias e entradas')<iV&&iV<iG('Modelo e mercado')&&iG('Modelo e mercado')<iM&&iM<iG('Ao vivo e saídas')&&iG('Ao vivo e saídas')<iE}})())"""))
        confere('1.61: Análises em três grupos (Estratégias e entradas, Modelo e mercado, Ao vivo e saídas)', r['G'] == ['Estratégias e entradas', 'Modelo e mercado', 'Ao vivo e saídas'] and r['ok'], r)
        r = J(await ev("""JSON.stringify((()=>{cfg.avancado=false;cfg.comissao=3.1;fill();advUI();const sec=[...document.querySelectorAll('#ov .sh-body .sec')],h=t=>sec.find(x=>(x.querySelector('h4')||{}).textContent===t);
          const a={rules:!!document.querySelector('#ov #fUm')&&!document.querySelector('#vEst #fUm'),com:document.querySelector('#fCom').value,js:document.querySelector('#vEst details.js').hidden,diag:h('Diagnóstico')&&h('Diagnóstico').classList.contains('adv-off')};
          cfg.avancado=true;advUI();a.js2=document.querySelector('#vEst details.js').hidden;a.diag2=h('Diagnóstico')&&h('Diagnóstico').classList.contains('adv-off');cfg.avancado=false;advUI();cfg.comissao=2.8;return a})())"""))
        confere('1.61: regras de entrada em Ajustes; editor JSON e Diagnóstico só no modo avançado', r['rules'] and r['com'] == '3.1' and r['js'] and r['diag'] and r['js2'] is False and r['diag2'] is False, r)
        r = J(await ev("""JSON.stringify((()=>{onbStep(4);const s=document.querySelector('#onb [data-step="4"]');const vis=!s.hidden;onbStep(1);return{vis,t:s.textContent.slice(0,60)}})())"""))
        confere('1.61: introdução ganha o passo "Como usar no dia a dia"', r['vis'] and 'Como usar' in r['t'], r)
        await ev("location.hash='#hoje';render()"); await pg.wait_for_timeout(300)
        r = J(await ev("""(async()=>{LS.set('rt_avoff_reval','');avisoSet('reval','Faz mais de 30 dias sem revalidar as estratégias no Backtest.','Abrir o Backtest','#backtest');const a=!document.querySelector('#avisos').hidden&&document.querySelector('#avisos').textContent.includes('revalidar');
          document.querySelector('[data-avoff="reval"]').click();await new Promise(r=>setTimeout(r,100));render();return JSON.stringify({a,b:document.querySelector('#avisos').hidden})})()"""))
        confere('1.61: aviso de revalidar fica numa faixa no topo do Hoje até ser dispensado', r['a'] and r['b'], r)
        confere('1.61: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.62: segunda entrada e "também passou"')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True)
        await ev("moSt().secAll=1")
        r = J(await ev("""JSON.stringify((()=>{const S=id=>strats.find(x=>x.id===id),ids=a=>pickHits(a.map(S),{}).keep.map(x=>x.id).join(',');const o={};
          o.def=cfg.par2.slice().sort().join(',');o.a=ids(['e_casa','e_o05ht','e_lay01']);o.b=ids(['e_o05ft','e_o15']);
          cfg.par2=cfg.par2.filter(k=>k!=='e_o05ht>e_casa');o.c=ids(['e_casa','e_o05ht','e_lay01']);
          cfg.par2=PAR2.filter(p=>p.on).map(p=>p.l+'>'+p.w);cfg.umPorJogo=false;cfg.corrOn=false;o.d=ids(['e_casa','e_o05ht']);cfg.umPorJogo=true;cfg.corrOn=true;return o})())"""))
        confere('1.62: pares liberados de fábrica (Over 0.5 HT e Lay 0x1 com Back Mandante, Over 1.5 e Over 0.5 FT; Over 1.5 com Back Mandante)', r['def'] == ','.join(sorted(['e_o05ht>e_casa','e_o05ht>e_o15','e_o05ht>e_o05ft','e_lay01>e_casa','e_lay01>e_o15','e_lay01>e_o05ft','e_o15>e_casa'])), r)
        confere('1.62: no máximo 2 entradas por jogo; a segunda é a melhor das que têm o par liberado', r['a'] == 'e_casa,e_o05ht', r)
        confere('1.62: par desligado ou fora da lista continua com uma entrada só', r['b'] == 'e_o05ft' and r['c'] == 'e_casa,e_lay01', r)
        confere('1.62: com "Uma entrada por jogo" desligado, os pares não mudam nada', r['d'] == 'e_casa,e_o05ht', r)
        await ev("(()=>{['e_casa','e_o05ht','e_lay01'].forEach(id=>{const s=strats.find(x=>x.id===id);s.condicoes=[];s.copas=true;s.ativo=true;s.sombra=false});LS.set('rt_strats2',strats);localStorage.setItem('__plan','pro');cfg.limite=7500;LS.set('rt_cfg',cfg);LS.set('rt_capadm_'+day(),['1','2','3','4'])})()")
        await analisar(pg, ev)
        r = J(await ev("""JSON.stringify((()=>{const P=LS.get(PK(),{}),e=P['1:e_lay01']||{};return{alt:!!e.alt,sh:!!e.sh,por:e.por,sig:sigs.some(s=>s.k==='1:e_lay01'),two:sigs.some(s=>s.k==='1:e_o05ht'),
          box:document.querySelectorAll('article.card .alt3').length,txt:(document.querySelector('.alt3 .alt-h')||{}).textContent||'',menu:!!document.querySelector('.sgb.alt .more'),mo:!!document.querySelector('.sgb.alt .oc.mo')}})())"""))
        confere('1.64: a que perdeu o jogo vira oportunidade secundária e conta no dia (não é sombra), com quem ficou com a entrada', r['alt'] and not r['sh'] and r['por'] == 'e_casa' and not r['sig'] and r['two'], r)
        confere('1.63: o cartão mostra "Oportunidades secundárias" recolhidas: só o nome, sem odds nem menu', r['box'] >= 1 and 'Oportunidades secundárias' in r['txt'] and not r['mo'] and not r['menu'], r)
        r = J(await ev("""(async()=>{const b=document.querySelector('article.card [data-altt]');b.click();await new Promise(r=>setTimeout(r,150));const a=!!document.querySelector('article.card .sgb.alt.op .oc.mo')&&!!document.querySelector('article.card .sgb.alt.op .odr');
          document.querySelector('article.card .sgb.alt.op [data-altt]').click();await new Promise(r=>setTimeout(r,150));return JSON.stringify({a,b:!document.querySelector('article.card .sgb.alt.op')})})()"""))
        confere('1.63: clicar no nome abre odds e Minha odd; clicar de novo recolhe', r['a'] and r['b'], r)
        r = J(await ev("""JSON.stringify((()=>{render();const P=LS.get(PK(),{}),nAlt=Object.values(P).filter(e=>e.alt&&!e.sh&&e.d===day()).length;return{kS:+document.querySelector('#kS').textContent,sig:sigs.length,nAlt}})())"""))
        confere('1.64: "Sinais hoje" soma os sinais e as oportunidades secundárias dos cards', r['nAlt'] > 0 and r['kS'] == r['sig'] + r['nAlt'], r)
        r = J(await ev("""(async()=>{const k=sigs[0].f.fixture.id+':e_lay01';enterBet(k,8.4,'card');moSt().open={};render();const q=()=>document.querySelector('article.card .sgb.alt[data-k="'+k+'"]');const a=q().classList.contains('op');
          q().querySelector('[data-altt]').click();await new Promise(r=>setTimeout(r,150));const b=!q().classList.contains('op')&&/Entrei a/.test(q().textContent);
          q().querySelector('[data-altt]').click();await new Promise(r=>setTimeout(r,150));const c=q().classList.contains('op');moSt().open={};render();return JSON.stringify({a,b,c})})()"""))
        confere('1.65: secundária com entrada abre aberta, recolhe pela setinha (com selo "Entrei a") e reabre', r['a'] and r['b'] and r['c'], r)
        for v in ('mesa', 'list'):
            await ev(f"view='{v}';LS.set('rt_view','{v}');render()"); await pg.wait_for_timeout(400)
            n = await ev("document.querySelectorAll('.ms-c .alt3, .l3-alt').length")
            confere(f'1.62: "também passou" aparece também na {v}', n >= 1, n)
        await ev("view='cards';LS.set('rt_view','cards')")
        await ev("cfg.par2=cfg.par2.filter(k=>k!=='e_o05ht>e_casa');LS.set('rt_cfg',cfg);run(false)")
        for _ in range(120):
            await asyncio.sleep(.5)
            if not await ev('busy'): break
        r = J(await ev("""JSON.stringify((()=>{const P=LS.get(PK(),{}),e=P['1:e_o05ht']||{};return{alt:!!e.alt,sh:!!e.sh,sig:sigs.some(s=>s.k==='1:e_o05ht')}})())"""))
        confere('1.62: desligar o par transforma a segunda entrada em oportunidade secundária (continua contando)', r['alt'] and not r['sh'] and not r['sig'], r)
        await ev("cfg.par2.push('e_o05ht>e_casa');LS.set('rt_cfg',cfg);run(false)")
        for _ in range(120):
            await asyncio.sleep(.5)
            if not await ev('busy'): break
        r = J(await ev("""JSON.stringify((()=>{const P=LS.get(PK(),{}),e=P['1:e_o05ht']||{};return{alt:!!e.alt,sh:!!e.sh,sig:sigs.some(s=>s.k==='1:e_o05ht')}})())"""))
        confere('1.62: religar o par devolve a segunda entrada como sinal', not r['alt'] and not r['sh'] and r['sig'], r)
        r = J(await ev("""JSON.stringify((()=>{const H=hist(),d=ymd(new Date(Date.now()-2*864e5));H['901:e_lay01']={s:'e_lay01',n:'x',d,fid:901,r:'g',sh:true,alt:true,por:'e_casa',j:'A x B',lg:'Liga'};H['902:e_lay01']={s:'e_lay01',n:'x',d,fid:902,r:'r',sh:true,j:'C x D',lg:'Liga'};H['903:e_lay01']={s:'e_lay01',n:'x',d,fid:903,r:'g',j:'E x F',lg:'Liga'};LS.set(HK(),H);
          H['904:e_lay01']={s:'e_lay01',n:'x',d,fid:904,r:'g',alt:true,por:'e_casa',j:'G x H',lg:'Liga'};LS.set(HK(),H);
          const ks=fwdEntries(strats.find(x=>x.id==='e_lay01'),{t:'2000-01-01',h:'zz'}).map(x=>x[0]);location.hash='#desempenho';render();const row=[...document.querySelectorAll('#perf tr')].find(t=>t.textContent.includes('Lay 0x1'));
          const n=AA=>histF(Object.values(hist()).filter(e=>e&&stAlive(e.s))).filter(e=>!e.sh&&e.s==='e_lay01').map(e=>e.fid);return{ks,des:n()}})())"""))
        confere('1.62: Validação conta as alternativas da estratégia (e continua sem as sombras comuns)', '901:e_lay01' in r['ks'] and '903:e_lay01' in r['ks'] and '902:e_lay01' not in r['ks'], r)
        confere('1.64: Desempenho conta as oportunidades secundárias junto com os sinais da estratégia (as de jogo fora do limite, não)', 904 in r['des'] and 903 in r['des'] and 901 not in r['des'] and 902 not in r['des'], r)
        r = J(await ev("""JSON.stringify((()=>{fill();const el=document.querySelector('#par2');return{n:el.querySelectorAll('input[data-p2]').length,on:el.querySelectorAll('input[data-p2]:checked').length}})())"""))
        confere('1.62: Ajustes lista os pares com o resultado do backtest, os 7 recomendados ligados', r['n'] >= 7 and r['on'] == 7, r)
        confere('1.62: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('Contas: lucro, comissão e saídas (valores conferidos à mão)')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='169')
        r = J(await ev("""JSON.stringify((()=>{const c0=cfg.comissao;cfg.comissao=5;const B=(o)=>betPL(Object.assign({st:2,oi:1.5,tipo:'back'},o)),L=(o)=>betPL(Object.assign({st:5,oi:20,tipo:'lay'},o));
          const back={tipo:'over_ht',linha:.5},ov={id:'x',resultado:back,odd_media:1.4},lay={id:'y',resultado:{tipo:'lay_placar',placar:[0,1],saidas:[{tipo:'min',min:70,placar:[0,0],res:-10},{tipo:'min',min:70,placar:[0,1],res:-30}]},odd_media:20};
          const out={bg:B({res:'g'}),br:B({res:'r'}),bsUp:B({res:'s',oo:1.25}),bsDn:B({res:'s',oo:2}),lg:L({res:'g'}),lr:L({res:'r'}),lsUp:L({res:'s',oo:40}),lplpN:L({res:'r',plp:-10}),lplpP:L({res:'g',plp:2}),
            ug:unitOf(ov,'g',null,1.4),ur:unitOf(ov,'r',null,1.4),upl:unitOf(ov,'r',-50,1.4),ulg:unitOf(lay,'g',null,20),ulr:unitOf(lay,'r',null,20),lin:entIn(lay,18),lout:entIn(lay,25),bin:entIn(ov,1.4),bout:entIn(ov,1.39),nb:entIn({resultado:back},1.1)};cfg.comissao=c0;return out})())"""))
        ap = lambda a, b: abs(a - b) < 1e-9
        confere('Contas: back green/red e saída com lucro e com prejuízo (comissão só no ganho)', ap(r['bg'], 0.95) and ap(r['br'], -2) and ap(r['bsUp'], 2*(1.5/1.25-1)*0.95) and ap(r['bsDn'], 2*(1.5/2-1)), r)
        confere('Contas: lay green/red, saída (green-up) e saídas combinadas em % da responsabilidade', ap(r['lg'], 5*0.95/19) and ap(r['lr'], -5) and ap(r['lsUp'], 5*(1-20/40)/19*0.95) and ap(r['lplpN'], -0.5) and ap(r['lplpP'], 5*0.02*0.95), r)
        confere('Contas: unidade do sinal (back, saída −50%, lay green e red pela média das saídas)', ap(r['ug'], 0.4*0.95) and ap(r['ur'], -1) and ap(r['upl'], -0.5) and ap(r['ulg'], 0.95/19) and ap(r['ulr'], -0.2), r)
        confere('Contas: dentro da entrada (back ≥ odd, lay ≤ odd; sem odd de entrada, sempre dentro)', r['lin'] and not r['lout'] and r['bin'] and not r['bout'] and r['nb'], r)
        r = J(await ev("""JSON.stringify([estado({}),estado({sh:true}),estado({sh:true,cap:true}),estado({alt:true}),estado({alt:true,sh:true}),estado({sh:true,cr:true}),estado({nh:1,sh:true}),estado({nh:1,sh:true,alt:true}),
          contaNoDia({alt:true}),contaNoDia({nh:1,sh:true}),contaNaValidacao({alt:true,sh:true},{}),contaNaValidacao({nh:1,sh:true},{sombra:true}),noCardPrincipal({nh:1,sh:true}),noCardSecundaria({nh:1,sh:true,alt:true}),noCardSecundaria({alt:true,sh:true})])"""))
        confere('Status único: cada combinação de marcas vira um estado e as regras de conta/aparece batem', r == ['sinal','sombra','limite','secundaria','secundaria_fora','saiu_da_regra','nao_chegou','nao_chegou',True,False,True,False,True,True,False], r)
        confere('Contas: sem erros', not erros, erros[:3])
        await b.close()

    print('1.84: Over 0.5 HT · aberta e o "i" com as odds')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='184')
        r = J(await ev(r"""JSON.stringify((()=>{const S=id=>strats.find(s=>s.id===id),a=S('e_o05ht3'),i=strats.indexOf(a);
          const ids=strats.map(s=>s.id).filter(id=>SCOL[id]),rgb=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)),md=C=>Math.min(...ids.filter(x=>x!=='e_o05ht3').map(x=>Math.hypot(...rgb(C[x]).map((v,k)=>v-rgb(C.e_o05ht3)[k]))));
          const k=L=>pickHits(L.map(S),{}).keep.map(s=>s.id).join(),d=L=>pickHits(L.map(S),{}).drop.map(x=>x.st.id).join();
          const f=(id,v)=>S(id)&&S(id).condicoes.map(c=>c.m+c.op+c.v);
          const mkS=(st,o)=>{const O=LS.get(OK(),{});O[777]={m:o?{'ht0.5':{o}}:{},m0:{}};LS.set(OK(),O);return{st,k:'777:'+st.id,v:{p_gol_ht:50},f:{fixture:{id:777,timestamp:Date.now()/1000+7200},teams:{home:{id:1,name:'A'},away:{id:2,name:'B'}},league:{id:1}}}};
          const s=mkS(a,1.05),q=capSigs([s],false),n=Array.isArray(q)?q.length:q&&q.keep?q.keep.length:null;
          return{n:a.nome,on:a.ativo&&!a.sombra,nv:a.nivel,c:f('e_o05ht3'),v2:f('e_o05ht2'),dep:strats[i-1].id,lim:entLim(a),ent:entIn(a,1.01),D:md(SCOL),L:md(SCOL_L),
           com2:k(['e_o05ht2','e_o05ht','e_o05ht3']),d2:d(['e_o05ht2','e_o05ht3']),com1:k(['e_o05ht','e_o05ht3']),so:k(['e_o05ht3']),lay:k(['e_lay012','e_o05ht3']),dl:d(['e_lay012','e_o05ht3']),t:k(['e_o05ht3','lay03t']),cap:n,e:s.edge&&s.edge.e,prev:q&&typeof q==='object'?Object.keys(q).slice(0,6):q}})())"""))
        confere('1.84: a aberta entra ligada, secundária, logo depois da original, com os 3 cortes mais largos; a v2 não muda', r['n'] == 'Over 0.5 HT · aberta' and r['on'] and r['nv'] == 's' and r['dep'] == 'e_o05ht' and {'p_placar_01<=5.6','h_gols_contra_casa<=1.1','h_falha_marcar_casa_pct<=11'} <= set(r['c']) and 'p_placar_01<=4.8' in r['v2'], r)
        confere('1.84: sem trava de odd (qualquer odd vale e a odd baixa não corta o jogo)', r['lim'] is None and r['ent'] is True and r['cap'] == 1 and r['e'] < 0, r)
        confere('1.84: com a v2 ou a original no jogo ela some; sozinha vira sinal; com o Lay 0x1 v2 vira secundária; ganha do trading', r['com2'] == 'e_o05ht2' and r['d2'] == '' and r['com1'] == 'e_o05ht' and r['so'] == 'e_o05ht3' and r['lay'] == 'e_lay012' and r['dl'] == 'e_o05ht3' and r['t'] == 'e_o05ht3', r)
        confere('1.84: cor bem diferente das outras nos dois temas', r['D'] >= 45 and r['L'] >= 45, r)
        await ev("(()=>{const s=strats.find(x=>x.id==='e_o05ht3');s.condicoes=[];s.copas=true;strats.forEach(x=>{if(x!==s)x.ativo=false});LS.set('rt_strats2',strats);localStorage.setItem('__plan','pro');cfg.limite=7500;LS.set('rt_cfg',cfg)})()")
        await analisar(pg, ev)
        for vw in ('cards', 'list', 'mesa'):
            await ev(f"location.hash='#hoje';route();view='{vw}';render()"); await pg.wait_for_timeout(300)
            n = await ev("[...document.querySelectorAll('[data-dica=e_o05ht3]')].filter(x=>x.offsetWidth).length")
            confere(f'1.84: o "i" aparece ao lado da estratégia ({vw})', n >= 1, n)
        i = pg.locator('[data-dica=e_o05ht3]:visible').first
        await i.hover(); t = await pg.locator('body > .dicp').inner_text(); await pg.screenshot(path='/home/claude/work/dica_mesa.png')
        confere('1.84: a dica mostra os 5 momentos e as 5 odds', all(x in t for x in ('Antes do jogo', "10'", "20'", "25'", "30'", '1,36', '1,51', '1,78', '2,02', '2,41')), t)
        await i.click(); fx = await ev("dicFix&&!dicEl.hidden"); await i.click(); fc = await ev("dicEl.hidden")
        confere('1.84: o clique fixa e solta a dica', fx and fc, [fx, fc])
        await ev("location.hash='#estrategias';route();stratsUI()"); await pg.wait_for_timeout(300)
        i = pg.locator('#sl [data-dica=e_o05ht3]').first; op = await ev("stOpen||''"); await i.click(); r = J(await ev("JSON.stringify({v:!dicEl.hidden,op:stOpen||''})")); await pg.screenshot(path='/home/claude/work/dica_est.png')
        confere('1.84: em Estratégias o "i" abre a dica sem abrir o cartão', r['v'] and r['op'] == op, r)
        m = J(await ev("JSON.stringify(sigs.slice(0,1).map(s=>mobExtra(s,null,hist(),null).dica))"))
        confere('1.84: o celular recebe a dica', m and len(m[0]['c']) == 5, m)
        confere('1.84: sem erros', not erros, erros[:3])
        await b.close()

    print('1.83: exportação do histórico com situação e odds')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='177')
        r = J(await ev(r"""JSON.stringify((()=>{const d=day(),v={p_over15:80},bs={d,ts:1700000000,hn:'A',an:'B',lg:'L',n:'X',mk:'M',auto:true,v,placar:'2x1'};
          LS.set(HK(),{'901:e_o15':{...bs,s:'e_o15',r:'g',fid:901,o0:1.22,oe:1.2,hit:{o:1.25,t:1,m:12},gl:[[10,'h'],[50,'a'],[80,'h']],hv:'abc'},
           '902:e_o15':{...bs,s:'e_o15',r:'g',fid:902,oe:1.12,nh:1,sh:true,os:1,best:{o:1.15,m:3}},
           '903:e_lay012':{...bs,s:'e_lay012',r:'r',fid:903,oe:28,pl:-10,xo:{k:'cs0:1',m0:{'cs0:1':{b:29,l:31}},mc:{'cs0:1':{b:26,l:27.5}}}},
           '904:u25':{...bs,s:'u25',r:'v',fid:904,sh:true}});
          LS.set(BTK,[{id:'b1',k:'903:e_lay012',oi:25,st:2,res:'r',d,tipo:'lay'}]);
          let got=null;const o=csv;csv=(n,R)=>{got=R};try{exportHist()}finally{csv=o}
          const H=got[0];return{w:got.every(x=>x.length===H.length),L:got.slice(1).map(x=>Object.fromEntries(H.slice(0,25).map((h,i)=>[h,x[i]]))),met:H.includes('p_over15')&&got[1][H.indexOf('p_over15')]}})())"""))
        L = {(x['Estratégia'], x['Odd antes do jogo'], x['Resultado']): x for x in r['L']}
        a = next(x for x in r['L'] if x['Odd antes do jogo'] == '1,2'); n = next(x for x in r['L'] if x['Odd antes do jogo'] == '1,12'); y = next(x for x in r['L'] if x['Odd antes do jogo'] == '28'); v = next(x for x in r['L'] if x['Resultado'] == 'Anulado')
        confere('1.83: exporta situação, odd inicial, antes do jogo, quando chegou, minuto e gols', r['w'] and a['Situação'] == 'Conta' and a['Odd inicial'] == '1,22' and a['Odd quando chegou'] == '1,25' and a['Minuto em que chegou'] == '12' and a['Gols (minutos)'] == '10M 50V 80M' and a['Versão do filtro'] == 'abc', a)
        confere('1.83: marca o que não chegou na odd, com a melhor odd vista', n['Situação'] == 'Não chegou na odd' and n['Melhor odd vista'] == '1,15' and n['Odd quando chegou'] == '', n)
        confere('1.83: lay exporta o preço de lay da exchange, a sua odd e o resultado da saída', y['Exchange inicial'] == '31' and y['Exchange antes do jogo'] == '27,5' and y['Minha odd'] == '25' and y['Resultado da saída (% resp.)'] == '-10', y)
        confere('1.83: jogo anulado sai como Anulado (antes saía Red) e as métricas continuam nas colunas certas', v['Situação'] == 'Sombra' and r['met'] == '80', [v, r['met']])
        confere('1.83: sem erros', not erros, erros[:3])
        await b.close()

    print('1.82: página do celular nova (saídas, exchange, detalhes, abas, calculadora, tema claro)')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='177')
        await analisar(pg, ev)
        r = J(await ev(r"""(()=>{const s=sigs[0],fid=s.f.fixture.id,k=mktKey(s.st)||'cs0:3',m={};m[k]={b:2,l:2.1};m['cs0:3']={b:40,l:42};m['cs0:2']={b:20,l:21};
          window.radar.tk=async()=>({ok:false});tkPut(fid,{id:'w2ml',nm:'x',q:'x',ko:s.f.fixture.timestamp,t:Date.now(),m,m0:m});
          const P=LS.get(PK(),{});if(P[s.k]){P[s.k].sai={i:'0',t:Date.now(),pl:'0x1',m:62,res:-30};LS.set(PK(),P)}
          const was=cfg.mobOn,mp=window.radar.mobPush;cfg.mobOn=true;let got=null;window.radar.mobPush=x=>{got=x};mobT=0;_mwk.t=0;_mqs.t=0;mobPush();cfg.mobOn=was;window.radar.mobPush=mp;
          const j=got?JSON.parse(got):{L:[]},x=j.L.find(q=>q.k===s.k)||{};return JSON.stringify({v:j.v,keys:['sc','niv','plan','ex','tk','stk','det','out'].filter(q=>x[q]!=null),top:['sum','wk','qs','tm','com'].filter(q=>j[q]!=null),sc:x.sc,tk:x.tk,det:x.det&&Object.keys(x.det)})})()"""))
        confere('1.82: o PC manda para o celular cores, nível, plano e aviso de saída, exchange, link do Ticklay, stake e detalhes', r['v'] == 2 and set(r['keys']) >= {'sc', 'niv', 'ex', 'tk', 'stk', 'det', 'out'} and r['tk'] == 'https://ticklay.com/evento/jogo-w2ml' and len(r['sc']) == 2, r)
        confere('1.82: e o resumo do dia, 7 dias, quase sinais, amanhã e a comissão', set(r['top']) == {'sum', 'wk', 'qs', 'tm', 'com'}, r)
        await b.close()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME) if CHROME else await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, color_scheme='dark', has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); erros = []
        pg.on('pageerror', lambda e: erros.append(str(e)))
        now = int(time.time())
        def sx(k, j, pl, **kw):
            d = dict(k=k, alt=False, ko=now + kw.pop('dk', 0), j=j, lg='Inglaterra · Premier League', st=kw.pop('st', 'Lay 0x3 · trading'), lay=True, pl=pl, fj=40.5, mn=38, ini=44, o=None, ol=False, r=None, ent=None, stt=None, why='Mandante forte em casa', hot=False, g10=None, en='in', sc=['#4ade80', '#15803d'], niv='s', plan='gol do mandante no 1º tempo: green')
            d.update(kw); return d
        PAY = {'t': int(time.time() * 1000), 'd': 'x', 'exp': 3.2, 'v': 2, 'com': 2.8, 'sum': {'g': 3, 'r': 1, 'pl': 1.25, 'ab': 2},
               'L': [sx('a', 'Arsenal x Man Utd', "0x1 23'", out='Zebra marcou (0x1) → sair na odd do 0x2 (~21,00)', o=30, ol=True, g10=34, hot=True,
                        det={'hn': 'Arsenal', 'an': 'Man Utd', 'h': {'rk': 1, 'ap': 80, 'fm': 'VVEVV'}, 'a': {'rk': 9, 'ap': 40, 'fm': 'DDEVD'}, 'hold': {'p': 61, 'pl': '0x1', 'ate': 'o intervalo'}, 'pz': {'el': 23, 'B': [[1.6, .4], [.8, 1.7], [1.1, .2], [.5, .5], None] + [None] * 13}}),
                     sx('b', 'Celta x Atlético', None, dk=1800, ex={'v': 42, 'b': 40, 'l': 42, 'dir': 'dn', 'val': True, 'R': 2.05, 'Rc': 'g', 't': 0}, tk='https://ticklay.com/evento/jogo-lseh', stk=5.6),
                     sx('c', 'Brighton x Ipswich', '2x0 fim', dk=-7200, r='g', st='Over 1.5', lay=False, sc=['#ffc857', '#ca8a04'], niv='p')],
               'wk': [{'n': 'Lay 0x3 · trading', 'c': ['#4ade80', '#15803d'], 'g': 5, 'r': 2, 'pl': 2.4}, {'n': 'Over 1.5', 'c': ['#ffc857', '#ca8a04'], 'g': 3, 'r': 3, 'pl': -1.1}],
               'qs': {'h': [{'j': 'Fulham x Leeds', 'lg': 'Premier', 'ko': now, 'st': 'Over 1.5', 'c': ['#ffc857', '#ca8a04'], 'lbl': 'Gols esperados', 'txt': '2,6 · precisa ≥ 2,7', 'stat': 'g', 'sc': [2, 1]}], 'n': []},
               'tm': [{'j': 'Everton x Sunderland', 'lg': 'Premier', 'ko': now + 86400, 'st': 'Lay 0x1 v2', 'c': ['#fb923c', '#ea580c'], 'niv': 'p'}]}
        state = {'pay': PAY}
        html = open(os.path.join(AQUI, '..', 'app', 'mobile.html'), encoding='utf8').read()
        font = open(os.path.join(AQUI, '..', 'app', 'fonts', 'inter-latin-wght-normal.woff2'), 'rb').read()
        async def handler(route):
            u = route.request.url
            if '/s.json' in u: await route.fulfill(status=200, content_type='application/json', body=json.dumps(state['pay']))
            elif '/inter.woff2' in u: await route.fulfill(status=200, content_type='font/woff2', body=font)
            elif '/icon.png' in u or 'manifest' in u: await route.fulfill(status=200, body='{}' if 'manifest' in u else b'')
            else: await route.fulfill(status=200, content_type='text/html', body=html)
        await pg.route('http://radar.test/**', handler)
        await pg.add_init_script("window.__vib=[];navigator.vibrate=p=>{window.__vib.push(p);return true}")
        await pg.goto('http://radar.test/?t=abc'); await pg.wait_for_timeout(900)
        ev = pg.evaluate
        r = await ev("""(()=>({sects:[...document.querySelectorAll('.sect')].map(e=>e.firstChild.textContent.trim()),out:document.querySelector('.exit')?.textContent||'',ex:[...document.querySelectorAll('.od div')].map(d=>d.textContent).filter(t=>t.startsWith('Exchange')),
          tk:document.querySelector('.tkb')?.getAttribute('href'),stk:document.querySelector('.stk')?.textContent,sum:document.querySelector('.sum')?.textContent,font:document.fonts.check('600 16px Inter'),ff:getComputedStyle(document.body).fontFamily,
          ag:[...document.querySelectorAll('.od small')].some(s=>s.textContent==='Agora'),bar:getComputedStyle(document.querySelector('.c'),'::before').backgroundColor,cd:document.querySelector('.pl small')?.textContent||'',flt:document.querySelectorAll('.flt button').length}))()""")
        confere('1.82: seções Ao vivo, Próximos e Encerrados, com o ao vivo de "Saia agora" em cima', r['sects'] == ['Ao vivo', 'Próximos', 'Encerrados'] and 'Saia agora' in r['out'] and '0x2' in r['out'], r)
        confere('1.82: célula Exchange com setinha, "tem valor" e razão; botão do Ticklay; stake; odd Agora', r['ex'] and '↓' in r['ex'][0] and 'tem valor' in r['ex'][0] and '0x3÷0x2 2,05' in r['ex'][0] and r['tk'] == 'https://ticklay.com/evento/jogo-lseh' and '5,6%' in (r['stk'] or '') and r['ag'], r)
        confere('1.82: resumo do dia no topo, contagem regressiva, cor da estratégia e filtro', 'Green3' in r['sum'].replace(' ', '') and '+1,25%' in r['sum'] and r['cd'].startswith('em ') and r['bar'] == 'rgb(74, 222, 128)' and r['flt'] == 3, r)
        confere('1.82: fonte Inter carregada de verdade', r['font'] and r['ff'].startswith('Inter'), r)
        await pg.click('.c[data-k="a"] .j'); await pg.wait_for_timeout(100)
        r = await ev("(()=>{const c=document.querySelector('.c[data-k=\"a\"]');return{open:c.classList.contains('open'),txt:c.querySelector('.more').innerText,bars:c.querySelectorAll('.pzb s').length}})()")
        confere('1.82: tocar no card abre os detalhes (times, chance de seguir o placar, pressão, motivo)', r['open'] and '61%' in r['txt'] and 'VVEVV'.replace('', '') in r['txt'].replace('\n', '') and r['bars'] >= 8, r)
        await pg.click('.flt button:nth-child(3)'); await pg.wait_for_timeout(100)
        n = await ev("document.querySelectorAll('.c[data-k]').length")
        confere('1.82: filtro por estratégia', n == 1, n)
        await pg.click('.flt button:nth-child(1)')
        PAY2 = json.loads(json.dumps(PAY)); PAY2['L'].append(sx('d', 'Novo x Jogo', None, dk=3600)); PAY2['L'][1]['out'] = 'Saída do método: 0x0 aos 70'
        state['pay'] = PAY2
        await ev("load()"); await pg.wait_for_timeout(300)
        r = await ev("({vib:window.__vib,nw:!!document.querySelector('.c.new[data-k=\"d\"]')})")
        confere('1.82: sinal novo vibra e é destacado; "Saia agora" novo vibra mais forte', len(r['vib']) == 2 and r['vib'][0] == [80] and len(r['vib'][1]) == 5 and r['nw'], r)
        PAY3 = json.loads(json.dumps(PAY2)); PAY3['t'] = int(time.time() * 1000) - 10 * 60000; state['pay'] = PAY3
        await ev("load()"); await pg.wait_for_timeout(300)
        r = await ev("({on:document.querySelector('#stale').classList.contains('on'),t:document.querySelector('#stale').textContent})")
        confere('1.82: avisa quando os dados estão velhos (PC desligado ou dormindo)', r['on'] and '10 min' in r['t'], r)
        state['pay'] = PAY
        for v, txt in [('q', 'Fulham x Leeds'), ('n', 'Everton x Sunderland'), ('w', 'Lay 0x3 · trading')]:
            await pg.click(f'#nav button[data-v="{v}"]'); await pg.wait_for_timeout(150)
            t = await ev("document.querySelector('#V').innerText")
            confere(f'1.82: aba {v} mostra os dados', txt in t, t[:200])
        await pg.click('#nav button[data-v="c"]'); await pg.wait_for_timeout(100)
        await pg.fill('#q_ob', '10'); await pg.fill('#q_sb', '100'); await pg.fill('#q_ol', '23')
        t = await ev("document.querySelector('#cqr').innerText")
        confere('1.82: calculadora no celular (10 / 100 / 23 → lay 43,48 e −56,52)', '43,48' in t and '−56,52' in t, t)
        await pg.click('.cqm button[data-m="t3"]'); await pg.fill('#q_o3', '80'); await pg.fill('#q_o2', '38')
        t = await ev("document.querySelector('#cqr').innerText")
        confere('1.82: calculadora Lay 0x3 no celular', '2,11 · entrar' in t, t)
        await pg.click('#nav button[data-v="h"]')
        await pg.emulate_media(color_scheme='light'); await pg.wait_for_timeout(200)
        r = await ev("""(()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*m[0]+.7152*m[1]+.0722*m[2]};const ct=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
          const bg=getComputedStyle(document.body).backgroundColor,card=getComputedStyle(document.querySelector('.c')).backgroundColor,bar=getComputedStyle(document.querySelector('.c'),'::before').backgroundColor;
          const els=[...document.querySelectorAll('.c .lg,.c .j,.od small,.plan,.stk,.sect')].filter(e=>e.offsetParent);return{bg,bar,min:Math.min(...els.map(e=>ct(getComputedStyle(e).color,card))),fs:Math.min(...els.map(e=>parseFloat(getComputedStyle(e).fontSize)))}})()""")
        confere('1.82: tema claro automático, com contraste ≥ 4,5 e a cor clara da estratégia', r['bg'] == 'rgb(244, 246, 245)' and r['bar'] == 'rgb(21, 128, 61)' and r['min'] >= 4.5 and r['fs'] >= 11, r)
        confere('1.82: página do celular sem erros', not erros, erros[:3])
        await b.close()

    print('1.81: valor na exchange, setinhas, base de odds reais, mistura da justa e revisão contra a exchange')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='177')
        await analisar(pg, ev)
        r = J(await ev(r"""JSON.stringify((()=>{window.__tkc=[];window.radar={tk:async(k,a)=>{window.__tkc.push([k,a]);return{ok:false}}};
          const ko=Math.floor(Date.now()/1000)+7200,P=LS.get(PK(),{});
          P['ra']={fid:7001,s:'lay03t',d:day(),ts:ko+600,hn:'A1',an:'B1'};P['rb']={fid:7002,s:'u25',sh:true,d:day(),ts:ko,hn:'A2',an:'B2'};P['rc']={fid:7001,s:'u25',sh:true,d:day(),ts:ko+600,hn:'A1',an:'B1'};LS.set(PK(),P);
          const C=tkCand().map(f=>[f.fixture.id,f.sh]);
          const m0={'cs0:3':{b:58,l:62},'cs0:2':{b:29,l:31},'fu2.5':{b:2.1,l:2.2}},m={'cs0:3':{b:56,l:60},'cs0:2':{b:29,l:31},'fu2.5':{b:2.3,l:2.4}};
          tkPut(7001,{id:'qq',nm:'A1 v B1',q:'a1',ko:ko+600,t:Date.now(),m:m0,m0:m0});tkPut(7001,{id:'qq',nm:'A1 v B1',q:'a1',ko:ko+600,t:Date.now(),m,m0});
          const Q=LS.get(PK(),{});
          const st=strats.find(x=>x.id==='lay03t'),s={st,f:{fixture:{id:7001,timestamp:ko+600},teams:{home:{name:'A1'},away:{name:'B1'}}},past:false};
          return{C,xoA:Q.ra.xo,xoC:Q.rc.xo,cell:tkCell(s,{lay:true,ref:80}),cell2:tkCell(s,{lay:true,ref:40}),v1:tkVal(20,25,true,2.8),v2:tkVal(1.5,1.6,false,2.8),v3:tkVal(1.7,1.6,false,2.8),
           pk:(()=>{const g=sigs.find(x=>mktKey(x.st)&&fairModel(x)!=null);if(!g)return null;const k=mktKey(g.st),fid=g.f.fixture.id,mm={};mm[k]={b:2,l:2.1};tkPut(fid,{id:'zz',nm:'x',q:'x',ko:g.f.fixture.timestamp,t:Date.now(),m:mm,m0:mm});const sp=Object.assign({},g,{past:false});return[tkProb(sp),fairModel(sp),fairOf(sp)]})()}})())"""))
        confere('1.81: base de odds reais também lê as sombras, mas depois dos sinais de verdade', [7001, False] in r['C'] and r['C'][-1] == [7002, True] and all(not x[1] for x in r['C'][:-1]), r['C'])
        confere('1.81: cada sinal do jogo (inclusive sombra) guarda a primeira e a última odd da exchange, do mercado dele e do 0x2/0x3', r['xoA']['k'] == 'cs0:3' and r['xoA']['m0']['cs0:3']['l'] == 62 and r['xoA']['mc']['cs0:3']['l'] == 60 and r['xoA']['mc']['cs0:2']['b'] == 29 and r['xoC']['k'] == 'fu2.5' and r['xoC']['m0']['fu2.5']['b'] == 2.1 and r['xoC']['mc']['fu2.5']['b'] == 2.3, [r['xoA'], r['xoC']])
        confere('1.81: setinha da exchange (o lay do 0x3 caiu de 62 para 60) e "tem valor" só quando passa da justa com a comissão', 'class="ar dn"' in r['cell'] and 'tem valor' in r['cell'] and 'tem valor' not in r['cell2'], [r['cell'], r['cell2']])
        confere('1.81: conta do valor: lay 20 com justa 25 tem; back 1,50 com justa 1,60 não; back 1,70 tem', r['v1'] is True and r['v2'] is False and r['v3'] is True, r)
        confere('1.81: a odd justa mistura o modelo com a exchange (média de back e lay) quando há leitura recente', r['pk'] and abs(r['pk'][0] - (1/2 + 1/2.1) / 2) < 1e-6 and r['pk'][2] != r['pk'][1], r['pk'])
        r = J(await ev(r"""JSON.stringify((()=>{const H=hist(),d=day();
          H['h1']={s:'lay03t',d,r:'g',xo:{k:'cs0:3',mc:{'cs0:3':{b:58,l:60}}}};H['h2']={s:'lay03t',d,r:'r',xo:{k:'cs0:3',mc:{'cs0:3':{b:58,l:60}}}};
          H['h3']={s:'e_o15',d,r:'g',xo:{k:'ft1.5',mc:{'ft1.5':{b:1.3,l:1.32}}}};H['h4']={s:'e_o15',d,r:'v',xo:{k:'ft1.5',mc:{'ft1.5':{b:1.3,l:1.32}}}};LS.set(HK(),H);
          const R=tkRev(30),c=(+cfg.comissao||0)/100;return{R,c}})())"""))
        a, o, c = r['R'].get('lay03t'), r['R'].get('e_o15'), r['c']
        confere('1.81: revisão contra a exchange: lay no preço de lay e back no de back, com a comissão; anulado fica fora', a and a['n'] == 2 and abs(a['pl'] - ((1 - c) - 59)) < 1e-6 and abs(a['risk'] - 118) < 1e-6 and o and o['n'] == 1 and abs(o['pl'] - .3 * (1 - c)) < 1e-6, r['R'])
        await ev("location.hash='#analises'"); await pg.wait_for_timeout(400)
        r = J(await ev("JSON.stringify({t:document.querySelector('#tkRevBox').textContent})"))
        confere('1.81: Análises mostra "Contra a exchange" por estratégia', 'Lay 0x3 · trading' in r['t'] and 'poucos sinais' in r['t'], r)
        await ev("location.hash='#hoje'"); await pg.wait_for_timeout(300); await ev("view='cards';render()"); await pg.wait_for_timeout(200)
        r = J(await ev("""JSON.stringify((()=>{const b=document.querySelector('article.card .lgline .tkb');if(!b)return null;const s=document.querySelector('article.card .lgline .sfi');const R=b.getBoundingClientRect();return{h:R.height,fs:parseFloat(getComputedStyle(b).fontSize),next:b.previousElementSibling===s,inHd:!!document.querySelector('article.card .c2-top > .tkb')}})())"""))
        confere('1.81: botão do Ticklay pequeno e ao lado do ícone do Sofascore', r and r['h'] <= 20 and r['fs'] >= 11 and r['next'] and not r['inHd'], r)
        confere('1.81: sem erros', not erros, erros[:3])
        await b.close()

    print('1.80: odds da exchange (Ticklay), só leitura e com limite')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='177')
        r = J(await ev(r"""JSON.stringify((()=>{const ko=Math.floor(Date.now()/1000)+7200,iso=t=>new Date(t*1000).toISOString();
          const f={fixture:{id:9001,timestamp:ko},teams:{home:{name:'Arsenal'},away:{name:'Manchester United'}}};
          const E=[{id:'aaa',name:'Arsenal U21 v Chelsea U21',start:iso(ko)},{id:'w2ml',name:'Arsenal v Man Utd',start:iso(ko+300)},{id:'old',name:'Arsenal v Man Utd',start:iso(ko-86400)}];
          const f2={fixture:{id:9002,timestamp:ko},teams:{home:{name:'Nottingham Forest'},away:{name:'Wolverhampton Wanderers'}}};
          const K=tkKeys({id:'w2ml',name:'Arsenal v Man Utd',m:{'CORRECT_SCORE|0 - 3':{b:200,l:220},'CORRECT_SCORE|0 - 2':{b:65,l:70},'OVER_UNDER_15|Over 1.5 Goals':{b:1.16,l:1.18},'OVER_UNDER_15|Under 1.5 Goals':{b:6.6,l:7},'BOTH_TEAMS_TO_SCORE|Yes':{b:1.8,l:1.82},'MATCH_ODDS|Arsenal':{b:1.43,l:1.44},'MATCH_ODDS|Man Utd':{b:8,l:8.2}}});
          return{m1:(tkMatch(E,f)||{}).id||null,m2:(tkMatch([{id:'nf',name:'Nottm Forest v Wolves',start:iso(ko)}],f2)||{}).id||null,m3:tkMatch([{id:'x',name:'Arsenal v Man Utd',start:iso(ko+3600)}],f),K,off:tkOn()}})())"""))
        confere('1.80: acha o jogo certo (mesmo horário e os dois times; "Man Utd", "Nottm Forest" e "Wolves" batem)', r['m1'] == 'w2ml' and r['m2'] == 'nf' and r['m3'] is None, r)
        confere('1.80: lê os mercados com as chaves do app (placar, over/under, ambas, mandante)', r['K'].get('cs0:3', {}).get('l') == 220 and r['K'].get('ft1.5', {}).get('b') == 1.16 and r['K'].get('fu1.5', {}).get('l') == 7 and r['K'].get('btts', {}).get('b') == 1.8 and r['K'].get('home', {}).get('b') == 1.43 and 'cs0:2' in r['K'], r['K'])
        confere('1.80: fora do programa de computador fica desligado (nenhuma chamada)', r['off'] is False, r)
        await ev(r"""(()=>{const ko=Math.floor(Date.now()/1000)+7200,iso=new Date(ko*1000).toISOString();window.__tkc=[];window.__open=[];window.open=u=>{window.__open.push(u)};
          window.__tkr={ok:true,n:1,events:[{id:'w2ml',name:'Arsenal v Man Utd',start:iso,m:{'CORRECT_SCORE|0 - 3':{b:58,l:60},'CORRECT_SCORE|0 - 2':{b:29,l:31}}}]};
          window.radar={tk:async(k,a)=>{window.__tkc.push([k,a]);return window.__tkr}};
          const P=LS.get(PK(),{});P['tkx']={fid:9001,s:'lay03t',d:day(),ts:ko,hn:'Arsenal',an:'Manchester United',j:'Arsenal x Manchester United'};P['tky']={fid:9003,s:'lay03t',d:day(),ts:ko-86400*2,hn:'Old',an:'Game'};LS.set(PK(),P)})()""")
        await ev("tkTick()"); await pg.wait_for_timeout(200)
        await ev("tkTick()"); await pg.wait_for_timeout(200)
        r = J(await ev(r"""JSON.stringify((()=>{const p=LS.get(PK(),{}).tkx,c=trCtx(p),st=strats.find(x=>x.id==='lay03t');
          const s={st,f:{fixture:{id:9001,timestamp:p.ts},teams:{home:{name:'Arsenal'},away:{name:'Manchester United'}}},past:false};
          return{calls:window.__tkc,rec:tkGet(9001),c,cell:tkCell(s,{lay:true}),q:tkRatio(9001)}})())"""))
        confere('1.80: só busca jogo com sinal e antes do início (sombras: ver 1.81); uma chamada por vez e não repete com dado novo', len(r['calls']) == 1 and r['calls'][0][0] == 'search' and r['calls'][0][1] == 'arsenal' and r['rec']['id'] == 'w2ml', r['calls'])
        confere('1.80: Lay 0x3 · trading confere com a exchange (lay do 0x3 ÷ back do 0x2 = 60 ÷ 29)', r['c']['o'] == 60 and r['c']['o02'] == 29 and abs(r['q']['R'] - 2.069) < .01, r['c'])
        confere('1.80: o card mostra a odd da exchange e a razão com a cor da faixa', 'Exchange' in r['cell'] and '60' in r['cell'] and '0x3÷0x2 2,07' in r['cell'] and 'tkr g' in r['cell'], r['cell'])
        await ev("(()=>{const S=tkAll();S[9001].t=Date.now()-31*60e3;LS.set('rt_tk',S);window.__tkr.events=[{id:'zzz',name:'Arsenal v Chelsea',start:window.__tkr.events[0].start,m:{}},Object.assign({},window.__tkr.events[0],{m:{'CORRECT_SCORE|0 - 3':{b:56,l:58},'CORRECT_SCORE|0 - 2':{b:28,l:30}}})]})()")
        await ev("tkTick()"); await pg.wait_for_timeout(200)
        await ev("tkOpen(9001,null)"); await pg.wait_for_timeout(100)
        r = J(await ev("JSON.stringify({calls:window.__tkc,rec:tkGet(9001),open:window.__open})"))
        confere('1.80: dado velho: relê com a mesma busca, fica com o jogo do mesmo código e guarda a primeira leitura', len(r['calls']) == 2 and r['calls'][1] == ['search', 'arsenal'] and r['rec']['id'] == 'w2ml' and r['rec']['m']['cs0:3']['l'] == 58 and r['rec']['m0']['cs0:3']['l'] == 60, r)
        confere('1.80: "Abrir no Ticklay" vai direto no jogo pelo código', r['open'] == ['https://ticklay.com/evento/jogo-w2ml'], r['open'])
        await ev(r"""(()=>{window.__tkr={ok:true,n:3,events:[]};const P=LS.get(PK(),{}),ko=Math.floor(Date.now()/1000)+3600;P['tkw']={fid:9005,s:'lay03t',d:day(),ts:ko,hn:'Time Raro',an:'Outro Clube'};LS.set(PK(),P)})()""")
        await ev("tkTick()"); await pg.wait_for_timeout(200)
        await ev("tkTick()"); await pg.wait_for_timeout(200)
        r = J(await ev("JSON.stringify({calls:window.__tkc.slice(2),rec:tkGet(9005)})"))
        confere('1.80: jogo não encontrado: tenta mandante e visitante uma vez e não insiste por 6 h', len(r['calls']) == 2 and r['rec']['miss'] == 1, r)
        await ev(r"""(()=>{window.radar.tk=async(k,a)=>{window.__tkc.push([k,a]);return{ok:false,err:'recusado (429)',stop:true}};const S=tkAll();S[9001].t=Date.now()-60*60e3;LS.set('rt_tk',S)})()""")
        await ev("tkTick()"); await pg.wait_for_timeout(200)
        n1 = J(await ev("JSON.stringify(window.__tkc.length)"))
        await ev("(()=>{const S=tkAll();S[9001].t=Date.now()-60*60e3;LS.set('rt_tk',S)})()")
        await ev("tkTick()"); await pg.wait_for_timeout(200)
        r = J(await ev("JSON.stringify({n:window.__tkc.length,stop:tkStopped(),q:tkRatio(9001)})"))
        confere('1.80: se o site recusar (403/429), para tudo até o dia seguinte e mantém a última odd lida', r['stop'] and r['n'] == n1 and r['q'] and r['q']['o3'] == 58, [n1, r])
        confere('1.80: sem erros', not erros, erros[:3])
        await b.close()

    print('1.78: Calculadora de trading (Back/Lay, Lay/Back e Lay 0x3)')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='177')
        r = J(await ev(r"""JSON.stringify((()=>{const a=[...document.querySelectorAll('.tabs a')].map(x=>x.getAttribute('href'));
          const bl=cqCalc('bl',{ob:'10',sb:'100',ol:'23'},0),blc=cqCalc('bl',{ob:'2,10',sb:'100',ol:'1,80'},5),lb=cqCalc('lb',{ol:'3,4',rl:'100',ob:'4,2'},2.8),
          t3=cqCalc('t3',{o3:'80',o2:'38',oh:'160'},2.8),t3b=cqCalc('t3',{o3:'60',o2:'23'},2.8),t3c=cqCalc('t3',{o3:'60',o2:'18'},2.8),nada=cqCalc('bl',{ob:'',sb:'100',ol:'2'},0);
          return{menu:a.indexOf('#calc')===a.indexOf('#banca')+1,bl,blc,lb,t3,t3b,t3c,nada}})())"""))
        confere('1.78: Calculadora entra no menu Operar, logo depois de Minha banca', r['menu'], r)
        confere('1.78: Back/Lay igual ao site de referência (odd 10, stake 100, lay 23 → lay 43,48 e −56,52)', abs(r['bl']['stake'] - 43.478) < .01 and abs(r['bl']['pl'] + 56.52) < .01 and abs(r['bl']['pct'] + 56.52) < .01, r['bl'])
        confere('1.78: green no Back/Lay já desconta a comissão (2,10 → 1,80, stake 100, 5%)', abs(r['blc']['stake'] - 116.667) < .01 and abs(r['blc']['pl'] - 16.667 * .95) < .01, r['blc'])
        confere('1.78: Lay/Back pela responsabilidade (lay 3,4, resp. 100, sai a 4,2 → back 33,73 e +7,71 com 2,8%)', abs(r['lb']['stake'] - 33.730) < .01 and abs(r['lb']['pl'] - 7.714) < .01, r['lb'])
        confere('1.78: Lay 0x3: 80 ÷ 38 = 2,11 entra; red vale 1,1 green; parcial a 160 = +48,6%', abs(r['t3']['R'] - 2.105) < .01 and r['t3']['sem'] == 'g' and abs(r['t3']['redG'] - 1.135) < .01 and abs(r['t3']['part'] - 48.6) < .05 and abs(r['t3']['min2'] - 36.36) < .01, r['t3'])
        confere('1.78: Lay 0x3: 60 ÷ 23 é apertado e 60 ÷ 18 não entra; sem a odd do intervalo, o parcial fica vazio', r['t3b']['sem'] == 'y' and r['t3b']['part'] is None and r['t3c']['sem'] == 'r', [r['t3b'], r['t3c']])
        confere('1.78: campo vazio não calcula', r['nada'] is None, r['nada'])
        await ev("location.hash='#calc'"); await pg.wait_for_timeout(300)
        await pg.click('#cqM button[data-cm="t3"]'); await pg.fill('#cq_o3', '80'); await pg.fill('#cq_o2', '38')
        r = J(await ev("""JSON.stringify({vis:!document.querySelector('#vCalc').hidden,txt:document.querySelector('#cqR').innerText,st:LS.get('rt_calc',{}),fb:document.querySelector('#fbar').hidden,
          font:[...document.querySelectorAll('#vCalc *')].filter(e=>e.offsetParent&&e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>parseFloat(getComputedStyle(e).fontSize)).reduce((a,b)=>Math.min(a,b),99),
          ff:getComputedStyle(document.querySelector('#cqR .cq-row b')).fontFamily})"""))
        confere('1.78: a tela mostra o Lay 0x3 com a razão e guarda o que foi digitado', r['vis'] and '2,11 · entrar' in r['txt'] and 'Zebra marca 1º' in r['txt'] and r['st'].get('m') == 't3' and r['st']['v'].get('t3.o3') == '80' and r['fb'], r)
        confere('1.78: fonte Inter e nada menor que 11px', 'Inter' in r['ff'] and r['font'] >= 11, r)
        await pg.click('#cqM button[data-cm="bl"]'); await pg.fill('#cq_ob', '10'); await pg.fill('#cq_sb', '100'); await pg.fill('#cq_ol', '23')
        await pg.click('#cqC button'); await pg.fill('#cqCm', '6,5')
        r = J(await ev("JSON.stringify({txt:document.querySelector('#cqR').innerText,cm:LS.get('rt_calc',{}).cm,cfg:cfg.comissao})"))
        confere('1.78: Back/Lay na tela, e a comissão muda só na calculadora', '43,48' in r['txt'] and '−56,52' in r['txt'] and r['cm'] == 6.5 and r['cfg'] != 6.5, r)
        await ev("document.documentElement.classList.add('light')")
        r = J(await ev("""JSON.stringify((()=>{const lum=c=>{const m=c.match(/\\d+(\\.\\d+)?/g).map(Number).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*m[0]+.7152*m[1]+.0722*m[2]};
          const bg=lum(getComputedStyle(document.querySelector('.cq-card')).backgroundColor);return[...document.querySelectorAll('#cqR .cq-row')].map(e=>{const l=lum(getComputedStyle(e).color);return Math.round((Math.max(l,bg)+.05)/(Math.min(l,bg)+.05)*10)/10})})())"""))
        confere('1.78: no tema claro as linhas do resultado têm contraste ≥ 3:1', min(r) >= 3, r)
        confere('1.78: sem erros', not erros, erros[:3])
        await b.close()

    print('1.77: Lay 0x3 · trading (saídas do método e razão 0x3 ÷ 0x2)')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='177')
        r = J(await ev(r"""JSON.stringify((()=>{const F=(st,gh,ga,hh,ha,ev,el)=>({fixture:{status:{short:st,elapsed:el??90}},teams:{home:{id:1},away:{id:2}},goals:{home:gh,away:ga},score:{halftime:{home:hh,away:ha}},events:ev});
          const G=(t,m)=>({type:'Goal',detail:'Normal Goal',team:{id:t},time:{elapsed:m}});const st=strats.find(s=>s.id==='lay03t'),R=st.resultado,c={o:60,o02:23};
          const i=strats.findIndex(s=>s.id==='lay03t'),j=strats.findIndex(s=>s.id==='lay032');
          const ids=['e_o05ht2','e_o05ht','e_lay012','e_lay01','lay032','lay03','e_casa','e_o15','e_lay10','e_o05ft','btts_sim','u25','bttsn','lay03t'];
          const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],dist=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
          const md=th=>{document.documentElement.classList.toggle('light',th==='light');const C=ids.map(id=>rgb(scol({id})));let m=1e9;for(let a=0;a<C.length;a++)for(let b2=a+1;b2<C.length;b2++)m=Math.min(m,dist(C[a],C[b2]));return Math.round(m)};
          const d=md('dark'),l=md('light');document.documentElement.classList.remove('light');
          return{nome:st.nome,ativo:st.ativo&&!st.sombra,depois:i===j+1,niv:st.nivel,prio:st.prio??null,cond:st.condicoes.map(c=>c.m+c.op+c.v),met:!!METRICS.razao_03_02&&VK.includes('razao_03_02'),d,l,
           casa:judge(R,F('FT',2,1,1,0,[G(1,20),G(2,60),G(1,80)]),false,c),
           zebra:judge(R,F('FT',2,1,0,1,[G(2,30),G(1,50),G(1,70)]),false,c),
           ht00:judge(R,F('HT',0,0,0,0,[],45),false,c),
           ft2t:judge(R,F('FT',0,3,0,0,[G(2,50),G(2,60),G(2,70)]),false,c),
           vivo:judge(R,F('1H',0,0,null,null,[],30),false,c),
           semLances:judge(R,F('FT',0,2,0,1,[]),false,c),
           modelo:judge(R,F('FT',0,1,0,1,[G(2,10)]),false,{v:{razao_03_02:2,p_placar_03:4}}),
           ambos:judge(R,F('FT',1,1,1,1,[]),false,c),ambosAprox:judge(R,F('FT',1,1,1,1,[]),true,c),
           txt:saidaTxt(st)}})())"""))
        confere('1.77/1.79: Lay 0x3 · trading ativa, secundária, com a razão até 2,2 e os 4 filtros de gols dos últimos 10', r['nome'] == 'Lay 0x3 · trading' and r['ativo'] and r['depois'] and r['niv'] == 's' and r['prio'] is None and 'razao_03_02<=2.2' in r['cond'] and 'h_ult10c_gols_pro>=1.8' in r['cond'] and 'a_ult10f_gols_contra>=1.5' in r['cond'] and r['met'], r)
        confere('1.77: a cor nova fica bem diferente das outras 13 nos dois temas', r['d'] >= 45 and r['l'] >= 45, r)
        confere('1.77: mandante marca primeiro no 1º tempo = green cheio (sem saída)', r['casa']['r'] == 'g' and r['casa'].get('pl') is None, r['casa'])
        confere('1.77: zebra marca primeiro = red na odd do 0x2 (60 ÷ 23 → −2,73% da responsabilidade, como no exemplo)', r['zebra']['r'] == 'r' and abs(r['zebra']['pl'] + 2.727) < .01 and 'Saída na odd do 0x2' in r['zebra']['m'], r['zebra'])
        confere('1.77: 0x0 no intervalo = metade do green (+0,85%), mesmo que o jogo termine 0x3 depois', r['ht00']['r'] == 'g' and abs(r['ht00']['pl'] - .847) < .01 and r['ft2t']['r'] == 'g' and abs(r['ft2t']['pl'] - .847) < .01, [r['ht00'], r['ft2t']])
        confere('1.77: no 1º tempo sem gol ainda não decide', r['vivo'] is None, r['vivo'])
        confere('1.77: sem os lances, vale o placar do intervalo; sem a odd da casa, usa a odd e a razão do modelo', r['semLances']['r'] == 'r' and r['modelo']['r'] == 'r' and abs(r['modelo']['pl'] + 100/24) < .01, [r['semLances'], r['modelo']])
        confere('1.77: os dois marcaram no 1º tempo e sem lances: espera os lances; no backtest conta como green', r['ambos'] is None and r['ambosAprox']['r'] == 'g', [r['ambos'], r['ambosAprox']])
        confere('1.77: o card explica as três saídas', 'odd do 0x2' in r['txt'] and 'intervalo' in r['txt'] and 'mandante' in r['txt'], r['txt'])
        confere('1.77: sem erros', not erros, erros[:3])
        await b.close()

    print('1.75: auditoria — contraste, tipografia, cores, temporadas, ordem e Banca')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='169')
        await analisar(pg, ev)
        await ev(r"""(()=>{const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const ids=strats.filter(s=>s.ativo&&!s.sombra).map(s=>s.id),H=hist(),B=bets();let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 for(let i=0;i<170;i++){const d=ymd(new Date(Date.now()-(1+Math.floor(rnd()*45))*864e5)),sid=ids[i%ids.length],st=strats.find(s=>s.id===sid),fid=9000+i,lay=isLay(st);
  const r=rnd()<(lay?.86:.72)?'g':'r',o=lay?+(8+rnd()*20).toFixed(2):+(1.3+rnd()*.8).toFixed(2);
  H[fid+':'+sid]={s:sid,n:st.nome,mk:st.mercado||'',d,ts:Math.floor(Date.parse(d+'T15:00')/1000),lg:['Inglaterra · Premier League','Brasil · Série A','Itália · Serie A','Alemanha · Bundesliga'][i%4],hn:'Time '+i,an:'Rival '+i,j:'Time '+i+' x Rival '+i,v:{},fz:50+Math.round(rnd()*40),r,auto:true,placar:r==='g'?'2x1':'0x1',o0:o,oe:o};
  if(i%6===0)B.push({id:'b'+i,t:Date.now()-i*1e5,d,jogo:'Time '+i+' x Rival '+i,sid,snome:st.nome,tipo:lay?'lay':'back',oi:o,oo:null,st:lay?5:2,res:r,nota:'',k:fid+':'+sid,sync:1})}
 LS.set(HK(),H);LS.set(BTK,B);render();return Object.keys(H).length})()""")
        CK = r"""(()=>{const lum=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;const k=/color\(srgb/.test(c)?1:255;const [r,g,b]=m.slice(0,3).map(x=>{x=+x/k;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
          const bgOf=e=>{while(e){const c=getComputedStyle(e).backgroundColor;if(c&&!/rgba\(0, 0, 0, 0\)|transparent/.test(c)){const m=c.match(/[\d.]+/g);if(!m[3]||+m[3]>.9)return c}e=e.parentElement}return getComputedStyle(document.body).backgroundColor};
          const vis=e=>{const r=e.getBoundingClientRect();if(r.width<1||r.height<1)return false;const c=getComputedStyle(e);return c.visibility!=='hidden'&&c.display!=='none'&&+c.opacity>.05&&!e.closest('[hidden]')};
          const T=[...document.querySelectorAll('main *,.side *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>1)&&vis(e));
          const low=[],small=[],sz=new Set();T.forEach(e=>{const c=getComputedStyle(e),f=parseFloat(c.fontSize);sz.add(c.fontSize);if(f<11)small.push(e.className+' '+c.fontSize);const m=c.color.match(/[\d.]+/g);if(m[3]&&+m[3]<.6)return;const a=lum(c.color),bb=lum(bgOf(e));if(a==null||bb==null)return;const cr=(Math.max(a,bb)+.05)/(Math.min(a,bb)+.05);if(cr<3)low.push(cr.toFixed(2)+' '+e.tagName+'.'+e.className+' «'+e.textContent.trim().slice(0,24)+'»')});
          return JSON.stringify({low:low.slice(0,6),nlow:low.length,small:small.slice(0,4),nsz:sz.size})})()"""
        for th in ('dark', 'light'):
            await ev(f"setTheme('{th}')")
            for h in ('hoje', 'banca', 'desempenho', 'historico', 'analises', 'estrategias', 'quase'):
                await ev(f"location.hash='#{h}';route();render()"); await pg.wait_for_timeout(450)
                r = J(await ev(CK))
                confere(f'1.75: {th}/{h}: nenhum texto com contraste abaixo de 3:1 e nenhuma letra abaixo de 11 px', r['nlow'] == 0 and not r['small'] and r['nsz'] <= 9, r)
        await ev("setTheme('dark')")
        r = J(await ev("""JSON.stringify((()=>{const y=new Date().getFullYear();const ids=['e_o05ht2','e_o05ht','e_lay012','e_lay01','lay032','lay03','e_casa','e_o15','e_lay10','e_o05ft','btts_sim','u25','bttsn'];
          const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
          const md=th=>{document.documentElement.classList.toggle('light',th==='light');const C=ids.map(id=>rgb(scol({id})));let m=1e9;for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++)m=Math.min(m,dist(C[i],C[j]));return Math.round(m)};
          const d=md('dark'),l=md('light');document.documentElement.classList.remove('light');
          return{seasons:BT_SEASONS(),y,d,l,z:[sgc(0),sgc(.001),sgc(-.001),sgc(.3),sgc(-.3),sgc(null)],nome:strats.find(s=>s.id==='lay032').nome}})())"""))
        confere('1.75: o Backtest oferece a temporada do ano atual', r['seasons'][-1] == r['y'] and len(r['seasons']) == 5, r)
        confere('1.75: as 13 estratégias têm cores bem diferentes nos dois temas', r['d'] >= 45 and r['l'] >= 45, r)
        confere('1.75: zero (ou quase zero) fica neutro, sem verde nem vermelho', r['z'] == ['', '', '', 'pos', 'neg', ''], r)
        confere('1.75: o Lay 0x3 v2 ganha descrição no nome', r['nome'] == 'Lay 0x3 · favorito forte v2', r)
        r = J(await ev("""(()=>{location.hash='#estrategias';route();const hs=[...document.querySelectorAll('#sl .stc-gh')].map(x=>x.textContent),ns=[...document.querySelectorAll('#sl .stc-g:first-child .str-n b')].map(b=>b.textContent),sub=document.querySelector('#sl .str-n small').textContent;
          const exp=strats.filter(s=>s.ativo&&!s.sombra).sort((a,b)=>SEL_NIV[nivOf(a)]-SEL_NIV[nivOf(b)]||(+a.prio||99)-(+b.prio||99)).map(s=>s.nome);return JSON.stringify({hs,ok:JSON.stringify(ns)===JSON.stringify(exp),ns:ns.slice(0,4),sub})})()"""))
        confere('1.75: a tela Estratégias segue a ordem de prioridade do Hoje, com o nome de cada grupo, e diz "regras rev." em vez de "versão"', r['ok'] and r['hs'][:1] == ['Principais'] and 'regras rev.' in r['sub'] and 'versão' not in r['sub'], r)
        r = J(await ev("""(()=>{LS.set('rt_bkser',null);location.hash='#banca';route();bankUI();const on=()=>[...document.querySelectorAll('[data-bkser][aria-pressed="true"]')].map(x=>x.dataset.bkser);const a=on();
          const off=document.querySelector('[data-bkser][aria-pressed="false"]');off.click();const b=on();const st=document.querySelector('.bkt .bk-stw');return JSON.stringify({a:a.length,b:b.length,tagFirst:st&&st.firstElementChild.classList.contains('tag'),wrap:getComputedStyle(document.querySelector('.bkt th')).whiteSpace})})()"""))
        confere('1.75: gráficos da Banca começam com as 5 estratégias com mais entradas e dá para trocar', r['a'] == 5 and r['b'] == 6, r)
        confere('1.75: na tabela de Entradas a etiqueta back/lay fica antes do nome e o cabeçalho não quebra', r['tagFirst'] and r['wrap'] == 'nowrap', r)
        r = J(await ev("""(()=>{location.hash='#desempenho';route();renderDes(Object.values(hist()));return JSON.stringify({t:document.querySelector('#kAl').textContent})})()"""))
        confere('1.75: o acerto do Desempenho mostra a margem de erro sem cortar (forma curta G/R)', ('G · ' in r['t'] and 'margem' in r['t']), r)
        confere('1.75: sem erros', not erros, erros[:3])
        await b.close()

    print('1.74: pressão a cada 5 min, odd da casa nos lays, reação do mandante, chance de o placar seguir')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='169')
        await ev("moSt().secAll=1")
        await ev("(()=>{cfg.hit0=day();['e_casa','e_lay01'].forEach(id=>{const s=strats.find(x=>x.id===id);s.condicoes=[];s.copas=true;s.ativo=true;s.sombra=false});cfg.par2=['e_lay01>e_casa'];LS.set('rt_strats2',strats);localStorage.setItem('__plan','pro');cfg.limite=7500;LS.set('rt_cfg',cfg)})()")
        await analisar(pg, ev)
        r = J(await ev(r"""(()=>{const now=Math.floor(Date.now()/1000),fid=1;sigs.forEach(s=>{if(s.f.fixture.id==fid)s.f.fixture.timestamp=now-62*60});
 const P=LS.get(PK(),{});Object.values(P).forEach(e=>{if(e.fid==fid){e.ts=now-62*60;delete e.hit;delete e.best}});LS.set(PK(),P);
 const snaps=[];let hx=0,ax=0,hs=[0,0,0],as=[0,0,0];for(let m=2;m<=55;m+=3){const k=m<23?.025:.06;hx+=k*3*(m%2?1.2:.8);ax+=(m<23?.03:.012)*3;hs=[hs[0]+(m<23?.5:1.2)|0,Math.round(hx*3),Math.round(m/7)];as=[Math.round(ax*9),Math.round(ax*3),Math.round(m/40)];
  snaps.push([now-(55-m)*60,m,0,m>=23?1:0,+hx.toFixed(2),+ax.toFixed(2),null,0,[hs[0],hs[1],hs[2],as[0],as[1],as[2]]])}
 const L=LS.get('rt_lvlog',{});L[fid]={d:day(),s:snaps};LS.set('rt_lvlog',L);
 const S=stats();S[fid]={s:'2H',e:55,h:0,a:1,t:Date.now(),gl:[[23,'a']]};LS.set(SK(),S);
 LV[fid]={t:Date.now(),el:55,st:'2H',H:0,A:1,S:{h:{sh:14,sog:5,ck:8,xg:hx},a:{sh:5,sog:2,ck:1,xg:ax}},red:{h:0,a:0},rm:[]};
 const st=strats.find(x=>x.id==='e_lay01');LVO[fid]={t:Date.now(),m:{[mktKey(st)]:3.2}};hitScan();render();
 const k=fid+':e_lay01',e=LS.get(PK(),{})[k]||hist()[k]||{};return JSON.stringify({hit:e.hit||null,cov:e.cov||null,fair:fairLive(sigs.find(s=>s.k===k)||{f:{fixture:{id:0}}}),pz:!!document.querySelector('.pz'),cvl:(document.querySelector('.cvl')||{}).textContent||'',lvx:[...document.querySelectorAll('.lvx')].map(x=>x.textContent)})})()"""))
        confere('1.74: lay com odd ao vivo da casa muito abaixo da justa ao vivo não marca "chegou" e guarda o motivo', r['hit'] is None and r['cov'] and r['cov']['o'] == 3.2, r)
        r = J(await ev("""(()=>{moSt().secAll=1;moSt().open={'1:e_lay01':1};render();const c=document.querySelector('article.card[data-fid="1"]');
          return JSON.stringify({cols:c.querySelectorAll('.pz .pz-c').length,goal:!!c.querySelector('.pz-gl'),now:!!c.querySelector('.pz-now'),leg:!!c.querySelector('.pz-h,.pz-lg'),cvl:[...c.querySelectorAll('.cvl')].map(x=>x.textContent),ag:[...c.querySelectorAll('.oc.ag')].map(x=>x.className+'|'+(x.getAttribute('title')||'')+'|'+x.textContent),ens:[...c.querySelectorAll('.ens')].map(x=>x.textContent),lvx:[...c.querySelectorAll('.lvx')].map(x=>x.textContent),ish:[...c.querySelectorAll('.istrip .is-h')].map(x=>x.textContent)})})()"""))
        confere('1.74/1.76: pressão em 18 blocos de 5 min, com o gol e o minuto atual, sem legenda', r['cols'] == 18 and r['goal'] and r['now'] and not r['leg'], r)
        ag = [x for x in r['ag'] if '3,20' in x]
        confere('1.76: sem a faixa amarela; a odd da casa do lay fica verde (dentro da entrada), sem "casa", e o motivo fica só na dica', not r['cvl'] and ag and ' in|' in ag[0] and 'casa' not in ag[0].split('|')[2] and 'não conta como chegou' in ag[0] and not any('Dentro da entrada' in t for t in r['ens']), r)
        confere('1.74: reação do mandante depois do gol sofrido', any('Reação do' in t and 'pressão que antes' in t for t in r['lvx']), r)
        confere('1.76: chance de o 0x1 seguir até a saída dos 70\' embaixo do gráfico, na linha da chance de gol', any("de seguir 0x1 até a saída (70')" in t for t in r['ish']) and not any('Chance de seguir' in t for t in r['lvx']), r)
        r = J(await ev("""(()=>{const k='1:e_lay01',P=LS.get(PK(),{}),H=hist(),e=P[k]||H[k];delete e.hit;delete e.cov;delete e.best;if(P[k])LS.set(PK(),P);else LS.set(HK(),H);const st=strats.find(x=>x.id==='e_lay01'),f=covOf(st,1,1.01);
          const p=pLiveC(st,vOfFid(1),LV[1]),fair=1/p;LVO[1]={t:Date.now(),m:{[mktKey(st)]:Math.min(entLim(st),+(fair*.95).toFixed(2))}};hitScan();const e2=LS.get(PK(),{})[k]||hist()[k];return JSON.stringify({hit:!!(e2&&e2.hit),fair})})()"""))
        confere('1.74: com a odd da casa perto da justa, o lay continua marcando "chegou"', r['hit'], r)
        for v in ('mesa', 'list'):
            await ev(f"view='{v}';LS.set('rt_view','{v}');msSel=1;render()"); await pg.wait_for_timeout(400)
            n = await ev("document.querySelectorAll('.pz .pz-c').length")
            confere(f'1.74: faixa de pressão também na {v}', n >= 18, n)
        confere('1.74: sem erros', not erros, erros[:3])
        await b.close()

    print('1.73: aba Quase sinais')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='169')
        await analisar(pg, ev)
        r = J(await ev(r"""JSON.stringify((()=>{const L=[...document.querySelectorAll('.tabs a')].map(a=>a.getAttribute('href'));
          return{ord:L.indexOf('#quase')===L.indexOf('#hoje')+1&&L.indexOf('#banca')===L.indexOf('#quase')+1,ana:!document.querySelector('#vAna #allG')&&!document.querySelector('#vAna #nmB'),qs:!!document.querySelector('#vQs #allG')&&!!document.querySelector('#vQs #nmB'),badge:!document.querySelector('#tQs .bd,#tQs .badge')}})())"""))
        confere('1.73: "Quase sinais" no menu entre Hoje e Minha banca, sem número; jogos analisados e tabela saíram de Análises', r['ord'] and r['ana'] and r['qs'] and r['badge'], r)
        r = J(await ev(r"""JSON.stringify((()=>{const R=LS.get(GK(),{}),w=Object.values(R).filter(x=>x.nm&&Object.keys(x.nm).length);
          return{n:w.length,ok:w.every(x=>x.j&&x.nv&&Object.keys(x.nm).every(k=>Array.isArray(x.nv[k])))}})())"""))
        confere('1.73: a análise guarda o nome do jogo e o valor de cada filtro que barrou', r['ok'], r)
        r = J(await ev(r"""JSON.stringify((()=>{const st=strats.find(s=>s.id==='e_lay01'),c=strats.find(s=>s.id==='e_casa');[st,c].forEach(s=>{s.ativo=true;s.sombra=false});LS.set('rt_strats2',strats);
          const d=day(),now=Math.floor(Date.now()/1000),B=LS.get(BK2(),{}),R=LS.get(GK(),{});
          B['9101']={fid:9101,d,lg:'Arábia Saudita · Pro League',ts:now-4*3600,j:'Al-Ahli x Al-Ettifaq',nm:{e_lay01:'elo_dif'},nv:{e_lay01:[185,'>=',200]},res:{e_lay01:'g'},rp:{},sc:[3,1,1,0]};
          B['9103']={fid:9103,d:yDay(),lg:'Itália · Serie A',nm:{e_casa:'media_gols_esperada'},x:packV({media_gols_esperada:2.4}),res:{e_casa:'r'},sc:[0,0,0,0]};
          R['9102']={d,ts:now+3*3600,lg:'Brasil · Série A',j:'Flamengo x Bahia',nm:{e_casa:'media_gols_esperada'},nv:{e_casa:[2.31,'>=',2.4]}};
          LS.set(BK2(),B);LS.set(GK(),R);const O=LS.get(OK(),{});O['9101']={t:Date.now(),m:{[mktKey(st)]:{o:12}}};LS.set(OK(),O);
          location.hash='#quase';route();qsDay='t';qsUI();const rows=[...document.querySelectorAll('#qsL .qs-row')],a=rows.find(x=>x.dataset.fid==='9101'),b=rows.find(x=>x.dataset.fid==='9102');
          return{vis:!document.querySelector('#vQs').hidden,a:a?a.textContent:'',b:b?b.textContent:'',gh:[...document.querySelectorAll('#qsL .qs-gh')].map(x=>x.textContent),k:document.querySelector('#qsK').textContent,allg:!document.querySelector('#allG').hidden}})())"""))
        confere('1.73: mostra quanto faltou ("185 · precisa ≥ 200 · faltou 15"), o Green com placar e o lucro hipotético', r['vis'] and 'faltou 15' in r['a'] and '≥ 200' in r['a'] and 'Green' in r['a'] and '3–1' in r['a'] and '%' in r['a'], r)
        confere('1.73: jogo de hoje ainda sem começar fica em "A jogar" com a diferença decimal', 'A jogar' in r['b'] and 'faltou 0,09' in r['b'] and any('Encerrados' in g for g in r['gh']) and any('A jogar' in g for g in r['gh']), r)
        confere('1.73: resumo conta os quase sinais e o "Se tivesse entrado"; a lista de jogos analisados aparece no Hoje', 'Teriam dado' in r['k'] and 'hipotético' in r['k'] and r['allg'], r)
        r = J(await ev(r"""JSON.stringify((()=>{const n0=document.querySelectorAll('#qsL .qs-row').length;document.querySelector('#qsF [data-qsr="r"]').click();const e=document.querySelector('#qsL').textContent;
          document.querySelector('#qsF [data-qsr="r"]').click();const sid=document.querySelector('#qsF [data-qsf]:not([data-qsf="all"])').dataset.qsf;document.querySelector('#qsF [data-qsf="'+sid+'"]').click();
          const n1=document.querySelectorAll('#qsL .qs-row').length,ok=[...document.querySelectorAll('#qsL .qs-row')].every(x=>x.textContent.includes(strats.find(s=>s.id===sid).nome));document.querySelector('#qsF [data-qsf="all"]').click();return{n0,e,n1,ok}})())"""))
        confere('1.73: filtros por status e por estratégia', 'Nenhum jogo com esses filtros' in r['e'] and r['n1'] <= r['n0'] and r['ok'], r)
        r = J(await ev(r"""JSON.stringify((()=>{const c=strats.find(s=>s.id==='e_casa');c.condicoes=[{m:'media_gols_esperada',op:'>=',v:3}];c.copas=true;LS.set('rt_strats2',strats);document.querySelector('#qsDays [data-qd="y"]').click();const row=[...document.querySelectorAll('#qsL .qs-row')].find(x=>x.dataset.fid==='9103');
          return{t:row?row.textContent:'',dt:document.querySelector('#qsDt').textContent,allg:document.querySelector('#allG').hidden}})())"""))
        confere('1.73: ontem usa os registros antigos (valor tirado dos números guardados) e esconde a lista de hoje', 'Red' in r['t'] and 'faltou' in r['t'] and 'dia encerrado' in r['dt'] and r['allg'], r)
        r = J(await ev(r"""JSON.stringify((()=>{const c=strats.find(s=>s.id==='e_casa');c.condicoes=[{m:'media_gols_esperada',op:'>=',v:3}];c.copas=true;LS.set('rt_strats2',strats);
          const f={fixture:{id:9201,timestamp:Math.floor(Date.now()/1000)+30*3600,status:{short:'NS'}},league:{id:39,name:'Premier League',country:'England',label:'Inglaterra · Premier League'},teams:{home:{id:1,name:'Arsenal'},away:{id:2,name:'Fulham'}},_cup:false};
          LS.set(TMK(),{t:Date.now(),n:1,fx:[f],x:{9201:packV({media_gols_esperada:2.5,_cup:0})},ctx:{}});document.querySelector('#qsDays [data-qd="n"]').click();
          const row=document.querySelector('#qsL .qs-row[data-fid="9201"]');return{t:row?row.textContent:'',dt:document.querySelector('#qsDt').textContent}})())"""))
        confere('1.73: amanhã calcula os quase sinais da prévia', 'Arsenal' in r['t'] and 'faltou 0,5' in r['t'] and 'A jogar' in r['t'] and 'prévia' in r['dt'], r)
        r = J(await ev(r"""JSON.stringify((()=>{const R=LS.get(GK(),{});R['9301']={d:day(),ts:1,lg:'X',j:'A x B',nm:{e_casa:'media_gols_esperada'},nv:{e_casa:[2.5,'>=',3]},x:packV({media_gols_esperada:2.5})};LS.set(GK(),R);
          applyFixtures(new Map([[9301,{fixture:{id:9301,status:{short:'FT',elapsed:90}},goals:{home:2,away:0},score:{halftime:{home:1,away:0}},teams:{home:{id:1},away:{id:2}}}]]));const b=LS.get(BK2(),{})['9301']||{};
          return{j:b.j,nv:b.nv&&b.nv.e_casa,ts:b.ts}})())"""))
        confere('1.73: ao conferir, o jogo leva o nome e o valor do filtro para o registro de encerrados', r['j'] == 'A x B' and r['nv'] and r['nv'][0] == 2.5, r)
        r = await ev("(()=>{nmTable();return document.querySelector('#nmB').textContent})()")
        confere('1.73: tabela "Filtros que mais barram" na nova aba', len(r) > 0, r[:120])
        confere('1.73: sem erros', not erros, erros[:3])
        await b.close()

    print('1.71: coluna Agora / Ao vivo e "Chegou a"')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='169')
        await ev("moSt().secAll=1")
        await ev("(()=>{cfg.hit0=day();['e_casa','e_lay01'].forEach(id=>{const s=strats.find(x=>x.id===id);s.condicoes=[];s.copas=true;s.ativo=true;s.sombra=false});cfg.par2=['e_lay01>e_casa'];LS.set('rt_strats2',strats);localStorage.setItem('__plan','pro');cfg.limite=7500;LS.set('rt_cfg',cfg);LS.set('rt_capadm_'+day(),['1','2','3','4'])})()")
        await analisar(pg, ev)
        r = J(await ev("""JSON.stringify((()=>{const k=sigs.find(s=>s.f.fixture.id==1).k,c=document.querySelector('.sgb[data-k="'+k+'"] .oc.ag');return c?c.textContent:''})())"""))
        confere('1.71: antes do jogo a coluna se chama "Agora" e mostra a odd do mercado', r.startswith('Agora'), r)
        r = J(await ev(r"""JSON.stringify((()=>{const lc=entLim(strats.find(s=>s.id==='e_casa')),now=Math.floor(Date.now()/1000);sigs.forEach(s=>{if(s.f.fixture.id==1)s.f.fixture.timestamp=now-25*60});const P=LS.get(PK(),{});Object.values(P).forEach(e=>{if(e.fid==1){e.ts=now-25*60;delete e.hit}});LS.set(PK(),P);
          LVO['1']={t:Date.now(),m:{home:+(lc+.08).toFixed(2)}};LV['1']={st:'1H',el:23,H:0,A:0,t:Date.now()};render();const q=k=>document.querySelector('.sgb[data-k="'+k+'"]')||document.querySelector('[data-k="'+k+'"]');
          moSt().open={'1:e_casa':1};render();const a=q('1:e_casa'),b=q(sigs.find(s=>s.f.fixture.id==1).k);return{ag:(a&&a.querySelector('.oc.ag')||{}).textContent||'',hit:(a&&a.querySelector('.ensub.ok')||{}).textContent||'',lay:(b&&b.querySelector('.oc.ag')||{}).textContent||'',ens:(b&&b.querySelector('.ens')||{}).textContent||''}})())"""))
        confere('1.72: ao vivo mostra a odd e o minuto; embaixo da Entrada "✓ chegou · 23\'" quando tocou a entrada', 'Ao vivo · 23' in r['ag'] and 'chegou' in r['hit'] and "23'" in r['hit'], r)
        confere('1.71: jogo começado sem odd ao vivo do mercado mostra "—" e "Sem odd ao vivo" (não repete a odd de antes)', r['lay'].endswith('—') and (r['ens'] == '' or 'Sem odd ao vivo' in r['ens']), r)
        for v in ('mesa', 'list'):
            await ev(f"view='{v}';LS.set('rt_view','{v}');msSel=1;render()"); await pg.wait_for_timeout(400)
            n = await ev("document.querySelectorAll('.oc.ag').length")
            confere(f'1.71: coluna Agora/Ao vivo também na {v}', n >= 1, n)
        await ev("view='cards';LS.set('rt_view','cards');moSt().secAll=0;moSt().sec={};render()"); await pg.wait_for_timeout(300)
        r = J(await ev("""JSON.stringify((()=>{const c=document.querySelector('article.card .alt3');const a=!!c&&!c.querySelector('.sgb.alt'),t=(c.querySelector('[data-secg]')||{}).textContent||'';c.querySelector('[data-secg]').click();
          const c2=document.querySelector('article.card .alt3');return{a,t,b:c2.querySelectorAll('.sgb.alt').length}})())"""))
        confere('1.71: oportunidades secundárias ficam recolhidas (só o título com a contagem) e abrem com um clique', r['a'] and 'Oportunidades secundárias' in r['t'] and r['b'] >= 1, r)
        r = J(await ev(r"""JSON.stringify((()=>{const P=LS.get(PK(),{}),H=hist();Object.keys(P).filter(k=>k.startsWith('1:')).forEach((k,i)=>{H[k]=Object.assign({},P[k],{r:i%2?'r':'g',placar:'1x1'});delete H[k].rule;delete P[k]});LS.set(PK(),P);LS.set(HK(),H);
          view='list';LS.set('rt_view','list');render();document.querySelectorAll('details').forEach(d=>d.open=true);const row=[...document.querySelectorAll('.li3')].find(x=>x.querySelector('.rdots'));const n=Object.keys(H).filter(k=>k.startsWith('1:')).length;
          return{d:row?row.querySelectorAll('.rdots .rdot').length:0,n}})())"""))
        confere('1.71: na lista, uma bolinha por estratégia do jogo (no lugar da bolinha única)', r['d'] == r['n'] and r['n'] >= 2, r)
        await ev("view='cards';LS.set('rt_view','cards');moSt().secAll=0;moSt().sec={};render()"); await pg.wait_for_timeout(300)
        ch = await pg.query_selector('article.card [data-secg] .alt-ch'); cb = await ch.bounding_box()
        await pg.mouse.click(cb['x'] + cb['width'] - 2, cb['y'] + cb['height'] / 2); await pg.wait_for_timeout(300)
        r = await ev("document.querySelector('article.card [data-secg]').getAttribute('aria-expanded')")
        confere('1.72: clicar na setinha (na ponta direita) abre as oportunidades secundárias', r == 'true', r)
        r = J(await ev(r"""JSON.stringify((()=>{COV_LIM=.99;/* 1.74: o aviso de odd da casa fica de fora deste teste */const P=LS.get(PK(),{}),k=Object.keys(P).find(x=>x.startsWith('2:'));if(!k)return{k:null};const st=strats.find(s=>s.id===P[k].s),lay=isLay(st),L=entLim(st);delete P[k].hit;delete P[k].best;P[k].ts=Math.floor(Date.now()/1000)-30*60;LS.set(PK(),P);
          const mk=mktKey(st),v1=lay?L+9:L-.2,v2=lay?L+4:L-.1,v3=lay?L+12:L-.3;LV['2']={st:'1H',el:30,H:0,A:0,t:Date.now()};const run=v=>{LVO['2']={t:Date.now(),m:{[mk]:v}};hitScan()};run(v1);run(v2);run(v3);const e=LS.get(PK(),{})[k];
          moSt().secAll=1;render();const el=document.querySelector('.sgb[data-k="'+k+'"] .ensub.bst');return{k,lay,best:e.best&&e.best.o,v2,hit:!!e.hit,txt:el?el.textContent:''}})())"""))
        confere('1.72: enquanto não chega, guarda a melhor odd vista (back: a maior; lay: a menor) e mostra embaixo da Entrada', r['k'] is None or (abs(r['best'] - r['v2']) < 1e-9 and not r['hit'] and ('máx.' in r['txt'] or 'mín.' in r['txt'])), r)
        r = J(await ev("""JSON.stringify((()=>{const T=(n,d)=>Array.from({length:n},(_,i)=>({id:i+1,rank:i+1,pts:40-2*i,pl:16,d:d(i+1)}));
          const at=T(12,r=>r>=7?'Relegation Round':r<=6?'Championship Round':null),a2=ctx0(at,2),a12=ctx0(at,12);
          const de=T(18,r=>r===16?'Bundesliga (Relegation Play-off)':r>=17?'Relegation - 2. Bundesliga':r<=4?'Promotion - Champions League (League phase: )':null);de.forEach(x=>x.pl=30);const d16=ctx0(de,16),d17=ctx0(de,17),d3=ctx0(de,3);
          return{a2:a2.lab,a12:a12.lab,a2t:a2.tone,d16:d16.lab,d17:d17.lab,d3:d3.lab}})())"""))
        confere('1.72: liga dividida (Áustria) não marca o 2º como "ameaçado de rebaixamento"; repescagem tem etiqueta própria', r['a2t'] == 'none' and 'rebaixamento' not in r['a2'].lower() and r['d16'] == 'Playoff contra o rebaixamento' and 'rebaixamento' in r['d17'].lower() and 'rebaixamento' not in r['d3'].lower(), r)
        r = J(await ev(r"""JSON.stringify((()=>{view='list';LS.set('rt_view','list');render();const e=document.querySelector('.li3 .l3-e');if(!e)return{ok:null};e.querySelector('.rdots')&&(e.querySelector('.rdots').innerHTML='<i class=\"rdot g\"></i>'.repeat(5));const f=e.querySelector('.fav'),d=[...e.querySelectorAll('.rdot')];if(!f)return{ok:null};const fr=f.getBoundingClientRect();
          return{ok:d.every(x=>{const r=x.getBoundingClientRect();return r.right<=fr.left||r.bottom<=fr.top||r.top>=fr.bottom})}})())"""))
        confere('1.72: com várias bolinhas, nenhuma fica em cima da estrela', r['ok'] is not False, r)
        confere('1.71: sem erros', not erros, erros[:3])
        await b.close()

    print('1.70: avisos de odd e de saída, chegada da odd')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='169')
        await ev("moSt().secAll=1")
        await ev("(()=>{cfg.hit0=day();['e_casa','e_lay01'].forEach(id=>{const s=strats.find(x=>x.id===id);s.condicoes=[];s.copas=true;s.ativo=true;s.sombra=false});cfg.par2=['e_lay01>e_casa'];LS.set('rt_strats2',strats);localStorage.setItem('__plan','pro');cfg.limite=7500;LS.set('rt_cfg',cfg);LS.set('rt_capadm_'+day(),['1','2','3','4'])})()")
        await analisar(pg, ev)
        r = J(await ev("""JSON.stringify((()=>{window.__nt=[];const nt=(t,b)=>window.__nt.push(t+' | '+b);window.deskNotify0=deskNotify;deskNotify=nt;const P=LS.get(PK(),{});['1:e_casa','2:e_casa'].forEach(k=>{if(P[k]){P[k].ts=Math.floor(Date.now()/1000)+3600;delete P[k].hit}});LS.set(PK(),P);
          const O=LS.get(OK(),{}),lc=entLim(strats.find(s=>s.id==='e_casa'));O['1']={t:Date.now(),m:{home:lc+.1}};O['2']={t:Date.now(),m:{home:lc+.2}};LS.set(OK(),O);render();const n1=window.__nt.slice();render();return{n1,n2:window.__nt.length}})())"""))
        confere('1.70: aviso no computador quando a odd chega à entrada; vários de uma vez viram um aviso só, e só uma vez', len(r['n1']) == 1 and r['n2'] == 1 and ('sinais na odd de entrada' in r['n1'][0] or 'Odd na entrada' in r['n1'][0]), r)
        r = J(await ev("""JSON.stringify((()=>{window.__nt=[];const P=LS.get(PK(),{}),k='1:e_lay01';P[k].ts=Math.floor(Date.now()/1000)-75*60;LS.set(PK(),P);LV['1']={st:'2H',el:71,H:0,A:0,t:Date.now()};deskExits();const e=LS.get(PK(),{})[k];
          enterBet(k,19,'card');render();const box=document.querySelector('[data-mosx="'+k+'"]');return{sai:!!e.sai,nt:window.__nt.length,box:!!box}})())"""))
        confere('1.70: na hora da saída (0x0 aos 70\' no Lay 0x1) avisa no computador e o card pede a odd de saída', r['sai'] and r['nt'] == 1 and r['box'], r)
        r = J(await ev("""JSON.stringify((()=>{const k='1:e_lay01';document.querySelector('[data-moso="'+k+'"]').value='26';document.querySelector('[data-mosx="'+k+'"]').click();const b=bets().find(x=>x.k===k);return{oo:b.oo,res:b.res,txt:(document.querySelector('.sgb[data-k="'+k+'"] .mo-so')||{}).textContent||''}})())"""))
        confere('1.70: anotar a saída grava a odd de saída na Banca (resultado "saí antes")', r['oo'] == 26 and r['res'] == 's' and 'Saí a' in r['txt'], r)
        r = J(await ev("""JSON.stringify((()=>{const H=hist(),d=day();H['981:e_casa']={s:'e_casa',d,fid:981,r:'g',os:1,hit:{o:1.6,m:12}};H['982:e_casa']={s:'e_casa',d,fid:982,r:'r',os:1,hit:{o:1.6,m:20}};H['983:e_casa']={s:'e_casa',d,fid:983,r:'g',os:1,nh:1,sh:true};LS.set(HK(),H);
          location.hash='#analises';render();hitUI();const row=[...document.querySelectorAll('#hitBox tr')].find(t=>t.textContent.includes((strats.find(s=>s.id==='e_casa')||{}).nome));return row?row.textContent.replace(/\\s+/g,' '):''})())"""))
        confere('1.70: Validação mostra a chegada da odd por estratégia (chegou, minuto típico, acerto geral × quando chegou)', '67%' in r and '50%' in r and "20'" in r, r)
        confere('1.70: sem erros', not erros, erros[:3])
        await b.close()

    print('1.69: só conta o sinal que chegou à odd de entrada')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='169')
        await ev("moSt().secAll=1")
        r = J(await ev("""JSON.stringify({ord:strats.filter(s=>nivOf(s)==='p').sort((a,b)=>(+a.prio||9)-(+b.prio||9)).map(s=>s.id),ft:nivOf(strats.find(s=>s.id==='e_o05ft')),par:cfg.par2.slice().sort(),hit0:cfg.hit0>day()})"""))
        confere('1.69: Over 0.5 FT vira secundária; principais na ordem nova', r['ord'] == ['e_o05ht2','e_lay012','lay032','e_o05ht','e_lay01','e_casa','e_o15','e_lay10'] and r['ft'] == 's', r)
        confere('1.69: pares revistos (ficam 3) e a regra da odd começa amanhã (o dia de hoje não muda)', r['par'] == sorted(['e_o05ht2>e_casa','e_lay012>e_casa','e_o05ht>e_o15']) and r['hit0'], r)
        await ev("(()=>{cfg.hit0=day();['e_casa','e_o15'].forEach(id=>{const s=strats.find(x=>x.id===id);s.condicoes=[];s.copas=true;s.ativo=true;s.sombra=false});cfg.par2=['e_o15>e_casa'];LS.set('rt_strats2',strats);localStorage.setItem('__plan','pro');cfg.limite=7500;LS.set('rt_cfg',cfg);LS.set('rt_capadm_'+day(),['1','2','3','4'])})()")
        await analisar(pg, ev)
        r = J(await ev("""JSON.stringify((()=>{const C=strats.find(s=>s.id==='e_casa'),O15=strats.find(s=>s.id==='e_o15'),lc=entLim(C),lo=entLim(O15);const O=LS.get(OK(),{});O['1']={t:Date.now(),m:{home:lc+.1,'ft1.5':lo-.05}};LS.set(OK(),O);
          const P=LS.get(PK(),{});P['1:e_casa'].ts=P['1:e_o15'].ts=Math.floor(Date.now()/1000)+3600;LS.set(PK(),P);render();const P2=LS.get(PK(),{});return{casa:!!P2['1:e_casa'].hit,o15:!!P2['1:e_o15'].hit,os:!!P2['1:e_o15'].os,lc,lo}})())"""))
        confere('1.69: antes do jogo, grava quando a odd do mercado está dentro da entrada (e só nesse caso)', r['casa'] and not r['o15'] and r['os'], r)
        r = J(await ev("""JSON.stringify((()=>{const P=LS.get(PK(),{});P['1:e_o15'].ts=Math.floor(Date.now()/1000)-1200;LS.set(PK(),P);const lo=entLim(strats.find(s=>s.id==='e_o15'));
          LVO['1']={t:Date.now(),m:{'ft1.5':lo+.02}};LV['1']=Object.assign(LV['1']||{},{st:'1H',el:23,t:Date.now()});render();const e=LS.get(PK(),{})['1:e_o15'];return{hit:!!e.hit,m:e.hit&&e.hit.m}})())"""))
        confere('1.69: ao vivo, grava a odd e o minuto em que ela chegou à entrada', r['hit'] and r['m'] == 23, r)
        r = J(await ev("""JSON.stringify((()=>{const P=LS.get(PK(),{}),H=hist();delete P['1:e_o15'].hit;['1:e_casa','1:e_o15'].forEach(k=>{H[k]=Object.assign({},P[k],{r:'g',placar:'2x0',auto:true});delete H[k].rule;delete P[k]});LS.set(PK(),P);LS.set(HK(),H);
          const S=LS.get(SK(),{});S['1']={s:'FT',e:90,h:2,a:0,t:Date.now()};LS.set(SK(),S);sigs.forEach(s=>{if(s.f.fixture.id==1)s.f.fixture.timestamp=Math.floor(Date.now()/1000)-3*3600});render();
          const h=hist(),g={id:1,f:sigs.find(s=>s.f.fixture.id==1).f,ss:sigs.filter(s=>s.f.fixture.id==1)},chip=(document.querySelector('.sgb[data-k="1:e_o15"] .rsc')||{}).textContent||'';
          return{nh:!!h['1:e_o15'].nh,sh:!!h['1:e_o15'].sh,casa:!h['1:e_casa'].nh,gp:gamePL(g,h).R.length,chip,day:dayPL(day()).n,val:fwdEntries(strats.find(s=>s.id==='e_o15'),{t:'2000-01-01',h:'zz'}).map(x=>x[0]).includes('1:e_o15')}})())"""))
        confere('1.69: sinal que não chegou na odd fica fora da conta (dia, resultado do jogo, Validação) e o card diz "Não chegou na odd"', r['nh'] and r['sh'] and r['casa'] and r['gp'] == 1 and 'Não chegou na odd' in r['chip'] and not r['val'], r)
        r = J(await ev("""JSON.stringify((()=>{enterBet('1:e_o15',1.5,'card');render();const e=hist()['1:e_o15'];return{nh:!!e.nh,sh:!!e.sh}})())"""))
        confere('1.69: se você anotar a entrada depois, o sinal volta a contar', not r['nh'] and not r['sh'], r)
        confere('1.69: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.68: v2 no topo e v1 desconsiderada quando a v2 entra')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig='168')
        await ev("moSt().secAll=1")
        r = J(await ev("""JSON.stringify({ord:strats.filter(s=>nivOf(s)==='p').sort((a,b)=>(+a.prio||9)-(+b.prio||9)).map(s=>s.id),res:strats.filter(s=>nivOf(s)==='r').map(s=>s.id),
          bak:!!(LS.get('rt_bak168',null)||{}).strats,same:['e_o05ht','e_lay01','lay03'].every(id=>stHash(strats.find(s=>s.id===id))===stHash(LS.get('rt_bak168').strats.find(s=>s.id===id))),
          v2:strats.filter(s=>s.base).map(s=>[s.id,s.base,s.condicoes.slice(-1)[0].m,s.condicoes.slice(-1)[0].v])})"""))
        confere('1.68: ordem das principais (3 v2, Over 0.5 HT, Lay 0x1, Back Mandante, Over 1.5, Lay 1x0, Over 0.5 FT) e Lay 0x3 original na reserva', r['ord'] == ['e_o05ht2','e_lay012','lay032','e_o05ht','e_lay01','e_casa','e_o15','e_lay10','e_o05ft'] and r['res'] == ['lay03'], r)
        confere('1.68: v2 = filtros da original + um filtro (falha em marcar ≤ 11; Elo ≥ 200 nos lays); as originais não mudam (Validação continua) e há backup', r['bak'] and r['same'] and r['v2'] == [['e_o05ht2','e_o05ht','h_falha_marcar_casa_pct',11],['e_lay012','e_lay01','elo_dif',200],['lay032','lay03','elo_dif',200]], r)
        r = J(await ev("""JSON.stringify((()=>{const S=id=>strats.find(x=>x.id===id),k=a=>pickHits(a.map(S),{}).keep.map(x=>x.id).join(','),d=a=>pickHits(a.map(S),{}).drop.map(x=>x.st.id).join(',');
          return{a:k(['e_o05ht','e_o05ht2','e_casa']),ad:d(['e_o05ht','e_o05ht2','e_casa']),b:k(['e_o05ht','e_casa']),c:k(['lay03','lay032']),p:cfg.par2.filter(x=>/2>/.test(x)).length,vv:par2Ok(S('e_o05ht'),S('e_o05ht2'))}})())"""))
        confere('1.68: com a v2 no jogo, a v1 some (nem sinal nem secundária); sem a v2, a v1 vale normal', r['a'] == 'e_o05ht2,e_casa' and r['ad'] == '' and r['b'] == 'e_o05ht,e_casa' and r['c'] == 'lay032', r)
        confere('1.68: pares de segunda entrada copiados para as v2; v1 e v2 nunca são par', r['p'] >= 6 and r['vv'] is False, r)
        await ev("(()=>{['e_o05ht','e_o05ht2'].forEach(id=>{const s=strats.find(x=>x.id===id);s.condicoes=[];s.copas=true;s.ativo=true;s.sombra=false});LS.set('rt_strats2',strats);localStorage.setItem('__plan','pro');cfg.limite=7500;LS.set('rt_cfg',cfg);LS.set('rt_capadm_'+day(),['1','2','3','4'])})()")
        await analisar(pg, ev)
        r = J(await ev("JSON.stringify({v1:Object.keys(LS.get(PK(),{})).filter(k=>k.endsWith(':e_o05ht')).length,v2:sigs.filter(s=>s.st.id==='e_o05ht2').length,alt:document.querySelectorAll('.sgb.alt[data-k$=\":e_o05ht\"]').length})"))
        confere('1.68: no fluxo do dia, a v1 não é guardada nem aparece quando a v2 passa', r['v1'] == 0 and r['v2'] >= 1 and r['alt'] == 0, r)
        await ev("(()=>{const H=hist(),f=sigs[0].f.fixture.id;H[f+':e_lay01']={s:'e_lay01',n:'Lay 0x1',d:day(),fid:f,alt:true,sh:true,por:'e_casa',j:'x',r:'g'};LS.set(HK(),H);view='cards';render()})()")
        await pg.wait_for_timeout(1500)
        r = J(await ev("""JSON.stringify((()=>{const f=sigs[0].f.fixture.id,g={id:f,f:sigs[0].f,ss:sigs.filter(s=>s.f.fixture.id===f)};return{card:!!document.querySelector('.sgb.alt[data-k="'+f+':e_lay01"]'),gp:gamePL(g,hist()).R.length,ss:g.ss.filter(s=>hist()[s.k]&&hist()[s.k].r).length,kS:+document.querySelector('#kS').textContent,n:sigs.length+altOf(g).length*0+document.querySelectorAll('.sgb.alt').length}})())"""))
        confere('1.68.1: secundária fora da conta (v1 desconsiderada) não aparece no card nem soma no resultado do jogo', not r['card'] and r['gp'] == r['ss'], r)
        r = await ev("(()=>{fill();return document.querySelectorAll('#par2 input[data-p2]').length})()")
        confere('1.68: Ajustes mostra também os pares das v2', r >= 17, r)
        confere('1.68: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.67: lucro pela odd em que você entrou')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True)
        r = J(await ev("""JSON.stringify((()=>{cfg.comissao=0;const d=day(),H=hist();H['971:e_casa']={s:'e_casa',n:'x',d,fid:971,r:'g',oe:1.3,j:'A x B'};H['972:e_casa']={s:'e_casa',n:'x',d,fid:972,r:'g',oe:1.3,j:'C x D'};LS.set(HK(),H);
          const B=bets();B.push({id:'t1',t:Date.now(),d,jogo:'A x B',sid:'e_casa',snome:'x',tipo:'back',oi:1.8,oo:null,st:1,res:'a',k:'971:e_casa'});LS.set(BTK,B);
          const a=sigPL('971:e_casa',H['971:e_casa']),c=sigPL('972:e_casa',H['972:e_casa']),D=dayPL(d);const st=+bkCfg().stake||2;cfg.comissao=2.8;
          return{a:a.pl,asrc:a.src,c:c.pl,day:D.pl,st}})())"""))
        confere('1.67: sinal com entrada usa a sua odd e stake mesmo com a entrada ainda em aberto na Banca', abs(r['a'] - 0.8) < 1e-9 and r['asrc'] == 'sua entrada na banca', r)
        confere('1.67: sinal sem entrada continua pela odd do mercado antes do jogo; o dia soma os dois', abs(r['c'] - r['st'] * 0.3) < 1e-9 and abs(r['day'] - (r['a'] + r['c'])) < 1e-9, r)
        r = 'try{betsSync()}catch(e){_ce(e)}if(newK.length)' in open(APP.replace('file://', ''), encoding='utf-8').read()
        confere('1.67: a conferência automática fecha as entradas da Banca na hora', r, r)
        confere('1.67: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.66: secundárias em todas as contagens')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True)
        await ev("moSt().secAll=1")
        await ev("(()=>{['e_casa','e_o05ht','e_lay01'].forEach(id=>{const s=strats.find(x=>x.id===id);s.condicoes=[];s.copas=true;s.ativo=true;s.sombra=false});LS.set('rt_strats2',strats);localStorage.setItem('__plan','pro');cfg.limite=7500;LS.set('rt_cfg',cfg);LS.set('rt_capadm_'+day(),['1','2','3'])})()")
        await analisar(pg, ev)
        await ev(r"""(()=>{const P=LS.get(PK(),{}),H=hist(),S=LS.get(SK(),{});let i=0;for(const k in P){const e=P[k];if(e.d!==day()||String(e.fid)!=='1')continue;H[k]=Object.assign({},e,{r:(i++%2)?'g':'r',placar:'1x0',auto:true});delete H[k].rule;delete P[k];S['1']={s:'FT',e:90,h:1,a:0,t:Date.now()}}
          LS.set(PK(),P);LS.set(HK(),H);LS.set(SK(),S);sigs.forEach(s=>{if(String(s.f.fixture.id)==='1')s.f.fixture.timestamp=Math.floor(Date.now()/1000)-3*3600});render();return 1})()""")
        await pg.wait_for_timeout(1500)
        r = J(await ev("""JSON.stringify((()=>{const em=s=>+((document.querySelector(s)||{}).textContent||'NaN');return{kS:+document.querySelector('#kS').textContent,todas:em('#seg [data-f="all"] em'),lay:em('#seg [data-f="e_lay01"] em'),tudo:em('.view button[data-c="all"] em'),
          gp:gamePL({id:1,f:sigs.find(s=>String(s.f.fixture.id)==='1').f,ss:sigs.filter(s=>String(s.f.fixture.id)==='1')},hist()).R.length,res:resumoTxt(day()),bk:getComputedStyle(document.querySelector('.bkt')||document.body).display}})())"""))
        confere('1.66: filtro "Todas", "Tudo" e "Sinais hoje" contam o mesmo (com as secundárias)', r['kS'] == r['todas'] == r['tudo'] and r['lay'] == 3, r)
        confere('1.66: resultado do jogo soma as secundárias; resumo do Telegram separa quantas são secundárias', r['gp'] == 4 and 'oportunidades secundárias' in r['res'], r)
        await ev("filt=['e_lay01'];render()"); await pg.wait_for_timeout(1500)
        r = J(await ev("JSON.stringify({kS:+document.querySelector('#kS').textContent,cards:document.querySelectorAll('article.card').length,alt:document.querySelectorAll('article.card .sgb.alt[data-k$=\":e_lay01\"]').length})"))
        confere('1.66: filtrar por uma estratégia que só aparece como secundária mostra os jogos dela e conta só ela', r['kS'] == 3 and r['cards'] >= 2 and r['alt'] == r['cards'], r)
        await ev("filt=[];(()=>{enterBet('1:e_casa',1.6,'card');location.hash='#banca';render();bankUI()})()"); await pg.wait_for_timeout(600)
        r = await ev("getComputedStyle(document.querySelector('.bkt td.bk-a')).display")
        confere('1.66: na Banca a coluna de ações é célula de tabela (linhas alinhadas)', r == 'table-cell', r)
        confere('1.66: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.65: ao vivo logo abaixo do placar')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', mig=True); await analisar(pg, ev)
        await ev("moSt().secAll=1")
        await ev(r"""(async()=>{localStorage.setItem('__plan','pro');cfg.limite=7500;const now=Math.floor(Date.now()/1000),id=sigs[0].f.fixture.id;sigs.forEach(s=>{if(s.f.fixture.id===id)s.f.fixture.timestamp=now-80*60});
          window.__lvFx={[id]:f=>Object.assign(f,{fixture:Object.assign(f.fixture,{status:{short:'2H',elapsed:78}}),goals:{home:2,away:1},score:{halftime:{home:1,away:1}}})};liveLast=0;await liveTick(true);
          const S=LS.get(SK(),{});S[id]=Object.assign(S[id]||{},{gl:[[27,'a'],[41,'h'],[70,'h']]});LS.set(SK(),S);render();return 1})()"""); await pg.wait_for_timeout(800)
        for v in ('cards', 'mesa'):
            await ev(f"view='{v}';LS.set('rt_view','{v}');msSel=sigs[0].f.fixture.id;render()"); await pg.wait_for_timeout(500)
            sel = 'article.card' if v == 'cards' else '.ms-c'
            r = J(await ev("""JSON.stringify((()=>{const c=document.querySelector('""" + sel + """'),tl=c&&c.querySelector('.tl2'),sg=c&&c.querySelector('.sgb'),gl=c&&c.querySelector('.is-g');
              return{tl:!!tl,gl:gl?gl.textContent:'',before:!!(tl&&sg&&(tl.compareDocumentPosition(sg)&Node.DOCUMENT_POSITION_FOLLOWING))}})())"""))
            confere(f'1.65: linha do tempo e gols com minuto antes dos sinais ({v})', r['tl'] and '70' in r['gl'] and r['before'], r)
        confere('1.65: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('1.63: recomendação revista dos pares')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'cards', pre="localStorage.getItem('__t163')||(localStorage.setItem('__t163','1'),localStorage.setItem('rt_cfg',JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('rt_cfg')||'{}'),{par2:['e_o05ht>e_casa','btts_sim>e_o15','btts_sim>e_lay01','e_o15>e_o05ft']}))))", mig=True)
        r = J(await ev("JSON.stringify(cfg.par2.slice().sort())"))
        confere('1.63: atualização desliga os pares com Ambas Marcam, liga Over 1.5 + Back Mandante e mantém o resto', r == sorted(['e_o05ht>e_casa','e_o15>e_o05ft','e_o15>e_casa']), r)
        r = J(await ev("""JSON.stringify((()=>{LS.set('rt_mig26',false);const H=hist(),d=day();H['951:e_casa']={s:'e_casa',d,fid:951,j:'A x B'};H['951:e_lay01']={s:'e_lay01',d,fid:951,sh:true,alt:true,j:'A x B'};H['952:e_lay01']={s:'e_lay01',d,fid:952,sh:true,alt:true,j:'C x D'};LS.set(HK(),H);return 1})())"""))
        await pg.reload(); await pg.wait_for_timeout(2200)
        r = J(await ev("JSON.stringify((()=>{const H=hist();return{a:!!H['951:e_lay01'].sh,b:!!H['952:e_lay01'].sh}})())"))
        confere('1.64: secundárias já guardadas passam a contar quando o jogo teve sinal (jogo sem sinal continua fora)', r['a'] is False and r['b'] is True, r)
        confere('1.63: sem erros na tela', not erros, erros[:3])
        await b.close()

    print('Layout: nada sobreposto, cortado ou parecendo botão')
    async with async_playwright() as p:
        b, pg, ev, erros = await abrir(p, 1340, 'mesa', mig=True); await analisar(pg, ev)
        await ev(r"""(async()=>{localStorage.setItem('__plan','pro');cfg.limite=7500;cfg.fase0=ymd(new Date(Date.now()-90*864e5));stOpen='e_o05ft';const now=Math.floor(Date.now()/1000);
 const ids=[...new Set(sigs.map(s=>s.f.fixture.id))];
 const longN=['Deportivo Independiente Medellín','Wolverhampton Wanderers','Borussia Mönchengladbach','Club Atlético Tigre'];
 sigs.forEach((s,i)=>{if(i%2===0){s.f.teams.home.name=longN[(i/2)%4];s.f.teams.away.name=longN[(i/2+1)%4]}});
 const O=LS.get(OK(),{});ids.forEach((id,i)=>{const s=sigs.find(x=>x.f.fixture.id===id),k=mktKey(s.st);O[id]={t:Date.now(),m:{[k]:{o:i%2?1.29:101,bk:'Betfair'},home:{o:1.4},draw:{o:4.6},away:{o:8}},m0:{[k]:{o:i%2?1.25:120}}}});LS.set(OK(),O);
 if(ids[0]){sigs.forEach(s=>{if(s.f.fixture.id===ids[0])s.f.fixture.timestamp=now-80*60})}
 if(ids[1]){sigs.forEach(s=>{if(s.f.fixture.id===ids[1])s.f.fixture.timestamp=now-130*60})}
 window.__lvFx={[ids[0]]:f=>Object.assign(f,{fixture:Object.assign(f.fixture,{status:{short:'2H',elapsed:78}}),goals:{home:2,away:0},score:{halftime:{home:1,away:0}}}),
   [ids[1]]:f=>Object.assign(f,{fixture:Object.assign(f.fixture,{status:{short:'FT',elapsed:90}}),goals:{home:1,away:0},score:{halftime:{home:0,away:0},fulltime:{home:1,away:0}}})};
 liveLast=0;await liveTick(true);
 const H=hist(),st=strats.filter(s=>s.resultado).slice(0,6);for(let i=0;i<180;i++){const s=st[i%st.length],d=ymd(new Date(Date.now()-(i%60)*864e5));H['88'+i+':'+s.id]={s:s.id,n:s.nome,d,fid:880000+i,r:i%5?'g':'r',auto:true,v:{},j:'Time A '+i+' x Time B '+i,lg:'Liga',placar:'1x0',ts:now-(i%60)*86400}}LS.set(HK(),H);
 render();return ids.length})()"""); await pg.wait_for_timeout(1500)
        DET = r"""(()=>{const out=[];const vis=e=>{const r=e.getBoundingClientRect();if(r.width<1||r.height<1)return null;for(let p=e;p;p=p.parentElement){const q=getComputedStyle(p);if(q.display==='none'||q.visibility==='hidden')return null}return r};
          const txt=e=>e.textContent.trim().replace(/\s+/g,' ').slice(0,24);
          const tb=e=>{const R=document.createRange();R.selectNodeContents(e);const L=[...R.getClientRects()].filter(r=>r.width>.5&&r.height>.5);if(!L.length)return null;return{l:Math.min(...L.map(r=>r.left)),r:Math.max(...L.map(r=>r.right)),t:Math.min(...L.map(r=>r.top)),b:Math.max(...L.map(r=>r.bottom))}};
          document.querySelectorAll('body *').forEach(P=>{if(P.closest('svg'))return;const K=[...P.children].filter(c=>vis(c)&&txt(c)&&c.querySelectorAll('*').length<=4&&!/absolute|fixed|sticky/.test(getComputedStyle(c).position)).map(c=>[c,tb(c)]).filter(x=>x[1]&&x[1].b-x[1].t<34);
            for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=K[i][1],c=K[j][1];if(Math.min(a.r,c.r)-Math.max(a.l,c.l)>1&&Math.min(a.b,c.b)-Math.max(a.t,c.t)>2)out.push('sobreposto: '+txt(K[i][0])+' | '+txt(K[j][0]))}});
          document.querySelectorAll('.odr .oc,.cx.std>*').forEach(e=>{if(vis(e)&&e.scrollWidth>e.clientWidth+1)out.push('vaza: '+txt(e))});
          document.querySelectorAll('.fav:not(button)').forEach(e=>{if(vis(e))out.push('estilo de botão: '+txt(e))});
          document.querySelectorAll('.scroll').forEach(e=>{if(vis(e)&&e.scrollWidth>e.clientWidth+2)out.push('tabela cortada: '+txt(e.querySelector('th')||e))});
          return JSON.stringify(out)})()"""
        achados = []
        for th in ('dark', 'light'):
            for h, vw in [('#hoje', 'mesa'), ('#hoje', 'cards'), ('#hoje', 'list'), ('#desempenho', ''), ('#analises', ''), ('#historico', ''), ('#estrategias', ''), ('#banca', '')]:
                await ev(f"document.documentElement.classList.toggle('light','{th}'==='light');" + (f"view='{vw}';" if vw else '') + f"location.hash='{h}';render()")
                await pg.wait_for_timeout(700)
                achados += [f'{h}{":" + vw if vw else ""} {th}: {x}' for x in J(await ev(DET))]
        confere('1.50.3: telas sem texto sobreposto, valor vazando, odd com estilo de botão ou tabela cortada (janela cheia, tema escuro e claro)', not achados and not erros, achados[:8])
        await b.close()
    print(f'\n{total - len(falhas)} de {total} testes passaram')
    sys.exit(1 if falhas else 0)

asyncio.run(main())
