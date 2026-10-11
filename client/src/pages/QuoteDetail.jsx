import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { go } from '../nav.js';
import { money } from '../format.js';

export default function QuoteDetail({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(id).then(setData).catch((e) => setError(e.message));
  }, [id]);

  async function remove() {
    if (!window.confirm('Delete this quote? This cannot be undone.')) return;
    try { await api.remove(id); go('/'); } catch (e) { setError(e.message); }
  }

  if (error) return <div className="alert alert-error">{error} <a href="#/">Back to quotes</a></div>;
  if (!data) return <p>Loading…</p>;

  const { quote: q, breakdown: b } = data;
  const yearly = b.paymentFrequency === 'Yearly';

  return (
    <article>
      <div className="card">
        <div className="title-row">
          <div>
            <h1>{q.customer_name}</h1>
            <p className="muted">Quote #{q.id} · {q.cover_type} cover · pays {q.payment_frequency.toLowerCase()} · created {q.created_at}</p>
          </div>
          <div className="actions">
            <a className="btn" href="#/">← All quotes</a>
            <a className="btn btn-primary" href={`#/quotes/${q.id}/edit`}>Edit</a>
            <button className="btn btn-danger" onClick={remove}>Delete</button>
          </div>
        </div>

        {b.warnings.map((w) => <div key={w} className="alert alert-warn" role="alert">⚠ {w}</div>)}

        <div className="summary">
          <div className="stat"><span>Estimated monthly premium</span><strong>{money(b.monthlyPremium)}</strong></div>
          <div className="stat"><span>Yearly premium before discount</span><strong>{money(b.yearlyBeforeDiscount)}</strong></div>
          {yearly && <div className="stat stat-final"><span>Yearly premium after {b.discountPercent}% discount</span><strong>{money(b.yearlyAfterDiscount)}</strong></div>}
        </div>
        <p className="muted">
          {yearly
            ? `Paying yearly: the ${b.discountPercent}% annual-payment discount is taken off the yearly total, saving ${money(b.discountAmount)}.`
            : 'Paying monthly: the annual-payment discount is not applied.'}
        </p>
      </div>

      <div className="card">
        <h2>Premium breakdown (per month)</h2>
        <table className="breakdown">
          <tbody>
            <tr><td>Hospital premium ({b.hospitalCover})</td><td className="num">{money(b.hospitalTotal)}</td></tr>
            <tr><td>Extras premium ({b.extrasCover} × {b.adults} adult{b.adults > 1 ? 's' : ''})</td><td className="num">{money(b.extrasTotal)}</td></tr>
            {b.coverType === 'Family' && <tr><td>Family upgrade fee</td><td className="num">{money(b.familyFee)}</td></tr>}
            <tr className="total"><td>Monthly premium</td><td className="num">{money(b.monthlyPremium)}</td></tr>
            <tr><td>Yearly before discount (× 12)</td><td className="num">{money(b.yearlyBeforeDiscount)}</td></tr>
            {yearly && <tr><td>Annual-payment discount ({b.discountPercent}%)</td><td className="num">−{money(b.discountAmount)}</td></tr>}
            <tr className="total final">
              <td>Final total ({yearly ? 'per year' : 'per month'})</td>
              <td className="num">{money(b.finalTotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>Lifetime Health Cover (LHC) loading</h2>
        <table>
          <thead><tr><th>Applicant</th><th>Age</th><th>Cover history</th><th className="num">LHC loading</th><th className="num">Hospital premium / month</th></tr></thead>
          <tbody>
            {b.applicants.map((a) => (
              <tr key={a.label}>
                <td>{a.label}</td><td>{a.age}</td><td>{a.history}</td>
                <td className="num">{a.loadingPercent}%</td><td className="num">{money(a.hospitalPremium)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="statement">{b.lhcStatement}</p>
      </div>

      <div className="card">
        <h2>How this quote was calculated</h2>
        <ol className="explain">{b.explanation.map((line, i) => <li key={i}>{line}</li>)}</ol>
        {q.notes && <><h3>Notes</h3><p>{q.notes}</p></>}
      </div>
    </article>
  );
}
