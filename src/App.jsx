import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, X, Trash2, Pencil, Bell, CheckSquare, Square } from 'lucide-react';

const API_URL = 'http://localhost:5000/api/applications';

const STATUS_COLORS = {
  Applied: { bg: '#EAF0F7', text: '#2C5A8C' },
  OA: { bg: '#FCF3DD', text: '#8C6A16' },
  Interview: { bg: '#E4F3EE', text: '#166B52' },
  Offer: { bg: '#E7F4E1', text: '#2D6A1D' },
  Rejected: { bg: '#FBEAEA', text: '#A03A3A' },
};

const SOURCES = ['LinkedIn', 'Company website', 'Referral', 'Campus placement', 'Other'];

const DEFAULT_CHECKLIST = [
  { task: 'Research the company (mission, products)', done: false },
  { task: 'Practice "tell me about yourself"', done: false },
  { task: 'Revise your resume projects', done: false },
  { task: 'Revise common technical questions', done: false },
  { task: 'Prepare questions to ask the interviewer', done: false },
];

function daysSince(dateStr) {
  if (!dateStr) return 0;
  const applied = new Date(dateStr);
  const now = new Date();
  return Math.floor((now - applied) / (1000 * 60 * 60 * 24));
}

function StatusBadge({ status }) {
  const c = STATUS_COLORS[status] || STATUS_COLORS.Applied;
  return (
    <span style={{ background: c.bg, color: c.text, fontSize: '12px', fontWeight: 600, padding: '4px 10px', borderRadius: '20px' }}>
      {status}
    </span>
  );
}

