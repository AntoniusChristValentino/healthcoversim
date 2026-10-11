import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from '../format.js';

export default function QuoteList() {
  const [quotes, setQuotes] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.list().then(setQuotes).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function remove(q) {
    if (!window.confirm(`Delete the quote for ${q.customer_name}? This cannot be undone.`)) return;
    try { await api.remove(q.id); load(); } catch (e) { setError(e.message); }
  }

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!quotes) return <p>Loading…</p>;

  return (
    <section className="card">
      <h1>Quotes</h1>
      {quotes.length === 0 ? (
        <p>No quotes yet. <a href="#/new">Create your first quote</a>.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Customer</th><th>Cover</th><th>Hospital / Extras</th><th>Pays</th>
                <th className="num">Monthly</th><th className="num">Yearly (before discount)</th>
                <th className="num">Yearly (after discount)</th><th></th>
              </tr>
            </thead>
            <tbody>
              {quotes.map((q) => (
                <tr key={q.id}>
                  <td>{q.id}</td>
                  <td><a href={`#/quotes/${q.id}`}>{q.customer_name}</a>{q.hasWarnings && <span className="badge" title="History unknown — quote may be inaccurate"> ⚠</span>}</td>
                  <td>{q.cover_type}</td>
                  <td>{q.hospital_cover} / {q.extras_cover}</td>
                  <td>{q.payment_frequency}</td>
                  <td className="num">{money(q.monthlyPremium)}</td>
                  <td className="num">{money(q.yearlyBeforeDiscount)}</td>
                  <td className="num">{q.payment_frequency === 'Yearly' ? money(q.yearlyAfterDiscount) : '—'}</td>
                  <td className="row-actions">
                    <a href={`#/quotes/${q.id}`}>View</a>
                    <a href={`#/quotes/${q.id}/edit`}>Edit</a>
                    <button className="link-danger" onClick={() => remove(q)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
