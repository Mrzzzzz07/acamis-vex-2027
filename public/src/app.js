import {getJSON,readLocal,saveLocal} from './api.js';
import {calculateMatch,scoreFields} from './scorer.js';
const routes=[['home','Home'],['coaches','For Coaches'],['teams','For Teams'],['awards','Awards'],['schedule','Schedule'],['live','Live Results'],['scorer','Scorer'],['team','My Team']];
const main=document.querySelector('main'), nav=document.querySelector('nav');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data, division='V5RC', day='Day 1', liveTab='rankings',values={},history=[],lastFetch=null;
let scorerGame='V5RC';
const scorerStates={V5RC:{values:{},history:[]},IQ:{values:{},history:[]}};
let saved=readLocal('acamis:scores',[]);if(!Array.isArray(saved))saved=[];
let team=readLocal('acamis:team','');if(typeof team!=='string')team='';
const badge='<span class="pill">Demo</span>';
const heading=(title,sub)=>`<div class="pagehead"><h1>${title}</h1><p>${sub}</p></div>`;
const divisionControl=()=>`<div class="seg" aria-label="Select a division">${['V5RC','IQ'].map(d=>`<button data-division="${d}" aria-pressed="${division===d}">${d}</button>`).join('')}</div>`;
const notice=message=>{document.querySelector('#toast').textContent=message;setTimeout(()=>document.querySelector('#toast').textContent='',3500);};
function home(){return `<section class="hero"><div><p class="eyebrow">ACAMIS / VEX ROBOTICS NATIONALS</p><h1>BUILD.<br>COMPETE.<br><em>CONNECT.</em></h1><p class="hero-sub">${e(data.event.name)}<br>Schedules, match results and practice scoring.</p><div class="actions"><a class="button primary" href="#/schedule">View Schedule</a><a class="button" href="#/scorer">Open Scorer</a></div></div><div class="hero-art brand-stage" aria-label="Hand-drawn VEX game elements"><span class="stage-orbit" aria-hidden="true"></span><span class="stage-dot" aria-hidden="true"></span><img class="hero-object object-yellow" src="./assets/brand/sketch-yellow.webp" alt="Yellow game element" width="1200" height="803" fetchpriority="high"><img class="hero-object object-pad" src="./assets/brand/sketch-blue-pad.webp" alt="Blue game element" width="900" height="377"><img class="hero-object object-red" src="./assets/brand/sketch-yellow-red.webp" alt="Yellow and red game element" width="1200" height="804"></div></section><div class="facts"><div><small>SEASON</small><strong>${e(data.event.season)}</strong></div><div><small>DATES</small><strong>${e(data.event.date)}</strong></div><div><small>VENUE</small><strong>${e(data.event.location)}</strong></div></div><div class="announcement"><span>Notice</span>${e(data.event.notice)}</div><section><div class="section-title"><h2>Competition Day</h2></div><div class="cards">${[['schedule','Schedule','Browse the schedule by day and division.'],['live','Live Results','See matches and team rankings.'],['scorer','Practice Scorer','Set up a practice scenario and see how the score adds up.']].map(([r,t,s])=>`<a class="card" href="#/${r}"><h3>${t}</h3><p>${s}</p></a>`).join('')}</div></section><section class="division-section"><div class="section-title"><h2>Competition Divisions</h2></div><div class="division-cards"><a class="division-card v5-card" href="#/live" data-open-division="V5RC"><div><span class="eyebrow">VEX V5 ROBOTICS COMPETITION</span><h3>${e(data.event.gameNames?.V5RC||"V5RC")}</h3><p>Matches and rankings</p></div><div class="division-art"><img src="./assets/brand/v5-red-blue.webp" alt="Red and blue V5 game elements" loading="lazy" width="500" height="500"><img src="./assets/brand/v5-blue-red.webp" alt="" loading="lazy" width="500" height="500"></div></a><a class="division-card iq-card" href="#/live" data-open-division="IQ"><div><span class="eyebrow">VEX IQ ROBOTICS COMPETITION</span><h3>${e(data.event.gameNames?.IQ||"IQ")}</h3><p>Matches and rankings</p></div><div class="division-art"><img src="./assets/brand/iq-red.webp" alt="Red IQ game element" loading="lazy" width="500" height="500"><img src="./assets/brand/iq-blue.webp" alt="Blue IQ game element" loading="lazy" width="500" height="500"></div></a></div></section>`;}
function guideCards(entries){
 return entries.map(g=>`
  <article class="card guide-card">
   ${g.image?`<figure class="guide-photo">
    <img src="${e(g.image)}" alt="${e(g.imageAlt)}" width="1080" height="720" loading="lazy">
    <figcaption>${e(g.imageCredit)}</figcaption>
   </figure>`:''}
   <h2>${e(g.title)}</h2>
   <p class="${g.body.trim()?'':'pending-copy'}">${e(g.body.trim()||'To be announced.')}</p>
   ${g.links?.length?`<ul class="guide-links">${g.links.map(link=>`<li><a href="${e(link.url)}" target="_blank" rel="noopener noreferrer">${e(link.label)}</a></li>`).join('')}</ul>`:''}
  </article>`).join('')||'<p class="empty">To be announced.</p>';
}
const guideEntries=section=>data.event.guide.filter(g=>(g.section||'coaches')===section);
const guideGrid=entries=>`<div class="guide-grid">${guideCards(entries)}</div>`;
function guideShortcuts(){return `<section class="guide-shortcuts"><div class="section-title"><h2>Event Information</h2></div><div class="cards">${[['coaches','For Coaches','Travel, accommodation and event logistics.'],['teams','For Teams','Game rules, inspection, judging and resources.'],['awards','Awards','Award categories and qualification information.']].map(([r,t,s])=>`<a class="card" href="#/${r}"><h3>${t}</h3><p>${s}</p></a>`).join('')}</div></section>`;}
function coaches(){
 return heading('For Coaches','Plan your visit, manage registration and prepare for event logistics.')+
 guideGrid(guideEntries('coaches'));
}
function teams(){
 return heading('For Teams','Everything competitors need to prepare, compete and navigate competition day.')+
 `<div class="guide-actions"><a class="button primary" href="#/schedule">Schedule</a><a class="button" href="#/live">Live Results</a><a class="button" href="#/scorer">Practice Scorer</a><a class="button" href="#/team">My Team</a></div>`+
 guideGrid(guideEntries('teams'));
}
function awards(){
 const groups=[['overview','Event Awards'],['performance','Performance Awards'],['judged','Judged Awards'],['recognition','Team Recognition']];
 const entries=guideEntries('awards');
 return heading('Awards','Explore the ways teams may be recognized. The official event award list is pending.')+
 groups.map(([id,label])=>`<section class="award-section"><div class="section-title"><h2>${label}</h2></div><div class="guide-grid ${id==='overview'?'':'award-grid'}">${guideCards(entries.filter(g=>(g.group||'overview')===id))}</div></section>`).join('');
}
function schedule(){const items=data.schedule.items.filter(x=>x.day===day&&(x.division==='All'||x.division===division));return heading('Schedule','All times are Beijing time (UTC+8). This is an illustrative timetable; the official schedule is pending.')+`<div class="toolbar"><div class="seg">${data.schedule.days.map(d=>`<button data-day="${e(d)}" aria-pressed="${day===d}">${e(d)}</button>`).join('')}</div>${divisionControl()}</div><section class="panel">${items.map(x=>`<div class="timeline"><strong>${e(x.time)}</strong><div><h3>${e(x.title)}</h3><p>${e(x.location)} · ${e(x.division==='All'?'All divisions':x.division)}</p></div>${badge}</div>`).join('')||'<p>No events scheduled.</p>'}</section>`;}
function live(){const rows=data.live.rankings.filter(x=>x.division===division).sort((a,b)=>a.rank-b.rank);return heading('Live Results','Browse sample rankings and matches by division.')+`<div class="toolbar">${divisionControl()}<button id="refresh">Refresh Data</button></div><div class="live-info">${badge}<span>${data.live.updatedAt?'Updated: '+e(data.live.updatedAt):'No official results posted yet'}${data.live._cached?' · Offline copy':''}${lastFetch?' · Last checked '+e(lastFetch):''}</span></div><div class="seg tabs"><button data-tab="rankings" aria-pressed="${liveTab==='rankings'}">Rankings</button><button data-tab="matches" aria-pressed="${liveTab==='matches'}">Matches</button></div>${liveTab==='rankings'?`<div class="panel table-wrap"><table><thead><tr><th>Rank</th><th>Team</th><th>School</th><th>Played</th><th>Sample Points</th></tr></thead><tbody>${rows.map(x=>`<tr><td><span class="rank">${x.rank}</span></td><td><b>${e(x.team)}</b></td><td>${e(x.school)}</td><td>${x.played}</td><td>${x.points}</td></tr>`).join('')}</tbody></table></div>`:`<div class="cards">${data.live.matches.filter(x=>x.division===division).map(x=>`<article class="card"><small>${e(x.id)} · ${e(x.time)}</small><h3>${x.teams.map(e).join(' / ')}</h3><p>${e(x.status)} · Sample match</p></article>`).join('')}</div>`}`;}
function officialResults(){
 const divisions=[['V5RC','VEX V5','Override'],['IQ','VEX IQ','Level Up']];
 const cards=divisions.map(([key,title,fallbackGame])=>{
  const url=data.event.resultsLinks[key];
  return `<article class="card results-card results-card--${key.toLowerCase()}">
   <h2>${title}</h2><p>${e(data.event.gameNames?.[key]||fallbackGame)}</p>
   ${url?`<a class="button primary" href="${e(url)}" target="_blank" rel="noopener noreferrer">View ${title} on VEX Events</a>`:'<p class="pending-copy">Results link coming soon.</p>'}
  </article>`;
 }).join('');
 return heading('Live Results','Open the official VEX Events page for match scores, rankings and Robot Skills results as they are published.')+
  `<div class="guide-grid">${cards}</div>`;
}
function scorer(){
 const rules=data.scorer.games[scorerGame];
 const result=calculateMatch(scorerGame,rules,values);
 const fields=scoreFields(scorerGame,rules);
 const field=id=>fields.find(x=>x.id===id);
 const canAdd=id=>{
  try{calculateMatch(scorerGame,rules,{...values,[id]:(values[id]||0)+1});return true;}
  catch{return false;}
 };
 const stepper=(id,label=field(id).label)=>`<div class="counter">
  <h3>${e(label)}</h3><div class="stepper">
   <button data-step="${id}" data-delta="-1" aria-label="Decrease ${e(label)}" ${!values[id]?'disabled':''}>−</button>
   <output aria-label="${e(label)} count">${values[id]||0}</output>
   <button data-step="${id}" data-delta="1" aria-label="Increase ${e(label)}" ${canAdd(id)?'':'disabled'}>+</button>
  </div></div>`;
 const choices=(key,options,defaultValue)=>`<div class="seg score-choices" aria-label="${e(key)}">${options.map(([value,label])=>`<button data-score-choice="${key}" data-choice-value="${value}" aria-pressed="${(values[key]??defaultValue)===value}">${label}</button>`).join('')}</div>`;
 const toggleChoices=[['neutral','Neutral'],['red','Red'],['blue','Blue']];
 const levelLabels={floor:'Floor Goal',l1:'Level 1',l2:'Level 2',l3:'Level 3',l4:'Level 4'};
 const colors={red:'Red',blue:'Blue',yellow:'Yellow'};
 const v5Controls=()=>`
  <h3 class="score-group-title">Visible pin halves</h3>
  ${stepper('redPins','Red pin halves')}${stepper('bluePins','Blue pin halves')}
  <h3 class="score-group-title">Yellow pin ownership</h3>
  <p class="score-hint">Enter all visible yellow halves in each quadrant, then select its toggle color.</p>
  ${rules.quadrants.map((label,i)=>`<div class="quadrant-control">${stepper('yellow'+i,label)}${choices('toggle'+i,toggleChoices,'neutral')}</div>`).join('')}
  ${stepper('yellowMidfield','Midfield yellow halves')}
  <p class="score-hint">${result.usedYellow} / ${rules.limits.yellow} yellow halves entered · ${result.unownedYellow} unowned</p>
  <h3 class="score-group-title">Robots in Midfield</h3>
  ${stepper('redRobots','Red robots')}${stepper('blueRobots','Blue robots')}
  <h3 class="score-group-title">Autonomous bonus</h3>
  ${choices('autonomous',[['none','Not entered / none'],['red','Red wins'],['blue','Blue wins'],['tie','Tie']],'none')}`;
 const iqControls=()=>`
  <p class="score-hint">Bags used: Red ${result.used.red}/${rules.limits.red} · Blue ${result.used.blue}/${rules.limits.blue} · Yellow ${result.used.yellow}/${rules.limits.yellow}</p>
  ${Object.entries(levelLabels).map(([level,label])=>`<h3 class="score-group-title">${label} · ${rules.points[level]} pts / bag</h3>
   ${(level==='l4'?['yellow']:['red','blue','yellow']).map(color=>stepper(level+'_'+color,colors[color]+' bags')).join('')}`).join('')}`;
 const v5Totals=()=>`<div class="alliance-totals">${['red','blue'].map(color=>`
  <div class="alliance-total ${color}-total"><small>${color.toUpperCase()} ALLIANCE</small><div class="total">${result[color]}</div></div>`).join('')}</div>
  ${[['colored','Colored halves'],['yellow','Owned yellow halves'],['midfield','Midfield robots'],['autonomous','Autonomous bonus']].map(([key,label])=>`
   <div class="breakdown"><span>${label}</span><b>${result.breakdown.red[key]} / ${result.breakdown.blue[key]}</b></div>`).join('')}`;
 const iqTotals=()=>`<small>TEAMWORK SCORE</small><div class="total">${result.total}</div>
  ${result.breakdown.map(row=>`<div class="breakdown"><span>${levelLabels[row.level]} × ${row.bags}</span><b>${row.subtotal}</b></div>`).join('')}`;
 return heading('Practice Scorer','Calculate match scores using the 2026–2027 game rules.')+
  `<div class="toolbar"><div class="seg" aria-label="Scorer division">
    ${Object.entries(data.scorer.games).map(([key,game])=>`<button data-scorer-game="${key}" aria-pressed="${scorerGame===key}">${key} · ${e(game.title)}</button>`).join('')}
   </div></div>
   <div class="warning">${e(rules.note)} <a class="score-manual" href="${e(rules.manual)}" target="_blank" rel="noopener noreferrer">Game Manual v${e(data.scorer.version)}</a></div>
   <div class="scorer-grid"><section class="panel"><div class="panel-title"><h2>${e(rules.title)} · ${e(rules.mode)}</h2></div>
    ${scorerGame==='V5RC'?v5Controls():iqControls()}
    <div class="actions"><button id="undo" ${history.length?'':'disabled'}>Undo</button><button id="reset">Reset</button></div>
   </section><aside class="score-total" aria-live="polite">
    ${scorerGame==='V5RC'?v5Totals():iqTotals()}
    <button id="save-score" class="button primary">Save Score</button><p>Practice scores are stored on this device.</p>
   </aside></div>
   <section class="saved"><div class="section-title"><h2>Recent Scores</h2><button id="clear-scores" ${saved.length?'':'disabled'}>Clear Scores</button></div>
    ${saved.length?`<div class="cards">${saved.map(x=>`<article class="card"><small>${e(x.time)}</small><h3>${x.game==='V5RC'?e(x.red)+' – '+e(x.blue):e(x.total)+' points'}</h3><p>${e(x.rule)}</p></article>`).join('')}</div>`:'<p class="empty">No saved scores yet.</p>'}
   </section>`;
}
function myTeam(){const matches=data.live.matches.filter(m=>m.teams.includes(team));return heading('My Team','Follow a team to see its matches on this device.')+`<section class="panel"><form id="team-form"><label for="team-input">Team Number</label><div class="actions"><input id="team-input" name="team" maxlength="24" value="${e(team)}" placeholder="e.g. 1000A" required><button class="primary">Save Team</button></div><p>Sample teams: V5RC 1000A–1004A and IQ 1000B–1004B.</p></form></section><h2 class="space">${team?e(team)+' matches':'Follow a team to get started'}</h2><div class="cards">${matches.map(x=>`<article class="card"><small>${e(x.division)} · ${e(x.id)}</small><h3>${e(x.time)}</h3><p>${x.teams.map(e).join(' / ')} · Sample match</p></article>`).join('')||(team?'<p>No sample matches found for this team.</p>':'')}</div>`;}
function render(){if(!data)return;const requested=location.hash.slice(2)||'home';const route=requested==='event'?'coaches':requested;nav.innerHTML=routes.map(([id,title])=>`<a href="#/${id}" ${id===route?'aria-current="page"':''}>${title}</a>`).join('');main.innerHTML=({home:()=>home()+guideShortcuts(),coaches,teams,awards,schedule,live:data.event.resultsLinks?officialResults:live,scorer,team:myTeam}[route]||(()=>home()+guideShortcuts()))();document.title=(routes.find(x=>x[0]===route)?.[1]||'Home')+' · ACAMIS';}
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);main.focus();});
main.addEventListener('click',async ev=>{const divisionLink=ev.target.closest('[data-open-division]');if(divisionLink){division=divisionLink.dataset.openDivision;}const b=ev.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.division){division=b.dataset.division;render();}
 if(b.dataset.day){day=b.dataset.day;render();}
 if(b.dataset.tab){liveTab=b.dataset.tab;render();}
 if(b.dataset.scorerGame&&data.scorer.games[b.dataset.scorerGame]){
  scorerStates[scorerGame]={values,history};
  scorerGame=b.dataset.scorerGame;
  ({values,history}=scorerStates[scorerGame]);render();
 }
 if(b.dataset.step||b.dataset.scoreChoice){
  const next={...values};
  if(b.dataset.step)next[b.dataset.step]=(next[b.dataset.step]||0)+Number(b.dataset.delta);
  else next[b.dataset.scoreChoice]=b.dataset.choiceValue;
  try{
   calculateMatch(scorerGame,data.scorer.games[scorerGame],next);
   history.push({...values});values=next;render();
   if(b.dataset.step)main.querySelector(`[data-step="${b.dataset.step}"][data-delta="${b.dataset.delta}"]`)?.focus();
  }catch(err){notice(err.message);}
 }
 if(b.id==='undo'){values=history.pop()||{};render();}
 if(b.id==='reset'){history.push({...values});values={};render();}
 if(b.id==='save-score'){
  const rules=data.scorer.games[scorerGame];
  const score=calculateMatch(scorerGame,rules,values);
  const entry={time:new Date().toLocaleString('en-US'),game:scorerGame,rule:rules.id,
   values:{...values},...(scorerGame==='V5RC'?{red:score.red,blue:score.blue}:{total:score.total})};
  const next=[entry,...saved].slice(0,12);
  if(saveLocal('acamis:scores',next)){saved=next;render();notice('Practice score saved.');}
  else notice('Browser storage is unavailable.');
 }
 if(b.id==='clear-scores'){if(saveLocal('acamis:scores',[])){saved=[];render();}else notice('Could not clear saved scores.');}
 if(b.id==='refresh'){b.disabled=true;try{data.live=await getJSON('live');lastFetch=new Date().toLocaleTimeString('en-US');render();notice(data.live._cached?'Showing cached results while offline.':'Results refreshed.');}catch{notice('Refresh failed. Showing the previous results.');b.disabled=false;}}
});
main.addEventListener('submit',ev=>{if(ev.target.id!=='team-form')return;ev.preventDefault();const next=new FormData(ev.target).get('team').trim().toUpperCase();if(saveLocal('acamis:team',next)){team=next;render();notice('Team saved.');}else notice('Browser storage is unavailable.');});
function network(){document.querySelector('#network').textContent=navigator.onLine?'● Online':'○ Offline · Showing cached content';}window.addEventListener('online',network);window.addEventListener('offline',network);network();
let installPrompt;window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();installPrompt=ev;document.querySelector('#install').hidden=false;});document.querySelector('#install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;document.querySelector('#install').hidden=true;}};
try{
 const [event,schedule,live,scorer]=await Promise.all(['event','schedule','live','scorer'].map(getJSON));
 data={event,schedule,live,scorer};
 day=schedule.days[0];
 render();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notice('Offline access is unavailable.'));
}catch(err){
 main.innerHTML=`<h1>Unable to load event data</h1>
  <p>Open the site through its local server and check the JSON files in public/data.</p>
  <p class="warning" role="alert">${e(err.message)}</p>
  <button id="retry-load">Retry</button>`;
 document.querySelector('#retry-load').addEventListener('click',()=>location.reload());
 console.error(err);
}
