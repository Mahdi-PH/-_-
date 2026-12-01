// ---- Rank progression path (tab inside the trophy/leaderboard screen). Uses PRG.TIERS / PRG.tierOf only. ----
Object.assign(I18N.ar,{lb_path:'مسار الرتب',rp_need:'تحتاج {0} نقطة للوصول إلى {1}',rp_top:'وصلت إلى أعلى رتبة في اللعبة!',rp_uncal:'رتبة مؤقتة — أكمل مباريات المعايرة ({0}/{1}) لتثبيتها',rp_from:'{0}+',rp_reward:'مكافأة نهاية الموسم: لقب الرتبة التي تنهي بها الموسم',rp_now:'رتبتك الحالية',rp_divs:'كل رتبة (عدا الأسطوري) فيها 3 مستويات: III ← II ← I'});
Object.assign(I18N.en,{lb_path:'Rank path',rp_need:'{0} points to reach {1}',rp_top:'You reached the highest rank!',rp_uncal:'Provisional rank — finish placement matches ({0}/{1})',rp_from:'{0}+',rp_reward:'Season-end reward: the title of the rank you finish with',rp_now:'Your rank',rp_divs:'Every rank except Legend has 3 levels: III → II → I'});
function rpSteps(){const s=[];PRG.TIERS.forEach(tr=>{if(tr.w)for(let k=0;k<3;k++)s.push(tr.min+k*tr.w);else s.push(tr.min);});return s;}
function rpInfo(r){const st=rpSteps(),rt=PRG.tierOf(r);let lo=0,hi=null;st.forEach(v=>{if(v<=r)lo=v;else if(hi==null)hi=v;});
 return{rt,lo,hi,need:hi==null?0:hi-r,pct:hi==null?100:Math.round((r-lo)/(hi-lo)*100),next:hi==null?null:PRG.tierOf(hi)};}
function rpRender(m){const B=$('#lbBody'),F=$('#lbMe');F.innerHTML='';const r=m.rating==null?1000:m.rating,n=m.rankedMatches||0,cal=n>=PRG.CAL,I=rpInfo(r),cur=I.rt.tier,T=PRG.TIERS;
 const segFill=i=>i<cur?100:i>cur?0:Math.round((r-T[i].min)/(T[i+1].min-T[i].min)*100);
 let path='<div class="rppath">';
 T.forEach((tr,i)=>{const st=!cal?'lock':i<cur?'done':i===cur?'cur':'lock';
  path+='<div class="rpn '+st+'"><div class="rpe">'+emblemSVG(i,i===cur&&cal?I.rt.div:0,46)+(st==='done'?'<i class="rpok">✓</i>':'')+'</div><b>'+esc(LANG==='en'?tr.en:tr.ar)+'</b><small>'+esc(t('rp_from',tr.min))+'</small></div>';
  if(i<T.length-1)path+='<div class="rpl"><span style="width:'+(cal?segFill(i):0)+'%"></span></div>';});
 path+='</div>';
 const card='<div class="rpcard">'+emblemSVG(cur,cal?I.rt.div:0,64)+'<div class="rpmid"><small>'+esc(t('rp_now'))+'</small><b><bdi>'+esc(PRG.rankName(I.rt,LANG))+'</bdi> <em>'+r+'</em></b>'+
  (I.hi==null?'<span class="rpneed top">'+esc(t('rp_top'))+'</span>':'<div class="rpbar"><span style="width:'+I.pct+'%"></span><i>'+I.lo+'</i><i>'+I.hi+'</i></div><span class="rpneed">'+t('rp_need',I.need,'<bdi>'+esc(PRG.rankName(I.next,LANG))+'</bdi>')+'</span>')+
  (cal?'':'<small class="rpwarn">'+esc(t('rp_uncal',n,PRG.CAL))+'</small>')+'</div></div>';
 B.innerHTML=card+path+'<p class="tdemo">'+esc(t('rp_divs'))+' · '+esc(t('rp_reward'))+'</p>';
 const c=B.querySelector('.rpn.cur');if(c&&c.scrollIntoView)try{c.scrollIntoView({inline:'center',block:'nearest'});}catch(e){}}
