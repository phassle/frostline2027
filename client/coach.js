/* One next step for the player, never a game command. */
(() => {
  'use strict';
  function advice(s) {
    if (s.placing) return ['place', 'Place the building', 'Tap clear ground near your HQ.'];
    if (s.hqCritical && s.homeThreat && s.army)
      return ['defend', 'Protect your HQ', 'Move nearby units home to deal with the enemies you can see.'];
    if (s.power < 0 && s.cash >= s.generatorCost)
      return ['generator', 'Restore your power', 'Open Base → Generator. Your turrets are offline while power is low.'];
    if (s.homeThreat && s.army)
      return ['defend', 'Protect your HQ', 'Move nearby units home to deal with the enemies you can see.'];
    if (s.power < 0)
      return ['save-power', 'Save for a generator', 'Hold your base until you have enough credits to restore power.'];
    if (!s.refineries && s.cash >= s.refineryCost)
      return ['refinery', 'Build a refinery', 'Use Refinery near your HQ. The hauler earns credits to pay for your army.'];
    if (!s.refineries && s.siteReady)
      return ['invest', 'Fund the secure ring', 'Invest while your crew holds it to earn income for a new refinery.'];
    if (!s.refineries)
      return ['recover', 'Keep your income going', 'Protect any rings you hold and save enough credits for a refinery.'];
    if (s.army && s.holdAtRisk)
      return ['hold', 'Keep your ring income', 'Leave a guard or build a paid outpost before moving the last unit away.'];
    if ((s.readyTanks ?? s.tanks) >= 3 && !s.homeThreat)
      return ['attack', 'Push toward the rival HQ', 'Keep a defender at home. Select your attack group and tap the rival HQ.'];
    if (!s.hasFactory && s.cash >= s.factoryCost && s.power >= s.factoryLoad)
      return ['factory', 'Build a factory', 'Open Base → Factory so you can train the tanks you need for the final push.'];
    if (s.hasFactory && s.power >= 0 && s.cash >= s.tankCost && !s.tankQueued)
      return ['tank', 'Train a tank', 'Use Tank in the Army menu. Reinforce before you push toward the rival HQ.'];
    if (s.choosePlan && !s.ringContested)
      return ['choose-plan', 'Pick a plan for the ring', 'Choose Markets for more income or Product for a tank. Then you can invest.'];
    if (s.siteReady && !s.ringContested)
      return ['invest', 'Fund the secure ring', 'Invest while your crew holds it. Ring income helps pay for more units.'];
    if (s.tankQueued)
      return ['wait-tank', 'Let your tank finish', 'Keep your HQ covered until the tank in your training queue is ready.'];
    if (s.army && s.canScout && !s.ringContested && !s.homeThreat)
      return ['scout', 'Scout the next ring', 'Move a small squad toward the gold diamond. Keep the rest near your HQ.'];
    return ['build-up', 'Build up before you attack', 'Keep your HQ protected and use your income to build a stronger army.'];
  }
  const extraTips = Object.freeze({
    generator:['generator','Restore your power','Open Base → Generator. Your turrets are offline while power is low.'],
    defend:['defend','Protect your HQ','Move nearby units home to deal with the enemies you can see.'],
    refinery:['refinery','Build a refinery','Use Refinery near your HQ to earn credits for your army.'],
    invest:['invest','Fund the secure ring','Invest while your crew holds it to earn income for a new refinery.'],
    attack:['attack','Push toward the rival HQ','Keep a defender at home. Select your attack group and tap the rival HQ.'],
    tank:['tank','Train a tank','Use Tank in the Army menu. Reinforce before you push toward the rival HQ.']
  });
  function offer(s) {
    if (s.placing || s.hqCritical || s.holdAtRisk || !s.army) return null;
    let scenario, choices;
    if (s.homeThreat && s.power < 0 && s.cash >= s.generatorCost) {
      scenario = 'pressure'; choices = ['defend','generator'];
    } else if (!s.homeThreat && s.power >= 0 && !s.refineries && s.siteReady && s.cash >= s.refineryCost) {
      scenario = 'economy'; choices = ['refinery','invest'];
    } else if (!s.homeThreat && (s.readyTanks ?? s.tanks) >= 3 && s.canHoldHome && s.hasFactory && s.power >= 0 &&
          s.cash >= s.tankCost && !s.tankQueued) {
      scenario = 'commit'; choices = ['attack','tank'];
    } else return null;
    return { choices, state:{ scenario, hq:s.hqHurt?'hurt':'safe',
      threat:s.homeThreat?'nearby':'none', armor:s.readyTanks===s.tanks?'ready':'mixed',
      ring:s.siteReady?(s.isDock?'dockiq':'company'):'none' } };
  }
  if (typeof module !== 'undefined') {
    module.exports = advice;
    module.exports.offer = offer;
  }
  if (typeof document === 'undefined') return;

  const toggle = document.getElementById('coach-toggle');
  const panelEl = document.getElementById('coach-panel');
  const heading = document.getElementById('coach-step');
  const body = document.getElementById('coach-why');
  const ask = document.getElementById('coach-ask');
  let chosen, last = '', hasJev = false, checkedJev = false, lastRequestAt = -Infinity;
  let ranking, pending;
  const tipKey = data => data ? JSON.stringify(data.state) : '';
  function checkJev() {
    if (checkedJev) return;
    checkedJev = true;
    fetch('/coach-available', { signal: AbortSignal.timeout(1100) })
      .then(async r => { hasJev = r.ok && await r.text() === '1'; refresh(); }).catch(() => {});
  }
  const onlySolo = () => soloDifficultyAvailable() && !document.getElementById('lobby').open;
  function observation() {
    const own = units.filter(u => u.t === 0 && u.h > 0);
    const troops = own.filter(u => u.k < 2);
    const visible = units.filter(u => u.t !== 0 && u.k < 2 && u.h > 0 && detected(u));
    const site = frontier.find(r => !r.done);
    const earlierHeld = frontier.filter(r => r.done).every(r => controlsRing(r,0));
    const ringContested = !!site && visible.some(u => D(u,site) < 8);
    const secure = !!site && earlierHeld && site.seen && !site.funded && !ringContested &&
      troops.filter(u => D(u,site) < 8).length >= ringCrew(site);
    return {
      placing: placing >= 0,
      power: balance(0), cash, generatorCost: cost[5], refineryCost: cost[2],
      factoryCost: cost[7], factoryLoad: gridLoad[7], tankCost: cost[1],
      homeThreat: visible.some(u => D(u,bases[0]) < 22),
      hqCritical: bases[0].h < hp[bases[0].k]*.22,
      hqHurt: bases[0].h < hp[bases[0].k]*.65,
      army: troops.length, tanks: troops.filter(u => u.k === 1).length,
      readyTanks: troops.filter(u => u.k === 1 && u.h >= hp[1]*.6).length,
      canHoldHome: troops.length >= 4, isDock: site?.i === 1,
      refineries: own.filter(u => u.k === 2).length, hasFactory: own.some(u => u.k === 7),
      tankQueued: jobs.some(j => j.k === 1),
      holdAtRisk: frontier.some(r => r.done && !outpostIn(r) &&
        troops.some(u => D(u,r) < 8 && (u.dest && D(u.dest,r) >= 8 || u.order && D(u.order,r) >= 8)) &&
        !troops.some(u => D(u,r) < 8 && !(u.dest && D(u.dest,r) >= 8) && !(u.order && D(u.order,r) >= 8))),
      choosePlan: secure && site.i !== 1 && !site.plan,
      siteReady: secure && (site.i === 1 || !!site.plan) && cash >= dealPrice(site),
      canScout: !!site && earlierHeld, ringContested
    };
  }
  function refresh() {
    const available = onlySolo() && !paused && !mode && !document.getElementById('opening').open &&
      !document.getElementById('brief').open;
    toggle.hidden = !available;
    const on = available && (chosen ?? (rivalPortfolio.difficulty === 'beginner'));
    panelEl.hidden = !on;
    toggle.setAttribute('aria-expanded', String(on));
    if (!on) { ask.hidden = true; ranking = null; pending?.abort(); return; }
    const current = observation();
    const menu = offer(current);
    if (menu) checkJev();
    ask.hidden = !menu || !hasJev;
    if (ranking && (ranking.key !== tipKey(menu) || performance.now() > ranking.until ||
        !menu?.choices.includes(ranking.id))) ranking = null;
    const [key, title, detail] = ranking ? extraTips[ranking.id] : advice(current);
    if (key === last) return;
    last = key;
    heading.textContent = title;
    body.textContent = detail;
  }
  ask.addEventListener('click', async () => {
    if (ask.hidden || pending || performance.now()-lastRequestAt < 12000) return;
    const data = offer(observation());
    if (!data) return;
    const key = tipKey(data);
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 1450);
    pending = ac;
    lastRequestAt = performance.now();
    try {
      const r = await fetch('/coach-tip', { method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify(data.state), signal:ac.signal });
      const {answer} = r.ok ? await r.json() : {};
      if (!ac.signal.aborted && !panelEl.hidden && data.choices.includes(answer) &&
          key === tipKey(offer(observation()))) ranking = {key,id:answer,until:performance.now()+8000};
    } catch { /* The game and local tip never wait for the provider. */ }
    finally { clearTimeout(timer); pending = undefined; refresh(); }
  });
  toggle.addEventListener('click', () => { chosen = panelEl.hidden; refresh(); });
  for (const id of ['brief','lobby','modal','opening'])
    document.getElementById(id).addEventListener('toggle', refresh);
  document.getElementById('brief').addEventListener('close', refresh);
  // A low-frequency observer; no game ticks, commands, network or play-data export.
  setInterval(refresh, 450);
  refresh();
})();
