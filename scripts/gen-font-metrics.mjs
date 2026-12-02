// Sinh bảng độ rộng ký tự của font Be Vietnam Pro (thường 400 và đậm 700) từ file font thật,
// để biểu đồ đo chữ chính xác thay vì ước lượng "số ký tự x cỡ chữ x 0,6".
// Chạy: npm run gen:metrics  (kết quả ghi vào src/Lib/fontMetrics.json, đã commit sẵn)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '..', 'node_modules', '@fontsource', 'be-vietnam-pro', 'files');
const SUBSETS = ['latin', 'latin-ext', 'vietnamese'];
const WEIGHTS = [400, 700];

function load(file) {
  const f = fontkit.openSync ? fontkit.openSync(file) : fontkit.open(file);
  return f;
}

const out = { unit: 1000, weights: {} };
for (const w of WEIGHTS) {
  const table = {};
  for (const sub of SUBSETS) {
    const file = path.join(dir, `be-vietnam-pro-${sub}-${w}-normal.woff`);
    const font = load(file);
    const upm = font.unitsPerEm;
    for (const cp of font.characterSet) {
      if (cp < 32 || cp > 0x2122) {
        if (cp !== 0x20ab) continue; // giữ thêm ký hiệu ₫
      }
      const ch = String.fromCodePoint(cp);
      const g = font.glyphForCodePoint(cp);
      if (!g || !g.advanceWidth) continue;
      if (!(ch in table)) table[ch] = Math.round(g.advanceWidth / upm * 1000);
    }
  }
  out.weights[w] = table;
}
const target = path.join(here, '..', 'src', 'Lib', 'fontMetrics.json');
fs.writeFileSync(target, JSON.stringify(out));
console.log('Đã ghi', target, Object.fromEntries(Object.entries(out.weights).map(([k, v]) => [k, Object.keys(v).length])));
