(function (root) {
  'use strict';
  const defaults = { currency:'AED', fx:25.25, transit:'economy', orfali:295, safari:795, christmas:595, riders:0, trackPrice:950, intercity:'rail', car:600, buffer:10, includeFood:true };
  const number = (v, fallback, min, max) => Number.isFinite(Number(v)) ? Math.min(max,Math.max(min,Number(v))) : fallback;
  function normalize(input={}) {
    const s={...defaults,...input};
    s.currency=s.currency==='INR'?'INR':'AED'; s.transit=s.transit==='balanced'?'balanced':'economy';s.intercity=s.intercity==='coach'?'coach':'rail';
    s.fx=number(s.fx,25.25,1,100);s.orfali=[90,295,350,795].includes(Number(s.orfali))?Number(s.orfali):295;
    s.safari=[175,795].includes(Number(s.safari))?Number(s.safari):795;s.christmas=[100,595].includes(Number(s.christmas))?Number(s.christmas):595;
    s.riders=Math.round(number(s.riders,0,0,5));s.trackPrice=[350,950].includes(Number(s.trackPrice))?Number(s.trackPrice):950;
    s.car=number(s.car,600,0,5000);s.buffer=number(s.buffer,10,0,30);s.includeFood=s.includeFood!==false;
    return s;
  }
  function legsFor(day, input) {
    const s=normalize(input);
    return day.legs.filter(l=>!l.when||(l.when==='track'&&s.riders>0)||(l.when==='no-track'&&s.riders===0)).map(l=>{
      let low=l.low,high=l.high,mode=l.mode;
      if(s.transit==='balanced'&&l.taxi){[low,high]=l.taxi;mode='Family taxi allowance';}
      if(l.formula==='station') {
        if(s.intercity==='coach'){low=37.5;high=50;mode='Red Metro to Ibn Battuta';}
        else if(s.transit==='balanced'){low=120;high=180;mode='Large-car rail-station transfer';}
      }
      if(l.formula==='intercity'){[low,high]=s.intercity==='coach'?[125,150]:[200,300];mode=s.intercity==='coach'?'E101 coach allowance':'One-way Etihad Rail allowance';}
      if(l.formula==='car'){low=high=s.car;mode='Afternoon car · all legs + waiting';}
      const steps=s.transit==='balanced'&&(l.taxi||l.formula==='station'&&s.intercity==='rail')?'The selected estimate uses a correctly sized family taxi. Cheaper public route: '+l.steps:l.steps;
      return {...l,low,high,mode,steps};
    });
  }
  const add = (a,b)=>[a[0]+b[0],a[1]+b[1]];
  function dayCost(day,input) {
    const s=normalize(input), legs=legsFor(day,s);
    const transport=legs.reduce((r,l)=>add(r,[l.low,l.high]),[0,0]);
    let food=[...day.cost.food], experiences=[...day.cost.tickets];
    if(day.cost.dining==='orfali')food=add(food,[s.orfali*5,s.orfali*5]);
    if(day.cost.dining==='christmas')food=add(food,[s.christmas*5,s.christmas*5]);
    if(day.cost.experience==='safari')experiences=add(experiences,[s.safari*5,s.safari*5]);
    if(day.cost.experience==='track')experiences=add(experiences,[s.riders*s.trackPrice,s.riders*s.trackPrice]);
    const core=add(transport,experiences),withFood=add(core,food);
    return {date:day.date,transport,experiences,food,core,withFood,total:s.includeFood?withFood:core,legs};
  }
  function calculate(days,input) {
    const s=normalize(input), rows=days.map(d=>dayCost(d,s));
    const sum=key=>rows.reduce((a,r)=>add(a,r[key]),[0,0]);
    const base=sum('total'),buffer=base.map(n=>Math.ceil(n*s.buffer/100)),total=add(base,buffer);
    return {settings:s,rows,transport:sum('transport'),experiences:sum('experiences'),food:sum('food'),core:sum('core'),withFood:sum('withFood'),base,buffer,total,perPerson:total.map(n=>n/5)};
  }
  const api={defaults,normalize,legsFor,dayCost,calculate};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.TripBudget=api;
})(typeof window==='undefined'?globalThis:window);
