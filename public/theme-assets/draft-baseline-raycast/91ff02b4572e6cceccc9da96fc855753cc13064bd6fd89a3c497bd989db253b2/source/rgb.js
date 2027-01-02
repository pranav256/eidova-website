function rgbToHex(levels) {
  if (levels.length !== 3 || levels.some(level => !Number.isInteger(level) || level < 0 || level > 255)) {
    throw new RangeError('RGB channels must be integers from 0 to 255.');
  }
  return `#${levels.map(level => level.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

if (typeof window !== 'undefined') window.rgbToHex = rgbToHex;
if (typeof module !== 'undefined') module.exports = { rgbToHex };
