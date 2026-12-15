const byId = id => document.getElementById(id)
const room = byId('room')
const volume = byId('volume')
const play = byId('play')
const statusLine = byId('status')
const profiles = {
  blue: [146.83, 148.1, 420],
  field: [261.63, 329.63, 1300],
  long: [110, 165, 180]
}
let player

function tune() {
  document.body.dataset.room = room.value
  if (!player) return
  const [low, high, cutoff] = profiles[room.value]
  const { context, voices, filter } = player
  for (const [parameter, value] of [[voices[0].frequency, low], [voices[1].frequency, high], [filter.frequency, cutoff]]) {
    parameter.setTargetAtTime(value, context.currentTime, 0.08)
  }
  statusLine.textContent = `Room tone is on in ${room.selectedOptions[0].text}`
}

function adjust() {
  byId('level').value = `${volume.value}%`
  volume.setAttribute('aria-valuetext', `${volume.value}%`)
  if (player) player.gain.gain.setTargetAtTime(volume.valueAsNumber * 0.0006, player.context.currentTime, 0.03)
}

function stop() {
  if (!player) return
  const { context, gain, voices } = player
  player = undefined
  gain.gain.setTargetAtTime(0, context.currentTime, 0.014)
  for (const voice of voices) voice.stop(context.currentTime + 0.08)
  setTimeout(() => {
    gain.disconnect()
    context.close()
  }, 100)
  play.textContent = 'Start room tone'
  statusLine.textContent = 'Room tone is off'
}

async function start() {
  if (player) return tune()
  if (play.disabled) return
  play.disabled = true
  let context
  try {
    context = new AudioContext()
    await context.resume()
    const gain = context.createGain()
    gain.gain.value = 0
    gain.connect(context.destination)
    const filter = context.createBiquadFilter()
    const noise = context.createBufferSource()
    noise.buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate)
    const samples = noise.buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    noise.loop = true
    noise.connect(filter).connect(gain)
    const voices = [context.createOscillator(), context.createOscillator(), noise]
    voices[0].connect(gain)
    voices[1].connect(gain)
    const [low, high, cutoff] = profiles[room.value]
    voices[0].frequency.value = low
    voices[1].frequency.value = high
    filter.frequency.value = cutoff
    for (const voice of voices) voice.start()
    player = { context, gain, filter, voices }
    tune()
    adjust()
    play.textContent = 'Stop room tone'
  } catch {
    player = undefined
    context?.close()
    statusLine.textContent = 'The listening bed could not start in this browser. The program notes and archive are still here.'
  } finally {
    play.disabled = false
  }
}

byId('desk').hidden = false
play.onclick = () => player ? stop() : start()
room.onchange = tune
volume.oninput = adjust
window.addEventListener('pagehide', stop)
adjust()
tune()

function playRoom(key) {
  room.value = key
  tune()
  start()
  location.hash = 'listen'
}
for (const button of document.querySelectorAll('button[data-room]')) {
  button.hidden = false
  button.onclick = () => playRoom(button.dataset.room)
}

const programs = [...document.querySelectorAll('article')]
const filters = byId('filters')
const saved = byId('saved')
const savedLink = byId('saved-link')
const storageKey = 'lowline.saved.v1'
const storage = byId('storage')
const temporary = 'Storage is unavailable. Saved titles last until you leave this page.'
let list = new Set()
try {
  const ids = JSON.parse(localStorage.getItem(storageKey) || '[]')
  if (Array.isArray(ids)) list = new Set(programs.map(p => p.id).filter(id => ids.includes(id)))
} catch { storage.textContent = temporary }

function filterPrograms() {
  const query = byId('query').value.trim().toLowerCase()
  const topic = byId('topic').value
  const format = byId('format').value
  let count = 0
  for (const program of programs) {
    const [subject, type] = program.querySelectorAll('span')
    program.hidden = (saved.checked && !list.has(program.id)) ||
      (topic && topic !== subject.textContent) || (format && format !== type.textContent) ||
      !program.dataset.text.includes(query)
    if (!program.hidden) count++
  }
  byId('count').textContent = count ? `${count} of ${programs.length} programs` : 'No programs match. Clear the filters to browse the whole shelf.'
  savedLink.querySelector('span').textContent = list.size
}

for (const program of programs) {
  program.dataset.text = [...program.querySelectorAll('h3,p')].map(el => el.textContent).join(' ').toLowerCase()
  const title = program.querySelector('h3').textContent
  const save = document.createElement('button')
  save.textContent = 'Save program'
  save.setAttribute('aria-label', `Save program: ${title}`)
  save.setAttribute('aria-pressed', list.has(program.id))
  save.onclick = () => {
    if (list.has(program.id)) list.delete(program.id)
    else list.add(program.id)
    try { localStorage.setItem(storageKey, JSON.stringify([...list])) }
    catch { storage.textContent = temporary }
    save.setAttribute('aria-pressed', list.has(program.id))
    filterPrograms()
    if (program.hidden) saved.focus()
  }
  const listen = document.createElement('button')
  listen.textContent = `Play ${room.querySelector(`[value="${program.dataset.room}"]`).text} room tone`
  listen.onclick = () => playRoom(program.dataset.room)
  program.querySelector('.note').append(listen)
  program.append(save)
}

filters.hidden = storage.hidden = savedLink.hidden = false
filters.oninput = filterPrograms
filters.onsubmit = event => event.preventDefault()
filters.onreset = () => setTimeout(filterPrograms, 0)
function showSaved() {
  filters.reset()
  saved.checked = true
  filterPrograms()
  byId('archive').focus()
}
savedLink.onclick = () => { if (location.hash === '#saved') showSaved() }
function navigate() {
  const target = byId(location.hash.slice(1))
  if (target === saved) showSaved()
  if ((target === byId('archive') && saved.checked) || (target?.matches('article') && target.hidden)) {
    filters.reset()
    filterPrograms()
  }
  if (target?.matches('article,section')) {
    target.focus({ preventScroll: true })
    target.scrollIntoView()
  }
}
window.addEventListener('hashchange', navigate)
document.body.classList.add('enhanced')
filterPrograms()
navigate()
