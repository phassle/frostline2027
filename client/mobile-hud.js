(() => {
  const match = matchMedia('(max-width:690px),(max-width:950px) and (max-height:540px) and (pointer:coarse)');
  const root = document.body;
  const by = id => document.getElementById(id);
  const sheets = Object.fromEntries(['build','goals','map','menu'].map(id => [id,by('touch-'+id)]));
  const coach = by('touch-coach');
  function detail(open) {
    if (open) root.dataset.touchCoach = 'open'; else delete root.dataset.touchCoach;
    coach.setAttribute('aria-expanded', String(open));
  }
  function show(next) {
    if (next) root.dataset.touchSheet = next; else delete root.dataset.touchSheet;
    for (const [id,button] of Object.entries(sheets)) button.setAttribute('aria-expanded',String(id===next));
  }
  for (const [id,button] of Object.entries(sheets)) button.addEventListener('click', () => {
    detail(false);show(root.dataset.touchSheet===id ? null : id);
  });
  coach.addEventListener('click',()=>{show(null);detail(root.dataset.touchCoach!=='open')});
  by('touch-ground').addEventListener('click',()=>{show(null);by('walk').click()});
  for (const id of ['all','attack','fp','help','pause','map','coach-toggle']) {
    by(id)?.addEventListener('pointerdown', () => { if(match.matches){show(null);detail(false)} });
  }
  by('net').addEventListener('click',()=>{if(match.matches)show(null)});
  // Existing construction/placement handlers run on the original buttons first.
  by('build').addEventListener('click',event=>{
    if(!match.matches || !event.target.closest('button'))return;
    if(placing!==-1 || maintenance!==-1)show(null);
  });
  by('intel').addEventListener('click',event=>{
    if(match.matches&&['send','focus'].includes(event.target.closest('button')?.dataset.action)) show(null);
  });
  by('toolsBtn').addEventListener('click',()=>{if(match.matches)show('build')});
  document.addEventListener('keydown',event=>{
    if(match.matches&&event.key==='Escape'){show(null);detail(false)}
  });
  match.addEventListener('change',()=>{show(null);detail(false)});
  screenEl.addEventListener('pointerdown',()=>{if(match.matches){show(null);detail(false)}});
  let previousMode=mode;
  setInterval(()=>{
    if(mode!==previousMode){
      previousMode=mode;
      if(match.matches){show(null);detail(false)}
    }
    const action = match.matches && !mode && (placing>=0 || maintenance!==-1);
    if(action)root.dataset.touchAction='yes';else delete root.dataset.touchAction;
  },180);
})();
