// All quote pricing logic lives here, in one place (Sections 5 and 6 of the brief).
// Money is handled in whole cents and rounded once per figure to avoid floating-point drift.

const HOSPITAL_PRICES = { None: 0, Basic: 90, Bronze: 120, Silver: 160, Gold: 220 };
const EXTRAS_PRICES = { None: 0, Basic: 25, Standard: 45, Premium: 70 };
const FAMILY_FEE = 30;
const LHC_BASE_AGE = 30;
const LHC_STATEMENT =
  'Lifetime Health Cover loading applies only to hospital cover. It does not apply to extras cover.';

const toCents = (dollars) => Math.round(dollars * 100);
const fromCents = (cents) => cents / 100;
const money = (dollars) =>
  '$' + dollars.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// LHC loading % for ONE applicant. Hospital only.
function lhcLoadingPercent(age, history, hospitalCover) {
  if (hospitalCover === 'None') return 0; // nothing to load
  if (history === 'Yes') return 0; // had cover before
  if (history === 'Not sure') return 0; // unknown: do not apply (a warning is shown instead)
  if (history === 'No' && age > LHC_BASE_AGE) return (age - LHC_BASE_AGE) * 2;
  return 0; // 'No' but age <= 30
}

// `q` is a stored quote row (snake_case columns). applicant2_* may be null for Single.
function calculateQuote(q) {
  const adults = q.cover_type === 'Single' ? 1 : 2;
  const isFamily = q.cover_type === 'Family';
  const hospitalBase = HOSPITAL_PRICES[q.hospital_cover];
  const extrasBase = EXTRAS_PRICES[q.extras_cover];

  const applicants = [{ label: 'Applicant 1', age: q.applicant1_age, history: q.applicant1_cover_history }];
  if (adults === 2) {
    // null checks: applicant 2 is only read for Couple / Family
    applicants.push({
      label: 'Applicant 2',
      age: q.applicant2_age ?? null,
      history: q.applicant2_cover_history ?? null,
    });
  }

  const warnings = [];
  let hospitalCents = 0;
  applicants.forEach((a, i) => {
    a.loadingPercent = lhcLoadingPercent(a.age, a.history, q.hospital_cover);
    // price * (100 + loading) / 100, rounded to the nearest cent
    const cents = Math.round((toCents(hospitalBase) * (100 + a.loadingPercent)) / 100);
    a.hospitalPremium = fromCents(cents);
    hospitalCents += cents;
    if (a.history === 'Not sure') {
      warnings.push(
        `Applicant ${i + 1}: Cover history is unknown — LHC loading has not been applied. This quote may be inaccurate.`
      );
    }
  });

  const extrasCents = toCents(extrasBase) * adults;
  const familyFeeCents = isFamily ? toCents(FAMILY_FEE) : 0;
  const monthlyCents = hospitalCents + extrasCents + familyFeeCents;
  const yearlyBeforeCents = monthlyCents * 12;

  const isYearly = q.payment_frequency === 'Yearly';
  const discountPercent = isYearly ? Number(q.annual_discount) || 0 : 0;
  const discountCents = isYearly ? Math.round((yearlyBeforeCents * discountPercent) / 100) : 0;
  const yearlyAfterCents = isYearly ? yearlyBeforeCents - discountCents : null;

  const r = {
    coverType: q.cover_type,
    adults,
    paymentFrequency: q.payment_frequency,
    hospitalCover: q.hospital_cover,
    extrasCover: q.extras_cover,
    hospitalBasePrice: hospitalBase,
    extrasBasePrice: extrasBase,
    applicants,
    hospitalTotal: fromCents(hospitalCents),
    extrasTotal: fromCents(extrasCents),
    familyFee: fromCents(familyFeeCents),
    monthlyPremium: fromCents(monthlyCents),
    yearlyBeforeDiscount: fromCents(yearlyBeforeCents),
    discountPercent,
    discountAmount: fromCents(discountCents),
    yearlyAfterDiscount: yearlyAfterCents === null ? null : fromCents(yearlyAfterCents),
    finalTotal: fromCents(isYearly ? yearlyAfterCents : monthlyCents),
    finalTotalPeriod: isYearly ? 'year' : 'month',
    warnings,
    lhcStatement: LHC_STATEMENT,
  };
  r.explanation = buildExplanation(r);
  return r;
}

