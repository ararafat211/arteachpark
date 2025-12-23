// Replace this with your deployed Google Apps Script web app URL
console.log('class-1.js loaded');
const GAS_URL = 'https://script.google.com/macros/s/AKfycbyyYs0dhfW-8Pj5UbQxN8bziNw4AILZGorJhOjLuaknFZeAXRdA685AuHbGA_--iz_S/exec';

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const status = document.getElementById('status');
const result = document.getElementById('result');
const headline = document.getElementById('headline');
const subheadline = document.getElementById('subheadline');
const infoGrid = document.getElementById('infoGrid');
const studentPhoto = document.getElementById('studentPhoto');
const marksTbody = document.querySelector('#marksTable tbody');
const summaryThead = document.querySelector('#summaryTable thead tr');
const summaryTbodyRow = document.querySelector('#summaryTable tbody tr');

const printBtn = document.getElementById('printBtn');
const printAllBtn = document.getElementById('printAllBtn');

const adminLoginBtn = document.getElementById('adminLogin');

let lastFound = null;

// Try loading profile image from a list of candidate directories and name variants.
function fallbackAvatarDataUrl(name){
  const initials = (name||'').toString().trim().split(/\s+/).map(s=>s.charAt(0).toUpperCase()).slice(0,2).join('') || 'A';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='360'><rect width='100%' height='100%' fill='#eef2ff'/><circle cx='160' cy='120' r='80' fill='#dbeafe'/><text x='160' y='200' font-size='72' font-family='Arial,Helvetica,sans-serif' fill='#475569' text-anchor='middle'>${initials}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}

function tryLoadProfileImage(rawName, imgEl){
  if(!rawName) { imgEl.src = fallbackAvatarDataUrl(rawName); return; }
  const dirs = [
    '../Profile image/',
    '../profile images/',
    '../../Profile image/',
    '../../profile images/',
    './Profile image/',
    './profile images/'
  ];
  const variants = [rawName, rawName.toLowerCase(), rawName.toUpperCase(), rawName.charAt(0).toUpperCase()+rawName.slice(1)];

  let tried = 0;
  function tryNext(){
    if(tried >= dirs.length*variants.length){ imgEl.src = fallbackAvatarDataUrl(rawName); return; }
    const dirIndex = Math.floor(tried / variants.length);
    const varIndex = tried % variants.length;
    tried++;
    const path = dirs[dirIndex] + variants[varIndex] + '.png';
    const test = new Image();
    test.onload = function(){
      // small check: image loaded and has size
      if(test.naturalWidth && test.naturalHeight){ imgEl.src = path; }
      else tryNext();
    };
    test.onerror = function(){ tryNext(); };
    test.src = path;
  }
  tryNext();
}

// Default subject names to display when the sheet uses generic columns like
// "Subject 1"/"Marks 1" or when no subject keys are present in the record.
const DEFAULT_SUBJECT_NAMES = [
  'Bangla','English','Math','Religion','Science',
  'Social Science','ICT','Higher Math','Physics','Chemistry',
  'Biology','History','Geography','Work & Study','Drawing'
];

function showMessage(text){ status.textContent = text }

async function fetchStudent(q){
  if(!GAS_URL || GAS_URL.includes('PASTE_YOUR')){ showMessage('দয়া করে Google Apps Script URL টি `student_profile_view2.html` এ সেট করুন।'); return null }
  showMessage('লোড হচ্ছে...');
  try{
    const url = new URL(GAS_URL);
    url.searchParams.set('q', q);
    const res = await fetch(url.toString());
    if(!res.ok) throw new Error(res.status+' '+res.statusText);
    const data = await res.json();
    return data;
  }catch(err){ showMessage('লোড করার সময় সমস্যা: '+err.message); console.error(err); return null }
}

