import React, { useCallback, useEffect, useState } from 'react';
import API from '../../api/axios';

const blank = () => ({ title: '', category: 'Getting Started', content: '', visibility: 'public', status: 'draft', resources: [] });
const field = 'w-full border border-gray-300 rounded p-2 text-gray-900 bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';
const button = 'rounded border border-gray-300 px-4 py-2 text-gray-700 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 disabled:opacity-50';

export default function HelpArticles() {
  const [articles, setArticles] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dirty, setDirty] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/admin/help', { params: { search, page } });
      setArticles(data.articles); setTotal(data.total); setError('');
    } catch (e) { setError(e.response?.data?.message || 'Unable to load articles.'); }
    finally { setLoading(false); }
  }, [search, page]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const warn = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const change = (key, value) => { setDraft(prev => ({ ...prev, [key]: value })); setDirty(true); setNotice(''); };
  const choose = article => {
    if (dirty && !window.confirm('Discard unsaved article changes?')) return;
    setEditing(article?._id || null); setDraft(article ? { ...article, resources: article.resources || [] } : blank());
    setDirty(false); setNotice(''); setError('');
  };
  const resourceChange = (index, key, value) => change('resources', draft.resources.map((r, i) => i === index ? { ...r, [key]: value } : r));
  const save = async e => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      const { data } = editing ? await API.put(`/admin/help/${editing}`, draft) : await API.post('/admin/help', draft);
      setDraft(data.article); setEditing(data.article._id); setDirty(false);
      await load(); setNotice(data.article.status === 'published' ? 'Article published. Visibility settings apply.' : 'Draft saved. Only support admins can view it.');
    } catch (e) { setError(e.response?.data?.message || 'Unable to save article.'); }
    finally { setSaving(false); }
  };
  return (
    <div className="p-4 md:p-8 space-y-5 text-gray-900 dark:text-gray-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Help Articles</h1><p className="text-sm text-gray-500 dark:text-gray-400">Create instructions and answers for the Help Center.</p></div>
        <button className={button} onClick={() => choose(null)} disabled={saving}>New article</button>
      </div>
      {error && <p role="alert" className="bg-red-50 text-red-700 p-3">{error}</p>}
      {notice && <p role="status" className="bg-green-50 text-green-800 p-3">{notice}</p>}
      <div className="grid lg:grid-cols-[minmax(250px,1fr)_2fr] gap-5">
        <section className="bg-white border border-gray-200 rounded p-4 space-y-3 text-gray-900 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100">
          <label className="block text-sm">Search articles<input className={field} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></label>
          {loading ? <p>Loading articles...</p> : articles.length === 0 ? <p>No articles found. Create your first help article.</p> : articles.map(article => (
            <button key={article._id} disabled={saving} onClick={() => choose(article)} className={`block w-full text-left border p-3 rounded dark:border-gray-700 ${editing === article._id ? 'border-[#BF9B53] bg-amber-50 dark:bg-amber-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
              <strong className="block break-words">{article.title}</strong><span className="text-xs text-gray-600 dark:text-gray-400">{article.category} · {article.status} · {article.visibility}</span>
            </button>
          ))}
          <div className="flex items-center justify-between gap-2 text-sm">
            <button className={button} disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>{page} / {Math.max(1, Math.ceil(total / 20))}</span>
            <button className={button} disabled={page * 20 >= total || loading} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </section>
        <form onSubmit={save} className="bg-white border border-gray-200 rounded p-5 space-y-4 text-gray-900 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100">
          <h2 className="font-bold text-lg">{editing ? 'Edit article' : 'New article'}</h2>
          <label className="block">Title<input required maxLength={200} className={field} value={draft.title} onChange={e => change('title', e.target.value)} /></label>
          <label className="block">Category<input required maxLength={100} className={field} value={draft.category} placeholder="Getting Started, Shipments, Payments..." onChange={e => change('category', e.target.value)} /></label>
          <div className="grid sm:grid-cols-2 gap-4">
            <label>Visibility<select className={field} value={draft.visibility} onChange={e => change('visibility', e.target.value)}><option value="public">Public — anyone</option><option value="members">Logged-in customers and shippers</option><option value="staff">Staff only — support admins</option></select></label>
            <label>Status<select className={field} value={draft.status} onChange={e => change('status', e.target.value)}><option value="draft">Draft</option><option value="published">Published</option></select></label>
          </div>
          <label className="block">Instructions<textarea required maxLength={50000} rows={14} className={field} value={draft.content} onChange={e => change('content', e.target.value)} placeholder="Write numbered steps or short paragraphs. Line breaks are preserved." /></label>
          <p className="text-xs text-gray-500 dark:text-gray-400">Use plain text for instructions. Add screenshots, video or document links below. Returning a published article to Draft removes it from the Help Center.</p>
          <fieldset className="space-y-3"><legend className="font-semibold">Screenshots and resources</legend><p className="text-xs text-gray-500 dark:text-gray-400">Add existing HTTPS links to screenshots, videos or documents. For private guides, the linked files must also have appropriate access restrictions.</p>
            {draft.resources.map((resource, index) => <div className="border border-gray-200 rounded p-3 space-y-2 dark:border-gray-700" key={index}>
              <label className="block text-sm">Resource title<input required maxLength={150} className={field} value={resource.label} onChange={e => resourceChange(index, 'label', e.target.value)} /></label>
              <label className="block text-sm">HTTPS URL<input required type="url" maxLength={2000} className={field} value={resource.url} onChange={e => resourceChange(index, 'url', e.target.value)} /></label>
              <label className="block text-sm">Display as<select className={field} value={resource.type} onChange={e => resourceChange(index, 'type', e.target.value)}><option value="link">Video / document / link</option><option value="image">Screenshot / image</option></select></label>
              <button type="button" className={button} onClick={() => change('resources', draft.resources.filter((_, i) => i !== index))}>Remove resource</button>
            </div>)}
            <button type="button" className={button} disabled={draft.resources.length >= 20} onClick={() => change('resources', [...draft.resources, { label: '', url: '', type: 'link' }])}>Add resource</button>
          </fieldset>
          <button disabled={saving} className="bg-[#BF9B53] text-white px-5 py-2 rounded disabled:opacity-50">{saving ? 'Saving...' : draft.status === 'published' ? 'Save and publish' : 'Save draft'}</button>
        </form>
      </div>
    </div>
  );
}
