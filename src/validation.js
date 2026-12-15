globalThis.validateACAMISJSON = function validateJSON(file,data){
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const text=x=>typeof x==='string';
 const number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
 const integer=x=>number(x)&&Number.isInteger(x);
 const list=(x,test)=>Array.isArray(x)&&x.every(test);
 const division=x=>['V5RC','IQ'].includes(x);
 let valid=object(data);
 if(valid&&file==='event')valid=
  ['name','season','date','location','notice'].every(k=>text(data[k]))&&
  (data.gameNames===undefined||(object(data.gameNames)&&text(data.gameNames.V5RC)&&text(data.gameNames.IQ)))&&
  (data.resultsLinks===undefined||(object(data.resultsLinks)&&Object.entries(data.resultsLinks).every(([key,url])=>
   division(key)&&text(url)&&/^https:\/\/events\.vex\.com\/[^\s]*$/i.test(url))))&&
  list(data.guide,x=>object(x)&&text(x.title)&&text(x.body)&&
   (x.section===undefined||['coaches','teams','awards'].includes(x.section))&&
   (x.group===undefined||(x.section==='awards'&&['overview','performance','judged','recognition'].includes(x.group)))&&
   (x.links===undefined||list(x.links,l=>object(l)&&text(l.label)&&text(l.url)&&/^https:\/\//i.test(l.url)))&&
   (x.image===undefined||(text(x.image)&&/^\.\/assets\/photos\/[\w-]+\.(jpg|jpeg|png|webp)$/i.test(x.image)&&text(x.imageAlt)&&text(x.imageCredit))));
 if(valid&&file==='schedule')valid=list(data.days,text)&&data.days.length>0&&list(data.items,x=>object(x)&&data.days.includes(x.day)&&['All','V5RC','IQ'].includes(x.division)&&['time','title','location'].every(k=>text(x[k])));
 if(valid&&file==='live')valid=typeof data.demo==='boolean'&&(data.updatedAt===null||(text(data.updatedAt)&&Number.isFinite(Date.parse(data.updatedAt))))&&list(data.rankings,x=>object(x)&&division(x.division)&&integer(x.rank)&&x.rank>0&&text(x.team)&&text(x.school)&&integer(x.played)&&number(x.points))&&list(data.matches,x=>object(x)&&division(x.division)&&['id','time','status'].every(k=>text(x[k]))&&list(x.teams,text));
 if(valid&&file==='scorer'){
  const games=data.games;
  const keys=(value,names)=>object(value)&&names.every(k=>integer(value[k])&&value[k]>0);
  const game=x=>object(x)&&['id','title','mode','note','manual'].every(k=>text(x[k]))&&/^https:\/\//i.test(x.manual);
  valid=text(data.version)&&text(data.season)&&object(games)&&
   Object.keys(games).length===2&&game(games.V5RC)&&game(games.IQ)&&
   keys(games.V5RC.points,['alliancePin','yellowPin','midfield','autonomous'])&&
   games.V5RC.points.autonomous%2===0&&
   keys(games.V5RC.limits,['red','blue','yellow','robots'])&&
   list(games.V5RC.quadrants,text)&&games.V5RC.quadrants.length===4&&
   keys(games.IQ.points,['floor','l1','l2','l3','l4'])&&
   keys(games.IQ.limits,['red','blue','yellow','total']);
 }
 if(!valid)throw new Error(file+'.json contains invalid fields or values');
 return data;
};
