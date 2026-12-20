(() => {
  const opening = document.getElementById('opening');
  const poster = document.getElementById('opening-poster');
  const delivery = document.getElementById('opening-delivery');
  const isHistoricalHost = ['frostline.phasslefy.com','frostline2027.per-hassle-1b0.workers.dev'].includes(location.hostname);
  // Explicit links, existing saves on the historical hosts, and the standalone reel still work.
  if (!opening || location.search || location.hash || isHistoricalHost) return;
  opening.hidden = false;
  opening.showModal();
  const start = opening.querySelector('#opening-play');
  const sound = opening.querySelector('#opening-sound');
  const skip = opening.querySelector('#opening-skip');
  let timer, frame, audio, generation = 0, allowSwitch = true;
  const displayMs = 2850;
  function playCue() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!audio || audio.state === 'closed') audio = new Context();
    const ctx = audio;
    const seq = ++generation;
    ctx.resume().then(() => {
      if (ctx.state !== 'running' || seq !== generation || poster.hidden) return;
      const at = ctx.currentTime + 0.035;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.58, at);
      master.connect(ctx.destination);
      // Original three-hit brass-style fanfare; no download or streaming service.
      const beats = [[0,[110,164.81,220,261.63]],[.44,[110,174.61,220,293.66]],[.91,[98,146.83,196,293.66,392]]];
      for (const [offset, chord] of beats) chord.forEach((hz,index)=>{
        const osc=ctx.createOscillator(), gain=ctx.createGain(), filter=ctx.createBiquadFilter();
        osc.type=index%2?'triangle':'sawtooth';osc.frequency.value=hz;
        filter.type='lowpass';filter.frequency.value=index===0?390:850+index*180;
        const t=at+offset, end=t+(offset===.91?1.69:.57);
        gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(index===0?.084:.034,t+.07);
        gain.gain.exponentialRampToValueAtTime(.0001,end);
        osc.connect(filter).connect(gain).connect(master);osc.start(t);osc.stop(end+.02);
      });
      sound.textContent='Sound on';
    }).catch(()=>{});
  }
  function stopCue() {
    generation++;
    const ctx=audio;audio=null;
    if(ctx && ctx.state!=='closed')ctx.close().catch(()=>{});
  }
  function arm() {
    clearTimeout(timer);
    timer=setTimeout(showDelivery,displayMs);
  }
  function showDelivery() {
    if (!allowSwitch || !delivery.hidden) return;
    poster.hidden=true;delivery.hidden=false;stopCue();
    frame=document.createElement('iframe');
    frame.title='Frostline rocket landing';
    frame.src='/?delivery=1&embed=1';
    frame.tabIndex=-1;
    frame.setAttribute('aria-hidden','true');
    delivery.prepend(frame);
    start.focus({preventScroll:true});
  }
  function openBriefing() {
    allowSwitch=false;clearTimeout(timer);stopCue();
    opening.close();opening.hidden=true;frame?.remove();
    const brief=document.getElementById('brief');
    if (!brief.open) brief.showModal();
  }
  sound.addEventListener('click',()=>{arm();playCue()});
  opening.addEventListener('cancel',event=>{event.preventDefault();openBriefing()});
  skip.addEventListener('click',openBriefing);
  start.addEventListener('click',openBriefing);
  opening.querySelector('#opening-replay').addEventListener('click',()=>{
    frame?.remove();frame=null;delivery.hidden=true;poster.hidden=false;
    sound.textContent='Play with sound';sound.focus({preventScroll:true});arm();playCue();
  });
  const image=poster.querySelector('img');
  image.src=image.dataset.src;
  // Do not consume the poster while the first page is still loading scripts.
  document.addEventListener('DOMContentLoaded',()=>{
    let started=false;
    const initial=()=>{
      if(started||!allowSwitch||!delivery.hidden)return;
      started=true;
      arm();
      if(!audio)playCue();
    };
    if(image.complete)initial();else{
      image.addEventListener('load',initial,{once:true});image.addEventListener('error',initial,{once:true});
      timer=setTimeout(initial,2300);
    }
  },{once:true});
})();
