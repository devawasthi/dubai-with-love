const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const B=require('./public/budget.js');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('./public/data.js','utf8'),ctx);
const {days}=ctx.window.TRIP;
const base=B.calculate(days,B.defaults);
assert.deepEqual(base.base,[17245,19660]);
assert.deepEqual(base.total,[18970,21626]);
for(const day of base.rows){
  assert.deepEqual(day.total,day.transport.map((v,i)=>v+day.experiences[i]+day.food[i]));
  assert.deepEqual(day.transport,day.legs.reduce((a,l)=>[a[0]+l.low,a[1]+l.high],[0,0]));
  assert(day.total[0]<=day.total[1]);
}
// The prepaid AED 95 on five nol cards must not be counted as an extra cost.
assert.deepEqual(base.rows[0].transport,[55,105]);
assert.equal(base.rows[0].legs.find(l=>l.id==='nol').low,30);
// A package's return transfer and dinner are charged once, not added as taxis/meals.
assert.deepEqual(base.rows[5].transport,[0,0]);
assert.deepEqual(base.rows[5].experiences,[3975,3975]);
const camp=B.calculate(days,{...B.defaults,safari:175});
assert.deepEqual(base.base.map((n,i)=>n-camp.base[i]),[3100,3100]);
// Track sessions are per rider, and their extra bus legs appear only when selected.
assert(!base.rows[6].legs.some(l=>l.when==='track'));
const rider=B.calculate(days,{...B.defaults,riders:1,trackPrice:950});
assert.deepEqual(rider.rows[6].experiences,[1075,1100]);
assert(rider.rows[6].legs.some(l=>l.when==='track'));
assert(!rider.rows[6].legs.some(l=>l.when==='no-track'));
// The full-price park ticket remains for all five, independently of thrill riders.
assert.deepEqual(base.rows[8].experiences,[1725,1900]);
assert.deepEqual(rider.rows[8].experiences,[1725,1900]);
assert.equal(base.rows[8].legs.filter(l=>l.formula==='car').length,1);
assert.equal(base.rows[8].legs.find(l=>l.id==='ferrari-world').low,0);
assert.equal(base.rows[8].legs.find(l=>l.id==='airport').low,0);
const car=B.calculate(days,{...B.defaults,car:750});
assert.deepEqual(car.rows[8].transport.map((n,i)=>n-base.rows[8].transport[i]),[150,150]);
const coach=B.calculate(days,{...B.defaults,intercity:'coach'});
assert.deepEqual(coach.rows[8].transport,[762.5,800]);
// Excluding food also excludes its contingency, but keeps the food column available.
const noFood=B.calculate(days,{...B.defaults,includeFood:false});
assert.deepEqual(noFood.base,base.core);
assert.deepEqual(noFood.food,base.food);
assert.deepEqual(noFood.buffer,noFood.base.map(n=>Math.ceil(n*.1)));
const value=B.calculate(days,{...B.defaults,orfali:90,safari:175,christmas:100});
assert.deepEqual(value.base,[10645,13060]);
assert.deepEqual(value.total,[11710,14366]);
// Taxi allowances already cover the family; they must never be multiplied by five.
const taxi=B.calculate(days,{...B.defaults,transit:'balanced'});
assert.equal(taxi.rows[0].legs.find(l=>l.id==='arrival').low,100);
assert.equal(taxi.rows[0].legs.find(l=>l.id==='arrival').high,160);
assert.deepEqual(B.normalize({riders:99,car:-1,fx:'bad',buffer:100}).riders,5);
assert.equal(B.normalize({car:-1}).car,0);
assert.equal(B.normalize({fx:'bad'}).fx,25.25);
// Every proposed destination has a cost note and the revised last day has no Dubai return.
for(const d of days){assert(d.legs.length);for(const a of d.activities)assert(a.costNote);}
assert.equal(days.find(d=>d.date===22).activities.some(a=>a.id==='louvre'),false);
assert(days[8].activities.some(a=>a.id==='ferrari-world'));
assert(days[8].tip.includes('18:00'));
assert.equal(days[8].activities.at(-1).id,'airport');
console.log('Budget checks passed: arithmetic, five-person fares, package inclusions, riders, alternatives and flight-day routing.');
