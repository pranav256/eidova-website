const form = document.querySelector('form')
const proof = document.querySelector('#proof')
const message = document.querySelector('#message')
const light = document.querySelector('#light')
const inks = {
  clay: ['#df7653', '#303d4c'],
  iris: ['#7868c8', '#283b35'],
  sea: ['#4c8b7a', '#483554']
}

function pull() {
  const [sun, ridge] = inks[form.elements.inks.value]
  const shift = form.elements.offset.valueAsNumber
  proof.querySelector('#first').setAttribute('fill', sun)
  proof.querySelector('#second').setAttribute('fill', ridge)
  proof.querySelector('circle').setAttribute('cx', 130 + 2.2 * shift)
  form.querySelector('output').value = `${shift}%`
  const title = proof.querySelector('text')
  title.textContent = form.elements.caption.value.trim() || 'Untitled'
  title.setAttribute('font-size', 28)
  const width = title.getComputedTextLength()
  if (width > 408) title.setAttribute('font-size', 28 * 408 / width)
  message.textContent = ''
}

light.hidden = form.hidden = false
light.onclick = () => {
  const dark = document.documentElement.dataset.mode !== 'dark'
  document.documentElement.dataset.mode = dark ? 'dark' : 'light'
  light.textContent = dark ? 'Day shift' : 'Night shift'
}
form.oninput = pull
form.onreset = () => setTimeout(pull, 0)
form.onsubmit = event => {
  event.preventDefault()
  const file = new Blob([new XMLSerializer().serializeToString(proof)], { type: 'image/svg+xml' })
  const link = document.createElement('a')
  link.download = 'fold-street.svg'
  link.href = URL.createObjectURL(file)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  message.textContent = 'Print prepared. Check your downloads for fold-street.svg.'
}
pull()
