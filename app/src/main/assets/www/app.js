(() => {
  const app = document.getElementById('app');
  const BANK = (window.QUESTION_BANK || []).filter(q => q.examReady);
  const STATS = window.QUESTION_STATS || {total:0,ready:BANK.length};
  const state = {
    screen:'home', exam:null, index:0, answers:{}, flags:{}, unlocked:0, startedAt:null,
    durationMinutes:45, timerId:null, remaining:0, result:null, reviewOpen:false, reviewIndex:0, installPrompt:null
  };

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); state.installPrompt=e; if(state.screen==='home') renderHome(); });
  window.addEventListener('appinstalled', () => { state.installPrompt=null; });

  const esc = s => String(s ?? '').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const shuffle = arr => { const a=[...arr]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
  const formatTime = sec => { sec=Math.max(0,sec|0); const h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),s=sec%60; return h?`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; };
  const hasAnswer = i => {
    const q=state.exam?.questions[i], a=state.answers[i]; if(!q) return false;
    if(q.type==='hotspot_yes_no') return Array.isArray(a) && a.length===q.correct.length && a.every(Boolean);
    if(q.type==='multiple_select') return Array.isArray(a) && a.length>0;
    return !!a;
  };
  const isFlagged = i => !!state.flags[i];
  const statusOf = i => isFlagged(i)?'flagged':hasAnswer(i)?'completed':'unanswered';

  function sampleBalanced(count){
    const byDomain={}; BANK.forEach(q=>(byDomain[q.domain]??=[]).push(q));
    const domains=Object.keys(byDomain);
    // A deliberately balanced practice mix: distribute slots across domains first, then diversify by study tags.
    const base=Math.floor(count/domains.length), remainder=count%domains.length;
    let picked=[];
    const tagUse={};
    domains.forEach((d,idx)=>{
      const target=base+(idx<remainder?1:0);
      const pool=shuffle(byDomain[d]).sort((a,b)=>{
        const sa=Math.min(...a.tags.map(t=>tagUse[t]||0),0), sb=Math.min(...b.tags.map(t=>tagUse[t]||0),0); return sa-sb;
      });
      for(const q of pool){ if(picked.length>=count) break; const domainCount=picked.filter(x=>x.domain===d).length; if(domainCount>=target) break; picked.push(q); q.tags.forEach(t=>tagUse[t]=(tagUse[t]||0)+1); }
    });
    if(picked.length<count){ for(const q of shuffle(BANK)){if(!picked.some(x=>x.id===q.id)){picked.push(q);if(picked.length===count)break;}} }
    return shuffle(picked.slice(0,count));
  }

  function shell(content, meta='AZ-900 Practice'){
    return `<div class="shell"><header class="topbar"><div class="brand"><div class="brand-badge">AZ</div><div>Cloud Exam Practice</div></div><div class="top-meta">${esc(meta)}</div></header>${content}</div>`;
  }

  function renderHome(){
    state.screen='home'; clearInterval(state.timerId);
    app.innerHTML=shell(`<main class="page"><section class="hero">
      <div class="card hero-main"><div class="eyebrow">Microsoft Azure Fundamentals</div><h1>Practice AZ-900 like a timed exam.</h1><p>Questions are selected randomly from the extracted bank and balanced across Azure domains so one attempt is not dominated by a single topic. Correct answers and scores remain hidden until submission.</p>
        <div class="exam-card"><div class="exam-icon">AZ<br>900</div><div><div class="exam-title">AZ-900: Microsoft Azure Fundamentals</div><div class="subtle">Cloud concepts · Azure architecture & services · Management & governance</div><div class="pill-row"><span class="pill">Timed exam</span><span class="pill">Random questions</span><span class="pill">Balanced domains</span><span class="pill">Score / 1000</span></div></div></div>
        <div class="stats"><div class="stat"><b>${STATS.total}</b><span>Questions in source bank</span></div><div class="stat"><b>${STATS.ready}</b><span>Exam-ready questions</span></div><div class="stat"><b>3</b><span>Balanced domains</span></div><div class="stat"><b>700</b><span>Practice pass score</span></div></div>
        <div class="notice">The source PDF contains image-dependent dropdown, drag-and-drop and hotspot items. They remain in the included question bank, while ${STATS.ready} questions are currently normalized for reliable automatic scoring in this browser-only build.</div>
      </div>
      <aside class="card setup"><h2>Start a practice exam</h2><div class="field"><label>Exam</label><select disabled><option>AZ-900</option></select></div><div class="field"><label>Number of questions</label><select id="questionCount"><option>10</option><option>20</option><option selected>30</option><option>40</option><option>50</option></select></div><div class="field"><label>Time limit</label><select id="timeLimit"><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="45" selected>45 minutes</option><option value="60">60 minutes</option><option value="90">90 minutes</option></select></div><button class="primary full" id="startExam">Start Exam</button>${state.installPrompt?'<button class="secondary full install-btn" id="installApp">Install on this device</button>':''}<p class="subtle" style="margin-top:14px">Navigation unlocks sequentially. To move forward, answer the current question or flag it for review.</p></aside>
    </section></main>`, 'AZ-900');
    document.getElementById('startExam').onclick=()=>{
      const count=+document.getElementById('questionCount').value, mins=+document.getElementById('timeLimit').value;
      startExam(count,mins);
    };
    const installBtn=document.getElementById('installApp'); if(installBtn) installBtn.onclick=async()=>{ if(!state.installPrompt)return; state.installPrompt.prompt(); await state.installPrompt.userChoice; state.installPrompt=null; renderHome(); };
  }

  function startExam(count,mins){
    state.exam={questions:sampleBalanced(Math.min(count,BANK.length)),count}; state.index=0; state.answers={}; state.flags={}; state.unlocked=0; state.startedAt=Date.now(); state.durationMinutes=mins; state.remaining=mins*60; state.reviewOpen=false;
    clearInterval(state.timerId); state.timerId=setInterval(()=>{state.remaining--; const el=document.getElementById('timer'); if(el)el.textContent=formatTime(state.remaining); if(state.remaining<=0){clearInterval(state.timerId);submitExam(true);}},1000);
    renderExam();
  }

  function renderExam(){
    state.screen='exam'; const qs=state.exam.questions, q=qs[state.index], total=qs.length;
    const nav=qs.map((_,i)=>{const locked=i>state.unlocked, cls=locked?'locked':statusOf(i); return `<button class="qbtn ${cls} ${i===state.index?'current':''}" data-q="${i}" ${locked?'disabled':''}>${i+1}</button>`}).join('');
    const answered=qs.filter((_,i)=>hasAnswer(i)).length, flagged=qs.filter((_,i)=>isFlagged(i)).length;
    let answerHtml='';
    if(q.type==='hotspot_yes_no'){
      const a=state.answers[state.index]||Array(q.correct.length).fill('');
      answerHtml=`${q.image?`<img class="visual-prompt" src="${q.image}" alt="Source question image">`:''}<div class="yn-grid">${q.correct.map((_,j)=>`<div class="yn-row"><div class="label">Statement ${j+1}</div><label class="yn-choice"><input type="radio" name="yn${j}" value="Yes" ${a[j]==='Yes'?'checked':''}> Yes</label><label class="yn-choice"><input type="radio" name="yn${j}" value="No" ${a[j]==='No'?'checked':''}> No</label></div>`).join('')}</div>`;
    } else {
      const multi=q.type==='multiple_select', selected=multi?(state.answers[state.index]||[]):[state.answers[state.index]].filter(Boolean);
      answerHtml=`<div class="answers">${q.options.map(o=>`<label class="answer ${selected.includes(o.key)?'selected':''}"><input type="${multi?'checkbox':'radio'}" name="ans" value="${o.key}" ${selected.includes(o.key)?'checked':''}><div><b>${o.key}.</b> ${esc(o.text)}</div></label>`).join('')}</div>`;
    }
    app.innerHTML=shell(`<div class="exam-layout"><div class="nav-overlay" id="navOverlay"></div><aside class="question-nav" id="questionNav"><button class="nav-close" id="navClose" aria-label="Close question navigator">×</button><h3>Questions</h3><div class="subtle">Unlocked as you progress</div><div class="legend"><span><i style="background:#eaf8f1;border:1px solid #8cd5b1"></i>Answered</span><span><i style="background:#fff6d9;border:1px solid #e6c459"></i>Flagged</span></div><div class="qgrid">${nav}</div><div class="nav-summary"><b>${answered}</b> answered<br><b>${flagged}</b> flagged<br><b>${total-answered}</b> unanswered</div></aside>
      <main class="exam-main"><div class="exam-toolbar"><div><button class="nav-toggle" id="navToggle"><span class="hamb">☰</span> Questions</button><div style="margin-top:8px"><b>AZ-900: Microsoft Azure Fundamentals</b><div class="subtle">Question ${state.index+1} of ${total}</div></div></div><div style="display:flex;align-items:center;gap:15px"><div class="timer"><small>TIME LEFT</small><span id="timer">${formatTime(state.remaining)}</span></div><button class="secondary danger" id="endExam">End Exam</button></div></div>
      <section class="card question-card"><div class="qmeta"><span class="domain">${esc(q.domain)}</span><span class="subtle">${esc(q.id)} · Source page ${q.sourcePage}</span></div><div class="progressline"><span style="width:${((state.index+1)/total)*100}%"></span></div>${q.type!=='hotspot_yes_no'?`<div class="qprompt">${esc(q.prompt)}</div>`:''}${answerHtml}
      <div class="flag-row"><input type="checkbox" id="flag" ${isFlagged(state.index)?'checked':''}><label for="flag">Flag / bookmark this question for review</label></div>
      <div class="exam-actions"><button class="secondary" id="prev" ${state.index===0?'disabled':''}>Previous</button><div class="action-right"><button class="secondary" id="clearAnswer">Clear answer</button><button class="primary" id="next">${state.index===total-1?'Finish / Submit':'Next'}</button></div></div></section></main></div>`, 'AZ-900 Exam');
    wireExam();
  }

  function wireExam(){
    const q=state.exam.questions[state.index];
    const navEl=document.getElementById('questionNav'), overlay=document.getElementById('navOverlay');
    const openNav=()=>{navEl?.classList.add('open');overlay?.classList.add('open');};
    const closeNav=()=>{navEl?.classList.remove('open');overlay?.classList.remove('open');};
    document.getElementById('navToggle')?.addEventListener('click',openNav);
    document.getElementById('navClose')?.addEventListener('click',closeNav);
    overlay?.addEventListener('click',closeNav);
    document.querySelectorAll('.qbtn:not(.locked)').forEach(b=>b.onclick=()=>{state.index=+b.dataset.q;closeNav();renderExam();});
    if(q.type==='hotspot_yes_no'){
      document.querySelectorAll('input[type=radio][name^=yn]').forEach(r=>r.onchange=()=>{
        const arr=state.answers[state.index]||Array(q.correct.length).fill(''); const j=+r.name.replace('yn',''); arr[j]=r.value; state.answers[state.index]=arr;
      });
    } else if(q.type==='multiple_select'){
      document.querySelectorAll('input[name=ans]').forEach(c=>c.onchange=()=>{const vals=[...document.querySelectorAll('input[name=ans]:checked')].map(x=>x.value); state.answers[state.index]=vals; document.querySelectorAll('.answer').forEach(l=>l.classList.toggle('selected',l.querySelector('input').checked));});
    } else {
      document.querySelectorAll('input[name=ans]').forEach(r=>r.onchange=()=>{state.answers[state.index]=r.value;document.querySelectorAll('.answer').forEach(l=>l.classList.toggle('selected',l.querySelector('input').checked));});
    }
    document.getElementById('flag').onchange=e=>{state.flags[state.index]=e.target.checked;};
    document.getElementById('clearAnswer').onclick=()=>{delete state.answers[state.index];renderExam();};
    document.getElementById('prev').onclick=()=>{if(state.index>0){state.index--;renderExam();}};
    document.getElementById('next').onclick=()=>{
      const allowed=hasAnswer(state.index)||isFlagged(state.index);
      if(!allowed){toast('Select an answer or flag this question before moving next.');return;}
      if(state.index===state.exam.questions.length-1){requestSubmit();return;}
      state.unlocked=Math.max(state.unlocked,state.index+1); state.index++; renderExam();
    };
    document.getElementById('endExam').onclick=requestSubmit;
  }

  function requestSubmit(){
    const unanswered=state.exam.questions.filter((_,i)=>!hasAnswer(i)).length;
    if(unanswered>0){modal('Submit with unanswered questions?',`You still have ${unanswered} unanswered question${unanswered===1?'':'s'}. You can return to the exam and answer any number of them, or submit now.`,[
      {label:'Return to Exam',cls:'secondary',fn:closeModal},{label:'Submit Anyway',cls:'primary',fn:()=>{closeModal();submitExam(false);}}
    ]);} else { modal('Submit exam?','You have answered every question. Answers cannot be changed after submission.',[{label:'Cancel',cls:'secondary',fn:closeModal},{label:'Submit Exam',cls:'primary',fn:()=>{closeModal();submitExam(false);}}]); }
  }

  function scoreQuestion(q,a){
    if(!a)return false;
    if(q.type==='hotspot_yes_no') return Array.isArray(a)&&a.length===q.correct.length&&q.correct.every((v,i)=>a[i]===v);
    if(q.type==='multiple_select'){ const aa=[...(a||[])].sort().join(''), cc=[...q.correct].sort().join(''); return aa===cc; }
    return a===q.correct[0];
  }

  function submitExam(auto=false){
    clearInterval(state.timerId); const qs=state.exam.questions; let correct=0; const domain={};
    qs.forEach((q,i)=>{const ok=scoreQuestion(q,state.answers[i]); if(ok)correct++; const d=domain[q.domain]??={total:0,correct:0};d.total++;if(ok)d.correct++;});
    const unanswered=qs.filter((_,i)=>!hasAnswer(i)).length, incorrect=qs.length-correct-unanswered;
    const scaled=Math.round(correct/qs.length*1000); const elapsed=Math.min(state.durationMinutes*60,Math.round((Date.now()-state.startedAt)/1000));
    state.result={correct,incorrect,unanswered,scaled,passed:scaled>=700,elapsed,domain,auto}; state.screen='result'; renderResult();
  }

  function renderResult(){
    const r=state.result, qs=state.exam.questions; const domains=Object.entries(r.domain).map(([name,v])=>{const pct=Math.round(v.correct/v.total*100);return `<div class="domain-row"><div><b>${esc(name)}</b><div class="subtle">${v.correct} of ${v.total} correct</div></div><div class="bar"><span style="width:${pct}%"></span></div><b>${pct}%</b></div>`}).join('');
    app.innerHTML=shell(`<main class="result-wrap"><section class="card result-head ${r.passed?'':'fail'}"><div><div class="eyebrow">Exam completed</div><h1>${r.passed?'Pass':'Keep practicing'}</h1><p class="subtle">${r.auto?'Time expired and the exam was submitted automatically.':'Your answers have been submitted.'} The score below is a practice score scaled to 1,000.</p></div><div class="scorebox"><div class="subtle">YOUR SCORE</div><div class="score">${r.scaled}</div><div class="subtle">out of 1000</div><div class="passlabel ${r.passed?'pass':'fail'}">${r.passed?'Pass':'Below 700'}</div></div></section>
      <section class="card result-stats"><div class="cell"><span class="subtle">Questions</span><b>${qs.length}</b></div><div class="cell"><span class="subtle">Correct</span><b style="color:var(--green)">${r.correct}</b></div><div class="cell"><span class="subtle">Incorrect</span><b style="color:var(--red)">${r.incorrect}</b></div><div class="cell"><span class="subtle">Unanswered</span><b>${r.unanswered}</b></div><div class="cell"><span class="subtle">Time used</span><b>${formatTime(r.elapsed)}</b></div></section>
      <section class="card domain-card"><h2 style="margin-top:0">Performance by domain</h2>${domains}</section>
      <div class="result-actions"><button class="secondary" id="reviewBtn">Review Answers</button><button class="primary" id="homeBtn">Back to Home</button></div><section class="card review hidden" id="review"></section>
    </main>`, 'AZ-900 Results');
    document.getElementById('homeBtn').onclick=renderHome;
    document.getElementById('reviewBtn').onclick=()=>{state.reviewOpen=!state.reviewOpen;state.reviewIndex=0;renderReview();};
  }

  function answerText(q,a){
    if(!a)return 'No answer';
    if(q.type==='hotspot_yes_no')return a.map((x,i)=>`Statement ${i+1}: ${x||'—'}`).join(' · ');
    if(Array.isArray(a))return a.map(k=>q.options.find(o=>o.key===k)?.text||k).join('; ');
    return q.options.find(o=>o.key===a)?.text||a;
  }
  function correctText(q){
    if(q.type==='hotspot_yes_no')return q.correct.map((x,i)=>`Statement ${i+1}: ${x}`).join(' · ');
    return q.correct.map(k=>q.options.find(o=>o.key===k)?.text||k).join('; ');
  }
  function renderReview(){
    const el=document.getElementById('review'); if(!el)return; if(!state.reviewOpen){el.classList.add('hidden');return;} el.classList.remove('hidden'); const i=state.reviewIndex,q=state.exam.questions[i],a=state.answers[i],ok=scoreQuestion(q,a);
    el.innerHTML=`<div class="review-top"><div><b>Review ${i+1} of ${state.exam.questions.length}</b><div class="subtle">${esc(q.domain)} · ${esc(q.id)}</div></div><div><button class="secondary" id="rprev" ${i===0?'disabled':''}>Previous</button> <button class="secondary" id="rnext" ${i===state.exam.questions.length-1?'disabled':''}>Next</button></div></div><div class="qprompt">${esc(q.prompt||'Image-based Yes/No question')}</div>${q.image?`<img class="visual-prompt" src="${q.image}" alt="Question image">`:''}<div class="review-answer"><div class="${ok?'correct-text':'wrong-text'}">${ok?'Correct':'Incorrect / unanswered'}</div><b>Your answer:</b> ${esc(answerText(q,a))}<br><b>Correct answer:</b> ${esc(correctText(q))}</div>${q.explanation?`<div class="review-answer"><b>Explanation</b><br>${esc(q.explanation).replace(/\n/g,'<br>')}</div>`:''}${q.references.length?`<div class="refs"><b>References:</b><br>${q.references.map(x=>`<a href="${esc(x)}" target="_blank" rel="noopener">${esc(x)}</a>`).join('<br>')}</div>`:''}`;
    document.getElementById('rprev').onclick=()=>{if(state.reviewIndex>0){state.reviewIndex--;renderReview();}}; document.getElementById('rnext').onclick=()=>{if(state.reviewIndex<state.exam.questions.length-1){state.reviewIndex++;renderReview();}};
  }

  function toast(msg){const d=document.createElement('div');d.className='toast';d.textContent=msg;document.body.appendChild(d);setTimeout(()=>d.remove(),2400);}
  function modal(title,text,buttons){const b=document.createElement('div');b.className='modal-backdrop';b.id='modal';b.innerHTML=`<div class="modal"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="modal-actions">${buttons.map((x,i)=>`<button class="${x.cls}" data-mi="${i}">${esc(x.label)}</button>`).join('')}</div></div>`;document.body.appendChild(b);buttons.forEach((x,i)=>b.querySelector(`[data-mi="${i}"]`).onclick=x.fn);}
  function closeModal(){document.getElementById('modal')?.remove();}

  // Screenshot/demo modes used only for the included previews.
  const demo=new URLSearchParams(location.search).get('demo');
  if(demo==='exam'){startExam(20,45); state.answers[0]=state.exam.questions[0].type==='hotspot_yes_no'?state.exam.questions[0].correct.map(x=>x):state.exam.questions[0].correct[0];state.unlocked=3;state.flags[1]=true;state.answers[2]=state.exam.questions[2].type==='hotspot_yes_no'?state.exam.questions[2].correct.map(x=>x):state.exam.questions[2].correct[0];state.index=3;renderExam();}
  else if(demo==='result'){startExam(20,45);state.exam.questions.forEach((q,i)=>{if(i<16)state.answers[i]=q.type==='hotspot_yes_no'?[...q.correct]:q.type==='multiple_select'?[...q.correct]:q.correct[0];else if(i<18&&q.type!=='hotspot_yes_no'){state.answers[i]=q.options.find(o=>!q.correct.includes(o.key))?.key||q.options[0]?.key;}});state.startedAt=Date.now()-28*60*1000;submitExam(false);}
  else renderHome();
})();
