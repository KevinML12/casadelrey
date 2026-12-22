// Convierte un manual en Markdown a .docx (Carta, Arial) con portada.
// Requiere docx@9 instalado en una carpeta aparte (npm install docx@9) y NODE_PATH apuntando a su node_modules.
// Uso: node md2docx.js MANUAL.md salida.docx frontend/public/logo.png
//
// Indice: solo se genera si el Markdown trae una seccion "## Indice". Ese indice es un campo de Word:
// Word pregunta si lo actualiza al abrir, y en un telefono o en Google Docs sale sin numeros de pagina.
// El manual breve no trae esa seccion, asi que su .docx no lleva indice ni nada que actualizar y abre
// igual en cualquier parte. Sin indice tampoco se fuerza una pagina nueva en cada seccion.
const fs = require('fs');
const d = require('docx');
const [, , input, output] = process.argv;
const lines = fs.readFileSync(input, 'utf8').replace(/\r/g, '').split('\n');
const hasToc = lines.some(l => /^##\s+(indice|índice)/i.test(l.trim()));
// Sin indice, lo primero que se escribe abre la pagina siguiente a la portada.
let afterCover = !hasToc;
const breakOnce = () => { const b = afterCover; afterCover = false; return b; };

const FONT = 'Arial';
const ACCENT = '0A1526'; // navy del sitio (#0A1526)
const PAPER = 'F2F5FA';   // 'paper' del sitio
const MUTED = '5B6576';
const LOGO = process.argv[4];
const PAGE_W = 12240, MARGIN = 1300, CONTENT_W = PAGE_W - 2 * MARGIN;

function runs(text, base = {}) {
  // **negrita**, `codigo`, [texto](enlace) -> texto
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/<br\s*\/?>/g, ' ');
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new d.TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith('**')) out.push(new d.TextRun({ text: t.slice(2, -2), bold: true, ...base }));
    else if (t.startsWith('`')) out.push(new d.TextRun({ text: t.slice(1, -1), font: 'Consolas', ...base }));
    else out.push(new d.TextRun({ text: t.slice(1, -1), italics: true, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new d.TextRun({ text: text.slice(last), ...base }));
  return out;
}

const children = [];
let title = 'Manual de usuario';
let i = 0;
let skippingToc = false;

function table(rows) {
  const cells = rows.map(r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
  const header = cells[0];
  const body = cells.slice(2);
  const n = header.length;
  // Cada columna se reparte el ancho segun su texto mas largo, con tope: una
  // columna de etiquetas cortas no le quita sitio a la de explicaciones.
  const plain = r => k => (r[k] || '').replace(/\*\*|`/g, '');
  const weights = header.map((_, k) => {
    const texts = [header, ...body].map(r => plain(r)(k));
    const longest = Math.max(...texts.map(t => t.length));
    // Una palabra no se parte: la columna cabe al menos su palabra mas larga.
    const word = Math.max(...texts.flatMap(t => t.split(/\s+/).map(x => x.length)));
    return Math.min(46, Math.max(12, longest, Math.ceil(word * 1.6)));
  });
  const total = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map(x => Math.floor(CONTENT_W * x / total));
  widths[n - 1] += CONTENT_W - widths.reduce((a, b) => a + b, 0);
  const border = { style: d.BorderStyle.SINGLE, size: 4, color: 'D5DBE4' };
  const borders = { top: border, bottom: border, left: border, right: border };
  const mk = (txt, head, k) => new d.TableCell({
    width: { size: widths[k], type: d.WidthType.DXA }, borders,
    shading: head ? { type: d.ShadingType.CLEAR, color: 'auto', fill: ACCENT } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new d.Paragraph({ spacing: { after: 0 }, children: runs(txt, head ? { bold: true, color: 'FFFFFF' } : {}) })],
  });
  return new d.Table({
    width: { size: CONTENT_W, type: d.WidthType.DXA }, columnWidths: widths,
    rows: [new d.TableRow({ tableHeader: true, cantSplit: true, children: header.map((h, k) => mk(h, true, k)) }),
      ...body.map(r => new d.TableRow({ cantSplit: true, children: Array.from({ length: n }, (_, k) => mk(r[k] || '', false, k)) }))],
  });
}

while (i < lines.length) {
  const line = lines[i];
  const t = line.trim();
  if (/^#\s+/.test(t)) { title = t.replace(/^#\s+/, ''); i++; continue; }
  // El indice en Markdown se reemplaza por el indice de Word.
  if (/^##\s+(indice|índice)/i.test(t)) { skippingToc = true; i++; continue; }
  if (skippingToc) { if (/^##\s+/.test(t)) skippingToc = false; else { i++; continue; } }
  const h = t.match(/^(#{2,4})\s+(.*)$/);
  if (h) {
    const level = [d.HeadingLevel.HEADING_1, d.HeadingLevel.HEADING_2, d.HeadingLevel.HEADING_3][h[1].length - 2];
    if (hasToc && h[1].length === 2 && children.some(c => c.__h1)) children.push(new d.Paragraph({ children: [new d.PageBreak()] }));
    const hp = new d.Paragraph({ heading: level, pageBreakBefore: breakOnce(), children: runs(h[2]) }); if (h[1].length === 2) hp.__h1 = true;
    children.push(hp);
    i++; continue;
  }
  if (t.startsWith('|')) {
    const rows = [];
    while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(lines[i++].trim());
    children.push(table(rows));
    children.push(new d.Paragraph({ spacing: { after: 60 }, children: [] }));
    continue;
  }
  if (t.startsWith('```')) {
    i++;
    while (i < lines.length && !lines[i].trim().startsWith('```')) {
      children.push(new d.Paragraph({ shading: { type: d.ShadingType.CLEAR, color: 'auto', fill: 'F2F4F7' }, spacing: { after: 0 }, children: [new d.TextRun({ text: lines[i], font: 'Consolas', size: 19 })] }));
      i++;
    }
    i++; continue;
  }
  if (/^(---|\*\*\*)$/.test(t)) { i++; continue; }
  if (/^Iglesia Casa del Rey\s+—|^Versi.n del manual/.test(t) && !children.some(c => c.__h1)) { i++; continue; }
  const bullet = line.match(/^(\s*)[-*]\s+(?:\[[ x]\]\s+)?(.*)$/);
  if (bullet) {
    const lvl = Math.min(Math.floor(bullet[1].length / 2), 2);
    children.push(new d.Paragraph({ numbering: { reference: 'bullets', level: lvl }, children: runs(bullet[2]) }));
    i++; continue;
  }
  const num = line.match(/^(\s*)\d+[.)]\s+(.*)$/);
  if (num) {
    const lvl = Math.min(Math.floor(num[1].length / 3), 2);
    // Cada lista numerada reinicia en 1.
    if (!children.__numInst || !children.__inNum) children.__numInst = (children.__numInst || 0) + 1;
    children.__inNum = true;
    children.push(new d.Paragraph({ numbering: { reference: 'steps', level: lvl, instance: children.__numInst }, children: runs(num[2]) }));
    i++; continue;
  }
  if (t === '') { children.__inNum = children.__inNum && /^\s*\d+[.)]\s/.test(lines[i + 1] || ''); i++; continue; }
  children.__inNum = false;
  if (t.startsWith('>')) {
    children.push(new d.Paragraph({ indent: { left: 240, right: 240 }, shading: { type: d.ShadingType.CLEAR, color: 'auto', fill: PAPER }, border: { left: { style: d.BorderStyle.SINGLE, size: 18, color: ACCENT, space: 10 } }, children: runs(t.replace(/^>\s?/, '')) }));
    i++; continue;
  }
  // Une lineas consecutivas del mismo parrafo.
  let para = t; i++;
  while (i < lines.length && lines[i].trim() && !/^(#|\||[-*]\s|\d+[.)]\s|>|```)/.test(lines[i].trim())) para += ' ' + lines[i++].trim();
  children.push(new d.Paragraph({ pageBreakBefore: breakOnce(), children: runs(para) }));
}

const W = CONTENT_W;
const navyCell = (children, h) => new d.Table({
  width: { size: W, type: d.WidthType.DXA }, columnWidths: [W],
  rows: [new d.TableRow({ height: { value: h, rule: d.HeightRule.EXACT }, children: [new d.TableCell({
    width: { size: W, type: d.WidthType.DXA }, verticalAlign: d.VerticalAlign.CENTER,
    shading: { type: d.ShadingType.CLEAR, color: 'auto', fill: ACCENT },
    borders: { top: { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' } },
    margins: { left: 720, right: 720 }, children })] })],
});
const white = (text, size, extra = {}) => new d.TextRun({ text, font: FONT, size, color: 'FFFFFF', ...extra });
const cover = [
  navyCell([
    new d.Paragraph({ children: [new d.ImageRun({ type: 'png', data: fs.readFileSync(LOGO), transformation: { width: 120, height: 120 } })] }),
    new d.Paragraph({ spacing: { before: 600, after: 120 }, children: [white('IGLESIA CRISTIANA \u00B7 HUEHUETENANGO', 18, { bold: true, characterSpacing: 40 })] }),
    new d.Paragraph({ spacing: { after: 0, line: 240 }, children: [white('CASA', 96, { bold: true })] }),
    new d.Paragraph({ spacing: { after: 360, line: 240 }, children: [white('DEL REY', 96, { bold: true })] }),
    new d.Paragraph({ spacing: { after: 120 }, children: [white('Manual de usuario', 40, { bold: true })] }),
    new d.Paragraph({ spacing: { after: 0 }, children: [white('Sitio web y panel de administraci\u00F3n. Gu\u00EDa paso a paso por rol.', 24, { color: 'C9D2DF' })] }),
    new d.Paragraph({ spacing: { before: 1400 }, children: [white('Diciembre de 2026', 20, { color: 'C9D2DF' })] }),
  ], 12600),
  ...(!hasToc ? [] : [
  new d.Paragraph({ pageBreakBefore: true, spacing: { after: 200 }, border: { bottom: { style: d.BorderStyle.SINGLE, size: 12, color: ACCENT, space: 6 } }, children: [new d.TextRun({ text: 'Contenido', font: FONT, size: 36, bold: true, color: ACCENT })] }),
  new d.TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-2' }),
  new d.Paragraph({ children: [new d.PageBreak()] }),
  ]),
];

const lvlCfg = (fmt, texts) => texts.map((text, level) => ({ level, format: fmt, text, alignment: d.AlignmentType.LEFT, style: { paragraph: { indent: { left: 540 + level * 360, hanging: 300 } } } }));
const doc = new d.Document({
  creator: 'Casa del Rey', title: 'Manual de usuario - Casa del Rey',
  features: { updateFields: hasToc },
  styles: {
    default: { document: { run: { font: FONT, size: 22 }, paragraph: { spacing: { after: 120, line: 288 } } } },
    paragraphStyles: [
      { id: 'Normal', name: 'Normal', quickFormat: true, run: { font: FONT, size: 22 }, paragraph: { spacing: { after: 120, line: 288 } } },
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 36, bold: true, color: ACCENT }, paragraph: { spacing: { before: 120, after: 240 }, keepNext: true, outlineLevel: 0, border: { bottom: { style: d.BorderStyle.SINGLE, size: 12, color: ACCENT, space: 6 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 27, bold: true, color: ACCENT }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 23, bold: true, color: MUTED }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: 'bullets', levels: lvlCfg(d.LevelFormat.BULLET, ['•', '◦', '▪']) },
    { reference: 'steps', levels: lvlCfg(d.LevelFormat.DECIMAL, ['%1.', '%2.', '%3.']) },
  ] },
  sections: [{
    properties: { titlePage: true, page: { size: { width: PAGE_W, height: 15840 }, margin: { top: 1300, bottom: 1300, left: MARGIN, right: MARGIN } } },
    headers: { default: new d.Header({ children: [new d.Paragraph({ alignment: d.AlignmentType.RIGHT, border: { bottom: { style: d.BorderStyle.SINGLE, size: 4, color: 'D5DBE4', space: 4 } }, children: [new d.TextRun({ text: 'CASA DEL REY', bold: true, size: 16, color: ACCENT, characterSpacing: 30 }), new d.TextRun({ text: '   Manual de usuario', size: 16, color: MUTED })] })] }), first: new d.Header({ children: [] }) },
    footers: { first: new d.Footer({ children: [] }), default: new d.Footer({ children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ children: [d.PageNumber.CURRENT], size: 18, color: MUTED })] })] }) },
    children: [...cover, ...children],
  }],
});
d.Packer.toBuffer(doc).then(b => { fs.writeFileSync(output, b); console.log('ok', output, b.length); });
