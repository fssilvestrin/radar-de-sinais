"""Testes automáticos do Radar de Sinais.
Abre o app num Chrome sem tela, com a API-Football, o Telegram e os arquivos do programa simulados,
e confere as regras de resultado, banca, Telegram, backtest, armazenamento e as telas.
Uso: python tests/testes.py   (precisa de: pip install playwright && python -m playwright install chromium)"""
import asyncio, json, os, sys, shutil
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

async def abrir(p, largura=1340):
    b = await p.chromium.launch(executable_path=CHROME, args=['--allow-file-access-from-files']) if CHROME else await p.chromium.launch(args=['--allow-file-access-from-files'])
    pg = await b.new_page(viewport={'width': largura, 'height': 950}); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and not m.text.startswith('Failed to load resource') and erros.append('console: ' + m.text))
    await pg.add_init_script(INIT); await pg.goto(APP); await pg.wait_for_timeout(2200)
    ev = lambda x: pg.evaluate("x=>window.__ev(x)", x)
    return b, pg, ev, erros

async def analisar(pg, ev):
    await ev("RPM=300"); await ev("run(false)")
    for _ in range(160):
        await asyncio.sleep(.5)
        if not await ev('busy'): break
    await asyncio.sleep(1)

J = lambda s: json.loads(s)

async def main():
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
        confere('N11 · contador da API pela data UTC', await ev("rk()===('rt_req_'+new Date().toISOString().slice(0,10))"))

        print('Backtest')
        await ev("location.hash='#estrategias'"); await pg.wait_for_timeout(300); await ev("callTs=[];RPM=300;btRun()")
        for _ in range(40):
            await asyncio.sleep(.5)
            if await ev("btRecs.length>0&&!btBusy"): break
        confere('baixa e monta o histórico simulado', await ev('btRecs.length') > 1000)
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

        print('Telas')
        for h in ['#hoje', '#desempenho', '#analises', '#historico', '#estrategias', '#banca', '#ajustes']:
            await ev(f"location.hash='{h}'"); await pg.wait_for_timeout(500)
        confere('todas as telas abrem sem erro no console', not erros, erros[:5])
        await b.close()
        for w in (1024, 820):
            b, pg, ev, erros = await abrir(p, w); await analisar(pg, ev)
            ov = await ev("""(()=>{const W=document.documentElement.clientWidth;return [...document.querySelectorAll('.card,.kpis,.hero,.toolbar')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>W+1).length})()""")
            confere(f'tela Hoje sem nada saindo da janela em {w}px', ov == 0, ov)
            await b.close()
    print(f'\n{total - len(falhas)} de {total} testes passaram')
    sys.exit(1 if falhas else 0)

asyncio.run(main())
