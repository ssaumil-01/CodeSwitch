const { annotate, toConvertedText } = require('../src/utils/annotate');

// A tiny fake "database" so these tests stay pure and fast.
const S = (oldCode, oldSection, newCode, newSection) => ({ oldCode, oldSection, newCode, newSection });
const SECTIONS = [
  S('IPC', '302', 'BNS', '103(1)'),
  S('IPC', '307', 'BNS', '109'),
  S('IPC', '34', 'BNS', '3(5)'),
  S('IPC', '420', 'BNS', '318(4)'),
  S('IPC', '498A', 'BNS', '85'),
  S('IPC', '304B', 'BNS', '80'),
  S('IPC', '376', 'BNS', '64'),
  S('IPC', '377', 'BNS', null),
  S('CrPC', '438', 'BNSS', '482'),
  S('CrPC', '154', 'BNSS', '173'),
  S('IEA', '65B', 'BSA', '63'),
  S('IEA', '32', 'BSA', '26'),
];

const refs = (text) => annotate(text, SECTIONS).filter((s) => s.type === 'ref');
const keys = (text) => refs(text).map((r) => `${r.oldCode} ${r.oldSection}`);

describe('single-section citation styles (IPC)', () => {
  test.each([
    ['Section 420 IPC', 'Section 420 IPC'],
    ['section 420 of IPC', 'section 420 of IPC'],
    ['Section 420 of the Indian Penal Code', 'Section 420 of the Indian Penal Code'],
    ['Section 420 of the Indian Penal Code, 1860', 'Section 420 of the Indian Penal Code, 1860'],
    ['S. 420 IPC', 'S. 420 IPC'],
    ['Sec. 420 IPC', 'Sec. 420 IPC'],
    ['u/s 420 IPC', 'u/s 420 IPC'],
    ['U/S 420 I.P.C.', 'U/S 420 I.P.C.'],
    ['SECTION 420 ipc', 'SECTION 420 ipc'],
    ['charged under 420 IPC today', '420 IPC'],
  ])('%s', (input, expectedValue) => {
    const r = refs(input);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ value: expectedValue, oldCode: 'IPC', oldSection: '420' });
    expect(r[0].match.newSection).toBe('318(4)');
  });
});

describe('multiple sections in one citation', () => {
  test('Sections 302/34 IPC', () => {
    const r = refs('Sections 302/34 IPC');
    expect(r.map((x) => x.oldSection)).toEqual(['302', '34']);
    expect(r.map((x) => x.value)).toEqual(['Sections 302', '34 IPC']);
    expect(r[0].group).toBe(r[1].group);
  });

  test('Sections 302, 307 and 34 IPC', () => {
    expect(keys('Sections 302, 307 and 34 IPC')).toEqual(['IPC 302', 'IPC 307', 'IPC 34']);
  });

  test('ss. 302 and 34 IPC', () => {
    expect(keys('ss. 302 and 34 IPC')).toEqual(['IPC 302', 'IPC 34']);
  });

  test('u/s 302 r/w 34 IPC and "read with Section"', () => {
    expect(keys('u/s 302 r/w 34 IPC')).toEqual(['IPC 302', 'IPC 34']);
    expect(keys('Section 302 read with Section 34 of the IPC')).toEqual(['IPC 302', 'IPC 34']);
  });

  test('Sections 302 & 307, IPC', () => {
    expect(keys('Sections 302 & 307, IPC')).toEqual(['IPC 302', 'IPC 307']);
  });
});

describe('letter suffixes and sub-sections', () => {
  test('498A IPC and 304B IPC', () => {
    expect(keys('offences under 498A IPC and 304B IPC')).toEqual(['IPC 498A', 'IPC 304B']);
  });

  test('lower-case suffix is normalised', () => {
    expect(refs('Section 498a IPC')[0]).toMatchObject({ oldSection: '498A', match: { newSection: '85' } });
  });

  test('sub-section is kept in the text but matched on the base section', () => {
    const r = refs('Section 376(2) IPC');
    expect(r[0]).toMatchObject({ value: 'Section 376(2) IPC', oldSection: '376', match: { newSection: '64' } });
  });
});

