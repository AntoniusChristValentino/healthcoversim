// Plain-Node tests (no extra dependencies):  npm test
// Covers the calculation (incl. the Section 7 worked example), validation, and the API-level
// database logic. Uses Node's built-in node:sqlite for an in-memory DB so no install is needed.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { calculateQuote, lhcLoadingPercent, LHC_STATEMENT } = require('./calc');
const { validateQuoteInput } = require('./validate');

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('  ok -', name); };

const base = {
  customer_name: 'T', cover_type: 'Single', applicant1_age: 40, applicant1_cover_history: 'No',
  applicant2_age: null, applicant2_cover_history: null, hospital_cover: 'Silver',
  extras_cover: 'Standard', payment_frequency: 'Monthly', annual_discount: 0, notes: null,
};

console.log('Calculation');
t('Section 7 worked example', () => {
  const r = calculateQuote({ ...base, cover_type: 'Family', applicant2_age: 35, applicant2_cover_history: 'Yes',
    payment_frequency: 'Yearly', annual_discount: 5 });
  assert.equal(r.applicants[0].loadingPercent, 20);
  assert.equal(r.applicants[0].hospitalPremium, 192);
  assert.equal(r.applicants[1].loadingPercent, 0);
  assert.equal(r.hospitalTotal, 352);
  assert.equal(r.extrasTotal, 90);
  assert.equal(r.familyFee, 30);
  assert.equal(r.monthlyPremium, 472);
  assert.equal(r.yearlyBeforeDiscount, 5664);
  assert.equal(r.yearlyAfterDiscount, 5380.8);
  assert.equal(r.lhcStatement, LHC_STATEMENT);
});
t('LHC rules', () => {
  assert.equal(lhcLoadingPercent(40, 'No', 'Silver'), 20);
  assert.equal(lhcLoadingPercent(30, 'No', 'Silver'), 0);
  assert.equal(lhcLoadingPercent(31, 'No', 'Silver'), 2);
  assert.equal(lhcLoadingPercent(40, 'Yes', 'Silver'), 0);
  assert.equal(lhcLoadingPercent(40, 'Not sure', 'Silver'), 0);
  assert.equal(lhcLoadingPercent(40, 'No', 'None'), 0);
});
t('extras-only is never loaded', () => {
  const r = calculateQuote({ ...base, hospital_cover: 'None' });
  assert.equal(r.hospitalTotal, 0); assert.equal(r.monthlyPremium, 45);
});
t('Single has no family fee / one adult', () => {
  const r = calculateQuote(base); // 160*1.2 + 45
  assert.equal(r.monthlyPremium, 237); assert.equal(r.familyFee, 0);
});
t('Couple counts two adults, no family fee', () => {
  const r = calculateQuote({ ...base, cover_type: 'Couple', applicant2_age: 30, applicant2_cover_history: 'No' });
  assert.equal(r.monthlyPremium, 192 + 160 + 90);
});
t('monthly payer gets no discount even if a % is stored', () => {
  const r = calculateQuote({ ...base, annual_discount: 10 });
  assert.equal(r.yearlyAfterDiscount, null); assert.equal(r.discountPercent, 0);
  assert.equal(r.finalTotal, r.monthlyPremium);
});
t('Not sure warns per applicant', () => {
  const r = calculateQuote({ ...base, cover_type: 'Couple', applicant1_cover_history: 'Not sure',
    applicant2_age: 50, applicant2_cover_history: 'Not sure' });
  assert.equal(r.warnings.length, 2);
  assert.ok(r.warnings[0].startsWith('Applicant 1: Cover history is unknown'));
  assert.ok(r.warnings[1].startsWith('Applicant 2:'));
});
t('Couple with null applicant 2 does not crash', () => {
  assert.doesNotThrow(() => calculateQuote({ ...base, cover_type: 'Couple' }));
});

console.log('Validation');
const good = { ...base, applicant1_age: '40' };
const bad = (patch) => validateQuoteInput({ ...good, ...patch }).errors;
t('valid single passes', () => assert.deepEqual(validateQuoteInput(good).errors, {}));
t('missing name', () => assert.ok(bad({ customer_name: '  ' }).customer_name));
t('bad ages', () => {
  for (const a of [17, 101, 0, -5, 'abc', 30.5, null, '']) assert.ok(bad({ applicant1_age: a }).applicant1_age, String(a));
});
t('discount out of range', () => {
  assert.ok(bad({ annual_discount: -1 }).annual_discount);
  assert.ok(bad({ annual_discount: 10.5 }).annual_discount);
  assert.ok(bad({ annual_discount: 'x' }).annual_discount);
  assert.deepEqual(bad({ annual_discount: 10 }), {});
});
t('couple/family require applicant 2', () => {
  for (const c of ['Couple', 'Family']) {
    const e = bad({ cover_type: c });
    assert.ok(e.applicant2_age && e.applicant2_cover_history);
  }
  assert.deepEqual(bad({ cover_type: 'Couple', applicant2_age: 33, applicant2_cover_history: 'Yes' }), {});
});
t('single drops applicant 2 data', () => {
  const v = validateQuoteInput({ ...good, applicant2_age: 33, applicant2_cover_history: 'Yes' }).value;
  assert.equal(v.applicant2_age, null); assert.equal(v.applicant2_cover_history, null);
});
t('bad enums / both covers None / non-object body', () => {
  assert.ok(bad({ hospital_cover: 'Platinum' }).hospital_cover);
  assert.ok(bad({ cover_type: 'Group' }).cover_type);
  assert.ok(bad({ hospital_cover: 'None', extras_cover: 'None' }).hospital_cover);
  assert.ok(validateQuoteInput(null).errors.body);
  assert.ok(validateQuoteInput([]).errors.body);
});

console.log('Database + schema (node:sqlite, in-memory)');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(':memory:');
db.exec(fs.readFileSync(path.join(__dirname, 'init.sql'), 'utf8'));
db.exec(fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8'));
t('seed row 1 reproduces the worked example from stored data', () => {
  const r = calculateQuote(db.prepare('SELECT * FROM quotes WHERE id = 1').get());
  assert.equal(r.monthlyPremium, 472); assert.equal(r.yearlyAfterDiscount, 5380.8);
});
t('schema CHECKs reject bad data even if validation is bypassed', () => {
  assert.throws(() => db.prepare("INSERT INTO quotes (customer_name,cover_type,applicant1_age,applicant1_cover_history,hospital_cover,extras_cover,payment_frequency) VALUES ('x','Single',5,'No','Gold','None','Monthly')").run());
});
t('seed Single row has NULL applicant 2 and calculates', () => {
  const row = db.prepare('SELECT * FROM quotes WHERE id = 2').get();
  assert.equal(row.applicant2_age, null);
  assert.equal(calculateQuote(row).monthlyPremium, 220);
});

console.log(`\nAll ${passed} checks passed.`);
