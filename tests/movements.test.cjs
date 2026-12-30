const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const src=fs.readFileSync('index.html','utf8'), old=process.env.FDR_BASELINE ? fs.readFileSync(process.env.FDR_BASELINE,'utf8') : null;
function context(html){const a=html.indexOf("const DB="),b=html.indexOf("var cfg="),x={};vm.createContext(x);vm.runInContext(html.slice(a,b)+";this.db=DB;this.howell=DB_HOWELL;this.build=buildSim;this.howellDonnes=howellDonnes",x);return x}
const c=context(src),b=old?context(old):null;
let schedules=0, positions=0, played=0, byes=0, even=0, howell=0;
for(const [P,N,m,R,D] of c.db){
  const mode=m==='guerid'?m:m==='saut'?m:'mitchell';
  assert.equal(N,Math.ceil(P/2));const ghost=P%2===1;
  const absences=ghost?['NS','EO'].flatMap(sens=>Array.from({length:N},(_,i)=>({sens,table:i+1}))):[null];
  for(const a of absences){
    // Independent round-level oracle: numbered seats, permutation of EO
    // pair IDs, physical board slots. Never infer absence from UI labels.
    let eo=Array.from({length:N},(_,i)=>i+1),slots=Array.from({length:N},(_,i)=>i);
    const tableSlots=mode==='guerid'?Array.from({length:N},(_,i)=>i===N-1?0:i<N/2?i:i+1):Array.from({length:N},(_,i)=>i);
    const oracle=new Map();
    for(let t=0;t<R;t++){
      for(let table=1;table<=N;table++){
        const ep=eo[table-1],block=slots[tableSlots[table-1]],bye=!!(a&&(a.sens==='NS'?table===a.table:ep===a.table));
        for(const [sens,id] of [['NS',table],['EO',ep]])if(!(a&&a.sens===sens&&a.table===id)){
          const key=sens+id; if(!oracle.has(key))oracle.set(key,[]);
          oracle.get(key).push({table,block,bye});
        }
      }
      slots.push(slots.shift());
      const jump=mode==='saut'&&t+1===N/2?2:1;
      for(let k=0;k<jump;k++)eo.unshift(eo.pop());
    }
    assert.equal(oracle.size,P);
    for(const [key,expected] of oracle){
      let sens=key.slice(0,2),T=+key.slice(2),sim=c.build(T,N,R,mode,sens,a);
      assert.equal(sim.length,R);schedules++;
      const seen=new Set(),visited=new Set();let nbBye=0;
      for(let t=0;t<R;t++){const x=sim[t],e=expected[t];positions++;assert.equal(x.table,e.table);assert.equal(x.blocIdx,e.block);assert.equal(x.estRelais,e.bye);if(sens==='EO'){assert(!visited.has(x.table));visited.add(x.table)}
        if(x.estRelais){nbBye++;byes++;continue;}played+=D;assert(!seen.has(x.blocIdx),`duplicate ${P} ${m} ${R} ${key}`);seen.add(x.blocIdx);assert(x.blocIdx>=0&&x.blocIdx<N);
      }
      assert(nbBye<=1);if(ghost&&R===N)assert.equal(nbBye,a.sens===sens?0:1);
      if(!ghost&&b){const prior=b.build(T,N,R,mode,sens);for(let t=0;t<R;t++)assert.equal(sim[t].blocIdx,prior[t].blocIdx);even++;}
    }
  }
}
for(const [P,N,m,R,D,dc] of c.howell)for(let pair=1;pair<=P;pair++){let seen=new Set(),by=0;for(let t=0;t<R;t++){const now=c.howellDonnes(m+'_'+P+'_'+D,pair,t),prev=b?b.howellDonnes(m+'_'+P+'_'+D,pair,t):now;assert.equal(JSON.stringify(now),JSON.stringify(prev));if(!now){by++;continue}for(let d of now){assert(d>=1&&d<=dc);assert(!seen.has(d));seen.add(d)}howell++;}assert.equal(by,P%2);}
console.log({schedules,positions,played,byes,even,howell});