function renderStudent(obj){
  if(!obj) return;
  result.style.display='block';

  // info grid: name, roll, class, section, father, id, phone, etc.
  infoGrid.innerHTML='';
  const infos = [
    ['Name', obj['Name']||obj['name']||''],
    ['Roll', obj['Roll']||obj['roll']||''],
    ['Class', obj['Class']||obj['class']||''],
    ['Section', obj['Section']||obj['section']||''],
    ['Father', obj['Father']||obj['father']||''],
    ['ID', obj['ID']||obj['id']||''],
    ['Phone', obj['Phone']||obj['phone']||''],
  ];
  infos.forEach(i=>{ const div=document.createElement('div'); div.className='info-item'; div.innerHTML='<b>'+i[0]+'</b><div>'+i[1]+'</div>'; infoGrid.appendChild(div)});

  // photo path based on name
  const rawName = (obj['Name']||obj['name']||'').toString().trim().replace(/\s+/g,'');
  tryLoadProfileImage(rawName, studentPhoto);

  // marks table
  marksTbody.innerHTML='';
  const subjectKeys = Object.keys(obj).filter(k=>/subject|sub|s\d+/i.test(k)).slice(0,15);
  if(subjectKeys.length===0){
    for(let i=1;i<=15;i++){
      const nameKey = 'Subject '+i;
      const scoreKey = 'Marks '+i;
      const fallbackName = DEFAULT_SUBJECT_NAMES[i-1] || ('Subject '+i);
      if(obj[nameKey] || obj[scoreKey]){
        const tr=document.createElement('tr');
        tr.innerHTML = '<td>'+ (obj[nameKey] || fallbackName) + '</td><td>' + (obj[scoreKey]||'') + '</td>';
        marksTbody.appendChild(tr);
      } else {
        const tr=document.createElement('tr');
        tr.innerHTML = '<td>'+ fallbackName +'</td><td></td>';
        marksTbody.appendChild(tr);
      }
    }
  } else {
    subjectKeys.forEach(k=>{
      const tr=document.createElement('tr');
      tr.innerHTML = '<td>'+k+'</td><td>'+ (obj[k]||'') +'</td>';
      marksTbody.appendChild(tr);
    });
    for(let i=subjectKeys.length;i<15;i++){ const tr=document.createElement('tr'); tr.innerHTML='<td>'+(DEFAULT_SUBJECT_NAMES[i]||('Subject '+(i+1)))+'</td><td></td>'; marksTbody.appendChild(tr) }
  }

  // summary table
  summaryThead.innerHTML=''; summaryTbodyRow.innerHTML='';
  const summaryKeys = Object.keys(obj).filter(k=>/total|gpa|grade|obtained|marks|point/i.test(k)).slice(0,10);
  if(summaryKeys.length===0){
    for(let i=0;i<10;i++){ const th=document.createElement('th'); th.textContent = ['Total','GPA','Grade','Remark','Year','Session','Group','Shift','Board','Status'][i] || ('Field '+(i+1)); summaryThead.appendChild(th); const td=document.createElement('td'); td.textContent=''; summaryTbodyRow.appendChild(td) }
  } else {
    summaryKeys.forEach(k=>{ const th=document.createElement('th'); th.textContent=k; summaryThead.appendChild(th); const td=document.createElement('td'); td.textContent = obj[k]||''; summaryTbodyRow.appendChild(td) });
    for(let i=summaryKeys.length;i<10;i++){ const th=document.createElement('th'); th.textContent=''; summaryThead.appendChild(th); const td=document.createElement('td'); td.textContent=''; summaryTbodyRow.appendChild(td) }
  }

  showMessage('সফলভাবে তথ্য লোড হয়েছে।');
  lastFound = obj;
}

searchBtn.addEventListener('click', async ()=>{
  const q = searchInput.value.trim();
  if(!q){ showMessage('অনুগ্রহ করে আইডি অথবা ফোন নম্বর লিখুন।'); return }
  showMessage('সার্চ হচ্ছে...');
  const data = await fetchStudent(q);
  if(!data) return;
  if(Array.isArray(data) && data.length>0){ renderStudent(data[0]) }
  else{ showMessage('তথ্য পাওয়া যায়নি। অন্য আইডি/ফোন দিয়ে চেষ্টা করুন। result: 0') ; result.style.display='none' }
});

// Enter key
searchInput.addEventListener('keydown', (e)=>{ if(e.key==='Enter') searchBtn.click() });

printBtn.addEventListener('click', ()=>{
  if(!lastFound){ showMessage('প্রিন্ট করার জন্য আগে সার্চ করে একটি ছাত্র নির্বাচন করুন।'); return }
  window.print();
});

// helper to escape HTML in generated print view
function escapeHtml(s){ if(s===null||s===undefined) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }

