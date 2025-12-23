    const WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbx7GNkn-nQ3Rce4gfuS-VVO9CW9ta3W80flSHv5mXz0B5FeIvAp-67sLG_rsJ8IV-2S/exec';

    const $ = id => document.getElementById(id);
    const queryInput = $('query');
    const searchBtn = $('searchBtn');
    const resultArea = $('resultArea');
    const resultGrid = $('resultGrid');
    const notFound = $('notFound');
    const toast = $('toast');
    const backBtn = $('backBtn');
    const anotherBtn = $('anotherBtn');
    const printBtn = $('printBtn');

    let currentRecord = null;

    function showToast(msg, timeout=3000){
        toast.textContent = msg; 
        toast.style.display='block';
        setTimeout(()=>{toast.style.display='none'}, timeout);
    }

    async function doSearch(){
        const q = queryInput.value.trim();
        if(!q){ showToast('প্রথমে ID বা ফোন লিখুন'); return; }
        searchBtn.disabled = true; searchBtn.textContent='সার্চ হচ্ছে...';
        resultArea.style.display='none'; notFound.style.display='none';
        try{
            const url = WEBAPP_URL + '?action=search&q=' + encodeURIComponent(q);
            const res = await fetch(url, { method: 'GET' });
            if(!res.ok) throw new Error('সার্ভার ত্রুটি');
            const data = await res.json();
            if(data.found){
                currentRecord = data.record;
                renderResult(currentRecord);
                resultArea.style.display='block';
            }else{
                notFound.style.display='block';
                currentRecord = null;
            }
        }catch(err){
            console.error(err); 
            showToast('সার্ভারে সমস্যা: '+err.message,4000);
        }finally{ 
            searchBtn.disabled=false; 
            searchBtn.textContent='সার্চ'; 
        }
    }

    function renderField(label, value){
        const el = document.createElement('div'); 
        el.className='field';
        el.innerHTML = '<label>' + label + '</label><div class="val">' + String(value || '') + '</div>';
        return el;
    }

    function renderResult(rec){
        resultGrid.innerHTML='';
        resultGrid.appendChild(renderField('নাম (B)', rec.name));
        resultGrid.appendChild(renderField('আইডি (C)', rec.id));
        resultGrid.appendChild(renderField('ক্লাস (E)', rec.className));
        resultGrid.appendChild(renderField('টাকার পরিমাণ (H)', rec.amount));
        resultGrid.appendChild(renderField('ফোন (D)', rec.phone));
    }

    async function doPrintAndSubmit(){
        if(!currentRecord){ showToast('কোনো রেকর্ড নির্বাচন করা হয়নি'); return; }
        printBtn.disabled = true; printBtn.textContent='প্রক্রিয়াকরণ...';
        try{
            const payload = {
                name: currentRecord.name || '',
                id: currentRecord.id || '',
                phone: currentRecord.phone || '',
                className: currentRecord.className || '',
                amount: currentRecord.amount || ''
            };

            const res = await fetch(WEBAPP_URL, {
                method:'POST',
                headers:{'Content-Type':'application/json'},
                body:JSON.stringify(payload)
            });

            if(!res.ok) throw new Error('সার্ভার ত্রুটি');
            const result = await res.json();

            if(!result.success){
                showToast(result.message || 'সাবমিট ব্যর্থ হয়েছে',5000);
                console.error(result);
                return;
            }

            showToast('তথ্য তিনটি শীটে পাঠানো হয়েছে',3000);

            const html = buildPrintHTML(currentRecord);
            const w = window.open('', '_blank');
            w.document.open();
            w.document.write(html);
            w.document.close();
            w.focus();
            setTimeout(()=>{ w.print(); }, 600);

        }catch(err){ 
            console.error(err); 
            showToast('ত্রুটি: '+err.message,4000); 
        }finally{ 
            printBtn.disabled=false; 
            printBtn.textContent='প্রিন্ট এবং সাবমিট'; 
        }
    }

    function buildPrintHTML(rec){
        const css = `
            body{font-family:Arial;margin:24px}
            .card{border:1px solid #ddd;padding:16px;border-radius:8px}
            h2{margin:0 0 12px 0}
            table{width:100%;border-collapse:collapse}
            td{padding:8px;border:1px solid #eee}
        `;
        return `
            <!doctype html><html><head><meta charset="utf-8">
            <title>Print</title><style>${css}</style></head><body>
                <div class="card">
                    <h2>Payment Form</h2>
                    <table>
                        <tr><td>নাম</td><td>${rec.name || ''}</td></tr>
                        <tr><td>আইডি</td><td>${rec.id || ''}</td></tr>
                        <tr><td>ক্লাস</td><td>${rec.className || ''}</td></tr>
                        <tr><td>টাকার পরিমাণ</td><td>${rec.amount || ''}</td></tr>
                        <tr><td>ফোন</td><td>${rec.phone || ''}</td></tr>
                    </table>
                </div>
            </body></html>`;
    }

    // events
    searchBtn.addEventListener('click', doSearch);
    queryInput.addEventListener('keydown', e=>{ if(e.key==='Enter') doSearch(); });
    anotherBtn.addEventListener('click', ()=>{
        queryInput.value=''; 
        queryInput.focus(); 
        resultArea.style.display='none'; 
        notFound.style.display='none'; 
        currentRecord=null; 
    });
    backBtn.addEventListener('click', ()=>{
        resultArea.style.display='none'; 
        notFound.style.display='none'; 
    });
    printBtn.addEventListener('click', doPrintAndSubmit);

    if(WEBAPP_URL.includes('XXXXXXXXXXXXXXXX')){
        showToast('CONFIG: সেটিংসে আপনার Apps Script ওয়েব অ্যাপ URL বসান',7000);
    }
