// Backend validation. Returns { errors, value }. If `errors` is non-empty, do not calculate or save.
const COVER_TYPES = ['Single', 'Couple', 'Family'];
const HISTORIES = ['Yes', 'No', 'Not sure'];
const HOSPITAL = ['None', 'Basic', 'Bronze', 'Silver', 'Gold'];
const EXTRAS = ['None', 'Basic', 'Standard', 'Premium'];
const FREQUENCIES = ['Monthly', 'Yearly'];
const MIN_AGE = 18, MAX_AGE = 100, MAX_DISCOUNT = 10;

const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

// Accepts numbers or numeric strings; returns NaN for anything else.
function toNumber(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v.trim() !== '') return Number(v);
  return NaN;
}

function checkAge(raw, label, errors, key) {
  if (isBlank(raw)) { errors[key] = `${label} age is required.`; return null; }
  const n = toNumber(raw);
  if (!Number.isInteger(n)) { errors[key] = `${label} age must be a whole number.`; return null; }
  if (n < MIN_AGE || n > MAX_AGE) { errors[key] = `${label} age must be between ${MIN_AGE} and ${MAX_AGE}.`; return null; }
  return n;
}

function checkOneOf(raw, allowed, label, errors, key) {
  if (isBlank(raw)) { errors[key] = `${label} is required.`; return null; }
  if (!allowed.includes(raw)) { errors[key] = `${label} must be one of: ${allowed.join(', ')}.`; return null; }
  return raw;
}

function validateQuoteInput(body) {
  const errors = {};
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: { body: 'Request body must be a JSON object.' }, value: null };
  }

  let customerName = null;
  if (isBlank(body.customer_name) || typeof body.customer_name !== 'string') errors.customer_name = 'Customer name is required.';
  else if (body.customer_name.trim().length > 100) errors.customer_name = 'Customer name must be 100 characters or fewer.';
  else customerName = body.customer_name.trim();

  const coverType = checkOneOf(body.cover_type, COVER_TYPES, 'Cover type', errors, 'cover_type');
  const a1Age = checkAge(body.applicant1_age, 'Applicant 1', errors, 'applicant1_age');
  const a1Hist = checkOneOf(body.applicant1_cover_history, HISTORIES, 'Applicant 1 hospital cover history', errors, 'applicant1_cover_history');

  // Applicant 2 is required (and only stored) for Couple / Family.
  let a2Age = null, a2Hist = null;
  if (coverType === 'Couple' || coverType === 'Family') {
    a2Age = checkAge(body.applicant2_age, 'Applicant 2', errors, 'applicant2_age');
    a2Hist = checkOneOf(body.applicant2_cover_history, HISTORIES, 'Applicant 2 hospital cover history', errors, 'applicant2_cover_history');
  }

  const hospital = checkOneOf(body.hospital_cover, HOSPITAL, 'Hospital cover level', errors, 'hospital_cover');
  const extras = checkOneOf(body.extras_cover, EXTRAS, 'Extras cover level', errors, 'extras_cover');
  if (hospital === 'None' && extras === 'None') {
    errors.hospital_cover = 'Choose at least one of hospital cover or extras cover.';
  }
  const frequency = checkOneOf(body.payment_frequency, FREQUENCIES, 'Payment frequency', errors, 'payment_frequency');

  let discount = 0;
  if (!isBlank(body.annual_discount)) {
    const d = toNumber(body.annual_discount);
    if (!Number.isFinite(d)) errors.annual_discount = 'Annual discount must be a number.';
    else if (d < 0 || d > MAX_DISCOUNT) errors.annual_discount = `Annual discount must be between 0% and ${MAX_DISCOUNT}%.`;
    else discount = d;
  }

  let notes = null;
  if (!isBlank(body.notes)) {
    if (typeof body.notes !== 'string') errors.notes = 'Notes must be text.';
    else if (body.notes.length > 1000) errors.notes = 'Notes must be 1000 characters or fewer.';
    else notes = body.notes.trim();
  }

  if (Object.keys(errors).length) return { errors, value: null };
  return {
    errors,
    value: {
      customer_name: customerName, cover_type: coverType,
      applicant1_age: a1Age, applicant1_cover_history: a1Hist,
      applicant2_age: a2Age, applicant2_cover_history: a2Hist,
      hospital_cover: hospital, extras_cover: extras,
      payment_frequency: frequency, annual_discount: discount, notes,
    },
  };
}

module.exports = { validateQuoteInput };
