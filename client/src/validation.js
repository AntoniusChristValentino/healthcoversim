// Frontend validation (mirrors the backend rules so users get instant feedback).
export const COVER_TYPES = ['Single', 'Couple', 'Family'];
export const HISTORIES = ['Yes', 'No', 'Not sure'];
export const HOSPITAL = ['None', 'Basic', 'Bronze', 'Silver', 'Gold'];
export const EXTRAS = ['None', 'Basic', 'Standard', 'Premium'];

export const emptyForm = {
  customer_name: '', cover_type: 'Single',
  applicant1_age: '', applicant1_cover_history: '',
  applicant2_age: '', applicant2_cover_history: '',
  hospital_cover: '', extras_cover: '',
  payment_frequency: 'Monthly', annual_discount: '0', notes: '',
};

function ageError(value, label) {
  if (String(value).trim() === '') return `${label} age is required.`;
  const n = Number(value);
  if (!Number.isInteger(n)) return `${label} age must be a whole number.`;
  if (n < 18 || n > 100) return `${label} age must be between 18 and 100.`;
  return null;
}

// Returns an object of { field: message }. Empty object = valid.
export function validateForm(f) {
  const e = {};
  if (!f.customer_name.trim()) e.customer_name = 'Customer name is required.';
  if (!f.cover_type) e.cover_type = 'Cover type is required.';

  const a1 = ageError(f.applicant1_age, 'Applicant 1');
  if (a1) e.applicant1_age = a1;
  if (!f.applicant1_cover_history) e.applicant1_cover_history = 'Applicant 1 hospital cover history is required.';

  if (f.cover_type === 'Couple' || f.cover_type === 'Family') {
    const a2 = ageError(f.applicant2_age, 'Applicant 2');
    if (a2) e.applicant2_age = a2;
    if (!f.applicant2_cover_history) e.applicant2_cover_history = 'Applicant 2 hospital cover history is required.';
  }

  if (!f.hospital_cover) e.hospital_cover = 'Hospital cover level is required.';
  if (!f.extras_cover) e.extras_cover = 'Extras cover level is required.';
  if (f.hospital_cover === 'None' && f.extras_cover === 'None') {
    e.hospital_cover = 'Choose at least one of hospital cover or extras cover.';
  }
  if (!f.payment_frequency) e.payment_frequency = 'Payment frequency is required.';

  if (String(f.annual_discount).trim() !== '') {
    const d = Number(f.annual_discount);
    if (!Number.isFinite(d)) e.annual_discount = 'Annual discount must be a number.';
    else if (d < 0 || d > 10) e.annual_discount = 'Annual discount must be between 0% and 10%.';
  }
  if (f.notes.length > 1000) e.notes = 'Notes must be 1000 characters or fewer.';
  return e;
}

// Form state -> API payload
export function toPayload(f) {
  const multi = f.cover_type === 'Couple' || f.cover_type === 'Family';
  return {
    customer_name: f.customer_name.trim(),
    cover_type: f.cover_type,
    applicant1_age: Number(f.applicant1_age),
    applicant1_cover_history: f.applicant1_cover_history,
    applicant2_age: multi ? Number(f.applicant2_age) : null,
    applicant2_cover_history: multi ? f.applicant2_cover_history : null,
    hospital_cover: f.hospital_cover,
    extras_cover: f.extras_cover,
    payment_frequency: f.payment_frequency,
    annual_discount: f.annual_discount === '' ? 0 : Number(f.annual_discount),
    notes: f.notes.trim() || null,
  };
}

// Stored quote row -> form state (for the edit page)
export function fromQuote(q) {
  const s = (v) => (v === null || v === undefined ? '' : String(v));
  return {
    customer_name: q.customer_name, cover_type: q.cover_type,
    applicant1_age: s(q.applicant1_age), applicant1_cover_history: q.applicant1_cover_history,
    applicant2_age: s(q.applicant2_age), applicant2_cover_history: s(q.applicant2_cover_history),
    hospital_cover: q.hospital_cover, extras_cover: q.extras_cover,
    payment_frequency: q.payment_frequency, annual_discount: s(q.annual_discount), notes: s(q.notes),
  };
}
