// Expanded question bank (assets/qmerged/questions.json) appended to the hand-written BANK
BANK.push(...__QDATA__);
// the picker's lists (BY) were built from the hand-written questions only: rebuild them so the expanded bank is asked too
for(const k in BY)delete BY[k];BANK.forEach(r=>{(BY[r[0]]=BY[r[0]]||{1:[],2:[],3:[]})[r[1]].push(r);});
