import React, { useEffect, useState } from 'react';
import QuoteList from './pages/QuoteList.jsx';
import QuoteForm from './pages/QuoteFormPage.jsx';
import QuoteDetail from './pages/QuoteDetail.jsx';

// Minimal hash router: #/  #/new  #/quotes/:id  #/quotes/:id/edit
function parseHash() {
  const path = window.location.hash.replace(/^#/, '') || '/';
  let m;
  if (path === '/') return { page: 'list' };
  if (path === '/new') return { page: 'new' };
  if ((m = path.match(/^\/quotes\/(\d+)\/edit$/))) return { page: 'edit', id: m[1] };
  if ((m = path.match(/^\/quotes\/(\d+)$/))) return { page: 'detail', id: m[1] };
  return { page: 'notfound' };
}


export default function App() {
  const [route, setRoute] = useState(parseHash());
  useEffect(() => {
    const onChange = () => { setRoute(parseHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <a className="brand" href="#/">HealthCoverSim</a>
          <nav>
            <a href="#/">All quotes</a>
            <a className="btn btn-primary" href="#/new">+ New quote</a>
          </nav>
        </div>
      </header>
      <main className="container">
        {route.page === 'list' && <QuoteList />}
        {route.page === 'new' && <QuoteForm mode="create" />}
        {route.page === 'edit' && <QuoteForm mode="edit" id={route.id} key={route.id} />}
        {route.page === 'detail' && <QuoteDetail id={route.id} key={route.id} />}
        {route.page === 'notfound' && <p>Page not found. <a href="#/">Back to quotes</a></p>}
      </main>
      <footer className="container footer">
        Learning simulator only — not financial advice and not real insurer pricing.
      </footer>
    </>
  );
}
