// imita os arquivos do programa (window.radar.kv*) e o cofre, guardando na sessão do navegador
window.__kv=JSON.parse(sessionStorage.getItem('__kv')||'{}');const _kvs=()=>sessionStorage.setItem('__kv',JSON.stringify(window.__kv));
Object.assign(window.radar,{kvGet:k=>k in window.__kv?window.__kv[k]:null,kvKeys:()=>Object.keys(window.__kv),
 kvSet:(k,v)=>{if(v==null)delete window.__kv[k];else window.__kv[k]=v;_kvs()},
 kvSetSync:l=>{l.forEach(([k,v])=>{if(v==null)delete window.__kv[k];else window.__kv[k]=v});_kvs();return true},
 secGet:()=>JSON.parse(sessionStorage.getItem('__sec')||'{}'),
 secSet:o=>sessionStorage.setItem('__sec',JSON.stringify(Object.assign(JSON.parse(sessionStorage.getItem('__sec')||'{}'),o))),
 tg:async(t,m,p)=>{(window.__tg=window.__tg||[]).push([m,p]);return{ok:true,result:{message_id:100+window.__tg.length}}}});
