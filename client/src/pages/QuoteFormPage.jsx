import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { go } from '../nav.js';
import QuoteFormFields from '../components/QuoteFormFields.jsx';
import { emptyForm, validateForm, toPayload, fromQuote } from '../validation.js';

// Used for both the "new quote" page and the "edit quote" page.
export default function QuoteFormPage({ mode, id }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (mode !== 'edit') return;
    api.get(id)
      .then(({ quote }) => setForm(fromQuote(quote)))
      .catch((e) => setServerError(e.message))
      .finally(() => setLoading(false));
  }, [mode, id]);

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  async function onSubmit(ev) {
    ev.preventDefault();
    setServerError('');
    const found = validateForm(form);
    setErrors(found);
    if (Object.keys(found).length) {
      setServerError('Please fix the highlighted fields. No quote was calculated.');
      return;
    }
    setSaving(true);
    try {
      const payload = toPayload(form);
      const saved = mode === 'edit' ? await api.update(id, payload) : await api.create(payload);
      go(`/quotes/${saved.quote.id}`);
    } catch (e) {
      setErrors(e.fieldErrors || {});
      setServerError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Loading…</p>;
  if (mode === 'edit' && serverError && !form.customer_name) {
    return <p className="alert alert-error">{serverError} <a href="#/">Back to quotes</a></p>;
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card">
      <h1>{mode === 'edit' ? `Edit quote #${id}` : 'New quote'}</h1>
      {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
      <QuoteFormFields form={form} errors={errors} set={set} />
      <div className="actions">
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : mode === 'edit' ? 'Update quote' : 'Calculate & save quote'}
        </button>
        <a className="btn" href={mode === 'edit' ? `#/quotes/${id}` : '#/'}>Cancel</a>
      </div>
    </form>
  );
}
