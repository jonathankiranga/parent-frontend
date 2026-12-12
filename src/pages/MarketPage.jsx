import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchMarketProducts } from '../utils/api.js';

const CATEGORIES = ['All', 'Uniforms', 'Textbooks', 'Stationery', 'Transport', 'Tuition', 'Food', 'Other'];
const API_BASE = 'https://school.goldleaflabs.co.ke';

export default function MarketPage({ onBack }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  async function runSearch(nextQ = q, nextCategory = category) {
    setLoading(true);
    setError('');
    try {
      const d = await searchMarketProducts(nextQ.trim(), nextCategory);
      setProducts(d.products || []);
      setSearched(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load listings');
    } finally {
      setLoading(false);
    }
  }

  function pickCategory(c) {
    setCategory(c);
    runSearch(q, c);
  }

  function imageSrc(path) {
    if (!path) return '';
    return /^https?:\\/\\//i.test(path) ? path : API_BASE + path;
  }

  return (
    <div style={{ background: '#F5F6F8', minHeight: '100vh', color: '#202532' }}>
      <header style={{ background: '#fff', borderBottom: '1px solid #E8EAF0' }}>
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#7B4F9B' }}>School Market</p>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1">Find what your family needs</h1>
          </div>
          <button onClick={onBack || (() => navigate('/parent'))} className="btn-ghost text-sm shrink-0">Back to portal</button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-5 sm:py-7">
        <form onSubmit={e => { e.preventDefault(); runSearch(); }} className="flex gap-2 mb-4">
          <input value={q} onChange={e => setQ(e.target.value)}
            className="input-field flex-1" placeholder="Search uniforms, books, stationery..." />
          <button type="submit" disabled={loading} className="btn-primary px-5" style={{ width: 'auto' }}>
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        <div className="flex gap-2 overflow-x-auto pb-3 mb-4">
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => pickCategory(c)}
              className="text-xs sm:text-sm px-4 py-2 rounded-full whitespace-nowrap font-semibold shrink-0"
              style={category === c
                ? { background: '#70438D', color: '#fff' }
                : { background: '#fff', color: '#555', border: '1px solid #E1E4EA' }}>
              {c}
            </button>
          ))}
        </div>

        {error && <div className="p-3 rounded-xl text-sm mb-4" style={{ background: '#FDECEC', color: '#B42318' }}>{error}</div>}
        {loading && <p className="text-sm text-center py-10" style={{ color: '#777' }}>Loading products…</p>}
        {!loading && searched && products.length === 0 && (
          <div className="bg-white rounded-2xl p-10 text-center text-sm" style={{ color: '#777' }}>
            No products found{q ? ` for "${q}"` : ''}. Try another search or category.
          </div>
        )}
        {!loading && !searched && (
          <div className="bg-white rounded-2xl p-10 text-center text-sm" style={{ color: '#777' }}>
            Search or choose a category to browse products.
          </div>
        )}

        {!loading && products.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
            {products.map(p => (
              <article key={p.product_id} className="bg-white rounded-2xl overflow-hidden border flex flex-col"
                style={{ borderColor: '#EAECF0', boxShadow: '0 2px 8px rgba(20,20,30,0.035)' }}>
                <div className="relative w-full aspect-square flex items-center justify-center" style={{ background: '#F2F3F6' }}>
                  {p.image_url ? (
                    <img src={imageSrc(p.image_url)} alt={p.name}
                      className="w-full h-full object-cover"
                      onError={e => { e.currentTarget.style.display = 'none'; }} />
                  ) : <span className="text-5xl" aria-hidden="true">🛍️</span>}
                  <span className="absolute left-2 top-2 text-[10px] sm:text-xs font-semibold px-2 py-1 rounded-full"
                    style={{ background: 'rgba(255,255,255,0.94)', color: '#5D4770' }}>{p.category}</span>
                </div>
                <div className="p-3 sm:p-4 flex flex-col flex-1">
                  <h2 className="text-sm font-semibold leading-snug line-clamp-2" style={{ color: '#252936', minHeight: 38 }}>{p.name}</h2>
                  <p className="text-lg font-extrabold mt-2" style={{ color: '#70438D' }}>KSh {Number(p.price || 0).toLocaleString()}</p>
                  {p.description && <p className="text-xs mt-2 line-clamp-2" style={{ color: '#737987', minHeight: 32 }}>{p.description}</p>}
                  <div className="mt-auto pt-3">
                    <p className="text-[11px] mb-1" style={{ color: '#858B98' }}>Seller</p>
                    <p className="text-xs font-semibold truncate" style={{ color: '#343A46' }}>{p.business_name || 'Parent seller'}</p>
                    {p.merchant_phone && (
                      <a href={`tel:${p.merchant_phone}`} className="mt-2 flex items-center justify-center gap-2 w-full rounded-xl py-2 px-2 text-xs font-bold"
                        style={{ background: '#F1EAF6', color: '#674080' }}>
                        <span aria-hidden="true">☎</span>
                        Parent mobile: {p.merchant_phone}
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="text-[11px] text-center mt-8" style={{ color: '#9298A3' }}>
          Listings are provided by independent parent sellers. Contact the seller directly and inspect items before paying.
        </p>
      </main>
    </div>
  );
}
