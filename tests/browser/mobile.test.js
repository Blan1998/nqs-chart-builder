// Khổ điện thoại (375 px): mọi loại biểu đồ không lỗi, chữ không tràn khỏi khung và không đè nhau
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { browserPath, launch, openChart, readTexts, overlaps } from './browser.js';
import { build, buildSample, buildRange } from '../helpers.js';

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const Q = ['Q3/2024', 'Q4/2024', 'Q1/2025', 'Q2/2025', 'Q3/2025', 'Q4/2025', 'Q1/2026', 'Q2/2026', 'Q3/2026'];
const BANKS = ['BIDV', 'VietinBank', 'Vietcombank', 'MB', 'VPBank', 'Techcombank', 'ACB', 'HDBank', 'Sacombank', 'SHB'];
const S = { width: 1000, height: 1000, title: 'Kết quả kinh doanh của TCH' };

const SCENARIOS = {
  'tròn, tên dài': () => buildSample('pie', {
    table: [['Hoàng Huy New City - II', 54.6], ['Hoàng Huy Green River', 18.9], ['150 Tô Hiệu', 12.4], ['Công trình hỗn hợp cao tầng tại lô I.14/CTHH-01', 9.8], ['Dự án khác', 4.3]],
    settings: S,
  }),
  'cột dọc 9 quý': () => buildSample('bar', { table: Q.map((q, i) => [q, 1600 - i * 120]), settings: S }),
  'cột ngang 10 ngân hàng': () => buildSample('bar', { table: BANKS.map((b, i) => [b, 2600000 - i * 150000]), options: { orientation: 'horizontal' }, settings: S }),
  'hai cột cạnh nhau, số lớn': () => buildSample('bar', {
    series: [{ name: '30/09/2024' }, { name: '31/12/2023' }],
    table: BANKS.map((b, i) => [b, 2561795 - i * 200000, 2372955 - i * 190000]),
    settings: S,
  }),
  'xếp hạng 12 mục': () => buildSample('rankBar', { table: many(12, (i) => ['Doanh nghiệp ' + (i + 1), 5000 - i * 300]), settings: S }),
  'tăng/giảm 12 mục': () => buildSample('divBar', { table: many(12, (i) => ['Mã ' + (i + 1), (i % 2 ? 1 : -1) * (100 + i * 40)]), settings: S }),
  'đường 12 mốc': () => buildSample('line', { table: many(12, (i) => ['T' + (i + 1) + '/2025', 100 + i * 7, 80 + i * 5]), settings: S }),
  'kết hợp 9 quý': () => buildSample('combo', {
    series: [{ name: 'Doanh thu', kind: 'bar' }, { name: 'Lợi nhuận', kind: 'line' }],
    table: Q.map((q, i) => [q, 1400 + i * 50, 250 + i * 20]),
    settings: S,
  }),
  'cột chồng số lẻ': () => buildSample('stackedBar', {
    series: [{ name: 'Dài hạn', kind: 'bar' }, { name: 'Ngắn hạn', kind: 'bar' }, { name: 'Tổng nợ vay', kind: 'total' }],
    table: [['Q4/2024', 89.75, 0, 89.75], ['Q1/2025', 303.37, 1.05, 304.42], ['Q2/2025', 588.98, 2.1, 591.08], ['Q3/2025', 590.82, 0, 590.82], ['Q4/2025', 390, 0, 390], ['Q1/2026', 0, 0, 0]],
    settings: S,
  }),
  'vùng chồng': () => buildSample('stackedArea', { table: Q.map((q, i) => [q, 30 + i, 20 + i * 2, 10 + i]), settings: S }),
  'dải lịch sử': () => ({ ...buildRange(), settings: { ...buildRange().settings, ...S } }),
  'đua thanh': () => build('barRace', {
    series: [{ name: '2020' }, { name: '2021' }, { name: '2022' }],
    table: BANKS.map((b, i) => [b, 100 + i * 10, 120 + i * 9, 140 + i * 8]),
    settings: S,
  }),
  'đường xếp hạng': () => build('lineRank', {
    series: [{ name: '2020' }, { name: '2021' }, { name: '2022' }, { name: '2023' }],
    table: BANKS.slice(0, 6).map((b, i) => [b, 100 + i * 10, 120 - i * 9, 140 + i * 8, 130 - i * 3]),
    settings: S,
  }),
};

describe.skipIf(!browserPath)('Khổ điện thoại 375 px', () => {
  let browser;
  beforeAll(async () => { browser = await launch(); }, 60000);
  afterAll(async () => { if (browser) await browser.close(); });

  for (const [name, make] of Object.entries(SCENARIOS)) {
    it(`${name}: không lỗi, chữ trong khung, không đè nhau`, async () => {
      const c = await openChart(browser, make(), { viewport: { width: 375, height: 700 }, wait: 1800 });
      try {
        expect(c.errors).toEqual([]);
        const boxes = (await readTexts(c.page)).filter((b) => b.size);
        expect(boxes.length).toBeGreaterThan(3);
        const out = boxes.filter((b) => b.x0 < -1 || b.y0 < -1 || b.x1 > c.W + 1 || b.y1 > c.H + 1).map((b) => b.text);
        expect(out, 'chữ tràn khỏi khung: ' + JSON.stringify(boxes.filter((b) => out.includes(b.text)).map((b) => [b.text, Math.round(b.x0), Math.round(b.x1), Math.round(b.y1), c.W, c.H]))).toEqual([]);
        const ov = overlaps(boxes.filter((b) => !b.rotated));
        expect(ov.join(' ; '), 'chữ đè nhau').toBe('');
      } finally { await c.close(); }
    }, 40000);
  }
});
