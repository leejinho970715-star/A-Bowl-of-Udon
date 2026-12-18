const themes = {
  'key.jpg': { cover: [73, 43, 35], accent: [174, 112, 70] },
  'rain.jpg': { cover: [42, 56, 83], accent: [105, 123, 157] },
  'star.jpg': { cover: [64, 47, 75], accent: [144, 108, 155] }
};
const ink = [53, 38, 31];
const softInk = [108, 78, 61];
const cream = [255, 246, 226];
const fontName = 'NanumMyeongjo-Regular.ttf';
const graphemes = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
let pdfAssets;

async function readAsset(path) {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}

function loadPdfLibrary() {
  if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('./pdf-assets/jspdf.umd.min.js', import.meta.url);
    script.onload = () => {
      if (window.jspdf?.jsPDF) resolve(window.jspdf.jsPDF);
      else reject(new Error('The PDF library did not initialize.'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('The PDF library could not load.'));
    };
    document.head.append(script);
  });
}

function asBase64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

export function createStorybookPdf(jsPDF, fontData, illustrations, book) {
  const doc = new jsPDF({ format: 'a5', unit: 'pt', compress: true, putOnlyUsedFonts: true });
  doc.addFileToVFS(fontName, fontData);
  doc.addFont(fontName, 'Nanum Myeongjo', 'normal');
  doc.setFont('Nanum Myeongjo');
  doc.setProperties({ title: book.title, author: '우동한사발', subject: book.label });

  const theme = themes[book.art];
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 44;
  const bottom = height - 53;
  const lineHeight = 20;
  const font = doc.getFont().metadata;
  let fallbackCanvas;

  function clean(value) {
    return value.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n');
  }

  function inFont(text) {
    return [...text].every((char) => font.characterToGlyph(char.codePointAt(0)) !== 0);
  }

  function setFallbackFont(context, size) {
    context.font = `${size * 3}px "Malgun Gothic", "Apple SD Gothic Neo", "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
  }

  function fallbackContext(size) {
    fallbackCanvas ??= document.createElement('canvas');
    const context = fallbackCanvas.getContext('2d');
    setFallbackFont(context, size);
    return context;
  }

  function measure(text, size) {
    if (!inFont(text)) return fallbackContext(size).measureText(text).width / 3;
    doc.setFontSize(size);
    return doc.getTextWidth(text);
  }

  function draw(text, x, y, size, color = ink, align = 'left') {
    if (!text) return;
    if (inFont(text)) {
      doc.setFontSize(size).setTextColor(...color);
      doc.text(text, x, y, { align });
      return;
    }

    const fallback = fallbackContext(size);
    const metrics = fallback.measureText(text);
    const extraLeft = Math.max(2, Math.ceil(metrics.actualBoundingBoxLeft || 0));
    const ascent = Math.max(size * 3, Math.ceil(metrics.actualBoundingBoxAscent || 0));
    fallbackCanvas.width = extraLeft + Math.ceil(Math.max(metrics.width, metrics.actualBoundingBoxRight || 0)) + 4;
    fallbackCanvas.height = Math.ceil(ascent + Math.max(size, metrics.actualBoundingBoxDescent || 0)) + 3;
    setFallbackFont(fallback, size);
    fallback.fillStyle = `rgb(${color.join(',')})`;
    fallback.textBaseline = 'alphabetic';
    fallback.fillText(text, extraLeft, ascent);
    const alignedWidth = align === 'right' ? metrics.width / 3 : align === 'center' ? metrics.width / 6 : 0;
    const left = x - extraLeft / 3 - alignedWidth;
    doc.addImage(fallbackCanvas.toDataURL('image/png'), 'PNG', left, y - ascent / 3,
      fallbackCanvas.width / 3, fallbackCanvas.height / 3);
  }

  function wrap(text, size, limit) {
    return clean(text).split('\n').flatMap((row) => {
      const lines = [];
      let line = '';
      let gap = '';
      for (const word of row.match(/\S+|\s+/gu) ?? []) {
        if (!word.trim()) {
          gap += word;
          continue;
        }
        const candidate = line + gap + word;
        if (measure(candidate, size) <= limit) {
          line = candidate;
        } else {
          if (line) lines.push(line);
          line = '';
          const characters = graphemes ? Array.from(graphemes.segment(word), ({ segment }) => segment) : [...word];
          for (const character of characters) {
            if (line && measure(line + character, size) > limit) {
              lines.push(line);
              line = '';
            }
            line += character;
          }
        }
        gap = '';
      }
      lines.push(line);
      return lines;
    });
  }

  doc.setFillColor(...theme.cover).rect(0, 0, width, height, 'F');
  doc.setDrawColor(...theme.accent).setLineWidth(.85).roundedRect(15, 15, width - 30, height - 30, 14, 14);
  const artSize = width - 66;
  doc.setFillColor(...cream).roundedRect(29, 29, artSize + 8, artSize + 8, 8, 8, 'F');
  doc.addImage(illustrations.cover, 'JPEG', 33, 33, artSize, artSize, 'cover-art');
  draw('우동한사발 · 나만의 동화', width / 2, 418, 12, [243, 207, 156], 'center');
  const coverLines = wrap(book.title, 27, width - 74);
  coverLines.forEach((line, index) => draw(line, width / 2, 458 + 34 * index, 27, cream, 'center'));
  const byline = wrap(book.label, 11, width - 78);
  byline.forEach((line, index) => draw(line, width / 2, 536 + 15 * index, 11, cream, 'center'));

  function addPaper(chapterNumber, continued = false) {
    doc.addPage();
    doc.setFillColor(...cream).rect(0, 0, width, height, 'F');
    doc.setDrawColor(226, 203, 176).setLineWidth(.65).roundedRect(17, 17, width - 34, height - 34, 11, 11);
    draw(book.title, margin, 45, 10, softInk);
    if (continued) draw(`${chapterNumber}장 계속`, width - margin, 45, 10, softInk, 'right');
    doc.line(margin, 56, width - margin, 56);
    draw(String(doc.getNumberOfPages() - 1), width / 2, height - 30, 10, softInk, 'center');
    return 86;
  }

  book.chapters.forEach((chapter, index) => {
    const number = index + 1;
    let cursor = addPaper(number);
    draw(`${number}장`, width / 2, cursor, 11, softInk, 'center');
    cursor += 31;
    for (const line of wrap(chapter.title, 23, width - 2 * margin)) {
      draw(line, width / 2, cursor, 23, ink, 'center');
      cursor += 27;
    }
    doc.setDrawColor(...theme.accent).setLineWidth(.7).line(width / 2 - 17, cursor - 13, width / 2 + 17, cursor - 13);
    cursor += 14;

    const insideSize = 128;
    const artX = (width - insideSize) / 2;
    doc.setFillColor(251, 231, 202).roundedRect(artX - 5, cursor - 5, insideSize + 10, insideSize + 10, 7, 7, 'F');
    doc.addImage(illustrations.chapters[index], 'JPEG', artX, cursor, insideSize, insideSize, `chapter-art-${number}`);
    cursor += insideSize + 32;

    for (const { text, personal } of chapter.paragraphs) {
      const inset = personal ? 12 : 0;
      const lines = wrap(text, 13, width - 2 * margin - inset);
      for (const [lineIndex, line] of lines.entries()) {
        const remainingLines = lines.length - lineIndex;
        const needsTwoLines = remainingLines === 2 || (lineIndex === 0 && remainingLines > 1);
        if (cursor + (needsTwoLines ? lineHeight : 0) > bottom) cursor = addPaper(number, true);
        if (personal && line) {
          doc.setDrawColor(...theme.accent).setLineWidth(1.35).line(margin, cursor - 13, margin, cursor + 7);
        }
        draw(line, margin + inset, cursor, 13, personal ? softInk : ink);
        cursor += line ? lineHeight : 13;
      }
      cursor += 11;
    }

    if (index === book.chapters.length - 1 && cursor <= bottom) {
      draw('끝', width / 2, cursor, 11, softInk, 'center');
    }
  });

  return doc.output('blob');
}

export async function downloadStorybook(book) {
  pdfAssets ??= Promise.all([
    loadPdfLibrary(), readAsset(`./pdf-assets/${fontName}`).then(asBase64)
  ]).catch((error) => {
    pdfAssets = undefined;
    throw error;
  });
  if (!Object.hasOwn(themes, book.art)) throw new Error('Unknown story illustration.');
  const [[jsPDF, fontData], cover, chapters] = await Promise.all([
    pdfAssets,
    readAsset(`./${book.cover}`),
    Promise.all(book.chapters.map(({ illustration }) => readAsset(`./${illustration}`)))
  ]);
  const file = createStorybookPdf(jsPDF, fontData, { cover, chapters }, book);
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  const filename = book.title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').trim() || '우동한사발 동화';
  link.href = url;
  link.download = `${filename}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
