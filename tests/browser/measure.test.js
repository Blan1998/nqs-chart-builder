// Độ rộng chữ dự đoán bằng bảng font phải sát độ rộng thật đo trên trình duyệt (không còn sai 7–12% như cách ước lượng cũ)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { browserPath, launch, openChart, readTexts } from './browser.js';
import { buildSample } from '../helpers.js';
import metrics from '../../src/Lib/fontMetrics.json';

const predict = (x) => {
  const tab = metrics.weights[x.bold ? 700 : 400];
  return [...x.text].reduce((s, ch) => s + (tab[ch] ?? 600), 0) * x.size / 1000;
};

describe.skipIf(!browserPath)('Đo chữ bằng bảng font', () => {
  let browser;
  beforeAll(async () => { browser = await launch(); }, 60000);
  afterAll(async () => { if (browser) await browser.close(); });

  const cases = {
    'cột chồng': () => buildSample('stackedBar', {
      series: [{ name: 'Dài hạn', kind: 'bar' }, { name: 'Ngắn hạn', kind: 'bar' }],
      table: ['Q4/2024', 'Q1/2025', 'Q2/2025', 'Q3/2025'].map((l, i) => [l, [89.75, 303.37, 588.98, 590.82][i], [0, 1.05, 2.1, 0][i]]),
      settings: { title: 'Nợ vay của Hoàng Huy', width: 1000, height: 800 },
    }),
    'thanh xếp hạng': () => buildSample('rankBar', {
      table: [['Hoàng Huy New City - II', 7590.4], ['Công trình hỗn hợp cao tầng', 2557.5], ['150 Tô Hiệu', 1677.5]],
      settings: { title: 'Giá trị tồn kho', width: 1000, height: 600 },
    }),
  };

  for (const [name, make] of Object.entries(cases)) {
    it(`${name}: sai số trung bình dưới 3%`, async () => {
      const c = await openChart(browser, make(), { wait: 2500 });
      try {
        const fontOk = await c.page.evaluate(() => document.fonts.check('16px "Be Vietnam Pro"'));
        if (!fontOk) return; // máy không tải được font (không có mạng) thì bỏ qua
        const texts = (await readTexts(c.page)).filter((x) => x.size && x.text.length >= 3);
        expect(texts.length).toBeGreaterThan(5);
        const err = texts.reduce((s, x) => s + Math.abs(predict(x) - (x.x1 - x.x0)) / (x.x1 - x.x0), 0) / texts.length;
        expect(err).toBeLessThan(0.03);
      } finally { await c.close(); }
    }, 30000);
  }
});
