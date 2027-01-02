const get = id => document.getElementById(id)
const start = get('start')
const lap = get('lap')
const reset = get('reset')
const confirmPanel = get('confirm')
const table = document.querySelector('table')
const summary = get('summary')
const initialSummary = summary.textContent
const laps = []
let began = null
let held = 0
let frame

function format(ms) {
  const ticks = Math.floor(ms / 10)
  const pad = value => String(value).padStart(2, '0')
  return `${pad(Math.floor(ticks / 6000))}:${pad(Math.floor(ticks / 100) % 60)}.${pad(ticks % 100)}`
}

function elapsed() {
  return held + (began === null ? 0 : performance.now() - began)
}

function display() {
  const ms = elapsed()
  const value = format(ms)
  get('elapsed').firstChild.nodeValue = value.slice(0, -3)
  get('elapsed').lastElementChild.textContent = value.slice(-3)
  document.querySelector('.track').style.setProperty('--seconds', `${ms % 60000 * 0.006}deg`)
  if (began !== null) frame = requestAnimationFrame(display)
}

function state() {
  const running = began !== null
  start.textContent = running ? 'Pause' : held ? 'Resume' : 'Start timer'
  lap.disabled = !running
  reset.disabled = running || !held
  get('status').textContent = running ? `Lap ${laps.length + 1}` : held ? `Paused at ${format(held)}` : 'Ready'
}

start.onclick = () => {
  confirmPanel.hidden = true
  if (began === null) began = performance.now()
  else {
    held = elapsed()
    began = null
    cancelAnimationFrame(frame)
  }
  state()
  display()
}

lap.onclick = () => {
  const total = Math.floor(elapsed() / 10) * 10
  const split = total - (laps.at(-1)?.total || 0)
  if (split <= 0) return
  laps.push({ total, split })
  const row = table.tBodies[0].insertRow(0)
  for (const value of [laps.length, format(split), format(total)]) row.insertCell().textContent = value
  table.hidden = false
  get('export').disabled = false
  get('file').textContent = ''
  const best = laps.reduce((a, b) => a.split <= b.split ? a : b)
  summary.textContent = `Fastest lap ${laps.indexOf(best) + 1} in ${format(best.split)}`
  get('status').textContent = `Lap ${laps.length} in ${format(split)}`
}

reset.onclick = () => {
  confirmPanel.hidden = false
  get('cancel').focus()
}
get('cancel').onclick = () => {
  confirmPanel.hidden = true
  reset.focus()
}
get('clear').onclick = () => {
  held = 0
  laps.length = 0
  table.tBodies[0].replaceChildren()
  table.hidden = confirmPanel.hidden = get('export').disabled = true
  summary.textContent = initialSummary
  get('file').textContent = ''
  state()
  display()
  start.focus()
}
get('export').onclick = () => {
  const rows = laps.map(({ split, total }, i) => `${i + 1},${(split / 1000).toFixed(2)},${(total / 1000).toFixed(2)}`)
  const csv = ['Lap,Split seconds,Elapsed seconds', ...rows].join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  link.download = 'paceglass.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  get('file').textContent = 'Session prepared. Check your downloads for paceglass.csv.'
}
document.querySelector('.controls').hidden = get('export').hidden = false
