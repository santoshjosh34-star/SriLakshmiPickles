import { useState, type FormEvent } from 'react';
import { Download, ShieldAlert } from 'lucide-react';
import { IMAGE_PRESETS } from '../../constants/assets';
import {
  saveCustomTranslations,
  savePublicSettings,
  upsertStaffMember,
} from '../../services/firestoreService';
import type {
  ActivityLogRecord,
  CategoryRecord,
  CustomTranslations,
  EnquiryRecord,
  FeedbackRecord,
  OrderRecord,
  PortalSession,
  ProductRecord,
  PublicSettings,
  ReviewRecord,
  StaffMember,
  StaffRole,
} from '../../types';

interface MasterControlsProps {
  tab: 'settings' | 'staff' | 'languages' | 'websiteControl' | 'logs';
  session: PortalSession;
  settings: PublicSettings;
  categories: CategoryRecord[];
  products: ProductRecord[];
  orders: OrderRecord[];
  reviews: ReviewRecord[];
  feedback: FeedbackRecord[];
  enquiries: EnquiryRecord[];
  staffList: StaffMember[];
  logs: ActivityLogRecord[];
  customTranslations: CustomTranslations | null;
  firebaseAuthorized: boolean;
  t: (key: string) => string;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function MasterControls({
  tab,
  session,
  settings,
  categories,
  products,
  orders,
  reviews,
  feedback,
  enquiries,
  staffList,
  logs,
  customTranslations,
  firebaseAuthorized,
  t,
  onRefresh,
  onNotify,
}: MasterControlsProps) {
  const [draft, setDraft] = useState<Omit<PublicSettings, 'updatedAt'>>({ ...settings });
  const [saving, setSaving] = useState(false);

  // Staff form
  const [staffUid, setStaffUid] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('OWNER');

  // Server Owner login update form
  const [ownerNewUser, setOwnerNewUser] = useState('');
  const [ownerNewPass, setOwnerNewPass] = useState('');
  const [ownerNewRecovery, setOwnerNewRecovery] = useState('');

  // Custom translations overrides
  const [trKey, setTrKey] = useState('heroBadge');
  const [trEn, setTrEn] = useState(customTranslations?.en?.heroBadge || '');
  const [trTe, setTrTe] = useState(customTranslations?.te?.heroBadge || '');
  const [trHi, setTrHi] = useState(customTranslations?.hi?.heroBadge || '');

  const ensureAuth = () => {
    if (!firebaseAuthorized) {
      onNotify('error', 'Connect your authorized Master Admin Firebase account first.');
      return false;
    }
    return true;
  };

  const handleSaveSettings = async (next: Omit<PublicSettings, 'updatedAt'>) => {
    if (!ensureAuth()) return;
    setSaving(true);
    try {
      await savePublicSettings(next);
      setDraft(next);
      await onRefresh();
      onNotify('success', 'Website settings saved.');
    } catch {
      onNotify('error', 'Failed to save settings. Confirm Master Admin Firebase access.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      categories,
      products,
      orders,
      reviews,
      feedback,
      enquiries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sri-lakshmi-pickles-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (!ensureAuth()) return;
    try {
      await upsertStaffMember(
        { uid: staffUid.trim(), email: staffEmail.trim(), displayName: staffName.trim(), role: staffRole, active: true },
        true
      );
      setStaffUid('');
      setStaffEmail('');
      setStaffName('');
      await onRefresh();
      onNotify('success', 'Staff role added to Firestore.');
    } catch {
      onNotify('error', 'Failed to add staff member.');
    }
  };

  const handleUpdateOwnerPortalCreds = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/update-owner-credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          ...(ownerNewUser.trim() ? { username: ownerNewUser.trim() } : {}),
          ...(ownerNewPass ? { password: ownerNewPass } : {}),
          ...(ownerNewRecovery.trim() ? { recoveryEmail: ownerNewRecovery.trim() } : {}),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        onNotify('error', json.error || 'Could not update Owner credentials.');
        return;
      }
      setOwnerNewUser('');
      setOwnerNewPass('');
      setOwnerNewRecovery('');
      onNotify('success', 'Owner portal credentials updated securely.');
    } catch {
      onNotify('error', 'Network error updating credentials.');
    }
  };

