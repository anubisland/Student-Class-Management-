const { sanitizeData, safeColor, isSafeId } = require('../sanitize.js');

describe('sanitize.js', () => {
  test('safeColor keeps hex colors and replaces anything else', () => {
    expect(safeColor('#EC4899')).toBe('#EC4899');
    expect(safeColor('red;background:url(x)')).toBe('#3B82F6');
    expect(safeColor(undefined)).toBe('#3B82F6');
  });

  test('isSafeId accepts generated ids and rejects markup', () => {
    expect(isSafeId('child_1700000000000')).toBe(true);
    expect(isSafeId(1700000000000.123)).toBe(true);
    expect(isSafeId("x');alert(1);//")).toBe(false);
    expect(isSafeId('"><img src=x>')).toBe(false);
  });

  test('valid data passes through with nothing dropped', () => {
    const { data, dropped } = sanitizeData({
      settings: { familyName: 'F', currency: 'EGP' },
      children: [{ id: 'kareem', name: 'K', color: '#3B82F6' }],
      activities: [{ id: 'act_1', childId: 'kareem', name: 'A', price: 5 }],
      classes: { kareem: [{ id: 12, childId: 'kareem', activityId: 'act_1' }] },
      schedules: { kareem: [{ id: 13, childId: 'kareem', day: 'monday', time: '16:00' }] },
    });
    expect(dropped).toBe(0);
    expect(data.children).toHaveLength(1);
    expect(data.classes.kareem).toHaveLength(1);
    expect(data.schedules.kareem).toHaveLength(1);
    expect(data.settings.currency).toBe('EGP');
  });

  test('hostile entries are dropped and counted', () => {
    const { data, dropped } = sanitizeData({
      settings: { currency: '<img src=x onerror=alert(1)>' },
      children: [{ id: "a');alert(1);//", name: 'x' }, { id: 'ok', color: 'url(javascript:x)' }],
      activities: [{ id: '"><svg onload=alert(1)>' }],
      classes: { '"><b>': [{ id: 1 }] },
      schedules: { ok: [{ id: 2, day: '<script>' }] },
    });
    expect(dropped).toBe(4);
    expect(data.children).toEqual([{ id: 'ok', color: '#3B82F6' }]);
    expect(data.activities).toEqual([]);
    expect(data.classes).toEqual({});
    expect(data.schedules.ok).toEqual([]);
    expect(data.settings.currency).toBe('$');
  });
});
