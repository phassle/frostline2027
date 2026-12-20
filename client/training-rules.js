/* One rules module, loaded as a classic browser script or directly by Node. */
(function (root) {
  function enqueue(state, kind, { cost, names, producer }) {
    if (state.cash < cost[kind]) return 'Insufficient funds'
    if (!producer(kind)) return 'Build a ' + names[kind ? 7 : 6] + ' first'
    if (state.jobs.length >= 12) return 'Queue full'
    state.jobs.push({ k: kind, time: kind ? 7 : 3 })
    state.cash -= cost[kind]
  }

  function refundLast(state, cost) {
    const job = state.jobs.pop()
    if (job) state.cash += cost[job.k]
  }

  function advance(jobs, { dt, grid, producer }) {
    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i], building = producer(job.k)
      if (!building) continue
      job.time -= dt * (grid < 0 ? .25 : 1)
      if (!(job.time <= 0)) return
      jobs.splice(i, 1)
      return { kind: job.k, building }
    }
  }

  const rules = { enqueue, refundLast, advance }
  if (typeof module === 'object' && module.exports) module.exports = rules
  else root.FrostlineTraining = rules
})(globalThis)
