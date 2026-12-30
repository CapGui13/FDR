const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{let browser=await chromium.launch({executablePath:process.env.PW_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});let scenarios=0,turns=0;
try{
for(const width of [320,390,1366]){
const p=await browser.newPage({viewport:{width,height:800}}),errors=[],requests=[];
p.on('pageerror',err=>errors.push(err.message));p.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())});
async function open(P,m,T,sens,relaySens,relayT){await p.goto('file://'+path.resolve('index.html'));await p.locator('#f-paires').fill(String(P));await p.locator('.option-btn').filter({hasText:m}).first().click();await p.locator('#f-table').fill(String(T));await p.locator(sens==='NS'?'#btn-ns':'#btn-eo').click();if(P%2){await p.locator(relaySens==='NS'?'#btn-rns':'#btn-reo').click();await p.locator('#f-relais-table').fill(String(relayT));}
assert(await p.locator('#f-table').getAttribute('max')==String(Math.ceil(P/2)));
await p.locator('#s-position .btn-go').click();
}
async function inspect(expectedRounds,expectedByeRounds,expectedFirst){assert(await p.locator('#s-jeu').isVisible());assert.equal(Number(await p.locator('#t-total').textContent()),expectedRounds);
let seen=new Set(),byes=[],count=0;
for(let t=0;t<expectedRounds;t++){const cards=await p.locator('.donne-num').allTextContents();if(!cards.length){assert(await p.locator('.relais-card').isVisible());byes.push(t+1)}else{if(t===0&&expectedFirst)assert.equal(+cards[0],expectedFirst);for(const d of cards){assert(!seen.has(d));seen.add(d);count++;}
if(count===cards.length){const d=+cards[0];await p.evaluate(d=>{ if(window.innerWidth<=600) {onPickerChange(d,'lv','4');onPickerChange(d,'col','P');onPickerChange(d,'res','+3');}else{setLv(d,'4');setCol(d,'P');setRes(d,'+3');}setDec(d,'N');},d);const score=await p.locator('#sc-'+d).textContent();assert.match(score,/^\+\d+$/);}}
turns++;if(t+1<expectedRounds)await p.locator('#btn-next').click();}
assert.deepEqual(byes,expectedByeRounds);await p.locator('#s-jeu .btn-go').click();assert.equal(await p.locator('.recap-row').count(),count);assert.match(await p.locator('#recap-total').textContent(),/^\+\d+$/);assert.match(await p.locator('#recap-sub').textContent(),/^1 donne saisie/);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));scenarios++;}
await open(13,'Mitchell simple',1,'NS','EO',7);await inspect(7,[2],1);
await open(13,'Mitchell simple',7,'EO','NS',7);await inspect(7,[1],null);
await open(13,'Mitchell simple',7,'NS','NS',7);assert(await p.locator('#s-position').isVisible());assert.match(await p.locator('#e-table').textContent(),/paire absente/);scenarios++;
await open(15,'Mitchell avec saut',8,'EO','NS',8);await inspect(7,[1],null);
await open(19,'Guéridon',10,'EO','NS',10);await inspect(10,[1],null);
await open(12,'Guéridon',6,'EO',null,null);await inspect(6,[],1);
assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await p.close();
}
console.log({scenarios,turns,errors:0,externalRequests:0});
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
