/* 1.69: só conta o sinal que chegou à odd de entrada.
   O app olha a odd do mercado do sinal antes do jogo (odds do dia) e ao vivo (odds ao vivo, a cada atualização)
   e grava em e.hit a primeira vez que ela fica dentro da entrada (back: ≥ odd de entrada; lay: ≤ odd máxima).
   Quando o resultado sai: sem hit e sem entrada anotada na Banca → vira "não chegou na odd" (e.nh), fica fora da conta
   (como sombra) mas continua aparecendo no card. Vale para sinais a partir de cfg.hit0 (dias antes seguem como eram). */
if(!LS.get('rt_mig28',false)){try{if(!cfg.hit0){cfg.hit0=ymd(new Date(Date.now()+864e5));LS.set('rt_cfg',cfg)}}catch(e){console.error(e)}LS.set('rt_mig28',true)}
function entLim(st){if(!st)return null;if(isLay(st))return layOdd(st);const o=+st.odd_media;return o>1?o:null}
function entIn(st,o){const L=entLim(st);if(L==null)return true;if(!(o>1))return null;return isLay(st)?o<=L:o>=L}
function hitOn(d){return!!cfg.hit0&&d>=cfg.hit0}
/* sinal que precisa de conferência de odd e não chegou (nem tem entrada anotada) */
function needNH(k,e,B){if(!e||!hitOn(e.d)||e.hit)return false;const st=strats.find(x=>x.id===e.s);if(!st||entLim(st)==null)return false;return!(B||bets()).some(b=>b.k===k&&+b.oi>1)}
/* grava quando a odd do sinal entra no limite: antes do jogo pelas odds do dia, depois pelas odds ao vivo */
function hitScan(){try{const P=LS.get(PK(),{}),d0=day();if(!hitOn(d0))return;const O=LS.get(OK(),{}),now=Date.now()/1000;let ch=false;
 for(const k in P){const e=P[k];if(!e||e.d!==d0||e.r||e.hit)continue;const st=strats.find(x=>x.id===e.s);if(!st)continue;
  if(entLim(st)==null){e.hit={o:null,t:Date.now(),m:null,sem:1};ch=true;continue}
  const fid=e.fid??String(k).split(':')[0],mk=mktKey(st);if(!mk)continue;let o=null,m=null;
  const lv=LVO[fid];if(lv&&lv.m&&lv.m[mk]>1&&Date.now()-lv.t<6*60e3){o=lv.m[mk];const L=LV[fid];m=L?(L.st==='HT'?45:+L.el||0):null}
  else if(!(e.ts&&now>=e.ts)){const q=O[fid];if(q&&q.m&&q.m[mk]>1){o=q.m[mk];m=0}}
  if(o>1){if(!e.os){e.os=1;ch=true}if(entIn(st,o)){e.hit={o,t:Date.now(),m};ch=true}}}
 if(ch)LS.set(PK(),P)}catch(e){_ce(e)}}
/* depois do resultado: tira da conta o que não chegou; devolve se você anotou a entrada depois */
function hitSettle(){try{if(!cfg.hit0)return;const H=hist(),B=bets(),lim=ymd(new Date(Date.now()-4*864e5)),d1=cfg.hit0>lim?cfg.hit0:lim;let ch=false;
 for(const k in H){const e=H[k];if(!e||e.d<d1)continue;
  if(e.nh){if(!needNH(k,e,B)){delete e.nh;delete e.sh;ch=true}continue}
  if(e.sh||!(e.r==='g'||e.r==='r'))continue;if(needNH(k,e,B)){e.nh=1;e.sh=true;ch=true}}
 if(ch)LS.set(HK(),H)}catch(e){_ce(e)}}
function nhChip(e){return '<span class="rsc nh" title="A odd nunca chegou à entrada (nem antes nem durante o jogo) e você não anotou entrada. Não conta no resultado.">'+(e.os?'Não chegou na odd':'Sem odd para conferir')+'</span>'}
