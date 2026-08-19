/**
 * W2W Coaching API
 * Bind this script to the Google Sheet that contains Bookings, Players and Session Notes.
 * Deploy as a Web App and paste the /exec URL into config.js.
 */

const BOOKING_SHEET = 'Bookings';
const PLAYER_SHEET = 'Players';
const NOTES_SHEET = 'Session Notes';
const CALENDAR_ID = 'primary'; // Or paste a dedicated Coaching calendar ID.

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'dashboard';
  let payload;
  if (action === 'dashboard') payload = getDashboardData_();
  else if (action === 'syncCalendar') payload = syncCalendarToBookings_();
  else payload = { error: 'Unknown action' };

  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function getDashboardData_() {
  return {
    bookings: readBookings_(),
    players: readPlayers_()
  };
}

function readBookings_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(BOOKING_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getRange(2, 1, sh.getLastRow()-1, Math.max(9, sh.getLastColumn())).getValues();
  return values.filter(r => r[0]).map(r => ({
    date: formatDate_(r[0]),
    start: formatTime_(r[1]),
    end: formatTime_(r[2]),
    player: String(r[3] || ''),
    type: String(r[4] || ''),
    fee: Number(r[5] || 0),
    paid: String(r[6]).toLowerCase() === 'yes' || r[6] === true,
    paymentMethod: String(r[7] || ''),
    focus: String(r[8] || '')
  }));
}

function readPlayers_() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(PLAYER_SHEET);
  const notesSh = ss.getSheetByName(NOTES_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getRange(2,1,sh.getLastRow()-1,Math.max(8,sh.getLastColumn())).getValues();
  const notes = notesSh && notesSh.getLastRow()>1 ? notesSh.getRange(2,1,notesSh.getLastRow()-1,Math.max(3,notesSh.getLastColumn())).getValues() : [];
  return values.filter(r=>r[1]).map(r=>{
    const id=String(r[0]||Utilities.getUuid()), name=String(r[1]);
    return {
      id, name,
      ageGroup:String(r[2]||''),
      batting:String(r[3]||''),
      bowling:String(r[4]||''),
      contact:String(r[5]||''),
      email:String(r[6]||''),
      generalNotes:String(r[7]||''),
      notes:notes.filter(n=>String(n[1])===name).map(n=>({date:formatDate_(n[0]),text:String(n[2]||'')})).sort((a,b)=>b.date.localeCompare(a.date))
    };
  });
}

/**
 * Optional helper: imports calendar events whose title starts with "COACHING -".
 * Expected title: COACHING - Player Name
 * Optional description lines: Type: 1:1 Batting | Fee: 50 | Paid: Yes | Focus: Front foot
 */
function syncCalendarToBookings_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(BOOKING_SHEET);
  if (!sh) throw new Error('Bookings sheet not found');
  const cal = CalendarApp.getCalendarById(CALENDAR_ID);
  if (!cal) throw new Error('Calendar not found');
  const start = new Date(); start.setDate(start.getDate()-31); start.setHours(0,0,0,0);
  const end = new Date(); end.setDate(end.getDate()+120); end.setHours(23,59,59,999);
  const events = cal.getEvents(start,end).filter(ev=>ev.getTitle().toUpperCase().startsWith('COACHING -'));
  const existing = readBookings_().map(b=>`${b.date}|${b.start}|${b.player}`);
  let added=0;
  events.forEach(ev=>{
    const player=ev.getTitle().replace(/^COACHING\s*-\s*/i,'').trim();
    const desc=parseDescription_(ev.getDescription());
    const key=`${formatDate_(ev.getStartTime())}|${formatTime_(ev.getStartTime())}|${player}`;
    if(existing.includes(key)) return;
    sh.appendRow([ev.getStartTime(),ev.getStartTime(),ev.getEndTime(),player,desc.Type||'Coaching',Number(desc.Fee||0),desc.Paid||'No',desc.Payment||'',desc.Focus||'']);
    added++;
  });
  return {ok:true,eventsFound:events.length,bookingsAdded:added};
}

function parseDescription_(text){
  const out={}; String(text||'').split(/\r?\n|\|/).forEach(line=>{const p=line.split(':');if(p.length>1)out[p.shift().trim()]=p.join(':').trim()}); return out;
}
function formatDate_(v){ return Utilities.formatDate(new Date(v), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function formatTime_(v){ return Utilities.formatDate(new Date(v), Session.getScriptTimeZone(), 'HH:mm'); }
