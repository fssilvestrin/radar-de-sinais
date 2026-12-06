(()=>{const side=()=>({form:'WWDLW',fixtures:{played:{home:8,away:8,total:16},wins:{home:5,away:2,total:7},draws:{total:5},loses:{home:1,away:4}},goals:{for:{average:{home:'1.8',away:'0.8'}},against:{average:{home:'0.9',away:'1.4'}}},failed_to_score:{home:1,away:3},clean_sheet:{home:3,away:1}});
const side2=()=>({form:'LLDLW',fixtures:{played:{home:8,away:8,total:16},wins:{home:2,away:1,total:3},draws:{total:3},loses:{home:3,away:5}},goals:{for:{average:{home:'1.6',away:'1.1'}},against:{average:{home:'1.2',away:'1.6'}}},failed_to_score:{home:1,away:2},clean_sheet:{home:2,away:1}});
const now=Math.floor(Date.now()/1000);window.__calls=[];
const plan=()=>localStorage.getItem('__plan')||'free',pro=()=>plan()==='pro';
const base=(id,t,lg)=>({fixture:{id,timestamp:now+t*60,status:{short:'NS',elapsed:null}},league:{id:lg||39,name:'Premier League',country:'England',season:2026},teams:{home:{id:id*10,name:'Arsenal'+id},away:{id:id*10+1,name:'Fulham'+id}},goals:{home:null,away:null},score:{halftime:{home:null,away:null}}});
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const goals=l=>{let k=0,p=Math.exp(-l),s=p,u=rnd();while(u>s){k++;p*=l/k;s+=p}return k};
const season=(lg,y)=>{const T=[...Array(20)].map((_,i)=>lg*1000+i),str=T.map(()=>0.7+rnd()*1.2),out=[];let ts=Date.UTC(y,7,10)/1000;
 for(let r=0;r<2;r++)for(let a=0;a<20;a++)for(let b=0;b<20;b++){if(a===b)continue;if((a+b+r)%2)continue;}
 const pairs=[];for(let a=0;a<20;a++)for(let b=0;b<20;b++)if(a!==b)pairs.push([a,b]);pairs.sort(()=>rnd()-.5);
 pairs.forEach(([a,b],i)=>{const gh=goals(1.5*str[a]/str[b]*0.8),ga=goals(1.1*str[b]/str[a]*0.8),hh=Math.min(gh,goals(0.6)),ha=Math.min(ga,goals(0.5));
  out.push({fixture:{id:lg*100000+y*10+i,timestamp:ts+i*3600*8,status:{short:'FT'}},teams:{home:{id:T[a]},away:{id:T[b]}},goals:{home:gh,away:ga},score:{halftime:{home:hh,away:ha},fulltime:{home:gh,away:ga}}})});return out};
const ODD=()=>+(localStorage.getItem('__odd')||'1.70');
window.fetch=async(u)=>{u=String(u);const c=u.replace('https://v3.football.api-sports.io/','');
 if(!u.includes('api-sports'))return new Response('{"ok":true}');
 if(c!=='status')window.__calls.push(c);let resp=[],errors=[];
 if(c==='status')resp={account:{},subscription:{plan:pro()?'Pro':'Free',end:'2027-01-01T00:00:00+00:00',active:true},requests:{current:3,limit_day:pro()?7500:100}};
 else if(u.includes('fixtures?ids')){if(!pro())errors={ids:'Free plans do not have access to the Ids parameter.'};else resp=c.split('ids=')[1].split('-').map(id=>{if(window.__lvFx&&window.__lvFx[id])return window.__lvFx[id](base(+id,-30));const f=base(+id,-120);f.fixture.status={short:'FT',elapsed:90};f.goals={home:2,away:1};f.score={halftime:{home:1,away:0},fulltime:{home:2,away:1}};f.events=[{type:'Goal',detail:'Normal Goal',time:{elapsed:20},team:{id:+id*10}}];return f})}
 else if(u.includes('fixtures?date'))resp=[base(1,30),base(2,50),base(3,100),base(4,110)];
 else if(u.includes('fixtures?league=')){const m=/league=(\d+)&season=(\d+)/.exec(c);const y=+m[2];if(y>2024&&!pro())errors={plan:'Free plans do not have access to this season, try from 2022 to 2024.'};else resp=season(+m[1],y)}
 else if(u.includes('predictions')){const id=+c.split('fixture=')[1];resp=[{predictions:{percent:{home:'60%',away:'15%'},under_over:'+2.5'},teams:{home:{id:id*10,last_5:{goals:{for:{average:1.6},against:{average:1}}},league:side()},away:{id:id*10+1,last_5:{goals:{for:{average:1},against:{average:1.4}}},league:side2()}},h2h:[]}]}
 else if(u.includes('standings')){if(!pro())errors={plan:'Free plans do not have access to this season, try from 2022 to 2024.'};else resp=[{league:{standings:[[1,2,3,4].flatMap(i=>[{rank:i,team:{id:i*10},points:40-i,all:{played:16}},{rank:i+8,team:{id:i*10+1},points:20-i,all:{played:16}}])]}}]}
 else if(u.includes('fixtures/lineups')){resp=localStorage.getItem('__lu')?[{team:{id:10},formation:'4-3-3',startXI:[{player:{name:'Raya'}},{player:{name:'Saka'}}]},{team:{id:11},formation:'4-4-2',startXI:[{player:{name:'Leno'}}]}]:[]}
 else if(u.includes('odds?fixture'))resp=[{bookmakers:[{name:'Betfair',bets:[{name:'Both Teams Score',values:[{value:'Yes',odd:String(ODD())}]},{name:'Goals Over/Under',values:[{value:'Over 1.5',odd:String(ODD()-0.4)},{value:'Over 2.5',odd:String(ODD())}]},{name:'Exact Score',values:[{value:'0:3',odd:String(ODD()*30)},{value:'0:1',odd:String(ODD()*5)}]},{name:'Goals Over/Under First Half',values:[{value:'Over 0.5',odd:String(ODD()-0.3)}]}]}]}];
 else if(u.includes('odds/live'))resp=(window.__lvOdds||[]).filter(g=>!c.includes('fixture=')||c.includes('fixture='+g.fixture.id));
 else if(u.includes('injuries'))resp=[{team:{id:10},player:{id:501,name:'B. Saka',type:'Missing Fixture',reason:'Hamstring Injury'}}];
 else if(u.includes('topscorers'))resp=[{player:{id:501,name:'B. Saka'},statistics:[{team:{id:10},goals:{total:12}}]},{player:{id:777,name:'R. Jiménez'},statistics:[{team:{id:11},goals:{total:8}}]}];
 else if(u.includes('fixtures?team')){if(!pro())errors={plan:'Free plans do not have access to this season'};else{const tid=+/team=(\d+)/.exec(c)[1];resp=[...Array(10)].map((_,i)=>({fixture:{id:tid/10,timestamp:now-86400*(i+1),status:{short:'FT'}},teams:{home:{id:tid},away:{id:999}}}))}}
 else errors={plan:'unknown '+c};
 const H={'content-type':'application/json','x-ratelimit-limit':pro()?'300':'10','x-ratelimit-requests-limit':pro()?'7500':'100','x-ratelimit-requests-remaining':pro()?'7400':'90'};
 return new Response(JSON.stringify({errors,response:resp}),{headers:H})}})();
