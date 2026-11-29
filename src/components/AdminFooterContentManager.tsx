import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Mail,
  HelpCircle,
  Newspaper,
  Plus,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  Eye,
  EyeOff,
  Pencil,
} from 'lucide-react';
import {
  adminFetchFooterContent,
  adminMutateFooterContent,
  CareerRoleRecord,
  ContactMessageRecord,
  HelpFaqRecord,
  PressArticleRecord,
} from '../services/apiClient';

interface AdminFooterContentManagerProps {
  showToast: (msg: string, icon?: string) => void;
}

type CmsSubTab = 'careers' | 'contact' | 'faqs' | 'press';

const FAQ_CATEGORIES = [
  { id: 'buying', label: 'Buying & Bidding' },
  { id: 'selling', label: 'Selling & Payouts' },
  { id: 'shipping', label: 'Shipping & Escrow' },
  { id: 'account', label: 'Account Settings' },
];

export default function AdminFooterContentManager({
  showToast,
}: AdminFooterContentManagerProps) {
  const [subTab, setSubTab] = useState<CmsSubTab>('careers');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missingTables, setMissingTables] = useState<string[]>([]);
  const [copiedSql, setCopiedSql] = useState(false);

  const [careers, setCareers] = useState<CareerRoleRecord[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [faqs, setFaqs] = useState<HelpFaqRecord[]>([]);
  const [pressArticles, setPressArticles] = useState<PressArticleRecord[]>([]);

  // Career Form
  const [editingCareerId, setEditingCareerId] = useState<string | null>(null);
  const [careerTitle, setCareerTitle] = useState('');
  const [careerDept, setCareerDept] = useState('Engineering');
  const [careerLocation, setCareerLocation] = useState('Remote (South Africa)');
  const [careerType, setCareerType] = useState('Full-time');
  const [careerSummary, setCareerSummary] = useState('');
  const [careerApplyUrl, setCareerApplyUrl] = useState('');

  // FAQ Form
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqCategory, setFaqCategory] = useState('buying');
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');
  const [faqTrending, setFaqTrending] = useState(true);

  // Press Form
  const [editingPressId, setEditingPressId] = useState<string | null>(null);
  const [pressPub, setPressPub] = useState('');
  const [pressDate, setPressDate] = useState('November 2026');
  const [pressTitle, setPressTitle] = useState('');
  const [pressExcerpt, setPressExcerpt] = useState('');
  const [pressUrl, setPressUrl] = useState('');

  // Contact Notes Draft
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    const res = await adminFetchFooterContent();
    if (!res.ok) {
      setError(res.error || 'Failed to load footer CMS records.');
    } else {
      setMissingTables([]);
      setCareers(res.careers || []);
      setContactMessages(res.contact || []);
      setFaqs(res.faqs || []);
      setPressArticles(res.press || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText('-- Tables auto-provisioned via /neon-schema.sql on Neon PostgreSQL');
      setCopiedSql(true);
      showToast('Neon schema note copied!', 'check_circle');
      setTimeout(() => setCopiedSql(false), 3000);
    } catch {
      showToast('Could not access clipboard automatically.', 'error');
    }
  };

  // --- CAREERS HANDLERS ---
  const resetCareerForm = () => {
    setEditingCareerId(null);
    setCareerTitle('');
    setCareerDept('Engineering');
    setCareerLocation('Remote (South Africa)');
    setCareerType('Full-time');
    setCareerSummary('');
    setCareerApplyUrl('');
  };

  const handleSaveCareer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!careerTitle.trim()) {
      showToast('Please enter a role title.', 'error');
      return;
    }
    setSaving(true);
    const payload = {
      title: careerTitle.trim(),
      department: careerDept.trim() || 'General',
      location: careerLocation.trim() || 'Remote (South Africa)',
      employment_type: careerType.trim() || 'Full-time',
      description: careerSummary.trim(),
      summary: careerSummary.trim(),
      apply_email: careerApplyUrl.trim(),
    };
    const res = editingCareerId
      ? await adminMutateFooterContent('careers', 'update', { id: editingCareerId, ...payload })
      : await adminMutateFooterContent('careers', 'create', {
          ...payload,
          is_active: true,
        });
    setSaving(false);
    if (!res.ok) {
      showToast(res.error || 'Could not save career role.', 'error');
      return;
    }
    showToast(editingCareerId ? 'Role updated in Neon.' : 'New career role published to Neon.', 'check_circle');
    resetCareerForm();
    await loadAll();
  };

  const handleToggleCareerActive = async (role: CareerRoleRecord) => {
    setSaving(true);
    const res = await adminMutateFooterContent('careers', 'update', {
      id: role.id,
      is_active: !role.is_active,
    });
    setSaving(false);
    if (!res.ok) {
      showToast(res.error || 'Update failed.', 'error');
      return;
    }
    showToast(role.is_active ? 'Role hidden from Careers page.' : 'Role is now live on Careers page.', 'check_circle');
    await loadAll();
  };

  const handleDeleteCareer = async (id: string) => {
    setSaving(true);
    const res = await adminMutateFooterContent('careers', 'delete', { id });
    setSaving(false);
    if (!res.ok) {
      showToast(res.error || 'Delete failed.', 'error');
      return;
    }
    showToast('Career role deleted from Neon.', 'check_circle');
    if (editingCareerId === id) resetCareerForm();
    await loadAll();
  };

  // --- FAQ HANDLERS ---
  const resetFaqForm = () => {
    setEditingFaqId(null);
    setFaqCategory('buying');
    setFaqQuestion('');
    setFaqAnswer('');
    setFaqTrending(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) {
      showToast('Question and answer are required.', 'error');
      return;
    }
    setSaving(true);
    const payload = {
      category: faqCategory,
      question: faqQuestion.trim(),
      answer: faqAnswer.trim(),
      sort_order: faqs.length + 1,
    };
    const res = editingFaqId
      ? await adminMutateFooterContent('faqs', 'update', { id: editingFaqId, ...payload })
      : await adminMutateFooterContent('faqs', 'create', {
          ...payload,
          is_published: true,
        });
    setSaving(false);
    if (!res.ok) {
      showToast(res.error || 'Could not save FAQ.', 'error');
      return;
    }
    showToast(editingFaqId ? 'FAQ updated in Neon.' : 'FAQ added to Help Center.', 'check_circle');
    resetFaqForm();
    await loadAll();
  };

  const handleToggleFaqActive = async (faq: HelpFaqRecord) => {
    setSaving(true);
    const res = await adminMutateFooterContent('faqs', 'update', {
      id: faq.id,
      is_published: !(faq.is_published ?? faq.is_active ?? true),
    });
    setSaving(false);
    if (res.ok) {
      showToast('FAQ visibility updated.', 'check_circle');
      await loadAll();
    } else {
      showToast(res.error || 'Update failed.', 'error');
    }
  };

  const handleDeleteFaq = async (id: string) => {
    setSaving(true);
    const res = await adminMutateFooterContent('faqs', 'delete', { id });
    setSaving(false);
    if (res.ok) {
      showToast('FAQ deleted from Neon.', 'check_circle');
      if (editingFaqId === id) resetFaqForm();
      await loadAll();
    } else {
      showToast(res.error || 'Delete failed.', 'error');
    }
  };

  // --- PRESS HANDLERS ---
  const resetPressForm = () => {
    setEditingPressId(null);
    setPressPub('');
    setPressDate('November 2026');
    setPressTitle('');
    setPressExcerpt('');
    setPressUrl('');
  };

  const handleSavePress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pressPub.trim() || !pressTitle.trim()) {
      showToast('Publication and title are required.', 'error');
      return;
    }
    setSaving(true);
    const payload = {
      publication: pressPub.trim(),
      published_date: pressDate.trim() || 'November 2026',
      title: pressTitle.trim(),
      summary: pressExcerpt.trim(),
      article_url: pressUrl.trim(),
    };
    const res = editingPressId
      ? await adminMutateFooterContent('press', 'update', { id: editingPressId, ...payload })
      : await adminMutateFooterContent('press', 'create', {
          ...payload,
          is_published: true,
        });
    setSaving(false);
    if (!res.ok) {
      showToast(res.error || 'Could not save press article.', 'error');
      return;
    }
    showToast(editingPressId ? 'Article updated in Neon.' : 'Article published to Press page.', 'check_circle');
    resetPressForm();
    await loadAll();
  };

  const handleDeletePress = async (id: string) => {
    setSaving(true);
    const res = await adminMutateFooterContent('press', 'delete', { id });
    setSaving(false);
    if (res.ok) {
      showToast('Press article deleted.', 'check_circle');
      if (editingPressId === id) resetPressForm();
      await loadAll();
    } else {
      showToast(res.error || 'Delete failed.', 'error');
    }
  };

  // --- CONTACT MESSAGE HANDLERS ---
  const handleUpdateContactStatus = async (
    msg: ContactMessageRecord,
    status: 'open' | 'in_progress' | 'resolved'
  ) => {
    setSaving(true);
    const res = await adminMutateFooterContent('contact', 'update', {
      id: msg.id,
      status,
    });
    setSaving(false);
    if (res.ok) {
      showToast(`Ticket marked ${status.replace('_', ' ')}.`, 'check_circle');
      await loadAll();
    } else {
      showToast(res.error || 'Could not update ticket.', 'error');
    }
  };

  const handleDeleteContact = async (id: string) => {
    setSaving(true);
    const res = await adminMutateFooterContent('contact', 'delete', { id });
    setSaving(false);
    if (res.ok) {
      showToast('Contact inquiry deleted.', 'check_circle');
      await loadAll();
    } else {
      showToast(res.error || 'Delete failed.', 'error');
    }
  };

  const handleSeedDefaults = async (resource: 'careers' | 'faqs' | 'press') => {
    setSaving(true);
    let ok = true;
    if (resource === 'careers') {
      const r = await adminMutateFooterContent('careers', 'create', {
        title: 'Senior Full-Stack Engineer',
        department: 'Engineering',
        location: 'Remote (South Africa)',
        employment_type: 'Full-time',
        description: 'Build real-time auction rooms, escrow checkout, and storefront tooling on React, Clerk, and Neon.',
        is_active: true,
      });
      ok = r.ok;
    } else if (resource === 'faqs') {
      const r = await adminMutateFooterContent('faqs', 'create', {
        category: 'buying',
        question: 'How does Blaka Buyer Escrow work?',
        answer: 'Winning bids lock safely in ZAR escrow and only release to the seller once delivery is confirmed.',
        sort_order: 1,
        is_published: true,
      });
      ok = r.ok;
    } else if (resource === 'press') {
      const r = await adminMutateFooterContent('press', 'create', {
        publication: 'Blaka Newsroom',
        published_date: 'November 2026',
        title: 'Blaka Launches Live Video Auctions Across South Africa',
        summary: 'Verified sellers and collectors now trade sneakers, art, tech, and grails live in ZAR with escrow protection.',
        is_published: true,
      });
      ok = r.ok;
    }
    setSaving(false);
    if (ok) {
      showToast(`Starter ${resource} entry created in Neon.`, 'check_circle');
      await loadAll();
    } else {
      showToast('Could not seed default record.', 'error');
    }
  };

  const openContactCount = contactMessages.filter((m) => m.status !== 'resolved').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-black tracking-tight">
            Footer CMS &amp; Support Inbox
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Live Neon PostgreSQL control for Careers open roles, Contact Us tickets, Help Center FAQs, and Press articles.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopySql}
            className="px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSql ? 'Copied' : 'Neon Schema Info'}</span>
          </button>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Missing Tables Setup Banner */}
      {missingTables.length > 0 && (
        <div className="p-5 rounded-2xl bg-neutral-100 border border-black space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-black">
                Neon Tables Needed ({missingTables.join(', ')})
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Tables are automatically created when your Neon DATABASE_URL is connected.
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-neutral-100 border border-neutral-300 text-xs font-semibold text-black">
          {error}
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-neutral-100 border border-neutral-200">
        {[
          { id: 'careers' as CmsSubTab, label: 'Careers', count: careers.length, icon: Briefcase },
          { id: 'contact' as CmsSubTab, label: 'Contact Inbox', count: openContactCount, icon: Mail },
          { id: 'faqs' as CmsSubTab, label: 'Help FAQs', count: faqs.length, icon: HelpCircle },
          { id: 'press' as CmsSubTab, label: 'Press Articles', count: pressArticles.length, icon: Newspaper },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-black text-white'
                  : 'text-neutral-600 hover:text-black hover:bg-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span className="font-mono tabular-nums opacity-75">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* SUB-TAB 1: CAREERS                                        */}
      {/* ========================================================= */}
      {subTab === 'careers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create / Edit Form */}
          <form
            onSubmit={handleSaveCareer}
            className="lg:col-span-5 p-5 bg-white rounded-2xl border border-neutral-200 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-black">
                {editingCareerId ? 'Edit Career Role' : 'Post New Open Role'}
              </h2>
              {editingCareerId && (
                <button
                  type="button"
                  onClick={resetCareerForm}
                  className="text-xs font-semibold text-neutral-500 hover:text-black underline cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Role Title</label>
                <input
                  type="text"
                  value={careerTitle}
                  onChange={(e) => setCareerTitle(e.target.value)}
                  placeholder="e.g. Senior React Native Engineer"
                  className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={careerDept}
                    onChange={(e) => setCareerDept(e.target.value)}
                    placeholder="Engineering"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Type</label>
                  <select
                    value={careerType}
                    onChange={(e) => setCareerType(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black bg-white focus:border-black focus:outline-none"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Location</label>
                <input
                  type="text"
                  value={careerLocation}
                  onChange={(e) => setCareerLocation(e.target.value)}
                  placeholder="Remote (South Africa)"
                  className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Role Summary</label>
                <textarea
                  rows={3}
                  value={careerSummary}
                  onChange={(e) => setCareerSummary(e.target.value)}
                  placeholder="Short description of responsibilities..."
                  className="w-full p-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Application Portal URL (Optional — leave blank for "coming soon" alert)
                </label>
                <input
                  type="url"
                  value={careerApplyUrl}
                  onChange={(e) => setCareerApplyUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || missingTables.includes('career_roles')}
              className="w-full py-2.5 px-4 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{editingCareerId ? 'Save Changes' : 'Publish Role to Neon'}</span>
            </button>
          </form>

          {/* Existing Roles List */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-black">
                Neon Roles ({careers.length})
              </h2>
              {careers.length === 0 && !missingTables.includes('career_roles') && (
                <button
                  type="button"
                  onClick={() => handleSeedDefaults('careers')}
                  disabled={saving}
                  className="text-xs font-bold text-black underline underline-offset-4 cursor-pointer"
                >
                  Create Starter Role
                </button>
              )}
            </div>

            {careers.length === 0 ? (
              <div className="p-6 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-600">
                No career roles stored in Neon yet. Add one on the left or create a starter role.
              </div>
            ) : (
              careers.map((role) => (
                <div
                  key={role.id}
                  className="p-4 bg-white rounded-2xl border border-neutral-200 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500">
                      <span className="font-bold text-black">
                        {role.is_active ? 'LIVE' : 'HIDDEN'}
                      </span>
                      <span>·</span>
                      <span>{role.department}</span>
                      <span>·</span>
                      <span>{role.location}</span>
                      <span>·</span>
                      <span>{role.employment_type}</span>
                    </div>
                    <h3 className="text-sm font-black text-black">{role.title}</h3>
                    <p className="text-xs text-neutral-600 leading-relaxed">{role.summary || role.description}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCareerId(role.id);
                        setCareerTitle(role.title);
                        setCareerDept(role.department);
                        setCareerLocation(role.location);
                        setCareerType(role.employment_type);
                        setCareerSummary(role.summary || role.description || '');
                        setCareerApplyUrl(role.apply_email || '');
                      }}
                      className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black cursor-pointer"
                      title="Edit role"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleCareerActive(role)}
                      className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black cursor-pointer"
                      title={role.is_active ? 'Hide role' : 'Publish role'}
                    >
                      {role.is_active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCareer(role.id)}
                      className="p-2 rounded-lg bg-neutral-100 hover:bg-black hover:text-white text-black cursor-pointer transition-colors"
                      title="Delete role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUB-TAB 2: CONTACT US INBOX                               */}
      {/* ========================================================= */}
      {subTab === 'contact' && (
        <div className="space-y-4">
          {contactMessages.length === 0 ? (
            <div className="p-8 rounded-2xl bg-neutral-50 border border-neutral-200 text-center space-y-1">
              <p className="text-sm font-bold text-black">No Contact Us messages yet</p>
              <p className="text-xs text-neutral-500">
                Submissions from the Contact Us footer page will appear here immediately once saved to Neon.
              </p>
            </div>
          ) : (
            contactMessages.map((msg) => (
              <div
                key={msg.id}
                className="p-5 bg-white rounded-2xl border border-neutral-200 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                      <span className="font-bold text-black uppercase">{msg.status.replace('_', ' ')}</span>
                      <span>·</span>
                      <span className="font-semibold text-neutral-800">{msg.topic}</span>
                      <span>·</span>
                      <span>
                        {msg.created_at
                          ? new Date(msg.created_at).toLocaleString()
                          : 'Just now'}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-black">
                      {msg.name}{' '}
                      <a
                        href={`mailto:${msg.email}`}
                        className="font-normal text-neutral-600 underline underline-offset-2"
                      >
                        ({msg.email})
                      </a>
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(['open', 'in_progress', 'resolved'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleUpdateContactStatus(msg, st)}
                        disabled={saving}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          msg.status === st
                            ? 'bg-black text-white'
                            : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 hover:text-black'
                        }`}
                      >
                        {st === 'in_progress' ? 'In Progress' : st === 'open' ? 'Open' : 'Resolved'}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleDeleteContact(msg.id)}
                      className="p-1.5 rounded-lg bg-neutral-100 hover:bg-black hover:text-white text-black cursor-pointer transition-colors"
                      title="Delete ticket"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-neutral-800 bg-neutral-50 border border-neutral-200 rounded-xl p-3.5 whitespace-pre-wrap leading-relaxed">
                  {msg.message}
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    value={notesDraft[msg.id] ?? msg.admin_notes ?? ''}
                    onChange={(e) =>
                      setNotesDraft((prev) => ({ ...prev, [msg.id]: e.target.value }))
                    }
                    placeholder="Internal admin resolution notes..."
                    className="flex-1 h-9 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateContactStatus(
                        msg,
                        (msg.status === 'in_progress' || msg.status === 'resolved'
                          ? msg.status
                          : 'open')
                      )
                    }
                    disabled={saving}
                    className="px-3.5 h-9 rounded-lg bg-neutral-900 hover:bg-black text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* SUB-TAB 3: HELP CENTER FAQS                               */}
      {/* ========================================================= */}
      {subTab === 'faqs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveFaq}
            className="lg:col-span-5 p-5 bg-white rounded-2xl border border-neutral-200 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-black">
                {editingFaqId ? 'Edit FAQ' : 'Add Help Center FAQ'}
              </h2>
              {editingFaqId && (
                <button
                  type="button"
                  onClick={resetFaqForm}
                  className="text-xs font-semibold text-neutral-500 hover:text-black underline cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Category</label>
                <select
                  value={faqCategory}
                  onChange={(e) => setFaqCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black bg-white focus:border-black focus:outline-none"
                >
                  {FAQ_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Question</label>
                <input
                  type="text"
                  value={faqQuestion}
                  onChange={(e) => setFaqQuestion(e.target.value)}
                  placeholder="How does Escrow work?"
                  className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Answer</label>
                <textarea
                  rows={4}
                  value={faqAnswer}
                  onChange={(e) => setFaqAnswer(e.target.value)}
                  placeholder="Write a clear, concise answer..."
                  className="w-full p-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={faqTrending}
                  onChange={(e) => setFaqTrending(e.target.checked)}
                  className="accent-black"
                />
                <span>Highlight in Trending FAQs</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving || missingTables.includes('help_faqs')}
              className="w-full py-2.5 px-4 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{editingFaqId ? 'Save FAQ Changes' : 'Publish FAQ to Neon'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-black">Published FAQs ({faqs.length})</h2>
              {faqs.length === 0 && !missingTables.includes('help_faqs') && (
                <button
                  type="button"
                  onClick={() => handleSeedDefaults('faqs')}
                  disabled={saving}
                  className="text-xs font-bold text-black underline underline-offset-4 cursor-pointer"
                >
                  Seed 3 Default FAQs
                </button>
              )}
            </div>

            {faqs.map((faq) => (
              <div
                key={faq.id}
                className="p-4 bg-white rounded-2xl border border-neutral-200 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                    <span className="font-bold text-black">
                      {faq.is_active ? 'LIVE' : 'HIDDEN'}
                    </span>
                    <span>·</span>
                    <span>
                      {FAQ_CATEGORIES.find((c) => c.id === faq.category_id)?.label || faq.category_id}
                    </span>
                    {faq.is_trending && (
                      <>
                        <span>·</span>
                        <span>Trending</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-sm font-black text-black">{faq.question}</h3>
                  <p className="text-xs text-neutral-600 leading-relaxed">{faq.answer}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFaqId(faq.id);
                      setFaqCategory(faq.category_id || faq.category || 'buying');
                      setFaqQuestion(faq.question);
                      setFaqAnswer(faq.answer);
                      setFaqTrending(Boolean(faq.is_trending));
                    }}
                    className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black cursor-pointer"
                    title="Edit FAQ"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFaqActive(faq)}
                    className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black cursor-pointer"
                    title={faq.is_active ? 'Hide FAQ' : 'Publish FAQ'}
                  >
                    {faq.is_active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteFaq(faq.id)}
                    className="p-2 rounded-lg bg-neutral-100 hover:bg-black hover:text-white text-black cursor-pointer transition-colors"
                    title="Delete FAQ"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUB-TAB 4: PRESS COVERAGE                                 */}
      {/* ========================================================= */}
      {subTab === 'press' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSavePress}
            className="lg:col-span-5 p-5 bg-white rounded-2xl border border-neutral-200 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-black">
                {editingPressId ? 'Edit Press Article' : 'Add Press Coverage'}
              </h2>
              {editingPressId && (
                <button
                  type="button"
                  onClick={resetPressForm}
                  className="text-xs font-semibold text-neutral-500 hover:text-black underline cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Publication</label>
                  <input
                    type="text"
                    value={pressPub}
                    onChange={(e) => setPressPub(e.target.value)}
                    placeholder="TechCrunch"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Date Label</label>
                  <input
                    type="text"
                    value={pressDate}
                    onChange={(e) => setPressDate(e.target.value)}
                    placeholder="November 2026"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Headline</label>
                <input
                  type="text"
                  value={pressTitle}
                  onChange={(e) => setPressTitle(e.target.value)}
                  placeholder="Blaka Raises Seed Round"
                  className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Excerpt</label>
                <textarea
                  rows={3}
                  value={pressExcerpt}
                  onChange={(e) => setPressExcerpt(e.target.value)}
                  placeholder="Summary shown when readers expand the article..."
                  className="w-full p-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  External Article URL (Optional)
                </label>
                <input
                  type="url"
                  value={pressUrl}
                  onChange={(e) => setPressUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs text-black focus:border-black focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || missingTables.includes('press_articles')}
              className="w-full py-2.5 px-4 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{editingPressId ? 'Save Article Changes' : 'Publish Article'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-black">
                Press Articles ({pressArticles.length})
              </h2>
              {pressArticles.length === 0 && !missingTables.includes('press_articles') && (
                <button
                  type="button"
                  onClick={() => handleSeedDefaults('press')}
                  disabled={saving}
                  className="text-xs font-bold text-black underline underline-offset-4 cursor-pointer"
                >
                  Seed 3 Default Articles
                </button>
              )}
            </div>

            {pressArticles.map((art) => (
              <div
                key={art.id}
                className="p-4 bg-white rounded-2xl border border-neutral-200 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                    <span className="font-bold text-black">{art.publication}</span>
                    <span>·</span>
                    <span>{art.published_label}</span>
                  </div>
                  <h3 className="text-sm font-black text-black">{art.title}</h3>
                  <p className="text-xs text-neutral-600 leading-relaxed">{art.excerpt}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPressId(art.id);
                      setPressPub(art.publication);
                      setPressDate(art.published_label || art.published_date || '');
                      setPressTitle(art.title);
                      setPressExcerpt(art.excerpt || art.summary || '');
                      setPressUrl(art.article_url || '');
                    }}
                    className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black cursor-pointer"
                    title="Edit article"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePress(art.id)}
                    className="p-2 rounded-lg bg-neutral-100 hover:bg-black hover:text-white text-black cursor-pointer transition-colors"
                    title="Delete article"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
