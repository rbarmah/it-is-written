// Pure campaign state. The 3D adapter is responsible for distance, timing and animation events.
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg)}
export function createGame(rows,avatar='female',saved=null){
 requireThat(['male','female'].includes(avatar),'Invalid avatar')
 const map=new Map(rows.map(r=>[r.id,r]))
 const s=saved?structuredClone(saved):{version:2,step:0,history:[],outcomes:{},looks:0,avatar,id:rows[0].id,phase:'travel',energy:100,hearts:3,xp:0,completed:{},misses:[],echo:'',aid:null,returnTo:null}
 requireThat(s.version===2&&(map.has(s.id)||s.id==='EPILOGUE'),'Migrate save first')
 const row=()=>map.get(s.id)
 const beat=()=>row().stages[s.step]
 const check=(...names)=>requireThat(names.includes(s.phase),'Invalid phase '+s.phase)
 const spend=n=>{s.energy=Math.max(0,s.energy-n);if(!s.energy||!s.hearts)s.phase='fallen'}
 return {
 state:()=>structuredClone(s),current:row,stage:beat,
 arrive(marker,distance){check('travel');requireThat(row().marker===marker&&distance>=0&&distance<=2.2,'Wrong site or too far');s.phase='choose';return beat().choices},
 answer(ref){
 check('choose');requireThat(beat().choices.includes(ref)&&!s.misses.includes(ref),'Unavailable answer')
 if(ref!==beat().answer){s.misses.push(ref);s.hearts--;spend(20);return false}
 s.phase='reveal';return beat().reveal
 },
 apply(){
 check('reveal')
 s.aid=({A:'LightPath',C:'Ally',M:'Rest'})[row().anchor]||null
 s.phase=s.aid?'invoke':row().stages.length>1?'perform':'act';return s.aid||beat().action
 },
 perform(id,index){
 check('perform');requireThat(id===s.id&&index===s.step,'Wrong stage')
 if(id==='W02-01-11'&&index===1&&++s.looks<7)return 'Look '+s.looks+' of 7. Still no cloud. Return to the lookout.'
 const r=row(),b=beat()
 s.history.push({ref:b.answer,when:b.when,misses:[...s.misses],change:b.change})
 s.misses=[]
 if(index+1<r.stages.length){s.step++;s.phase='wait'}
 else{s.phase='act';s.outcomes[id]={kind:r.resolution,result:b.change}}
 return b.change
 },
 returnAt(id,index){
 check('wait');requireThat(id===s.id&&index===s.step,'Wrong return event')
 s.phase='travel';return beat().when
 },
 invoke(){
 check('invoke');s.phase='act';return s.id.slice(0,3)+'_'+s.aid
 },
 finish(id,route){
 check('act');requireThat(id===s.id&&['A','B'].includes(route)&&!s.completed[id],'Stale action')
 const r=row();s.completed[id]={route,misses:[...s.misses],answer:beat().answer,history:[...s.history],result:r.outcome}
 if(r.outcome)s.outcomes[id]={kind:r.resolution,result:r.outcome}
 s.step=0;s.looks=0;s.history=[]
 s.xp+=100;s.echo=[r['echo'+route],r.outcome].filter(Boolean).join(' • ');s.id=r.next;s.misses=[];s.aid=null
 s.phase=s.id==='EPILOGUE'?'complete':'travel'
 if(s.phase==='travel')spend(6)
 return s.echo
 },
 pray(marker,distance){
 check('travel','choose','reveal','invoke','act','wait','perform')
 requireThat(marker===s.id.slice(0,3)+'_Prayer'&&distance>=0&&distance<=1.8,'Outside prayer room')
 s.returnTo=s.phase;s.phase='rest'
 },
 recharge(seconds){check('rest');requireThat(Number.isFinite(seconds)&&seconds>=0,'Invalid time');s.energy=Math.min(100,s.energy+12*seconds)},
 leave(){check('rest');s.phase=s.returnTo;s.returnTo=null},
 revive(){check('fallen');s.hearts=3;s.energy=100;s.phase='travel';s.misses=[];s.aid=null},
 }
}
