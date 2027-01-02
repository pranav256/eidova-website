const rows = 7;
const cols = 8;
const board = document.querySelector('[data-board]');
const status = document.querySelector('[role="status"]');
const rowReadings = document.querySelector('[data-row-checks]');
const columnReadings = document.querySelector('[data-column-checks]');
const checkButton = document.querySelector('[data-check]');
const resetButton = document.querySelector('[data-reset]');
const original = ['0011100', '0100010', '1001001', '1011101', '1001001', '0100010'].map(line => {
  const bits = [...line].map(Number);
  return [...bits, bits.reduce((sum, bit) => sum ^ bit, 0)];
});
original.push(Array.from({ length: cols }, (_, col) => original.reduce((sum, line) => sum ^ line[col], 0)));
const expectedRows = original.map(line => line.reduce((sum, bit) => sum ^ bit, 0));
const expectedColumns = Array.from({ length: cols }, (_, col) => original.reduce((sum, line) => sum ^ line[col], 0));
let pixels;
let diagnosed = false;
let solved = false;

function freshScan() {
  pixels = original.map(line => [...line]);
  pixels[3][4] ^= 1;
  diagnosed = false;
  solved = false;
}

function parity(values) {
  return values.reduce((sum, bit) => sum ^ bit, 0);
}

function renderChecks(target, expected, values, label) {
  target.replaceChildren(...expected.map((bit, index) => {
    const reading = parity(values(index));
    const item = document.createElement('span');
    item.className = reading === bit ? 'check' : 'check check--fault';
    item.textContent = `${label} ${String(index + 1).padStart(2, '0')} · ${reading}`;
    return item;
  }));
}

function renderBoard() {
  board.replaceChildren(...pixels.flatMap((line, row) => line.map((bit, col) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = `pixel${bit ? ' pixel--on' : ''}`;
    cell.textContent = bit ? '1' : '0';
    cell.setAttribute('aria-label', `${bit ? '1' : '0'}, row ${row + 1}, column ${col + 1}: ${bit ? 'lit' : 'dark'}`);
    cell.setAttribute('aria-pressed', String(Boolean(bit)));
    cell.disabled = solved;
    cell.addEventListener('click', () => {
      pixels[row][col] ^= 1;
      render();
      status.textContent = diagnosed ? 'Bit changed. Run the checksum again to verify the repair.' : 'Bit changed. Run the scan to locate the fault.';
      board.children[row * cols + col].focus();
    });
    return cell;
  })));
}

function render() {
  renderBoard();
  renderChecks(rowReadings, expectedRows, row => pixels[row], 'ROW');
  renderChecks(columnReadings, expectedColumns, col => pixels.map(line => line[col]), 'COL');
  checkButton.disabled = solved;
}

checkButton.addEventListener('click', () => {
  const badRows = expectedRows.flatMap((bit, row) => parity(pixels[row]) !== bit ? [row] : []);
  const badColumns = expectedColumns.flatMap((bit, col) => parity(pixels.map(line => line[col])) !== bit ? [col] : []);
  const changedPixels = pixels.reduce((total, line, row) => total + line.reduce((count, bit, col) => count + Number(bit !== original[row][col]), 0), 0);
  diagnosed = true;
  if (!badRows.length && !badColumns.length) {
    solved = pixels.every((line, row) => line.every((bit, col) => bit === original[row][col]));
    status.textContent = solved ? 'Scan verified. Every pixel matches the original signal.' : 'Checksums pass, but the scan differs. Reset and inspect one bit at a time.';
  } else if (badRows.length === 1 && badColumns.length === 1 && changedPixels === 1) {
    status.textContent = `Fault located at row ${badRows[0] + 1}, column ${badColumns[0] + 1}. Select that cell to flip it, then verify again.`;
  } else {
    status.textContent = 'Multiple faults detected. Reset the scan and locate a single corrupted pixel.';
  }
  render();
  if (solved) resetButton.focus();
});

resetButton.addEventListener('click', () => {
  freshScan();
  render();
  status.textContent = 'New scan loaded with one corrupted pixel. Run the checks to locate it.';
  checkButton.focus();
});

freshScan();
render();