// Plain-English walkthrough of how the numbers were produced.
function buildExplanation(r) {
  const lines = [];
  const who = r.adults === 1 ? '1 adult' : '2 adults';
  lines.push(
    `Cover type is ${r.coverType}, so ${who} ${r.adults === 1 ? 'is' : 'are'} priced.` +
      (r.coverType === 'Family'
        ? ' Children are not priced individually; a flat Family upgrade fee covers them.'
        : '')
  );

  if (r.hospitalCover === 'None') {
    lines.push('No hospital cover was chosen, so the hospital premium is $0.00 and no LHC loading applies.');
  } else {
    lines.push(`Hospital cover (${r.hospitalCover}) costs ${money(r.hospitalBasePrice)} per adult per month before any loading.`);
    r.applicants.forEach((a) => {
      if (a.history === 'Yes') {
        lines.push(`${a.label} (age ${a.age}) has had hospital cover before, so the LHC loading is 0% and their hospital premium is ${money(a.hospitalPremium)}.`);
      } else if (a.history === 'Not sure') {
        lines.push(`${a.label} (age ${a.age}) is not sure about their cover history, so no LHC loading was applied (0%) and their hospital premium is ${money(a.hospitalPremium)}.`);
      } else if (a.loadingPercent > 0) {
        lines.push(`${a.label} (age ${a.age}) has no prior hospital cover and is over 30, so loading = (${a.age} − 30) × 2% = ${a.loadingPercent}%. ${money(r.hospitalBasePrice)} × ${(1 + a.loadingPercent / 100).toFixed(2)} = ${money(a.hospitalPremium)}.`);
      } else {
        lines.push(`${a.label} (age ${a.age}) has no prior hospital cover but is 30 or under, so the LHC loading is 0% and their hospital premium is ${money(a.hospitalPremium)}.`);
      }
    });
    lines.push(`Hospital total = ${r.applicants.map((a) => money(a.hospitalPremium)).join(' + ')} = ${money(r.hospitalTotal)}.`);
  }

  if (r.extrasCover === 'None') {
    lines.push('No extras cover was chosen, so the extras premium is $0.00.');
  } else {
    lines.push(`Extras cover (${r.extrasCover}) is ${money(r.extrasBasePrice)} × ${r.adults} adult${r.adults > 1 ? 's' : ''} = ${money(r.extrasTotal)}. LHC loading is never applied to extras.`);
  }

  if (r.coverType === 'Family') lines.push(`The Family upgrade fee of ${money(r.familyFee)} per month is added once.`);

  lines.push(`Monthly premium = ${money(r.hospitalTotal)} (hospital) + ${money(r.extrasTotal)} (extras)${r.coverType === 'Family' ? ` + ${money(r.familyFee)} (family fee)` : ''} = ${money(r.monthlyPremium)}.`);
  lines.push(`Yearly premium before discount = ${money(r.monthlyPremium)} × 12 = ${money(r.yearlyBeforeDiscount)}.`);

  if (r.paymentFrequency === 'Yearly') {
    lines.push(`You chose to pay yearly, so the ${r.discountPercent}% annual-payment discount applies: ${money(r.yearlyBeforeDiscount)} × (1 − ${r.discountPercent / 100}) = ${money(r.yearlyAfterDiscount)}.`);
  } else {
    lines.push('You chose to pay monthly, so the annual-payment discount does not apply.');
  }
  return lines;
}

module.exports = {
  HOSPITAL_PRICES, EXTRAS_PRICES, FAMILY_FEE, LHC_STATEMENT,
  lhcLoadingPercent, calculateQuote, money,
};
