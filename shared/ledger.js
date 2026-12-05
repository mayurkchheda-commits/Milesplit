export const categories = ['Fuel','Food','Stays','Tickets','Tolls','Parking','Other'];
export const palette = {Fuel:'#e5a448',Food:'#48b8a0',Stays:'#8889dd',Tickets:'#e48291',Tolls:'#65a9d9',Parking:'#b5a36e',Other:'#87959a'};
export const uid=()=>globalThis.crypto.randomUUID?.()||Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:n%100===0?0:2}).format(n/100);
export const paise=n=>Math.round(Number(n)*100);
export const day=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
export function split(e){if(e.allocations)return {...e.allocations};const ids=[...e.people].sort();const q=Math.floor(e.amount/ids.length), r=e.amount%ids.length;return Object.fromEntries(ids.map((id,i)=>[id,q+(i<r?1:0)]));}
export function summary(t){const p=Object.fromEntries(t.people.map(x=>[x.id,{...x,paid:0,share:0,balance:0,categories:Object.fromEntries(categories.map(c=>[c,0]))}]));const cat=Object.fromEntries(categories.map(c=>[c,0]));let total=0;for(const e of t.expenses){total+=e.amount;cat[e.category]+=e.amount;p[e.payer].paid+=e.amount;for(const [id,v] of Object.entries(split(e))){p[id].share+=v;p[id].categories[e.category]+=v;}}for(const x of Object.values(p))x.balance=x.paid-x.share;for(const s of t.settlements){p[s.from].balance+=s.amount;p[s.to].balance-=s.amount;}return {total,cat,people:Object.values(p)};}
export function transfers(people){const a=people.filter(p=>p.balance<0).map(p=>({...p,left:-p.balance})).sort((a,b)=>b.left-a.left),b=people.filter(p=>p.balance>0).map(p=>({...p,left:p.balance})).sort((a,b)=>b.left-a.left),out=[];let i=0,j=0;while(i<a.length&&j<b.length){const amount=Math.min(a[i].left,b[j].left);out.push({from:a[i].id,to:b[j].id,amount});a[i].left-=amount;b[j].left-=amount;if(!a[i].left)i++;if(!b[j].left)j++;}return out;}
export function fuel(distance,mileage,price){const d=Number(distance),m=Number(mileage),p=Number(price);if(![d,m,p].every(Number.isFinite)||d<=0||m<=0||p<=0)return {liters:0,amount:0};return {liters:d/m,amount:paise(d/m*p)};}
const ok=(v,msg)=>{if(!v)throw Error(msg)};const str=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;const id=x=>typeof x==='string'&&/^[\w-]{1,80}$/.test(x);const amt=x=>Number.isSafeInteger(x)&&x>0&&x<=1e12;
export function apply(t,o){const v=o.value||{};const has=x=>t.people.some(p=>p.id===x);const n={...t,people:[...t.people],expenses:[...t.expenses],settlements:[...t.settlements]};switch(o.type){case 'person':ok(id(v.id)&&str(v.name,60)&&!has(v.id)&&n.people.length<100,'Invalid traveler');n.people.push({id:v.id,name:v.name.trim()});break;case 'expense':ok(id(v.id)&&str(v.title,100)&&categories.includes(v.category)&&amt(v.amount)&&has(v.payer)&&Array.isArray(v.people)&&v.people.length>0&&new Set(v.people).size===v.people.length&&v.people.every(has)&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&n.expenses.length<10000,'Invalid expense');ok(!n.expenses.some(e=>e.id===v.id),'Expense already exists');n.expenses.push(normalizeExpense(v));break;case 'editExpense':{const index=n.expenses.findIndex(e=>e.id===v.id);ok(index>=0,'Expense not found');const edited=apply({...n,expenses:n.expenses.filter(e=>e.id!==v.id)},{type:'expense',value:v}).expenses.at(-1);n.expenses[index]=edited;break;}case 'tripMeta':{n.meta={...n.meta,...validateMeta(v)};break;}case 'metaItem':{const key=v.key;ok(['itinerary','packing','documents','wallet','fastag'].includes(key)&&id(v.id),'Invalid trip item');const old=n.meta?.[key]||[];const current=v.remove?old.filter(x=>x.id!==v.id):[...old.filter(x=>x.id!==v.id),{...v.item,id:v.id}];n.meta={...n.meta,...validateMeta({[key]:current})};break;}case 'personProfile':{ok(has(v.id),'Traveler not found');ok(typeof v.upi==='string'&&v.upi.length<=120&&(!v.upi||/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(v.upi)),'Invalid UPI ID');n.people=n.people.map(p=>p.id===v.id?{...p,upi:v.upi}:p);break;}case 'removeExpense':ok(n.expenses.some(e=>e.id===v.id),'Expense not found');n.expenses=n.expenses.filter(e=>e.id!==v.id);break;case 'settings':ok(str(v.name,100)&&Number.isSafeInteger(v.budget)&&v.budget>=0&&v.budget<=1e12,'Invalid trip settings');n.name=v.name.trim();n.budget=v.budget;break;case 'settlement':ok(id(v.id)&&has(v.from)&&has(v.to)&&v.from!==v.to&&amt(v.amount)&&!n.settlements.some(s=>s.id===v.id)&&n.settlements.length<10000,'Invalid settlement');n.settlements.push({id:v.id,from:v.from,to:v.to,amount:v.amount,date:String(v.date||'').slice(0,10)});break;default:throw Error('Unknown operation');}return n;}
export function newTrip(name='New road trip',budget=0){return {id:uid(),name,budget,people:[{id:uid(),name:'Me'}],expenses:[],settlements:[],version:0};}
export function demo(){const people=['Aarav','Riya','Kabir','Meera'].map((name,i)=>({id:'p'+i,name}));const all=people.map(p=>p.id);const rows=[['Petrol · Mumbai to Pune','Fuel',4200,0],['Highway lunch','Food',2400,1],['Lonavala hotel','Stays',6400,2],['Expressway tolls','Tolls',720,0],['Sunset point tickets','Tickets',1200,3],['Coffee & snacks','Food',860,3]];return {id:'demo',name:'Mumbai to Goa',budget:2500000,people,expenses:rows.map(([title,category,amount,payer],i)=>({id:'e'+i,title,category,amount:paise(amount),payer:all[payer],people:all,date:'2026-12-0'+(i<3?'1':'2')})),settlements:[],version:0};}

