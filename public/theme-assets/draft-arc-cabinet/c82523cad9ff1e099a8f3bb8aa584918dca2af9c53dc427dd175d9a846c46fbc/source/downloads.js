// Keep the SVG payloads byte-identical to assets; the opaque preview cannot fetch files.
const prints = {
  'bend.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480">\n  <path fill="#f9edd0" d="M0 0h360v480H0z"/>\n  <path d="M-10 16H190a112 112 0 0 1 0 224h-20a112 112 0 0 0 0 224h202" fill="none" stroke="#2141ae" stroke-width="138"/>\n  <path d="M-10 16H190a112 112 0 0 1 0 224h-20a112 112 0 0 0 0 224h202" fill="none" stroke="#f9edd0" stroke-width="20"/>\n  <g fill="#e34627"><circle cx="190" cy="128" r="36"/><circle cx="170" cy="352" r="36"/></g>\n</svg>\n',
  'lock.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480">\n  <path fill="#23433a" d="M0 0h360v480H0z"/>\n  <path fill="#ff793e" d="M0 130l180 116 180-116v139L180 408 0 269z"/>\n  <path fill="#f3e7d1" d="M0 0h40v42h48v42h48v42h44v120L0 130zm360 0h-40v42h-48v42h-48v42h-44v120l180-116z"/>\n  <path d="M0 265l180 140 180-140M0 305l180 140 180-140M0 345l180 140 180-140" stroke="#acc4a6" fill="none" stroke-width="12"/>\n</svg>\n',
  'mill.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480">\n  <path fill="#f2cf88" d="M0 0h360v480H0z"/>\n  <circle cx="180" cy="174" r="146" fill="none" stroke="#d44525" stroke-width="54"/>\n  <path d="M180 43v264M47 174h266M86 80l188 188M86 268 274 80" stroke="#d44525" stroke-width="23"/>\n  <circle cx="180" cy="174" r="37" fill="#172c45"/>\n  <path d="M0 291h360v38H0zm0 54h260v38H0zm0 54h360v38H0zm0 54h360v27H0z" fill="#172c45"/>\n</svg>\n',
  'mouth.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480">\n  <path fill="#f6d6aa" d="M0 0h360v480H0z"/>\n  <circle cx="180" cy="202" r="145" fill="#192848"/>\n  <path fill="#e47660" d="M0 190l90 22 135-17 135 21v264H0z"/>\n  <path fill="#785487" d="M0 235l120 24 115-10 125-15v52L0 323zm0 121 190-31 170-3v98L0 438z"/>\n  <path fill="#f6d6aa" d="M0 287l200-9 160-23v13L0 299zm0 97 280-18 80 12v6L0 400z"/>\n</svg>\n',
  'weir.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480">\n  <path fill="#15433a" d="M0 0h360v480H0z"/>\n  <path stroke="#f5cb53" stroke-width="28" d="M30 0v178M90 0v205M150 0v233M210 0v261M270 0v289M330 0v317"/>\n  <path stroke="#f6f2dd" stroke-width="23" stroke-dasharray="28 19" d="M32 197 0 408M90 220l-58 269M146 258 90 488M210 278l-70 218M270 310l-50 190M328 340l-34 173"/>\n</svg>\n',
};
const urls = new Map();
for (const link of document.querySelectorAll('a[download]')) {
  const filename = link.getAttribute('href').split('/').pop();
  const source = prints[filename];
  link.addEventListener('click', () => {
    if (!urls.has(link)) urls.set(link, URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' })));
    link.download = filename;
    link.href = urls.get(link);
  });
}
window.addEventListener('pagehide', () => {
  for (const url of urls.values()) URL.revokeObjectURL(url);
  urls.clear();
});
