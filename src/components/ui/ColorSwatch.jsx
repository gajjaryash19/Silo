const COLOR_MAP = [
  ['cobalt violet', '#675E97'],
  ['black titanium', '#232426'],
  ['natural titanium', '#B3AEA5'],
  ['white titanium', '#E8E6E1'],
  ['desert titanium', '#C2A88D'],
  ['titanium silver', '#C9CCD1'],
  ['titanium gray', '#76797F'],
  ['space black', '#1A1B1E'],
  ['cloud white', '#F5F5F3'],
  ['light gold', '#DAC8A7'],
  ['pink gold', '#DDBBAE'],
  ['mist blue', '#AEC3D4'],
  ['sky blue', '#8FB7DA'],
  ['champagne gold', '#D1BC98'],
  ['polished silver', '#D3D6DB'],
  ['matte black', '#1E1F22'],
  ['obsidian', '#1C1E21'],
  ['burgundy', '#6E2B37'],
  ['canyon', '#CF7E6D'],
  ['hibiscus', '#DF407D'],
  ['lavender', '#BEB2CE'],
  ['pistachio', '#B5C69A'],
  ['wintergreen', '#9EB8AA'],
  ['peony', '#E698AC'],
  ['glacier', '#A7BCCF'],
  ['frost', '#DCE5EC'],
  ['chalk', '#ECECE8'],
  ['fog', '#C8CCD0'],
  ['olive', '#8E967E'],
  ['titanium', '#8C8B88'],
  ['aluminium', '#C7CBD1'],
  ['aluminum', '#C7CBD1'],
  ['midnight', '#1E2533'],
  ['starlight', '#E7E1D6'],
  ['porcelain', '#EFECE6'],
  ['cobalt', '#0B42B0'],
  ['ultramarine', '#3658B8'],
  ['bay', '#6E9AC9'],
  ['hazel', '#7E8273'],
  ['sage', '#8C9E8D'],
  ['teal', '#2C7A7B'],
  ['black', '#1A1A1A'],
  ['graphite', '#45474B'],
  ['charcoal', '#34363A'],
  ['white', '#F5F5F3'],
  ['cream', '#F2ECDC'],
  ['silver', '#D2D4D8'],
  ['purple', '#7A688F'],
  ['grey', '#7A7D84'],
  ['gray', '#7A7D84'],
  ['blue', '#2B5EA7'],
  ['navy', '#1B2D4F'],
  ['green', '#3D6B52'],
  ['mint', '#A9D3C4'],
  ['gold', '#C9A96E'],
  ['yellow', '#E3C565'],
  ['orange', '#C86D3B'],
  ['coral', '#D97562'],
  ['rose', '#D8A3A6'],
  ['pink', '#E5B4BD'],
  ['red', '#B22A2A'],
  ['bronze', '#9C7352'],
];

export function resolveColorHex(name) {
  const n = String(name || '').toLowerCase().trim();
  if (!n) return null;
  for (const [key, hex] of COLOR_MAP) {
    if (n === key || n.includes(key)) return hex;
  }
  return null;
}

export function isLightSwatch(hex) {
  if (!hex || !hex.startsWith('#') || hex.length !== 7) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 195;
}