  if (tab === 'logs') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabLogs')}</h2>
        {logs.length === 0 ? (
          <div className="bg-white border border-[#e4d6be] rounded-xl p-8 text-sm text-[#5c4838]">
            No activity logs recorded yet.
          </div>
        ) : (
          <div className="bg-white border border-[#e4d6be] rounded-xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#f5ede0] text-[#5c4838] border-b border-[#e4d6be]">
                <tr>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0e6d4]">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 font-semibold text-[#231810]">{log.action}</td>
                    <td className="px-4 py-2.5">{log.actorRole}</td>
                    <td className="px-4 py-2.5 text-[#5c4838]">{log.details}</td>
                    <td className="px-4 py-2.5 font-mono text-[#7c6653]">{log.actorEmail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (tab === 'websiteControl') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabWebsiteControl')}</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#231810]">
              {t('maintenanceModeLabel')}
            </h3>
            <p className="text-xs text-[#5c4838] leading-relaxed">
              Temporarily take the public storefront offline with a reversible maintenance screen showing your phone and WhatsApp numbers. Orders and records remain completely intact.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveSettings({ ...draft, maintenanceMode: !draft.maintenanceMode })}
                className={`px-4 py-2.5 text-xs font-semibold rounded-lg text-white cursor-pointer ${
                  settings.maintenanceMode ? 'bg-[#245c36]' : 'bg-[#8e1c1c]'
                }`}
              >
                {settings.maintenanceMode ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode'}
              </button>
              <span className="text-xs font-semibold text-[#5c4838]">
                Status: {settings.maintenanceMode ? 'Offline (Maintenance)' : 'Live'}
              </span>
            </div>
          </div>

          <div className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#231810]">
              {t('orderingEnabledLabel')}
            </h3>
            <p className="text-xs text-[#5c4838] leading-relaxed">
              Pause or resume customer checkout submissions without taking the website offline.
            </p>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveSettings({ ...draft, orderingEnabled: !draft.orderingEnabled })}
              className={`px-4 py-2.5 text-xs font-semibold rounded-lg text-white cursor-pointer ${
                settings.orderingEnabled ? 'bg-[#c98a1a]' : 'bg-[#245c36]'
              }`}
            >
              {settings.orderingEnabled ? 'Pause Public Ordering' : 'Restore Public Ordering'}
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4">
          <h3 className="font-display text-2xl font-semibold text-[#231810]">Data Backup & Safety</h3>
          <p className="text-xs text-[#5c4838] leading-relaxed">
            Download a complete JSON snapshot of products, categories, orders, reviews, feedback, enquiries, and store settings. Permanent project deletion or hosting shutdown requires a separate hosting administrator action outside this website to prevent accidental data loss.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#231810] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {t('exportBackupBtn')}
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#8e1c1c]">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Irreversible deletion is intentionally disabled inside the app UI.
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'languages') {
    const handleSaveOverride = async (e: FormEvent) => {
      e.preventDefault();
      if (!ensureAuth()) return;
      const next = {
        en: { ...(customTranslations?.en || {}), [trKey]: trEn },
        te: { ...(customTranslations?.te || {}), [trKey]: trTe },
        hi: { ...(customTranslations?.hi || {}), [trKey]: trHi },
      };
      try {
        await saveCustomTranslations(next);
        await onRefresh();
        onNotify('success', `Translation override saved for "${trKey}".`);
      } catch {
        onNotify('error', 'Failed to save translation override.');
      }
    };

    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabLanguages')}</h2>
        <form onSubmit={handleSaveOverride} className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4">
          <p className="text-xs text-[#5c4838]">
            Customize storefront text across English, తెలుగు, and हिंदी without changing code.
          </p>
          <select
            value={trKey}
            onChange={(e) => {
              const k = e.target.value;
              setTrKey(k);
              setTrEn(customTranslations?.en?.[k] || '');
              setTrTe(customTranslations?.te?.[k] || '');
              setTrHi(customTranslations?.hi?.[k] || '');
            }}
            className="w-full max-w-xs px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
          >
            <option value="heroBadge">Hero Kicker</option>
            <option value="varietiesHeading">Varieties Heading</option>
            <option value="emptyCatalogTitle">Empty Catalogue Title</option>
            <option value="emptyCatalogDesc">Empty Catalogue Message</option>
            <option value="contactSubtitle">Contact Subtitle</option>
          </select>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input type="text" placeholder="English text" value={trEn} onChange={(e) => setTrEn(e.target.value)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
            <input type="text" placeholder="తెలుగు వచనం" value={trTe} onChange={(e) => setTrTe(e.target.value)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
            <input type="text" placeholder="हिंदी पाठ" value={trHi} onChange={(e) => setTrHi(e.target.value)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
          </div>
          <button type="submit" className="px-5 py-2 bg-[#8e1c1c] text-white rounded-lg text-sm font-semibold cursor-pointer">
            {t('saveBtn')}
          </button>
        </form>
      </div>
    );
  }

  if (tab === 'staff') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabStaff')}</h2>

        <form onSubmit={handleUpdateOwnerPortalCreds} className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4">
          <h3 className="font-display text-2xl font-semibold text-[#231810]">
            Update Owner Portal Credentials
          </h3>
          <p className="text-xs text-[#5c4838]">
            Leave any field blank to keep the current value. If credentials are configured via server Secrets, update them in Settings → Secrets.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input type="text" placeholder="New Owner Username" value={ownerNewUser} onChange={(e) => setOwnerNewUser(e.target.value)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
            <input type="password" placeholder="New Owner Password" value={ownerNewPass} onChange={(e) => setOwnerNewPass(e.target.value)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
            <input type="email" placeholder="Owner Recovery Email" value={ownerNewRecovery} onChange={(e) => setOwnerNewRecovery(e.target.value)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
          </div>
          <button type="submit" className="px-5 py-2 bg-[#8e1c1c] text-white rounded-lg text-xs font-semibold cursor-pointer">
            {t('saveBtn')}
          </button>
        </form>

        <form onSubmit={handleAddStaff} className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4">
          <h3 className="font-display text-2xl font-semibold text-[#231810]">
            Grant Firestore RBAC Access (Staff UID)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <input required type="text" placeholder="Firebase Auth UID" value={staffUid} onChange={(e) => setStaffUid(e.target.value)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono" />
            <input required type="email" placeholder="Verified Email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
            <input required type="text" placeholder="Display Name" value={staffName} onChange={(e) => setStaffName(e.target.value)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
            <select value={staffRole} onChange={(e) => setStaffRole(e.target.value as StaffRole)} className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]">
              <option value="OWNER">OWNER</option>
              <option value="MASTER_ADMIN">MASTER_ADMIN</option>
            </select>
          </div>
          <button type="submit" className="px-5 py-2 bg-[#245c36] text-white rounded-lg text-xs font-semibold cursor-pointer">
            Add Staff Role
          </button>
        </form>

        <div className="bg-white border border-[#e4d6be] rounded-xl p-5">
          <h3 className="font-display text-xl font-semibold text-[#231810] mb-3">Active Staff Registry</h3>
          {staffList.length === 0 ? (
            <p className="text-sm text-[#7c6653]">Only the bootstrapped Master Admin email currently holds database access.</p>
          ) : (
            <div className="divide-y divide-[#f0e6d4] text-sm">
              {staffList.map((s) => (
                <div key={s.uid} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#231810]">{s.displayName}</p>
                    <p className="text-xs font-mono text-[#7c6653]">{s.email} · {s.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!ensureAuth()) return;
                      await upsertStaffMember({ ...s, active: !s.active }, false);
                      await onRefresh();
                      onNotify('success', 'Staff status updated.');
                    }}
                    className={`px-3 py-1 text-xs rounded border cursor-pointer ${s.active ? 'border-[#8e1c1c] text-[#8e1c1c]' : 'border-[#245c36] text-[#245c36]'}`}
                  >
                    {s.active ? 'Revoke' : 'Restore'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Website Settings tab
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void handleSaveSettings(draft);
      }}
      className="space-y-6"
    >
      <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabSettings')}</h2>

      <div className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5c4838] mb-1">Business Name</label>
            <input type="text" value={draft.businessName} onChange={(e) => setDraft({ ...draft, businessName: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5c4838] mb-1">Business Email (public)</label>
            <input type="email" value={draft.businessEmail} onChange={(e) => setDraft({ ...draft, businessEmail: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5c4838] mb-1">Primary Contact Phone</label>
            <input type="text" value={draft.primaryPhone} onChange={(e) => setDraft({ ...draft, primaryPhone: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5c4838] mb-1">Secondary Contact Phone</label>
            <input type="text" value={draft.secondaryPhone} onChange={(e) => setDraft({ ...draft, secondaryPhone: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5c4838] mb-1">Delivery Charge (INR)</label>
            <input type="number" min={0} value={draft.deliveryCharge} onChange={(e) => setDraft({ ...draft, deliveryCharge: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5c4838] mb-1">Free Delivery Threshold (INR)</label>
            <input type="number" min={0} value={draft.freeDeliveryThreshold} onChange={(e) => setDraft({ ...draft, freeDeliveryThreshold: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5c4838] mb-1">UPI ID (Optional)</label>
            <input type="text" value={draft.upiId} onChange={(e) => setDraft({ ...draft, upiId: e.target.value })} placeholder="yourbusiness@upi" className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5c4838] mb-1">UPI Account Name</label>
            <input type="text" value={draft.upiAccountName} onChange={(e) => setDraft({ ...draft, upiAccountName: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#5c4838] mb-1">Hero Banner Photograph</label>
          <select value={draft.heroImageUrl} onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })} className="w-full max-w-md px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]">
            {IMAGE_PRESETS.map((p) => (
              <option key={p.url} value={p.url}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-6 text-sm pt-2">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={draft.enableCod} onChange={(e) => setDraft({ ...draft, enableCod: e.target.checked })} />
            Enable Cash on Delivery
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={draft.enableUpi} onChange={(e) => setDraft({ ...draft, enableUpi: e.target.checked })} />
            Enable UPI Details Option
          </label>
        </div>

        <button type="submit" disabled={saving} className="px-6 py-2.5 bg-[#8e1c1c] text-white rounded-lg text-sm font-semibold hover:bg-[#6f1414] cursor-pointer">
          {t('saveBtn')}
        </button>
      </div>
    </form>
  );
}
