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
    # o pacote novo quase não passa nos 4 jogos simulados; o Lay 0x3 antigo volta a avisar só no teste
    await ev("(()=>{const s=strats.find(x=>x.id==='lay03');if(s){s.sombra=false;LS.set('rt_strats2',strats)}})()")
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
        r = await ev("""(()=>{const a=strats.find(s=>s.id==='e_casa'),b=strats.find(s=>s.id==='e_o15');return pickHits([b,a],{}).keep.map(s=>s.id).join(',')})()""")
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
        confere('card mostra justa ao vivo, odd mínima/máxima e estatísticas', 'vivo' in tx and ('Mínima' in tx or 'Máx. lay' in tx) and 'Pressão' in tx, tx[:160])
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
        r = J(await ev("""(async()=>{const s=sigs.find(x=>x.f.fixture.id===1);const M=LS.get('rt_tgm_'+day()+sfx(),{});M[1]={fid:1,mid:5,j:'A x B',L:[{k:s.k,nome:'x',head:'',l2:''}],ans:{},res:{},odd:{}};LS.set('rt_tgm_'+day()+sfx(),M);window.__tg=[];await tgUpdate({callback_query:{id:'q',data:'o|'+s.k+'|1.70',message:{chat:{id:cfg.tgChat}}}});const b=bets().find(x=>x.k===s.k);const ok=!!b&&b.oi===1.7;LS.set(BTK,bets().filter(x=>x.k!==s.k));return JSON.stringify({ok})})()"""))
        confere('Telegram: "Entrei a X" anota com um toque', r['ok'], r)
        await ev("""(()=>{const L={};L['1']={d:day(),s:[[1,10,0,0,.2,.1,null,0],[2,40,0,0,.6,.3,null,0],[3,70,0,0,.7,.4,null,0],[4,90,1,0,1,.5,null,0]]};LS.set('rt_lvlog',L);const H=hist();H['1:lay01']={s:'lay01',d:day(),fid:1,r:'g',placar:'1x0',oe:9,v:{p_placar_00:8,p_placar_10:12,p_placar_01:9},auto:true};LS.set(HK(),H)})()""")
        await ev("location.hash='#analises'"); await pg.wait_for_timeout(600)
        tx = await ev("document.querySelector('#exB').textContent")
        confere('saídas dos lays: compara as três políticas com o ao vivo gravado', 'Segurar até o fim' in tx and 'Lay 0x1' in tx, tx[:100])
        await ev("location.hash='#hoje';view='tl';render()"); await pg.wait_for_timeout(400)
        confere('linha do tempo do dia', await ev("document.querySelectorAll('.tl-b').length>0"))
        await ev("view='cards';LS.set('rt_view','cards');render()")
        confere('painel Agora aparece na tela Hoje', await ev("!!document.querySelector('#agora .agora')"))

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
