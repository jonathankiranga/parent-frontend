import React, { useEffect, useState } from 'react';
import { getChildHomework } from '../utils/api.js';

function formatDate(value) {
  if (!value) return 'No due date';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

export default function HomeworkPanel({ child }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true); setError('');
    try {
      const data = await getChildHomework(child.student_id);
      setAssignments(data.assignments || []);
    } catch (e) {
      setError(e.response?.data?.error || 'Unable to load homework.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) load();
  }, [open, child.student_id]);

  return (
    <section style={{ marginTop: 12, border: '1px solid #E8E0ED', borderRadius: 11, overflow: 'hidden' }}>
      <button type="button" onClick={() => setOpen(value => !value)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 12px', background: '#F8F6FA', textAlign: 'left' }}>
        <span style={{ fontSize: 12, fontWeight: 800, color: '#51445E' }}>Homework & assignments</span>
        <span style={{ fontSize: 11, color: '#7B4F9B' }}>{open ? 'Hide' : 'View'} {open ? '−' : '+'}</span>
      </button>
      {open && <div style={{ padding: 11 }}>
        {loading ? <p style={{ fontSize: 11, color: '#81778A' }}>Loading homework…</p> :
          error ? <p style={{ fontSize: 11, color: '#B42318' }}>{error}</p> :
          assignments.length === 0 ? <p style={{ fontSize: 11, color: '#81778A' }}>No published homework at the moment.</p> :
          <div style={{ display: 'grid', gap: 9 }}>
            {assignments.map(item => (
              <article key={item.assignment_id} style={{ border: '1px solid #EEE9F1', borderRadius: 9, padding: 10, background: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: 12, color: '#342840' }}>{item.title}</strong>
                  {item.due_at && <span style={{ fontSize: 10, color: new Date(item.due_at) < new Date() ? '#B42318' : '#81778A', whiteSpace: 'nowrap' }}>{new Date(item.due_at) < new Date() ? 'Overdue' : 'Due'}</span>}
                </div>
                <p style={{ fontSize: 10, color: '#827A89', marginTop: 3 }}>{item.area_name || 'General'} · {item.teacher_name || 'Teacher'} · Issued {formatDate(item.issued_at)}</p>
                {item.instructions && <p style={{ fontSize: 11, color: '#51445E', marginTop: 7, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{item.instructions}</p>}
                {item.due_at && <p style={{ fontSize: 10, color: '#81778A', marginTop: 6 }}>Due: {formatDate(item.due_at)}</p>}
              </article>
            ))}
          </div>}
      </div>}
    </section>
  );
}
