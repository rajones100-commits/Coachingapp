const CFG = window.COACHING_CONFIG || {};
const fmtMoney = n => new Intl.NumberFormat(CFG.locale || 'en-GB',{style:'currency',currency:CFG.currency||'GBP',maximumFractionDigits:0}).format(Number(n||0));
const toISO = d => new Date(d).toISOString().slice(0,10);
const now = new Date();

const sample = {
  bookings: [
    {date:toISO(now),start:'16:00',end:'17:00',player:'Jack Evans',type:'1:1 Batting',fee:50,paid:true,focus:'Playing straight'},
    {date:toISO(now),start:'17:00',end:'18:00',player:'Sophie Williams',type:'1:1 Bowling',fee:50,paid:false,focus:'Run-up rhythm'},
    {date:toISO(now),start:'18:00',end:'19:00',player:'Tom Harris & Harry Cole',type:'2 Players',fee:60,paid:true,focus:'Power hitting'},
  ],
  players: [
    {id:'p1',name:'Jack Evans',ageGroup:'U15',batting:'Right-handed',bowling:'Right-arm medium',contact:'Parent: Sarah Evans',notes:[{date:'2026-08-12',text:'Worked on front-foot alignment and balance. Continue getting head over the ball.'},{date:'2026-08-02',text:'Back-foot work improved. Next focus: playing later and under the eyes.'}]},
    {id:'p2',name:'Sophie Williams',ageGroup:'U13',batting:'Right-handed',bowling:'Right-arm seam',contact:'Parent: Mark Williams',notes:[{date:'2026-08-10',text:'Run-up consistency and stronger front-arm position. Good improvement through the session.'}]},
    {id:'p3',name:'Tom Harris',ageGroup:'U17',batting:'Left-handed',bowling:'Off-spin',contact:'',notes:[{date:'2026-08-05',text:'Power hitting session. Focused on stable base and accessing straight boundaries.'}]}
  ]
};

function plusDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x}
function mondayOf(d){const x=new Date(d);const day=(x.getDay()+6)%7;x.setDate(x.getDate()-day);x.setHours(0,0,0,0);return x}
function inRange(date,start,end){const d=new Date(date+'T12:00:00');return d>=start&&d<=end}
function monthKey(d){return String(new Date(d+'T12:00:00').getMonth()+1).padStart(2,'0')}