export default function App() {
  const [entries, setEntries] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [checklistFor, setChecklistFor] = useState(null);
  const [form, setForm] = useState({
    company: '', role: '', date: '', link: '', status: 'Applied',
    notes: '', resumeVersion: '', source: 'LinkedIn', checklist: [],
  });
  const [error, setError] = useState('');

  const fetchEntries = async () => {
    try {
      const res = await axios.get(API_URL);
      setEntries(res.data);
    } catch (e) {
      console.log('Error fetching data', e);
    }
  };

  useEffect(() => { fetchEntries(); }, []);

  const resetForm = () => {
    setForm({ company: '', role: '', date: '', link: '', status: 'Applied', notes: '', resumeVersion: '', source: 'LinkedIn', checklist: [] });
    setEditId(null);
    setError('');
  };

  const openAdd = () => { resetForm(); setShowForm(true); };
  const openEdit = (entry) => { setForm(entry); setEditId(entry._id); setShowForm(true); setError(''); };

  const saveEntry = async () => {
    if (!form.company.trim() || !form.role.trim()) {
      setError('Company aur role dono bharo.');
      return;
    }
    const wasNotInterview = editId ? entries.find((e) => e._id === editId)?.status !== 'Interview' : true;
    const nowIsInterview = form.status === 'Interview';
    const checklist = wasNotInterview && nowIsInterview && form.checklist.length === 0
      ? DEFAULT_CHECKLIST.map((c) => ({ ...c }))
      : form.checklist;

    try {
      if (editId) {
        await axios.put(`${API_URL}/${editId}`, { ...form, checklist });
      } else {
        await axios.post(API_URL, { ...form, checklist });
      }
      await fetchEntries();
      setShowForm(false);
      resetForm();
    } catch (e) {
      setError('Kuch galat ho gaya, dobara try karo.');
    }
  };

  const deleteEntry = async (id) => {
    await axios.delete(`${API_URL}/${id}`);
    fetchEntries();
  };

  const toggleChecklistItem = async (entry, idx) => {
    const checklist = entry.checklist.map((c, i) => (i === idx ? { ...c, done: !c.done } : c));
    await axios.put(`${API_URL}/${entry._id}`, { ...entry, checklist });
    fetchEntries();
  };

  const counts = entries.reduce((acc, e) => { acc[e.status] = (acc[e.status] || 0) + 1; return acc; }, {});
  const total = entries.length;
  const responded = entries.filter((e) => e.status !== 'Applied').length;
  const responseRate = total ? Math.round((responded / total) * 100) : 0;

  const checklistEntry = entries.find((e) => e._id === checklistFor);

  return (
    <div style={{ minHeight: '100vh', background: '#F7F8FA', padding: '28px 20px', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ maxWidth: '780px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h1 style={{ fontSize: '24px', margin: 0, color: '#1A1A2E' }}>Internship tracker</h1>
          <button onClick={openAdd} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#2C5A8C', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
            <Plus size={16} /> New application
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '10px', marginBottom: '20px' }}>
          {[['Applied', counts.Applied || 0], ['Interview', counts.Interview || 0], ['Offer', counts.Offer || 0], ['Response rate', responseRate + '%']].map(([label, val]) => (
            <div key={label} style={{ background: '#fff', borderRadius: '10px', padding: '12px 14px', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: '12px', color: '#6B7280' }}>{label}</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#1A1A2E' }}>{val}</div>
            </div>
          ))}
        </div>

        {entries.length === 0 && (
          <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '40px 0' }}>No applications yet. Add your first one.</div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {entries.map((e) => {
            const days = daysSince(e.date);
            const needsFollowUp = e.status === 'Applied' && days >= 10;
            return (
              <div key={e._id} style={{ background: '#fff', borderRadius: '10px', padding: '14px 16px', border: '1px solid #E5E7EB' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '15px', color: '#1A1A2E' }}>{e.company}</span>
                      <StatusBadge status={e.status} />
                      {needsFollowUp && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#FCEEDD', color: '#9A5B0F', fontSize: '11px', fontWeight: 600, padding: '3px 8px', borderRadius: '20px' }}>
                          <Bell size={11} /> Follow up
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '13px', color: '#6B7280', marginTop: '4px' }}>
                      {e.role} {e.date && `· applied ${days} day${days === 1 ? '' : 's'} ago`} {e.source && `· via ${e.source}`}
                    </div>
                    {e.resumeVersion && (
                      <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '4px' }}>Resume: {e.resumeVersion}</div>
                    )}
                    {e.notes && <div style={{ fontSize: '13px', color: '#4B5563', marginTop: '6px' }}>{e.notes}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    {e.status === 'Interview' && (
                      <button onClick={() => setChecklistFor(e._id)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#166B52' }} title="Prep checklist">
                        <CheckSquare size={17} />
                      </button>
                    )}
                    <button onClick={() => openEdit(e)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#6B7280' }}>
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => deleteEntry(e._id)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#A03A3A' }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 10 }}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', width: '100%', maxWidth: '440px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', color: '#1A1A2E' }}>{editId ? 'Edit application' : 'New application'}</h2>
              <button onClick={() => setShowForm(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <input placeholder="Company name" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} style={{ width: '100%', padding: '9px 10px', marginBottom: '10px', borderRadius: '6px', border: '1px solid #D1D5DB', boxSizing: 'border-box' }} />
            <input placeholder="Role / position" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} style={{ width: '100%', padding: '9px 10px', marginBottom: '10px', borderRadius: '6px', border: '1px solid #D1D5DB', boxSizing: 'border-box' }} />
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={{ width: '100%', padding: '9px 10px', marginBottom: '10px', borderRadius: '6px', border: '1px solid #D1D5DB', boxSizing: 'border-box' }} />
            <input placeholder="Job posting link (optional)" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} style={{ width: '100%', padding: '9px 10px', marginBottom: '10px', borderRadius: '6px', border: '1px solid #D1D5DB', boxSizing: 'border-box' }} />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} style={{ width: '100%', padding: '9px 10px', marginBottom: '10px', borderRadius: '6px', border: '1px solid #D1D5DB' }}>
              {Object.keys(STATUS_COLORS).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} style={{ width: '100%', padding: '9px 10px', marginBottom: '10px', borderRadius: '6px', border: '1px solid #D1D5DB' }}>
              {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input placeholder="Resume version (e.g. Resume_v2_DataRole)" value={form.resumeVersion} onChange={(e) => setForm({ ...form, resumeVersion: e.target.value })} style={{ width: '100%', padding: '9px 10px', marginBottom: '10px', borderRadius: '6px', border: '1px solid #D1D5DB', boxSizing: 'border-box' }} />
            <textarea placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} style={{ width: '100%', padding: '9px 10px', marginBottom: '10px', borderRadius: '6px', border: '1px solid #D1D5DB', boxSizing: 'border-box', fontFamily: 'inherit' }} />
            {error && <div style={{ color: '#A03A3A', fontSize: '13px', marginBottom: '10px' }}>{error}</div>}
            <button onClick={saveEntry} style={{ width: '100%', padding: '10px', background: '#2C5A8C', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 700, cursor: 'pointer' }}>
              {editId ? 'Save changes' : 'Add application'}
            </button>
          </div>
        </div>
      )}

      {checklistEntry && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 10 }}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', width: '100%', maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <h2 style={{ margin: 0, fontSize: '17px', color: '#1A1A2E' }}>{checklistEntry.company} prep</h2>
              <button onClick={() => setChecklistFor(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <p style={{ fontSize: '13px', color: '#6B7280', marginTop: 0 }}>Interview prep checklist</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {checklistEntry.checklist.map((item, idx) => (
                <div key={idx} onClick={() => toggleChecklistItem(checklistEntry, idx)} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  {item.done ? <CheckSquare size={18} color="#166B52" /> : <Square size={18} color="#9CA3AF" />}
                  <span style={{ fontSize: '14px', color: item.done ? '#9CA3AF' : '#1A1A2E', textDecoration: item.done ? 'line-through' : 'none' }}>{item.task}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}