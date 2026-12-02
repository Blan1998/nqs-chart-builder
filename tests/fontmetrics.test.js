// Bảng độ rộng ký tự (fontMetrics.json, sinh bằng fontkit) phải khớp với kết quả đọc font bằng opentype.js (đối chiếu độc lập)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';
import metrics from '../src/Lib/fontMetrics.json';

const dir = path.join(__dirname, '..', 'node_modules', '@fontsource', 'be-vietnam-pro', 'files');
const open = (sub, w) => {
  const buf = fs.readFileSync(path.join(dir, `be-vietnam-pro-${sub}-${w}-normal.woff`));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
};
const sum = (w, s) => [...s].reduce((t, c) => t + (metrics.weights[w][c] ?? 600), 0);

describe('Bảng độ rộng ký tự', () => {
  it('có đủ chữ cái tiếng Việt, chữ số và dấu thường gặp', () => {
    for (const w of [400, 700]) {
      for (const c of 'Đđàáảãạăắằẳẵặâấầẩẫậêếềểễệôốồổỗộơớờởỡợưứừửữựỳýỷỹỵ0123456789,.%+-()/ ') {
        expect(metrics.weights[w][c], `${w} ${c}`).toBeGreaterThan(0);
      }
    }
  });

  it('khớp opentype.js với chữ Latin (sai số mỗi ký tự không quá 1/1000 em)', () => {
    for (const w of [400, 700]) {
      const font = open('latin', w);
      for (const c of 'ABCabc0123456789,.%+-() ') {
        const adv = font.charToGlyph(c).advanceWidth / font.unitsPerEm * 1000;
        expect(Math.abs(adv - metrics.weights[w][c]), `${w} ${c}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('khớp opentype.js với chữ tiếng Việt có dấu', () => {
    for (const w of [400, 700]) {
      const font = open('vietnamese', w);
      for (const c of 'Đđạảấầẩẫậắằẳẵặệểễỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ') {
        const adv = font.charToGlyph(c).advanceWidth / font.unitsPerEm * 1000;
        expect(Math.abs(adv - metrics.weights[w][c]), `${w} ${c}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('tổng độ rộng một cụm chữ: số liệu rộng hơn chữ thường cùng độ dài', () => {
    expect(sum(700, 'Quý 4/2025')).toBeGreaterThan(sum(400, 'Quý 4/2025'));
  });
});