function cleanMoney(v){
  if(typeof v==='number') return v;
  return Number(String(v??'').replace(/[^0-9.-]/g,''))||0;
}
function normaliseDate(v){
  const s=String(v??'').trim();
  if(!s) return '';
  if(/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m=s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if(m) return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  const d=new Date(s);
  return Number.isNaN(d.getTime())?'':d.toISOString().slice(0,10);
}
function normaliseTime(v){
  const s=String(v??'').trim();
  const m=s.match(/(\d{1,2}):(\d{2})/);
  return m?`${m[1].padStart(2,'0')}:${m[2]}`:s;
}
function yes(v){return ['yes','y','true','paid','1'].includes(String(v??'').trim().toLowerCase()) || v===true}
function normaliseData(raw){
  const rawBookings=raw.bookings||[];
  const rawPlayers=raw.players||[];
  const rawNotes=raw.sessionNotes||raw.notes||[];

  const bookings=rawBookings.map((r,i)=>({
    id:r['Booking ID']||r.id||`b${i+1}`,
    date:normaliseDate(r.Date??r.date),
    start:normaliseTime(r['Start Time']??r.start),
    end:normaliseTime(r['End Time']??r.end),
    player:String(r.Player??r.player??''),
    type:String(r['Session Type']??r.type??'Coaching'),
    fee:cleanMoney(r.Fee??r.fee),
    paid:yes(r['Paid?']??r.Paid??r.paid),
    paymentMethod:String(r['Payment Method']??r.paymentMethod??''),
    focus:String(r['Session Focus']??r.Focus??r.focus??''),
    notes:String(r.Notes??r.notes??'')
  })).filter(b=>b.date||b.player);

  const notes=rawNotes.map((r,i)=>({
    id:r['Note ID']||r.id||`n${i+1}`,
    date:normaliseDate(r.Date??r.date),
    player:String(r.Player??r.player??''),
    focus:String(r['Session Focus']??r.focus??''),
    observations:String(r.Observations??r.observations??''),
    wentWell:String(r['What Went Well']??r.wentWell??''),
    improve:String(r['Areas to Improve']??r.improve??''),
    next:String(r['Next Session Plan']??r.next??'')
  }));

  const players=rawPlayers.map((r,i)=>{
    const name=String(r['Player Name']??r.Name??r.name??'');
    const playerNotes=notes.filter(n=>n.player===name).map(n=>({
      date:n.date,
      text:[n.focus&&`Focus: ${n.focus}`,n.observations,n.wentWell&&`Went well: ${n.wentWell}`,n.improve&&`Improve: ${n.improve}`,n.next&&`Next: ${n.next}`].filter(Boolean).join(' · ')
    })).sort((a,b)=>b.date.localeCompare(a.date));
    return {
      id:String(r['Player ID']??r.id??`p${i+1}`),
      name,
      ageGroup:String(r['Age Group']??r.ageGroup??''),
      batting:String(r.Batting??r.batting??''),
      bowling:String(r.Bowling??r.bowling??''),
      contact:[r['Parent / Guardian'],r.Phone].filter(Boolean).join(' · '),
      email:String(r.Email??r.email??''),
      generalNotes:String(r['General Coaching Notes']??r.generalNotes??''),
      notes:playerNotes
    };
  }).filter(p=>p.name);
  return {bookings,players,sessionNotes:notes};
}

async function loadData(){
  if(CFG.apiUrl && !CFG.demoMode){
    const res=await fetch(CFG.apiUrl,{cache:'no-store'});
    if(!res.ok) throw new Error('Could not load coaching data');
    return normaliseData(await res.json());
  }
  const more=[]; for(let i=-18;i<=18;i+=4){const d=plusDays(now,i);more.push({date:toISO(d),start:'16:00',end:'17:00',player:i%8===0?'Jack Evans':'Sophie Williams',type:'1:1 Coaching',fee:50,paid:i%12!==0,focus:'Coaching session'})}
  return {...sample,bookings:[...sample.bookings,...more]};
}

let DATA={bookings:[],players:[]};
function render(){
  const today=toISO(now), monday=mondayOf(now), sunday=plusDays(monday,6);
  document.getElementById('todayLabel').textContent=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
  document.getElementById('dayHeading').textContent=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
  const day=DATA.bookings.filter(b=>b.date===today).sort((a,b)=>a.start.localeCompare(b.start));
  const sum=a=>a.reduce((t,b)=>t+Number(b.fee||0),0);
  document.getElementById('todaySessions').textContent=day.length;
  document.getElementById('todayBooked').textContent=fmtMoney(sum(day));
  document.getElementById('todayPaid').textContent=fmtMoney(sum(day.filter(b=>b.paid)));
  document.getElementById('todayOutstanding').textContent=fmtMoney(sum(day.filter(b=>!b.paid)));
  document.getElementById('dayBookings').innerHTML=day.length?day.map(bookingHTML).join(''):'<div class="empty">No coaching appointments today.</div>';

  const week=DATA.bookings.filter(b=>inRange(b.date,monday,sunday)).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  document.getElementById('weekSummary').innerHTML=`<div class="summary-chip"><span>Sessions</span><strong>${week.length}</strong></div><div class="summary-chip"><span>Booked</span><strong>${fmtMoney(sum(week))}</strong></div><div class="summary-chip"><span>Outstanding</span><strong>${fmtMoney(sum(week.filter(b=>!b.paid)))}</strong></div>`;
  document.getElementById('weekBookings').innerHTML=[0,1,2,3,4,5,6].map(i=>{const d=plusDays(monday,i),iso=toISO(d),items=week.filter(b=>b.date===iso);return `<div class="day-block"><h3>${d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'})}</h3>${items.length?items.map(bookingHTML).join(''):'<div class="empty">No sessions</div>'}</div>`}).join('');

  renderPlayers(DATA.players);
  const year=now.getFullYear(), month=now.getMonth();
  const weekData=week, monthData=DATA.bookings.filter(b=>{const d=new Date(b.date+'T12:00:00');return d.getFullYear()===year&&d.getMonth()===month}), yearData=DATA.bookings.filter(b=>new Date(b.date+'T12:00:00').getFullYear()===year);
  setMoney('weekIncome','weekPaid',weekData);setMoney('monthIncome','monthPaid',monthData);setMoney('yearIncome','yearPaid',yearData);
  document.getElementById('allOutstanding').textContent=fmtMoney(sum(DATA.bookings.filter(b=>!b.paid)));
  renderBars(yearData);
}
function bookingHTML(b){return `<article class="booking"><div class="time">${b.start}</div><div><h3>${b.player}</h3><div class="meta">${b.type||'Coaching'}${b.focus?' · '+b.focus:''}</div></div><div class="fee"><strong>${fmtMoney(b.fee)}</strong><span class="badge ${b.paid?'paid':'unpaid'}">${b.paid?'PAID':'NOT PAID'}</span></div></article>`}
function setMoney(main,sub,arr){const total=arr.reduce((t,b)=>t+Number(b.fee||0),0),paid=arr.filter(b=>b.paid).reduce((t,b)=>t+Number(b.fee||0),0);document.getElementById(main).textContent=fmtMoney(total);document.getElementById(sub).textContent=`${fmtMoney(paid)} paid`}
function renderPlayers(players){const term=(document.getElementById('playerSearch').value||'').toLowerCase();const list=players.filter(p=>p.name.toLowerCase().includes(term));document.getElementById('playersList').innerHTML=list.map(p=>`<article class="player-card" data-id="${p.id}"><h3>${p.name}</h3><p>${p.ageGroup||''}</p><p>${p.batting||''}${p.bowling?' · '+p.bowling:''}</p><p>${(p.notes||[]).length} coaching note${(p.notes||[]).length===1?'':'s'}</p></article>`).join('')||'<div class="empty">No players found.</div>';document.querySelectorAll('.player-card').forEach(el=>el.onclick=()=>openPlayer(el.dataset.id))}
function openPlayer(id){const p=DATA.players.find(x=>x.id===id);if(!p)return;const sessions=DATA.bookings.filter(b=>b.player.includes(p.name));document.getElementById('playerModalContent').innerHTML=`<p class="eyebrow">PLAYER PROFILE</p><h2>${p.name}</h2><p>${p.ageGroup||''} · ${p.batting||''} · ${p.bowling||''}</p><p>${p.contact||''}</p><p><strong>${sessions.length}</strong> sessions in database</p><h3>Coaching notes</h3>${(p.notes||[]).map(n=>`<div class="note"><small>${new Date(n.date+'T12:00:00').toLocaleDateString('en-GB')}</small><div>${n.text}</div></div>`).join('')||'<div class="empty">No notes yet.</div>'}`;document.getElementById('playerModal').classList.add('open')}
function renderBars(yearData){const totals=Array(12).fill(0);yearData.forEach(b=>totals[Number(monthKey(b.date))-1]+=Number(b.fee||0));const max=Math.max(...totals,1),labels=['J','F','M','A','M','J','J','A','S','O','N','D'];document.getElementById('incomeBars').innerHTML=totals.map((v,i)=>`<div class="bar-wrap"><div class="bar" style="height:${Math.max(3,v/max*175)}px"><span class="bar-value">${v?fmtMoney(v):''}</span></div>${labels[i]}</div>`).join('')}

document.querySelectorAll('.tab').forEach(btn=>btn.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));btn.classList.add('active');document.getElementById(btn.dataset.view+'View').classList.add('active')});
document.getElementById('playerSearch').addEventListener('input',()=>renderPlayers(DATA.players));
document.getElementById('closeModal').onclick=()=>document.getElementById('playerModal').classList.remove('open');
document.getElementById('playerModal').onclick=e=>{if(e.target.id==='playerModal')e.currentTarget.classList.remove('open')};
document.getElementById('refreshBtn').onclick=async()=>{DATA=await loadData();render()};

loadData().then(d=>{DATA=d;render()}).catch(err=>{console.error(err);alert('The coaching data could not be loaded. Check config.js and your Google Apps Script deployment.')});