export function allocate(amount,people,mode='equal',values={}){
  ok(amt(amount)&&Array.isArray(people)&&people.length>0&&new Set(people).size===people.length,'Invalid split');
  if(mode==='equal')return split({amount,people});
  const ids=[...people].sort(), units=ids.map(k=>values[k]);
  ok(units.every(x=>Number.isSafeInteger(x)&&x>=0),'Invalid allocation');
  if(mode==='custom'){ok(units.reduce((a,b)=>a+b,0)===amount,'Custom shares must equal expense total');return Object.fromEntries(ids.map((k,i)=>[k,units[i]]));}
  ok(mode==='percentage'&&units.reduce((a,b)=>a+b,0)===10000,'Percentages must total 100%');
  const raw=units.map(x=>BigInt(amount)*BigInt(x)),base=raw.map(x=>Number(x/10000n));
  let left=amount-base.reduce((a,b)=>a+b,0);
  const order=ids.map((_,i)=>i).sort((a,b)=>Number(raw[b]%10000n-raw[a]%10000n)||a-b);
  for(let i=0;i<left;i++)base[order[i]]++;
  return Object.fromEntries(ids.map((k,i)=>[k,base[i]]));
}
function normalizeExpense(v){
  const e={id:v.id,title:v.title.trim(),category:v.category,amount:v.amount,payer:v.payer,people:v.people,date:v.date};
  if(v.splitMode&&v.splitMode!=='equal'){e.splitMode=v.splitMode;e.splitValues=Object.fromEntries(v.people.map(k=>[k,v.splitValues?.[k]]));e.allocations=allocate(v.amount,v.people,v.splitMode,e.splitValues);}
  if(typeof v.note==='string')e.note=v.note.slice(0,500);
  return e;
}
export function validateMeta(v){
  const out={};
  if(v.reminderHours!==undefined){ok([0,24,48,168].includes(v.reminderHours),'Invalid reminder schedule');out.reminderHours=v.reminderHours;}
  if(v.dailyBudget!==undefined){ok(Number.isSafeInteger(v.dailyBudget)&&v.dailyBudget>=0&&v.dailyBudget<=1e12,'Invalid daily budget');out.dailyBudget=v.dailyBudget;}
  if(v.categoryBudgets){out.categoryBudgets={};for(const c of categories){const a=v.categoryBudgets[c]??0;ok(Number.isSafeInteger(a)&&a>=0&&a<=1e12,'Invalid category budget');out.categoryBudgets[c]=a;}}
  if(v.status!==undefined){ok(['upcoming','active','completed'].includes(v.status),'Invalid status');out.status=v.status;}
  for(const key of ['itinerary','packing','documents','wallet','fastag']){if(v[key]!==undefined){ok(Array.isArray(v[key])&&v[key].length<=200,'Invalid '+key);ok(new Set(v[key].map(x=>x?.id)).size===v[key].length,'Duplicate trip item');out[key]=v[key].map(x=>{
    ok(x&&id(x.id),'Invalid trip item ID');const name=()=>{ok(str(x.name,120),'Invalid item name');return x.name.trim()},date=()=>{ok(typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date),'Invalid date');return x.date},optional=(key,max)=>{ok(x[key]===undefined||typeof x[key]==='string'&&x[key].length<=max,'Invalid '+key);return x[key]||''};
    if(key==='itinerary')return {id:x.id,name:name(),date:date(),notes:optional('notes',500)};
    if(key==='packing')return {id:x.id,name:name(),done:!!x.done};
    if(key==='documents'){ok(typeof x.url==='string'&&x.url.length<=1000,'Invalid document URL');let u;try{u=new URL(x.url)}catch{}ok(u?.protocol==='https:'&&!u.username&&!u.password,'Only HTTPS reference links allowed');return {id:x.id,name:name(),url:u.href};}
    if(key==='wallet'){ok(['in','out'].includes(x.kind)&&id(x.person)&&amt(x.amount),'Invalid wallet transaction');return {id:x.id,kind:x.kind,person:x.person,amount:x.amount,notes:optional('notes',200),date:date()};}
    ok(amt(x.amount),'Invalid toll amount');return {id:x.id,name:name(),ref:optional('ref',120),amount:x.amount,date:date()};
  });ok(JSON.stringify(out[key]).length<=80000,'Too much trip detail');}}
  return out;
}
export function budgetReport(t){const s=summary(t),days={};for(const e of t.expenses)days[e.date]=(days[e.date]||0)+e.amount;return {days,categories:categories.map(c=>({category:c,spent:s.cat[c],budget:t.meta?.categoryBudgets?.[c]||0})),dailyBudget:t.meta?.dailyBudget||0};}
export function drivingCost(distance,mileage,price,tolls=0,parking=0){const f=fuel(distance,mileage,price), extras=[tolls,parking].map(x=>Number(x));ok(extras.every(x=>Number.isFinite(x)&&x>=0),'Invalid driving extras');const amount=f.amount+extras.map(paise).reduce((a,b)=>a+b,0);return {...f,amount,costPerKm:Number(distance)>0?amount/100/Number(distance):0};}

export function budgetAlerts(before,after){
 const a=budgetReport(before),b=budgetReport(after),alerts=[];
 for(const [d,spent] of Object.entries(b.days)){const limit=b.dailyBudget;if(limit&&spent>=limit&&(a.days[d]||0)<limit)alerts.push('Daily budget reached: '+d);}
 for(const c of b.categories){const prior=a.categories.find(x=>x.category===c.category);if(c.budget&&c.spent>=c.budget&&(prior?.spent||0)<c.budget)alerts.push(c.category+' budget reached');}
 return alerts;
}
