import React, { useEffect, useState } from 'react';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { hasAdminPermission } from '../../config/adminPermissions';

export default function EmailPreferences() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState(null);
  const [categories, setCategories] = useState([]);
  const [shared, setShared] = useState(null);
  const [address, setAddress] = useState('');
  const [sharedAddress, setSharedAddress] = useState('');
  const [globalEnabled, setGlobalEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data } = await API.get('/admin/notifications/email-preferences');
        if (!active) return;
        setPreferences(data.data); setCategories(data.categories); setAddress(data.email); setGlobalEnabled(data.emailEnabled); setError('');
        if (hasAdminPermission(user, 'notifications:list')) {
          const response = await API.get('/admin/notifications/settings');
          if (!active) return;
          setShared(response.data.data.sharedEmailPreferences);
          setSharedAddress(response.data.data.notifications.emailRecipient);
        }
      } catch (e) { if (active) setError('Unable to load email preferences. Please try again.'); }
    };
    load(); return () => { active = false; };
  }, [user, attempt]);
  const save = async isShared => {
    setBusy(true); setError(''); setNotice('');
    try {
      if (isShared) await API.put('/admin/notifications/settings', { sharedEmailPreferences: shared });
      else await API.put('/admin/notifications/email-preferences', preferences);
      setNotice(isShared ? 'Shared inbox preferences saved.' : 'Your email preferences have been saved.');
    } catch (e) { setError(e.response?.data?.message || 'Unable to save email preferences.'); }
    finally { setBusy(false); }
  };
  const renderCategories = (value, update) => <div className="grid gap-3 sm:grid-cols-2">{categories.map(item => <label key={item.key} className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"><input type="checkbox" checked={value.categories[item.key]} disabled={busy || !value.enabled} onChange={e => update(prev => ({ ...prev, categories: { ...prev.categories, [item.key]: e.target.checked } }))} className="h-4 w-4 accent-[#BF9B53]" />{item.label}</label>)}</div>;
  return <section id="email-preferences" className="scroll-mt-8 rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
    <h2 className="text-base font-bold text-gray-900 dark:text-white">My notification email preferences</h2>
    <p className="mt-2 text-sm text-gray-500">Choose activity emails for your admin inbox. In-app notifications and password reset emails are unaffected.</p>
    {error && <div role="alert" className="mt-4 text-sm text-red-600">{error} {!preferences && <button className="ml-2 underline" onClick={() => setAttempt(n => n + 1)}>Retry</button>}</div>}
    {notice && <p role="status" className="mt-4 text-sm text-green-700">{notice}</p>}
    {!preferences && !error && <p className="mt-4 text-sm text-gray-500">Loading preferences...</p>}
    {preferences && <div className="mt-5 space-y-4">
      <p className="break-all text-xs text-gray-500">Account inbox: {address}</p>
      {!globalEnabled && <p className="rounded bg-amber-50 p-3 text-sm text-amber-800">Notification emails are currently disabled globally. Your choices are saved and apply when global email delivery is enabled.</p>}
      <label className="flex items-center gap-3 text-sm font-semibold dark:text-white"><input type="checkbox" checked={preferences.enabled} disabled={busy} onChange={e => setPreferences(prev => ({ ...prev, enabled: e.target.checked }))} className="h-4 w-4 accent-[#BF9B53]" />Receive admin notification emails</label>
      {renderCategories(preferences, setPreferences)}
      <button disabled={busy} onClick={() => save(false)} className="rounded bg-[#BF9B53] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Saving...' : 'Save my preferences'}</button>
    </div>}
    {shared && sharedAddress && sharedAddress.toLowerCase() !== address.toLowerCase() && <div className="mt-7 space-y-4 border-t border-gray-200 pt-6 dark:border-gray-700"><h3 className="font-bold dark:text-white">Additional shared inbox</h3><p className="text-xs leading-6 text-gray-500">{sharedAddress} receives an additional copy for the categories below. These settings apply to the shared inbox, independently of personal preferences. If this address belongs to an active admin account, that account's own preferences take precedence.</p><label className="flex items-center gap-3 text-sm font-semibold dark:text-white"><input type="checkbox" checked={shared.enabled} disabled={busy} onChange={e => setShared(prev => ({ ...prev, enabled: e.target.checked }))} className="h-4 w-4 accent-[#BF9B53]" />Receive shared inbox copies</label>{renderCategories(shared, setShared)}<button disabled={busy} onClick={() => save(true)} className="rounded border border-[#BF9B53] px-5 py-2.5 text-sm font-semibold text-[#997C42] disabled:opacity-50">Save shared inbox preferences</button></div>}
  </section>;
}
