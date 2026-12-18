// Requiere: npm install docx@9 (en una carpeta aparte, no en el proyecto).
// Convierte el manual en Markdown a .docx (Carta, Arial), con indice.
// Uso: node md2docx.js entrada.md salida.docx
const fs = require('fs');
const d = require('docx');
const [, , input, output] = process.argv;
const lines = fs.readFileSync(input, 'utf8').replace(/\r/g, '').split('\n');

const FONT = 'Arial';
const ACCENT = '1F3A5F';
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
  const w = Math.floor(CONTENT_W / n);
  const widths = Array(n).fill(w);
  const border = { style: d.BorderStyle.SINGLE, size: 4, color: 'BFC7D1' };
  const borders = { top: border, bottom: border, left: border, right: border };
  const mk = (txt, head) => new d.TableCell({
    width: { size: w, type: d.WidthType.DXA }, borders,
    shading: head ? { type: d.ShadingType.CLEAR, color: 'auto', fill: 'E8EEF5' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new d.Paragraph({ children: runs(txt, head ? { bold: true } : {}) })],
  });
  return new d.Table({
    width: { size: w * n, type: d.WidthType.DXA }, columnWidths: widths,
    rows: [new d.TableRow({ tableHeader: true, children: header.map(h => mk(h, true)) }),
      ...body.map(r => new d.TableRow({ children: Array.from({ length: n }, (_, k) => mk(r[k] || '', false)) }))],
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
    if (h[1].length === 2 && children.some(c => c.__h1)) children.push(new d.Paragraph({ children: [new d.PageBreak()] }));
    const hp = new d.Paragraph({ heading: level, children: runs(h[2]) }); if (h[1].length === 2) hp.__h1 = true;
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
    children.push(new d.Paragraph({ indent: { left: 360 }, border: { left: { style: d.BorderStyle.SINGLE, size: 12, color: ACCENT, space: 8 } }, children: runs(t.replace(/^>\s?/, ''), { italics: false }) }));
    i++; continue;
  }
  // Une lineas consecutivas del mismo parrafo.
  let para = t; i++;
  while (i < lines.length && lines[i].trim() && !/^(#|\||[-*]\s|\d+[.)]\s|>|```)/.test(lines[i].trim())) para += ' ' + lines[i++].trim();
  children.push(new d.Paragraph({ children: runs(para) }));
}

const cover = [
  new d.Paragraph({ spacing: { before: 3200, after: 240 }, alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ text: 'Casa del Rey', font: FONT, size: 56, bold: true, color: ACCENT })] }),
  new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 240 }, children: [new d.TextRun({ text: 'Manual de usuario', font: FONT, size: 36 })] }),
  new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ text: 'Sitio web y panel de administración', font: FONT, size: 24, color: '555555' })] }),
  new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { before: 2400 }, children: [new d.TextRun({ text: 'Diciembre de 2026', font: FONT, size: 22, color: '555555' })] }),
  new d.Paragraph({ children: [new d.PageBreak()] }),
  new d.Paragraph({ spacing: { after: 200 }, children: [new d.TextRun({ text: 'Contenido', font: FONT, size: 34, bold: true, color: ACCENT })] }),
  new d.TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-2' }),
  new d.Paragraph({ children: [new d.PageBreak()] }),
];

const lvlCfg = (fmt, texts) => texts.map((text, level) => ({ level, format: fmt, text, alignment: d.AlignmentType.LEFT, style: { paragraph: { indent: { left: 540 + level * 360, hanging: 300 } } } }));
const doc = new d.Document({
  creator: 'Casa del Rey', title: 'Manual de usuario - Casa del Rey',
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 22 }, paragraph: { spacing: { after: 120, line: 288 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 34, bold: true, color: ACCENT }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 27, bold: true, color: ACCENT }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 23, bold: true, color: '333333' }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: 'bullets', levels: lvlCfg(d.LevelFormat.BULLET, ['•', '◦', '▪']) },
    { reference: 'steps', levels: lvlCfg(d.LevelFormat.DECIMAL, ['%1.', '%2.', '%3.']) },
  ] },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 15840 }, margin: { top: 1300, bottom: 1300, left: MARGIN, right: MARGIN } } },
    footers: { default: new d.Footer({ children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ text: 'Casa del Rey - Manual de usuario   |   ', size: 18, color: '777777' }), new d.TextRun({ children: [d.PageNumber.CURRENT], size: 18, color: '777777' })] })] }) },
    children: [...cover, ...children],
  }],
});
d.Packer.toBuffer(doc).then(b => { fs.writeFileSync(output, b); console.log('ok', output, b.length); });