printAllBtn.addEventListener('click', async ()=>{
  if(!GAS_URL || GAS_URL.includes('PASTE_YOUR')){ showMessage('দয়া করে Google Apps Script URL টি সেট করুন।'); return }
  showMessage('প্রিন্টারের জন্য সকল রেকর্ড লোড করা হচ্ছে...');
  try{
    const url = new URL(GAS_URL);
    url.searchParams.set('q','ALL');
    const res = await fetch(url.toString());
    if(!res.ok) throw new Error(res.status+' '+res.statusText);
    const data = await res.json();
    if(!Array.isArray(data) || data.length===0){ showMessage('কোনো রেকর্ড নেই।'); return }

    // render all into a print-only popup window with full student sheet per record
    const w = window.open('','_blank');
    const doc = w.document;
    const parts = [];
  parts.push('<!doctype html>');
  parts.push('<html><head><meta charset="utf-8"><title>All Student Sheets</title>');
  parts.push('<style>body{font-family:Arial,Helvetica,sans-serif;padding:12px;color:#111} .sheet{page-break-after:always;border:1px solid #ddd;padding:12px;margin-bottom:12px} .sheet-header{display:grid;grid-template-columns:72px 1fr 120px;grid-template-rows:auto auto;gap:6px;align-items:start} .logo img{width:64px;height:auto;display:block} .headline{margin:0;font-size:20px;font-weight:700;text-align:center;line-height:1.05} .subheadline{margin:2px 0 0 0;font-size:13px;text-align:center;color:#333;line-height:1.1} .info-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:10px} .info-item b{display:block;font-size:12px;color:#333} .photo{width:96px;height:96px;object-fit:cover;border:1px solid #ccc} .photo-wrap{display:flex;justify-content:flex-end;padding-right:4px} table{width:100%;border-collapse:collapse;margin-top:8px} table th,table td{border:1px solid #ddd;padding:6px;text-align:left;font-size:13px} .summary th,.summary td{border:1px solid #ddd;padding:6px;font-size:13px} .signatures{display:flex;justify-content:space-between;margin-top:22px;gap:12px} .sig{width:32%;text-align:center} .sig-line{border-top:1px solid #000;margin-top:36px;height:0}</style>');
    parts.push('</head><body>');

  // reuse page headline/subheadline (if present) and school logo path
  const pageHeadline = escapeHtml(headline && headline.textContent ? headline.textContent.trim() : 'Teach Park');
  const pageSub = escapeHtml(subheadline && subheadline.textContent ? subheadline.textContent.trim() : 'Student Information Sheet');
  const logoPathGlobal = encodeURI('../../../teach park.png');

    data.forEach(obj=>{
      const name = escapeHtml(obj['Name']||obj['name']||'');
      const cls = escapeHtml(obj['Class']||obj['class']||'');
      const roll = escapeHtml(obj['Roll']||obj['roll']||'');
      const id = escapeHtml(obj['ID']||obj['id']||'');
      const father = escapeHtml(obj['Father']||obj['father']||'');
      const phone = escapeHtml(obj['Phone']||obj['phone']||'');
      const rawName = (obj['Name']||obj['name']||'').toString().trim().toLowerCase().replace(/\s+/g,'');
      const photoPath = encodeURI('../../profile images/'+rawName+'.png');

  parts.push('<div class="sheet">');
  // sheet header: logo (left), headline/subheadline (center rows), student photo (right, below subheadline)
  parts.push('<div class="sheet-header">');
  parts.push('<div class="logo" style="grid-column:1;grid-row:1/3"><img src="'+logoPathGlobal+'" alt="logo"></div>');
  parts.push('<div class="headline" style="grid-column:2;grid-row:1">'+pageHeadline+'</div>');
  parts.push('<div class="subheadline" style="grid-column:2;grid-row:2">'+pageSub+'</div>');
  parts.push('<div class="photo-wrap" style="grid-column:3;grid-row:2"><img class="photo" src="'+photoPath+'" alt="photo"></div>');
  parts.push('</div>');

      // info grid
      parts.push('<div class="info-grid">');
      const infos = [
        ['Name', obj['Name']||obj['name']||''],
        ['Roll', obj['Roll']||obj['roll']||''],
        ['Class', obj['Class']||obj['class']||''],
        ['Section', obj['Section']||obj['section']||''],
        ['Father', obj['Father']||obj['father']||''],
        ['ID', obj['ID']||obj['id']||''],
        ['Phone', obj['Phone']||obj['phone']||''],
      ];
      infos.forEach(i=>{ parts.push('<div class="info-item"><b>'+escapeHtml(i[0])+'</b><div>'+escapeHtml(i[1])+'</div></div>') });
      parts.push('</div>');

      // marks table (up to 15 subjects)
      parts.push('<table><thead><tr><th>Subject</th><th>Marks</th></tr></thead><tbody>');
      const subjectKeys = Object.keys(obj).filter(k=>/subject|sub|s\d+/i.test(k)).slice(0,15);
      if(subjectKeys.length===0){
        for(let i=1;i<=15;i++){
          const nameKey = 'Subject '+i;
          const scoreKey = 'Marks '+i;
          const fallbackName = DEFAULT_SUBJECT_NAMES[i-1] || ('Subject '+i);
          if(obj[nameKey] || obj[scoreKey]){
            parts.push('<tr><td>'+escapeHtml(obj[nameKey]||fallbackName)+'</td><td>'+escapeHtml(obj[scoreKey]||'')+'</td></tr>');
          } else {
            parts.push('<tr><td>'+escapeHtml(fallbackName)+'</td><td></td></tr>');
          }
        }
      } else {
        subjectKeys.forEach(k=>{ parts.push('<tr><td>'+escapeHtml(k)+'</td><td>'+escapeHtml(obj[k]||'')+'</td></tr>') });
        for(let i=subjectKeys.length;i<15;i++){ parts.push('<tr><td>'+escapeHtml(DEFAULT_SUBJECT_NAMES[i]||('Subject '+(i+1)))+'</td><td></td></tr>') }
      }
  parts.push('</tbody></table>');

  // summary table
      parts.push('<table class="summary"><thead><tr>');
      const summaryKeys = Object.keys(obj).filter(k=>/total|gpa|grade|obtained|marks|point/i.test(k)).slice(0,10);
      if(summaryKeys.length===0){
        const defaultHead = ['Total','GPA','Grade','Remark','Year','Session','Group','Shift','Board','Status'];
        for(let i=0;i<10;i++){ parts.push('<th>'+escapeHtml(defaultHead[i]||('Field '+(i+1)))+'</th>') }
        parts.push('</tr></thead><tbody><tr>');
        for(let i=0;i<10;i++){ parts.push('<td></td>') }
        parts.push('</tr></tbody></table>');
      } else {
        summaryKeys.forEach(k=>{ parts.push('<th>'+escapeHtml(k)+'</th>') });
        parts.push('</tr></thead><tbody><tr>');
        summaryKeys.forEach(k=>{ parts.push('<td>'+escapeHtml(obj[k]||'')+'</td>') });
        for(let i=summaryKeys.length;i<10;i++){ parts.push('<td></td>') }
        parts.push('</tr></tbody></table>');
      }

  // signatures block (three lines)
  parts.push('<div class="signatures">');
  parts.push('<div class="sig"><div class="sig-line"></div><div style="margin-top:6px;font-size:12px">Class Teacher</div></div>');
  parts.push('<div class="sig"><div class="sig-line"></div><div style="margin-top:6px;font-size:12px">Headmaster</div></div>');
  parts.push('<div class="sig"><div class="sig-line"></div><div style="margin-top:6px;font-size:12px">Parent / Guardian</div></div>');
  parts.push('</div>');

  parts.push('</div>');
    });

    parts.push('</body></html>');
    doc.open(); doc.write(parts.join('\n')); doc.close();
    // small delay then print
    setTimeout(()=>{ try{ w.print(); }catch(e){ console.error(e) } }, 800);
  }catch(err){ showMessage('লোডিং ত্রুটি: '+err.message); console.error(err) }
});

// Admin login
adminLoginBtn.addEventListener('click', ()=>{
  const id = document.getElementById('adminId').value.trim();
  const phone = document.getElementById('adminPhone').value.trim();
  // Simple check: replace with your desired admin credentials
  const ADMIN_ID = '2020622';
  const ADMIN_PHONE = '01628411467';
  if(id===ADMIN_ID && phone===ADMIN_PHONE){ showMessage('Admin verified — আপনি সকল সিট একসাথে প্রিন্ট করতে পারবেন।'); printAllBtn.style.display='inline-block' }
  else{ showMessage('Admin認証 ব্যর্থ — ভুল আইডি/ফোন।'); printAllBtn.style.display='none' }
});
