const historyRows=[['A1',35,3,12],['A2',34,3,16],['A3',36,3,18],['A4',38,3,23],['A5',37,3,24],['A6',22,2,9],['A7',55,4,40],['A8',51,3,32],['A9',16,3,8],['A10',42,2,14]];
function plan(need,stock,due,mode){
 const shifts=(mode==='newroute'?[]:historyRows).slice().sort((a,b)=>dist(a)-dist(b)).slice(0,5).sort((a,b)=>a[3]-b[3]);
 function dist(r){return ((r[1]-due)/10)**2+(r[2]-3)**2}
 const unknown=mode==='newroute'&&due>0,lo=mode==='normal'?Math.min(due,shifts[0][3]):0,hi=mode==='normal'?Math.min(due,shifts[4][3]):0;
 const ready=mode==='normal'?Math.min(due,shifts[2][3]):0,short=x=>Math.max(0,need-stock-x);
 return {shifts,ready,unknown,gap:short(ready),low:short(hi),high:short(lo)}
}
if(typeof module!=='undefined')module.exports=plan;
if(typeof document!=='undefined'){
const el=id=>document.getElementById(id),text=(id,v)=>el(id).textContent=v,values=()=>['need','stock','due'].map(id=>Number(el(id).value))
let mode='normal',result,step=0
function crate(x,y,colors){
 const [front,side,top]=colors
 let ribs=''
 for(let i=1;i<7;i++)ribs+='<path d="M'+(i*7)+' '+(i*3.5+3)+'v9 M'+(-i*7)+' '+(i*3.5+3)+'v9" stroke="#102c2a" stroke-opacity=".34" stroke-width="3"/>'
 return '<g transform="translate('+x+' '+y+') scale(1.56 1.28)"><path d="M0 0L49 24.5v15L0 15Z" fill="'+front+'"/><path d="M0 0L-49 24.5v15L0 15Z" fill="'+side+'"/><path d="M0 0L49 -24.5L0 -49L-49 -24.5Z" fill="'+top+'" transform="translate(0 49)"/><path d="M0 6L37 24.5L0 43L-37 24.5Z" fill="'+side+'"/><path d="M0 17L26 30L0 43L-26 30Z" fill="'+front+'"/><g transform="translate(0 64) scale(1 -1)"><path d="M0 0L49 24.5v15L0 15Z" fill="'+side+'"/><path d="M0 0L-49 24.5v15L0 15Z" fill="'+front+'"/>'+ribs+'<path d="M-49 38L0 14L49 38" stroke="'+top+'" stroke-width="2" fill="none"/></g></g>'
}
function draw(counts){
 let svg=''
 counts.forEach((count,j)=>{
 const x=113+j*226,colors=[['#29856f','#13554b','#86d5b9'],['#6e9fca','#3c668d','#b8dcfa'],['#e7be3d','#bd8120','#fff19b']][j];
 svg+='<ellipse cx="'+x+'" cy="241" rx="86" ry="26" fill="#1a4938" opacity=".19" filter="url(#shadow)"/>'
 const layers=Math.ceil(count/10)
 for(let k=0;k<layers;k++)svg+=crate(x,172-k*16,colors)
 svg+='<text x="'+x+'" y="295" text-anchor="middle" font-size="19" font-weight="bold" fill="#14342e">'+(count?Math.floor(count/10)+' × 10 + '+count%10:'0')+'</text>'
 })
 el('stacks').innerHTML=svg
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches) el('stacks').animate([{opacity:.55,transform:'translateY(-6px)'},{opacity:1,transform:'translateY(0)'}],{duration:230,easing:'ease-out'})
}
function render(){
 const [a,b,c]=values(),p=result=plan(a,b,c,mode)
 ;['normal','late','newroute'].forEach(id=>el(id).setAttribute('aria-pressed',String(id===mode)))
 ;[['n',a],['s',b],['d',c],['have',b],['back',p.unknown?'?':p.ready],['gap',p.unknown?'≤ '+p.gap:p.gap]].forEach(([id,v])=>text(id,v))
 draw([b,p.ready,p.gap])
 text('time',(mode==='newroute'?'Route B':'Route A')+' / 12 pm to 3 pm')
 text('call',p.gap===0?'Stock covers pickup':p.unknown?'Call the depot':'Borrow '+p.gap+(p.gap===1?' crate':' crates'))
 text('range',p.unknown?'Too few shifts. Confirm returns before requesting up to '+p.gap+' crates.':mode==='late'?'The truck arrives after pickup. All returns are excluded.':'Shortfall across matched examples: '+p.low+'–'+p.high+'. The lender must approve the loan.')
 text('math',p.unknown?'No comparable shifts. Only the '+b+' clean crates are confirmed.':a+' needed − '+b+' clean − '+p.ready+' expected = '+(a-b-p.ready<0?(b+p.ready-a)+' spare':p.gap+' short')+'. Each illustrated layer represents up to ten crates.')
 el('matches').innerHTML=p.shifts.map(([id,d,t,r],i)=>'<tr class="'+(i===2&&mode==='normal'?'mid':'')+'"><td>'+id+'</td><td>'+d+'</td><td>'+t+'</td><td>'+r+'</td></tr>').join('')
 el('matches').parentElement.hidden=mode!=='normal'
 text('method',mode==='normal'?'The five nearest shifts on this route are sorted by usable returns. A difference of ten due crates has the same weight as one hour. The forecast uses the middle count, capped at today’s returns due. This sample range is not a confidence interval.':mode==='late'?'A confirmed delay overrides past performance.':'The model needs five shifts on this route. Without them, use a manual count.')
 el('slip').disabled=!p.gap||p.unknown
 text('slip',!p.gap?'No loan needed':p.unknown?'Awaiting manual count':'Review borrowing slip →')
 if(!el('explain').hidden)explain()
}
function explain(){
 let [a,b,c]=values(),p=result
 let scenes=[['01 / Inspect the ledger',c+' DUE','A return due today might arrive <mark>after pickup.</mark>',c],['02 / Apply the cutoff',p.unknown?'NO DATA':p.ready+' READY',p.unknown?'There are <mark>too few shifts.</mark>':mode==='late'?'The delayed load misses <mark>3 pm.</mark>':'Use the <mark>median</mark> of five shifts, capped at '+c+'.',p.ready],['03 / Check the difference',p.unknown?'CALL FIRST':p.gap+' SHORT',p.unknown?'Confirm the count <mark>by phone.</mark>':a+' needed minus '+b+' clean minus '+p.ready+' expected. <mark>'+(!p.gap?'Covered.':'Ask for '+p.gap+'.')+'</mark>',p.gap]]
 let [label,big,copy,v]=scenes[step];text('eyebrow',label);text('big',big);el('copy').innerHTML=copy;el('meter').style.transform='scaleX('+Math.min(1,v/Math.max(a,c,1))+')';text('forward',step===2?'Back to plan':'Next →')
}
function shut(){el('explain').hidden=true;el('why').focus()}
el('why').onclick=()=>{step=0;el('explain').hidden=false;explain();el('forward').focus()}
el('done').onclick=shut;el('forward').onclick=()=>{if(step===2)shut();else{step++;explain()}}
document.onkeydown=e=>{if(e.key==='Escape'&&!el('explain').hidden)shut()}
for(let id of ['normal','late','newroute'])el(id).onclick=()=>{mode=id;render()}
el('reset').onclick=()=>{mode='normal';['need','stock','due'].forEach((id,i)=>el(id).value=[80,44,36][i]);el('explain').hidden=true;render()}
document.querySelectorAll('input').forEach(e=>e.oninput=render)
el('slip').onclick=()=>{text('note','Route A · Pickup at 3 pm\nRequest '+result.gap+' empty, washed crates.\n\nConfirm crate size and remaining depot reserve before accepting.\n\nLending depot __________________\nReturn date ____________________\nApproved by ____________________\n\nSimulation only. No request has been sent.');el('paper').showModal()}
el('closeSlip').onclick=()=>el('paper').close();el('printSlip').onclick=()=>window.print();render()
}