describe('CrPC and Evidence Act', () => {
  test.each([
    ['Section 438 CrPC'],
    ['Section 438 Cr.P.C.'],
    ['Section 438 Cr. P.C.'],
    ['Section 438 of the Code of Criminal Procedure, 1973'],
    ['u/s 438 Criminal Procedure Code'],
  ])('%s', (input) => {
    expect(refs(input)[0]).toMatchObject({ oldCode: 'CrPC', oldSection: '438', match: { newSection: '482' } });
  });

  test.each([['Section 65B of the Evidence Act'], ['Section 65B IEA'], ['S. 65B Indian Evidence Act, 1872'], ['s. 65B I.E.A.']])(
    '%s',
    (input) => {
      expect(refs(input)[0]).toMatchObject({ oldCode: 'IEA', oldSection: '65B', match: { newSection: '63' } });
    },
  );

  test('the same number in different acts maps to different sections', () => {
    const r = refs('Section 32 Evidence Act and Section 302 IPC');
    expect(r.map((x) => `${x.oldCode} ${x.oldSection}`)).toEqual(['IEA 32', 'IPC 302']);
  });
});

describe('things that must NOT match', () => {
  test.each([
    ['dates', 'The incident occurred on 12.03.2020 at 9 pm.'],
    ['money', 'The complainant paid Rs. 420 and later Rs. 34,000.'],
    ['paragraph numbers', 'As held in paragraph 34 of the judgment, see para 302.'],
    ['bare section with no act', 'Section 420 was discussed at length.'],
    ['other acts', 'Section 420 of the Companies Act and Section 34 of the Arbitration Act.'],
    ['years before an act name', 'In 2019 IPC amendments were debated.'],
    ['"i.e. a" is not the Evidence Act', 'Section 3 i.e. a definition clause.'],
    ['number glued to letters', 'Model 34IPC was released.'],
  ])('%s', (_label, input) => {
    expect(refs(input)).toHaveLength(0);
  });

  test('FIR numbers are not taken as sections, but the real citation is', () => {
    expect(keys('FIR No. 123/2021 u/s 379 IPC')).toEqual(['IPC 379']);
    expect(keys('Crime No. 45/21 under Section 420 IPC')).toEqual(['IPC 420']);
  });
});

describe('unmatched refs, segments and converted text', () => {
  test('unknown section is still a ref with match null', () => {
    const r = refs('Section 999 IPC');
    expect(r).toHaveLength(1);
    expect(r[0].match).toBeNull();
  });

  test('joining segments reproduces the original text exactly', () => {
    const text = 'Accused booked u/s 302/34 IPC on 1.1.2020; bail under Section 438 Cr.P.C. was refused. Rs. 500 fine.';
    const segs = annotate(text, SECTIONS);
    expect(segs.map((s) => s.value).join('')).toBe(text);
    expect(segs.filter((s) => s.type === 'ref')).toHaveLength(3);
  });

  test('empty or citation-free text gives a single text segment', () => {
    expect(annotate('', SECTIONS)).toEqual([]);
    expect(annotate('No citations here.', SECTIONS)).toEqual([{ type: 'text', value: 'No citations here.' }]);
  });

  test('converted text appends the new section after each citation', () => {
    const conv = (t) => toConvertedText(annotate(t, SECTIONS));
    expect(conv('Section 420 IPC')).toBe('Section 420 IPC [now BNS 318(4)]');
    expect(conv('Sections 302/34 IPC were invoked.')).toBe('Sections 302/34 IPC [now BNS 103(1), BNS 3(5)] were invoked.');
    expect(conv('Section 377 IPC')).toBe('Section 377 IPC [IPC 377: repealed]');
    expect(conv('Sections 302/999 IPC')).toBe('Sections 302/999 IPC [now BNS 103(1); IPC 999: no mapping found]');
  });
});
