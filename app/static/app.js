const $=s=>document.querySelector(s);
let allFixtures=[], currentFilter="all", currentMarket="1X2", leagues=[], books=[];
const selectedMarkets=["1X2","Over/Under","BTTS","Correct Score","Double Chance","Half Time / Full Time"];
const unwrap=x=>Array.isArray(x)?x:(x?.data||x?.results||x?.fixtures||x?.sports||x?.sportsbooks||x?.markets||[]);
const pick=(o,...keys)=>{for(const k of keys){if(o?.[k]!==undefined&&o[k]!==null&&o[k]!=="")return o[k]}return ""};
function dateText(v){if(!v)return "Time TBC";const d=new Date(v);return isNaN(d)?"Time TBC":d.toLocaleString(undefined,{weekday:"short",hour:"2-digit",minute:"2-digit",day:"numeric",month:"short"})}
function fixtureName(f,home=true){
 const side=home?
  ["home_team_display","home_team","home","homeTeam","team_home","home_competitors"]:
  ["away_team_display","away_team","away","awayTeam","team_away","away_competitors"];
 let x=pick(f,...side);
 if(Array.isArray(x)) x=x[0];
 if(typeof x==="object"&&x!==null){
  return pick(x,"name","team_name","display_name","full_name","abbreviation")||"Team TBC";
 }
 return x||"Team TBC";
}
function fixtureId(f){return String(pick(f,"id","fixture_id","fixtureId","event_id"))}
function leagueName(f){let x=pick(f,"league","competition","league_name");return typeof x==="object"?pick(x,"name","title")||"Football":x||"Football"}
function isLive(f){let s=String(pick(f,"status","fixture_status","state")).toLowerCase();return ["live","inplay","in_play","in progress","started"].some(x=>s.includes(x))}
function oddsList(f){let a=pick(f,"_odds","odds","markets","prices");return Array.isArray(a)?a:[]}
function marketLabel(m){return String(pick(m,"market","market_name","marketName","name","key","id")).toLowerCase()}
function oddsValue(o){
 const direct=pick(o,"price","decimal_odds","decimalOdds","american_odds","odds","value");
 if(direct!=="" )return direct;
 for(const key of ["price","odds","value"]){
  const nested=o?.[key];
  if(typeof nested==="object"&&nested!==null){
   return pick(nested,"decimal","decimal_odds","american","american_odds","value","price")||"";
  }
 }
 return "";
}
function scoreLabel(v){
 const text=String(v??"").trim();
 const match=text.match(/^(\d{1,2})\s*[-:xX]\s*(\d{1,2})$/);
 if(match)return `${match[1]}-${match[2]}`;
 const trailing=text.match(/(\d{1,2})\s*[-:xX]\s*(\d{1,2})$/);
 return trailing?`${trailing[1]}-${trailing[2]}`:text;
}
function extractOdds(f){
 const all=oddsList(f); let want=currentMarket.toLowerCase();
 const aliases={
  "1x2":["1x2","moneyline","match winner"],
  "over / under":["over/under","over_under","total goals","totals"],
  "btts":["btts","both teams","both_team","both to score","gg/ng"],
  "correct score":["correct score","correct_score"],
  "double chance":["double chance","double_chance"],
  "half time / full time":["half time / full time","half_time","ht/ft","ht_ft"]
 };
 let needles=aliases[want]||[want];
 let matches=all.filter(m=>{
  const label=marketLabel(m).replace(/[_-]+/g," ").replace(/\s+/g," ").trim();
  return needles.some(x=>label===x||label.includes(x.replace(/[_-]+/g," ").replace(/\s+/g," ").trim()));
 });
 let entries=[];
 matches.forEach(m=>{
  const outcomes=pick(m,"outcomes","selections","prices","odds");
  if(Array.isArray(outcomes)){
   outcomes.forEach(o=>{
    if(typeof o==="object"&&o!==null){
     const rawName=pick(o,"selection_line","name","label","selection","outcome","display_name","id");
     entries.push({name:want==="correct score"?scoreLabel(rawName):rawName,price:oddsValue(o),book:pick(o,"sportsbook","sportsbook_name","bookmaker")});
    }else if(o!==null&&o!==undefined&&o!=="" ){
     entries.push({name:want==="correct score"?scoreLabel(o):String(o),price:""});
    }
   });
  }else if(!["market","market_name","name","key","id"].every(k=>pick(m,k)==="" ) && (pick(m,"price","odds","decimal_odds","decimalOdds","value")!=="")){
   const rawName=pick(m,"selection_line","name","label","selection","outcome","display_name","id");
   entries.push({name:want==="correct score"?scoreLabel(rawName):rawName,price:oddsValue(m),book:pick(m,"sportsbook","sportsbook_name","bookmaker")});
  }
 });
 return entries;
}
function marketCells(f){
 const entries=extractOdds(f);
 const labels=currentMarket==="1X2"?["Home","Draw","Away"]:currentMarket==="Over/Under"?["Over","Under"]:currentMarket==="BTTS"?["Yes","No"]:currentMarket==="Double Chance"?["1X","12","X2"]:currentMarket==="Half Time / Full Time"?["Home / Home","Draw / Draw","Away / Away"]:["Selection"];
 const limit=currentMarket==="Correct Score"?30:6;
 const cells=entries.length?entries.slice(0,limit).map(e=>({label:e.name||"Selection",price:e.price})):labels.map(label=>({label,price:null}));
 let numeric=cells.map(x=>Number(x.price)).filter(x=>x>0);let best=numeric.length?Math.max(...numeric):0;
 return cells.map(c=>`<div class="odds-cell ${Number(c.price)===best&&best>0?"best":""}"><label>${esc(c.label)}</label><strong>${c.price!==null&&c.price!==undefined&&c.price!==""?esc(c.price):"—"}</strong></div>`).join("");
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(){
 const q=$("#searchInput").value.toLowerCase(), league=$("#leagueFilter").value;
 const list=allFixtures.filter(f=>(currentFilter==="all"||(currentFilter==="live"?isLive(f):!isLive(f)))&&(!league||leagueName(f)===league)&&(!q||(fixtureName(f).toLowerCase()+" "+fixtureName(f,false).toLowerCase()+" "+leagueName(f).toLowerCase()).includes(q)));
 $("#resultSummary").textContent=`${list.length} fixtures shown · ${currentMarket} market`;
 if(!list.length){$("#matches").innerHTML=`<div class="empty">No fixtures to display for these filters.<br><small>Try another competition or refresh the feed.</small></div>`;return}
 $("#matches").innerHTML=list.map(f=>`<article class="match-card"><div><div class="match-meta"><span class="league-tag">${esc(leagueName(f))}</span><span>•</span><span class="status">${isLive(f)?"● LIVE":"UPCOMING"}</span></div><div class="teams"><div class="team-line"><span class="team-dot">${esc(fixtureName(f).slice(0,1))}</span>${esc(fixtureName(f))}</div><div class="team-line"><span class="team-dot">${esc(fixtureName(f,false).slice(0,1))}</span>${esc(fixtureName(f,false))}</div></div><div class="match-time">${esc(dateText(pick(f,"start_date","start_time","scheduled_at","date","commence_time")))}</div></div><div class="odds-area">${marketCells(f)}</div></article>`).join("");
}
async function load(){
 $("#matches").innerHTML='<div class="loading"><div class="spinner"></div>Fetching soccer fixtures…</div>';
 $("#errorBanner").classList.add("hidden");
 try{
  const [fixtureRes,bookRes,leagueRes]=await Promise.all([fetch("/api/fixtures/active?sport=soccer"),fetch("/api/sportsbooks"),fetch("/api/leagues?sport=soccer")]);
  const [fixtureData,bookData,leagueData]=await Promise.all([fixtureRes.json(),bookRes.json(),leagueRes.json()]);
  if(!fixtureRes.ok)throw new Error(fixtureData.detail||"Could not load fixtures");
  allFixtures=unwrap(fixtureData);books=unwrap(bookData);leagues=unwrap(leagueData);
  const activeBook=books.find(b=>b.is_active)&&books.find(b=>b.is_active).id;
  if(activeBook){
   await Promise.all(allFixtures.slice(0,8).map(async f=>{
    try{
     const oddsRes=await fetch(`/api/fixtures/odds?fixture_id=${encodeURIComponent(fixtureId(f))}&sportsbook=${encodeURIComponent(activeBook)}`);
     if(!oddsRes.ok)return;
     const oddsData=await oddsRes.json();
     const oddsFixture=(unwrap(oddsData)||[])[0]||oddsData?.data?.[0]||oddsData;
     f._odds=Array.isArray(pick(oddsFixture,"odds","markets","prices"))?pick(oddsFixture,"odds","markets","prices"):[];
    }catch{}
   }));
  }
  $("#fixtureCount").textContent=allFixtures.length;$("#bookmakerCount").textContent=books.length||"—";
  $("#connectionText").textContent="OpticOdds connected";$("#connectionText").parentElement.classList.remove("off");
  const names=[...new Set(allFixtures.map(leagueName))].sort();$("#leagueFilter").innerHTML='<option value="">All competitions</option>'+names.map(n=>`<option>${esc(n)}</option>`).join("");
  $("#updatedAt").textContent="UPDATED "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
  render();
 }catch(e){
  $("#connectionText").textContent="API connection issue";$("#connectionText").parentElement.classList.add("off");
  $("#errorBanner").textContent=e.message;$("#errorBanner").classList.remove("hidden");
  $("#matches").innerHTML='<div class="empty">Fixtures could not be loaded.<br><small>Check your API key and OpticOdds endpoint configuration.</small></div>';
  $("#resultSummary").textContent="Waiting for API data";
 }
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));b.classList.add("active");currentFilter=b.dataset.filter;render()}));
document.querySelectorAll(".market").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".market").forEach(x=>x.classList.remove("active"));b.classList.add("active");currentMarket=b.dataset.market;render()}));
$("#searchInput").addEventListener("input",render);$("#leagueFilter").addEventListener("change",render);$("#refreshBtn").addEventListener("click",load);
$("#todayDate").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"}).toUpperCase();
load();setInterval(load,60000);
