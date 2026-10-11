import React from 'react';
import { COVER_TYPES, HISTORIES, HOSPITAL, EXTRAS } from '../validation.js';

function Field({ id, label, error, hint, children }) {
  return (
    <div className={'field' + (error ? ' has-error' : '')}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <small className="hint">{hint}</small>}
      {error && <small className="error" role="alert">{error}</small>}
    </div>
  );
}

const Options = ({ items, placeholder }) => (
  <>
    {placeholder && <option value="">{placeholder}</option>}
    {items.map((x) => <option key={x} value={x}>{x}</option>)}
  </>
);

export default function QuoteFormFields({ form, errors, set }) {
  const multi = form.cover_type === 'Couple' || form.cover_type === 'Family';
  const bind = (name) => ({ id: name, name, value: form[name], onChange: (e) => set(name, e.target.value) });

  return (
    <>
      <fieldset>
        <legend>Customer &amp; cover</legend>
        <Field id="customer_name" label="Customer name" error={errors.customer_name}>
          <input type="text" maxLength={100} {...bind('customer_name')} />
        </Field>
        <Field id="cover_type" label="Cover type" error={errors.cover_type}
          hint={form.cover_type === 'Family' ? 'Family = 2 adults + a flat $30/month upgrade fee (children are not priced individually).' : undefined}>
          <select {...bind('cover_type')}><Options items={COVER_TYPES} /></select>
        </Field>
      </fieldset>

      <fieldset>
        <legend>Applicant 1</legend>
        <div className="row">
          <Field id="applicant1_age" label="Age (18–100)" error={errors.applicant1_age}>
            <input type="number" min="18" max="100" step="1" inputMode="numeric" {...bind('applicant1_age')} />
          </Field>
          <Field id="applicant1_cover_history" label="Hospital cover history" error={errors.applicant1_cover_history}>
            <select {...bind('applicant1_cover_history')}><Options items={HISTORIES} placeholder="Select…" /></select>
          </Field>
        </div>
      </fieldset>

      {/* Conditional rendering: Applicant 2 only exists for Couple / Family */}
      {multi && (
        <fieldset>
          <legend>Applicant 2</legend>
          <div className="row">
            <Field id="applicant2_age" label="Age (18–100)" error={errors.applicant2_age}>
              <input type="number" min="18" max="100" step="1" inputMode="numeric" {...bind('applicant2_age')} />
            </Field>
            <Field id="applicant2_cover_history" label="Hospital cover history" error={errors.applicant2_cover_history}>
              <select {...bind('applicant2_cover_history')}><Options items={HISTORIES} placeholder="Select…" /></select>
            </Field>
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend>Cover levels</legend>
        <div className="row">
          <Field id="hospital_cover" label="Hospital cover level" error={errors.hospital_cover}>
            <select {...bind('hospital_cover')}><Options items={HOSPITAL} placeholder="Select…" /></select>
          </Field>
          <Field id="extras_cover" label="Extras cover level" error={errors.extras_cover}>
            <select {...bind('extras_cover')}><Options items={EXTRAS} placeholder="Select…" /></select>
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend>Payment</legend>
        <div className="row">
          <Field id="payment_frequency" label="Payment frequency" error={errors.payment_frequency}>
            <select {...bind('payment_frequency')}><Options items={['Monthly', 'Yearly']} /></select>
          </Field>
          <Field id="annual_discount" label="Annual-payment discount % (0–10)" error={errors.annual_discount}
            hint={form.payment_frequency === 'Monthly' ? 'Only used when paying Yearly.' : '3–8% is typical.'}>
            <input type="number" min="0" max="10" step="0.5" inputMode="decimal" {...bind('annual_discount')} />
          </Field>
        </div>
        <Field id="notes" label="Notes (optional)" error={errors.notes}>
          <textarea rows={3} maxLength={1000} {...bind('notes')} />
        </Field>
      </fieldset>
    </>
  );
}
