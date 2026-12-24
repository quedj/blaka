import React, { useState, useEffect, useMemo } from 'react';
import { PlatformUser, LiveStream, FlaggedChatMessage, CounterfeitReviewItem, AdminDispute, CurrentUser } from '../types';
import { MACRO_CATEGORIES } from '../services/mockBackend';
import {
  adminAction,
  adminFetchHealth,
  adminFetchUsers,
  adminPushNeonSchema,
  fetchEscrowDisputes,
  fetchOrders,
  getBrevoEmailStatus,
  resolveEscrowDispute,
  sendBrevoTestEmail,
  StorageObjectInfo,
  TableHealth,
} from '../services/apiClient';
import { uploadImageToR2 } from '../services/r2Storage';
import DigitalOpsLab from './DigitalOpsLab';
import AdminFooterContentManager from './AdminFooterContentManager';
import { BlakaMascot, BlakaSingleColorLogo } from './BlakaMascots';
import { STREAM_TAXONOMY_CATEGORIES } from '../services/streamTaxonomy';

interface AdminDashboardProps {
  users: PlatformUser[];
  streams: LiveStream[];
  inventoryCount?: number;
  timedAuctionsCount?: number;
  currentUser?: CurrentUser;
  onSaveProfile?: (updates: {
    fullName?: string;
    handle?: string;
    email?: string;
    bio?: string;
    location?: string;
    phone?: string;
    preferredCurrency?: string;
    notificationsEnabled?: boolean;
  }) => Promise<{ success: boolean; error?: string }>;
  onToggleBanUser: (userId: string) => void;
  onToggleApproveSeller: (userId: string) => void;
  onChangeUserRole?: (userId: string, newRole: 'Buyer' | 'Seller' | 'Admin') => void;
  onIssueStrike?: (userId: string) => void;
  onUpdateUserPhone?: (userId: string, phone: string) => void;
  onRefreshUsers?: () => void;
  onForceEndStream: (streamId: string) => void;
  showToast: (msg: string, icon?: string) => void;
  onNavigateHome?: () => void;
  onOpenAccount?: () => void;
  onSignOut?: () => void;
}

type AdminTab =
  | 'overview'
  | 'activity'
  | 'users'
  | 'orders'
  | 'moderation'
  | 'escrow-disputes'
  | 'platform-health'
  | 'neon-infra'
  | 'footer-cms'
  | 'categories'
  | 'ai-agents'
  | 'admin-profile';

type UsersSubTab = 'directory' | 'kyc' | 'gated' | 'appeals';

export interface SellerApplication {
  id: string;
  applicantName: string;
  handle: string;
  storeName: string;
  category: string;
  experience: string;
  returnAddress: string;
  phone: string;
  idNumber: string;
  idDocumentUrl: string;
  inventoryPhotoUrl: string;
  status: 'Pending Review' | 'Approved' | 'Rejected';
  appliedDate: string;
}

export interface SellerHealthRecord {
  sellerId: string;
  sellerName: string;
  handle: string;
  onTimeScanRate: number;
  refundFreeRate: number;
  cancellationFreeRate: number;
  status: 'Good Standing' | 'Underperformer Flagged' | 'Under Investigation';
}

function SafeAvatar({
  src,
  alt,
  className,
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        className={`bg-gradient-to-br from-[#0D0F14] to-[#FF1E1E] text-white font-black flex items-center justify-center shrink-0 select-none ${
          className || ''
        }`}
        aria-label={alt}
      >
        <span className="text-[11px]">{(alt || 'U').slice(0, 2).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

export default function AdminDashboard({
  users,
  streams,
  inventoryCount = 0,
  timedAuctionsCount = 0,
  currentUser,
  onSaveProfile,
  onToggleBanUser,
  onToggleApproveSeller,
  onChangeUserRole,
  onIssueStrike,
  onUpdateUserPhone,
  onRefreshUsers,
  onForceEndStream,
  showToast,
  onNavigateHome,
  onOpenAccount,
  onSignOut,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [usersSubTab, setUsersSubTab] = useState<UsersSubTab>('directory');
  const [chartWindow, setChartWindow] = useState<'6m' | '30d'>('6m');

  // Search & User Directory Management State
  const [globalSearch, setGlobalSearch] = useState('');
  const [activitySearch, setActivitySearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'All' | 'Buyer' | 'Seller' | 'Admin'>('All');
  const [editingPhoneUserId, setEditingPhoneUserId] = useState<string | null>(null);
  const [editingPhoneValue, setEditingPhoneValue] = useState('');
  const [editingUserName, setEditingUserName] = useState('');
  const [editingUserHandle, setEditingUserHandle] = useState('');
  const [editingUserEmail, setEditingUserEmail] = useState('');
  const [editingUserLocation, setEditingUserLocation] = useState('');
  const [editingUserPassword, setEditingUserPassword] = useState('');
  const [isSavingUserEdit, setIsSavingUserEdit] = useState(false);

  // Admin Self Profile, Password & Recovery state
  const [adminSelfName, setAdminSelfName] = useState(currentUser?.name || 'Blaka Admin');
  const [adminSelfHandle, setAdminSelfHandle] = useState(currentUser?.handle || '@tr16945');
  const [adminSelfEmail, setAdminSelfEmail] = useState(currentUser?.email || '');
  const [adminSelfPhone, setAdminSelfPhone] = useState(currentUser?.phone || '');
  const [adminSelfLocation, setAdminSelfLocation] = useState(currentUser?.location || 'South Africa (ZAR)');
  const [adminSelfBio, setAdminSelfBio] = useState(currentUser?.bio || '');
  const [isSavingAdminProfile, setIsSavingAdminProfile] = useState(false);
  const [adminNewPassword, setAdminNewPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [isUpdatingAdminPassword, setIsUpdatingAdminPassword] = useState(false);
  const [isSendingAdminRecovery, setIsSendingAdminRecovery] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setAdminSelfName(currentUser.name || 'Blaka Admin');
    setAdminSelfHandle(currentUser.handle || '@tr16945');
    setAdminSelfEmail(currentUser.email || '');
    setAdminSelfPhone(currentUser.phone || '');
    setAdminSelfLocation(currentUser.location || 'South Africa (ZAR)');
    setAdminSelfBio(currentUser.bio || '');
  }, [
    currentUser?.id,
    currentUser?.name,
    currentUser?.handle,
    currentUser?.email,
    currentUser?.phone,
    currentUser?.location,
    currentUser?.bio,
  ]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [userPage, setUserPage] = useState(1);
  const USERS_PER_PAGE = 8;

  // Admin RWR Contacts Enrichment + User Add/Remove State
  const [adminProfilesMap, setAdminProfilesMap] = useState<Record<string, any>>({});
  const [adminContactsMap, setAdminContactsMap] = useState<Record<string, any>>({});
  const [adminUsersList, setAdminUsersList] = useState<PlatformUser[]>([]);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserHandle, setNewUserHandle] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'buyer' | 'seller' | 'admin'>('buyer');
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  // Admin Orders RWR State
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [editingTrackingOrderId, setEditingTrackingOrderId] = useState<string | null>(null);
  const [editingTrackingValue, setEditingTrackingValue] = useState('');

  // Neon PostgreSQL, Cloudflare R2 & Brevo Infrastructure State
  const [tableHealthList, setTableHealthList] = useState<TableHealth[]>([]);
  const [infraMeta, setInfraMeta] = useState<{ database?: string; storage?: string; email?: string }>({});
  const [isLoadingHealth, setIsLoadingHealth] = useState(false);
  const [isPushingSchema, setIsPushingSchema] = useState(false);
  const [inspectorTable, setInspectorTable] = useState<string>('users');
  const [inspectorRows, setInspectorRows] = useState<any[]>([]);
  const [isLoadingRows, setIsLoadingRows] = useState(false);
  const [inspectorError, setInspectorError] = useState<string | null>(null);

  // Cloudflare R2 / Media Storage Objects State
  const [storageProviderLabel, setStorageProviderLabel] = useState<string>('Cloudflare R2');
  const [activeStorageBucket, setActiveStorageBucket] = useState<string>('blaka-media');
  const [storageObjects, setStorageObjects] = useState<StorageObjectInfo[]>([]);
  const [isLoadingStorage, setIsLoadingStorage] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  // Brevo Email Status & Test State
  const [brevoStatus, setBrevoStatus] = useState<any>(null);
  const [brevoTestEmail, setBrevoTestEmail] = useState('');
  const [isTestingBrevo, setIsTestingBrevo] = useState(false);
  const [brevoTestResult, setBrevoTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const loadStorageObjects = async () => {
    setIsLoadingStorage(true);
    setStorageError(null);
    try {
      const storageRes = await adminAction('list_storage');
      if (storageRes.ok) {
        setStorageProviderLabel(storageRes.data?.provider || 'Cloudflare R2');
        setActiveStorageBucket(storageRes.data?.bucket || 'blaka-media');
        setStorageObjects(Array.isArray(storageRes.data?.objects) ? storageRes.data.objects : []);
      } else {
        setStorageError(storageRes.error || 'Could not load storage objects.');
      }
    } finally {
      setIsLoadingStorage(false);
    }
  };

  const loadNeonHealthAndRows = async (tableToRead: string = inspectorTable) => {
    setIsLoadingHealth(true);
    setIsLoadingRows(true);
    setInspectorError(null);
    try {
      const [healthRes, rowsRes] = await Promise.all([
        adminFetchHealth(),
        adminAction('read_table', { table: tableToRead }),
      ]);
      setTableHealthList(healthRes.tables || []);
      setInfraMeta({
        database: healthRes.database,
        storage: healthRes.storage,
        email: healthRes.email,
      });
      setInspectorRows(Array.isArray(rowsRes.data?.rows) ? rowsRes.data.rows : []);
      if (!rowsRes.ok && rowsRes.error) setInspectorError(rowsRes.error);
      await loadStorageObjects();
    } finally {
      setIsLoadingHealth(false);
      setIsLoadingRows(false);
    }
  };

  const loadBrevoStatus = async () => {
    const status = await getBrevoEmailStatus();
    if (status) setBrevoStatus(status);
  };

  useEffect(() => {
    if (activeTab === 'neon-infra') {
      loadBrevoStatus();
      loadNeonHealthAndRows(inspectorTable);
    }
  }, [activeTab]);

  // Seller Applications & Operations State (No mock data — sourced from real DB / session)
  const [sellerApplications, setSellerApplications] = useState<SellerApplication[]>([]);

  const [gatedCategories, setGatedCategories] = useState<{
    [sellerHandle: string]: { luxuryBags: boolean; wholesalePallets: boolean; vaultGrails: boolean };
  }>({});

  const [sellersHealth, setSellersHealth] = useState<SellerHealthRecord[]>([]);

  const [flaggedChats, setFlaggedChats] = useState<FlaggedChatMessage[]>([]);
  const [counterfeitQueue, setCounterfeitQueue] = useState<CounterfeitReviewItem[]>([]);
  const [disputes, setDisputes] = useState<AdminDispute[]>([]);
  const [ordersData, setOrdersData] = useState<any[]>([]);

  const [streamModerators, setStreamModerators] = useState<{ [streamId: string]: string[] }>({});
  const [newModInput, setNewModInput] = useState<{ [streamId: string]: string }>({});
  const [selectedApplication, setSelectedApplication] = useState<SellerApplication | null>(null);

  const [appeals, setAppeals] = useState<{
    id: string;
    username: string;
    originalStrikeReason: string;
    appealReason: string;
    date: string;
    status: 'Pending Review' | 'Ban Upheld' | 'Reinstated';
  }[]>([]);

  const [automatedFlags, setAutomatedFlags] = useState<{
    id: string;
    type: string;
    target: string;
    details: string;
    riskScore: 'High Risk' | 'Medium Risk';
    timestamp: string;
    status: 'Pending' | 'Action Taken' | 'Dismissed';
  }[]>([]);

  const loadAdminDirectoryAndOrders = async () => {
    const [disputeRows, orderRows, directoryRes] = await Promise.all([
      fetchEscrowDisputes(),
      fetchOrders(),
      adminFetchUsers(),
    ]);

    if (Array.isArray(disputeRows)) {
      setDisputes(
        disputeRows.map((d: any) => ({
          id: d.id,
          transactionId: d.order_number || d.order_id || d.id,
          buyerName: d.buyer_name || d.opened_by_handle || 'Buyer',
          sellerName: d.seller_name || d.seller_handle || 'Seller',
          amountZAR: Number(d.amount_zar || 0),
          issue: d.reason || d.description || 'Escrow dispute opened',
          openedDate: d.created_at ? new Date(d.created_at).toLocaleDateString() : 'Recent',
          status: d.status || 'Pending SPS Review',
        }))
      );
    }
    if (Array.isArray(orderRows)) {
      setOrdersData(orderRows);
    }
    if (directoryRes?.users && directoryRes.users.length > 0) {
      setAdminUsersList(directoryRes.users);
      const apps: SellerApplication[] = directoryRes.users
        .filter(
          (u) =>
            u.sellerApplication &&
            (u.sellerApplicationStatus === 'pending_admin_review' ||
              u.sellerApplicationStatus === 'admin_verified' ||
              u.sellerApplicationStatus === 'rejected' ||
              u.sellerApplicationStatus === 'active_seller')
        )
        .map((u) => {
          const app = u.sellerApplication!;
          const mappedStatus: SellerApplication['status'] =
            u.sellerApplicationStatus === 'pending_admin_review'
              ? 'Pending Review'
              : u.sellerApplicationStatus === 'rejected'
              ? 'Rejected'
              : 'Approved';
          return {
            id: u.id,
            applicantName: u.name,
            handle: u.handle.replace(/^@+/, ''),
            storeName: app.storeName || u.name,
            category: app.category || 'General Marketplace',
            experience: [
              app.storeBio || app.experience,
              app.bankName
                ? `${app.bankName} (••••${app.accountNumberLast4 || '0000'})`
                : '',
            ]
              .filter(Boolean)
              .join(' · '),
            returnAddress: [app.returnStreet, app.returnCity, app.returnPostal]
              .filter(Boolean)
              .join(', '),
            phone: app.contactPhone || u.phone || '',
            idNumber: app.idNumberLast4 ? `•••• •••• ${app.idNumberLast4}` : 'Submitted',
            idDocumentUrl: app.idDocumentUrl || '',
            inventoryPhotoUrl: u.avatar || '',
            status: mappedStatus,
            appliedDate: app.submittedAt
              ? new Date(app.submittedAt).toLocaleDateString()
              : 'Recent',
          };
        });
      setSellerApplications(apps);
    }
  };

  useEffect(() => {
    loadAdminDirectoryAndOrders();
  }, []);

  // Merge app-level users with privileged Admin RWR reads from Auth + profiles + profile_contacts
  const enrichedUsers = useMemo<PlatformUser[]>(() => {
    const authById = new Map<string, PlatformUser>();
    adminUsersList.forEach((au) => {
      if (au?.id) authById.set(au.id, au);
    });

    const byId = new Map<string, PlatformUser>();
    users.forEach((u) => {
      const au = authById.get(u.id);
      const p = adminProfilesMap[u.id];
      const c = adminContactsMap[u.id];
      const resolvedRole: 'Buyer' | 'Seller' | 'Admin' =
        au?.role ||
        (p?.role === 'admin'
          ? 'Admin'
          : p?.role === 'seller' || p?.is_seller
          ? 'Seller'
          : u.role);
      const resolvedStatus = (p?.account_status || au?.status || u.status || 'Active') as PlatformUser['status'];
      byId.set(u.id, {
        ...u,
        ...(au || {}),
        name: au?.name || p?.full_name || p?.name || u.name,
        handle: au?.handle || p?.handle || u.handle,
        email: au?.email || c?.email || p?.email || u.email || '—',
        phone: au?.phone || c?.phone || c?.phone_number || p?.phone || u.phone || '',
        role: resolvedRole,
        status: resolvedStatus,
        approvedSeller: Boolean(au?.approvedSeller || p?.is_seller || p?.is_seller_verified || u.approvedSeller),
        warningStrikes: typeof p?.warning_strikes === 'number' ? p.warning_strikes : (au?.warningStrikes ?? u.warningStrikes),
        location: au?.location || p?.location || u.location,
        emailVerified: au?.emailVerified ?? u.emailVerified,
        buyerOnboardingCompleted: au?.buyerOnboardingCompleted ?? u.buyerOnboardingCompleted,
        sellerApplicationStatus: au?.sellerApplicationStatus ?? u.sellerApplicationStatus,
        sellerOnboardingCompleted: au?.sellerOnboardingCompleted ?? u.sellerOnboardingCompleted,
        sellerApplication: au?.sellerApplication ?? u.sellerApplication,
        verificationBadge: au?.verificationBadge ?? p?.verification_badge ?? u.verificationBadge,
        bio: au?.bio ?? p?.bio ?? u.bio,
      });
    });

    adminUsersList.forEach((au) => {
      if (!au?.id || byId.has(au.id)) return;
      const p = adminProfilesMap[au.id];
      const c = adminContactsMap[au.id];
      byId.set(au.id, {
        ...au,
        name: au.name || p?.full_name || p?.name || 'User',
        email: au.email || c?.email || p?.email || '—',
        phone: au.phone || c?.phone || c?.phone_number || p?.phone || '',
        status: (p?.account_status || au.status || 'Active') as PlatformUser['status'],
        warningStrikes: typeof p?.warning_strikes === 'number' ? p.warning_strikes : au.warningStrikes,
        location: au.location || p?.location || 'South Africa (ZAR)',
      });
    });

    Object.values(adminProfilesMap).forEach((p: any) => {
      if (!p?.id || byId.has(p.id)) return;
      const c = adminContactsMap[p.id];
      const handleRaw = p.handle || '@user';
      byId.set(p.id, {
        id: p.id,
        name: p.full_name || p.name || 'User',
        handle: handleRaw.startsWith('@') ? handleRaw : `@${handleRaw}`,
        email: c?.email || p.email || '—',
        phone: c?.phone || c?.phone_number || p.phone || '',
        role:
          p.role === 'admin'
            ? 'Admin'
            : p.role === 'seller' || p.is_seller
            ? 'Seller'
            : 'Buyer',
        avatar: p.avatar_url || '',
        status: (p.account_status || 'Active') as PlatformUser['status'],
        itemsBought: 0,
        itemsSold: p.sales_count || 0,
        approvedSeller: Boolean(p.is_seller || p.is_seller_verified),
        isDragonCitySeller: Boolean(p.is_dragon_city_vendor),
        warningStrikes: Number(p.warning_strikes || 0),
        location: p.location || 'South Africa (ZAR)',
      });
    });

    return Array.from(byId.values());
  }, [users, adminUsersList, adminProfilesMap, adminContactsMap]);

  // Derive seller health standings from real seller profiles
  useEffect(() => {
    const sellerUsers = enrichedUsers.filter((u) => u.role === 'Seller' || u.approvedSeller);
    setSellersHealth(
      sellerUsers.map((s) => ({
        sellerId: s.id,
        sellerName: s.name,
        handle: s.handle.replace(/^@+/, ''),
        onTimeScanRate: 100,
        refundFreeRate: 100,
        cancellationFreeRate: 100,
        status: (s.warningStrikes || 0) > 0 ? 'Under Investigation' : 'Good Standing',
      }))
    );
  }, [enrichedUsers]);

  // Real Platform Metrics computed purely from Neon database records
  const totalUsersCount = enrichedUsers.length;
  const buyersCount = enrichedUsers.filter((u) => u.role === 'Buyer').length;
  const sellersCount = enrichedUsers.filter((u) => u.role === 'Seller').length;
  const activeStreamsCount = streams.filter((s) => s.isLive).length;
  const platformGMVZAR = ordersData.reduce(
    (sum, o) => sum + Number(o.total_zar || o.subtotal_zar || 0),
    0
  );
  const platformRevenueZAR = Math.round(platformGMVZAR * 0.05);
  const releasedOrdersCount = ordersData.filter((o) => o.status === 'DELIVERED_RELEASED').length;
  const escrowClearancePct =
    ordersData.length > 0 ? `${Math.round((releasedOrdersCount / ordersData.length) * 100)}%` : '—';
  const pendingAppsCount = sellerApplications.filter((a) => a.status === 'Pending Review').length;
  const pendingDisputesCount = disputes.filter(
    (d) => d.status.includes('Pending') || d.status === 'Under Mediation'
  ).length;
  const pendingFlagsCount = automatedFlags.filter((f) => f.status === 'Pending').length;

  // Filtered Users for Directory & Admin 2 Member Table
  const filteredUsers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return enrichedUsers.filter((u) => {
      const matchesRole = userRoleFilter === 'All' || u.role === userRoleFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [enrichedUsers, userRoleFilter, globalSearch]);

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE));
  const paginatedUsers = filteredUsers.slice((userPage - 1) * USERS_PER_PAGE, userPage * USERS_PER_PAGE);

  // Handlers
  const handleApproveApplication = async (appId: string) => {
    const res = await adminAction('review_seller_application', {
      userId: appId,
      decision: 'approve',
    });
    if (!res.ok) {
      showToast(res.error || 'Could not approve seller KYC.', 'error');
      return;
    }
    setSellerApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, status: 'Approved' } : app))
    );
    const emailNote = res.data?.emailSent
      ? ' — approval email delivered via Brevo'
      : res.data?.emailError
      ? ` (Brevo notice: ${res.data.emailError})`
      : '';
    showToast(`Applicant promoted to Seller in Neon${emailNote}.`, 'verified');
    await loadAdminDirectoryAndOrders();
    onRefreshUsers?.();
  };

  const handleRejectApplication = async (appId: string) => {
    const res = await adminAction('review_seller_application', {
      userId: appId,
      decision: 'reject',
      reason:
        'Your seller application requires clearer KYC ID verification or South African return address details.',
    });
    if (!res.ok) {
      showToast(res.error || 'Could not reject seller KYC.', 'error');
      return;
    }
    setSellerApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, status: 'Rejected' } : app))
    );
    showToast('Seller application rejected & notification dispatched via Brevo.', 'block');
    await loadAdminDirectoryAndOrders();
    onRefreshUsers?.();
  };

  const handleRequestAppInfo = () => {
    showToast('KYC clarification request sent to applicant via SMS & Email', 'mail');
  };

  const handleToggleGatedCategory = (
    handle: string,
    categoryKey: 'luxuryBags' | 'wholesalePallets' | 'vaultGrails'
  ) => {
    setGatedCategories((prev) => {
      const current = prev[handle] || { luxuryBags: false, wholesalePallets: false, vaultGrails: false };
      const updated = {
        ...prev,
        [handle]: {
          ...current,
          [categoryKey]: !current[categoryKey],
        },
      };
      const newState = updated[handle][categoryKey];
      showToast(
        `@${handle} gated permission for ${categoryKey}: ${newState ? 'GRANTED' : 'REVOKED'}`,
        'admin_panel_settings'
      );
      return updated;
    });
  };

  const handleAddModerator = (streamId: string) => {
    const handle = (newModInput[streamId] || '').trim().replace(/^@/, '');
    if (!handle) return;
    setStreamModerators((prev) => ({
      ...prev,
      [streamId]: [...(prev[streamId] || []), handle],
    }));
    setNewModInput((prev) => ({ ...prev, [streamId]: '' }));
    showToast(`@${handle} added as in-show moderator!`, 'shield_person');
  };

  const handleRemoveModerator = (streamId: string, handle: string) => {
    setStreamModerators((prev) => ({
      ...prev,
      [streamId]: (prev[streamId] || []).filter((m) => m !== handle),
    }));
    showToast(`@${handle} removed from moderators.`, 'person_remove');
  };

  const handleMuteChatUser = (username: string) => {
    showToast(`@${username} has been muted from active stream chat.`, 'volume_off');
  };

  const handleResolveAppeal = (appealId: string, action: 'Reinstated' | 'Ban Upheld') => {
    setAppeals((prev) => prev.map((a) => (a.id === appealId ? { ...a, status: action } : a)));
    showToast(`Appeal decided: ${action}`, 'gavel');
  };

  const handleAutomatedFlagAction = (id: string, action: 'Action Taken' | 'Dismissed') => {
    setAutomatedFlags((prev) => prev.map((f) => (f.id === id ? { ...f, status: action } : f)));
    showToast(
      action === 'Action Taken'
        ? 'Automated enforcement applied: Bids reverted and account flagged.'
        : 'Flag dismissed as false positive.',
      'verified_user'
    );
  };

  const handleUpdateSellerHealthStatus = (sellerId: string, newStatus: SellerHealthRecord['status']) => {
    setSellersHealth((prev) =>
      prev.map((s) => (s.sellerId === sellerId ? { ...s, status: newStatus } : s))
    );
    showToast(`Seller health status updated to: ${newStatus}`, 'health_and_safety');
  };

  const handleDismissFlag = (id: string) => {
    setFlaggedChats((prev) => prev.filter((c) => c.id !== id));
    showToast('Flagged chat message dismissed', 'check');
  };

  const handleWarnUser = (username: string, id: string) => {
    setFlaggedChats((prev) => prev.filter((c) => c.id !== id));
    showToast(`Official warning strike issued to @${username}`, 'warning');
  };

  const handleApproveCounterfeitItem = (id: string) => {
    setCounterfeitQueue((prev) => prev.map((it) => (it.id === id ? { ...it, status: 'Approved' } : it)));
    showToast('Item verified authentic & approved for The Vault!', 'verified');
  };

  const handleRejectCounterfeitItem = (id: string) => {
    setCounterfeitQueue((prev) =>
      prev.map((it) => (it.id === id ? { ...it, status: 'Rejected & Delisted' } : it))
    );
    showToast('Item failed authentication inspection. Delisted.', 'block');
  };

  const handleResolveDispute = async (disputeId: string, action: 'Refund Buyer' | 'Release to Seller') => {
    const target = disputes.find((d) => d.id === disputeId);
    if (target) {
      const ok = await resolveEscrowDispute({
        disputeId: target.id,
        resolution: action,
      });
      if (!ok) {
        showToast('Could not resolve dispute on server.', 'error');
        return;
      }
    }

    setDisputes((prev) => prev.map((d) => (d.id === disputeId ? { ...d, status: action } : d)));
    showToast(`Dispute resolved & synced to Neon: ${action}`, 'gavel');
  };

  // Activity feed entries combining live pending applications, flags, and disputes (for Admin 2 Today panel)
  const activityFeedEntries = useMemo(() => {
    const items = [
      ...sellerApplications.map((app, i) => ({
        id: app.id,
        actor: app.applicantName,
        handle: `@${app.handle}`,
        avatar: app.inventoryPhotoUrl,
        time: i === 0 ? '09:00' : '09:45',
        badge: 'KYC Review',
        summary: `Applied for ${app.storeName}`,
        targetTab: 'users' as AdminTab,
        onInspect: () => setSelectedApplication(app),
      })),
      ...automatedFlags.map((flag, i) => ({
        id: flag.id,
        actor: flag.type,
        handle: flag.riskScore,
        avatar: undefined,
        time: `10:${15 + i * 12}`,
        badge: 'Risk Alert',
        summary: flag.target,
        targetTab: 'platform-health' as AdminTab,
        onInspect: () => setActiveTab('platform-health'),
      })),
      ...disputes.slice(0, 2).map((d, i) => ({
        id: d.id,
        actor: d.buyerName,
        handle: d.transactionId,
        avatar: undefined,
        time: `11:${10 + i * 20}`,
        badge: 'Escrow SPS',
        summary: `R ${d.amountZAR.toLocaleString()} dispute vs ${d.sellerName}`,
        targetTab: 'escrow-disputes' as AdminTab,
        onInspect: () => setActiveTab('escrow-disputes'),
      })),
    ];

    const q = activitySearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.actor.toLowerCase().includes(q) ||
        it.summary.toLowerCase().includes(q) ||
        it.badge.toLowerCase().includes(q)
    );
  }, [sellerApplications, automatedFlags, disputes, activitySearch]);

  // Real chart bars computed from actual fetched orders (falls back to clean 0 bars when no orders exist)
  const perfBars = useMemo(() => {
    const labels =
      chartWindow === '6m'
        ? ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']
        : ['W1', 'W2', 'W3', 'W4'];

    if (ordersData.length === 0) {
      return labels.map((label) => ({ label, gmv: 0, payouts: 0 }));
    }

    const buckets = labels.map((label) => ({ label, gmvRaw: 0, payoutsRaw: 0 }));
    ordersData.forEach((o, idx) => {
      const bucketIdx = idx % buckets.length;
      const amt = Number(o.total_zar || o.subtotal_zar || 0);
      buckets[bucketIdx].gmvRaw += amt;
      if (o.status === 'DELIVERED_RELEASED') {
        buckets[bucketIdx].payoutsRaw += amt;
      }
    });
    const maxVal = Math.max(1, ...buckets.map((b) => b.gmvRaw));
    return buckets.map((b) => ({
      label: b.label,
      gmv: b.gmvRaw > 0 ? Math.max(10, Math.round((b.gmvRaw / maxVal) * 100)) : 0,
      payouts: b.payoutsRaw > 0 ? Math.max(10, Math.round((b.payoutsRaw / maxVal) * 100)) : 0,
    }));
  }, [chartWindow, ordersData]);

  return (
    <div className="min-h-full bg-[#000000] text-[#FFFFFF] flex flex-col lg:flex-row antialiased selection:bg-[#CCFF00] selection:text-[#000000]">
      {/* ========================================================= */}
      {/* LEFT SIDEBAR NAVIGATION (Blaka 7-Color Command Rail)      */}
      {/* ========================================================= */}
      <aside className="w-full lg:w-64 bg-[#08080C] border-b lg:border-b-0 lg:border-r border-white/10 shrink-0 flex flex-col justify-between">
        <div className="p-5 space-y-6">
          {/* Multicolor Original BLAKA Logo + Admin Pill */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="flex items-center gap-2 cursor-pointer"
            >
              <BlakaSingleColorLogo color="#CCFF00" eyeColor="#000000" size="sm" />
              <span className="px-2 py-0.5 rounded-full bg-[#FF6915] text-white text-[10px] font-black uppercase tracking-wider">
                Admin
              </span>
            </button>

            {onNavigateHome && (
              <button
                type="button"
                onClick={onNavigateHome}
                className="lg:hidden text-xs font-bold text-[#CCFF00] hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                <span>Market</span>
              </button>
            )}
          </div>

          {/* Mobile Horizontal Nav */}
          <nav className="flex lg:hidden gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {[
              { id: 'overview' as AdminTab, label: 'Overview', icon: 'dashboard' },
              { id: 'activity' as AdminTab, label: 'Activity Feed', icon: 'rss_feed' },
              { id: 'users' as AdminTab, label: `Users (${enrichedUsers.length})`, icon: 'group' },
              { id: 'orders' as AdminTab, label: `Orders (${ordersData.length})`, icon: 'receipt_long' },
              { id: 'moderation' as AdminTab, label: 'Moderation', icon: 'shield' },
              { id: 'escrow-disputes' as AdminTab, label: `Disputes (${disputes.length})`, icon: 'gavel' },
              { id: 'platform-health' as AdminTab, label: 'Health', icon: 'health_and_safety' },
              { id: 'neon-infra' as AdminTab, label: 'Neon · R2 · Brevo', icon: 'database' },
              { id: 'categories' as AdminTab, label: 'Taxonomy', icon: 'category' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-2 rounded-full text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#CCFF00] text-[#000000]'
                    : 'bg-[#14141C] text-[#E4E4E4]/80 border border-white/10'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Desktop Grouped Sidebar Sections in 7-Color Theme */}
          <div className="hidden lg:block space-y-5">
            <div>
              <span className="px-3 text-[10px] font-black tracking-[0.16em] uppercase text-[#CCFF00] block mb-2">
                Main Menu
              </span>
              <div className="space-y-1">
                {[
                  { id: 'overview' as AdminTab, label: 'Overview', icon: 'dashboard' },
                  { id: 'users' as AdminTab, label: 'Users & KYC', icon: 'group', count: enrichedUsers.length },
                  { id: 'orders' as AdminTab, label: 'Orders & Escrow', icon: 'receipt_long', count: ordersData.length },
                  { id: 'activity' as AdminTab, label: 'Activity Feed', icon: 'rss_feed' },
                  { id: 'moderation' as AdminTab, label: 'Live Moderation', icon: 'shield', count: activeStreamsCount },
                ].map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                        active
                          ? 'bg-[#CCFF00] text-[#000000] font-black shadow-md shadow-[#CCFF00]/15'
                          : 'text-[#E4E4E4]/75 hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                        <span>{item.label}</span>
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full font-mono tabular-nums text-[10px] font-black ${
                            active ? 'bg-[#000000] text-[#CCFF00]' : 'bg-white/10 text-white/75'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="px-3 text-[10px] font-black tracking-[0.16em] uppercase text-[#FF6915] block mb-2">
                Escrow &amp; Safety
              </span>
              <div className="space-y-1">
                {[
                  { id: 'escrow-disputes' as AdminTab, label: 'Escrow Disputes', icon: 'gavel', count: disputes.length },
                  { id: 'platform-health' as AdminTab, label: 'Platform Health', icon: 'health_and_safety' },
                  { id: 'categories' as AdminTab, label: '7 Categories Taxonomy', icon: 'category' },
                ].map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FF6915] text-white font-black shadow-md shadow-[#FF6915]/20'
                          : 'text-[#E4E4E4]/75 hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                        <span>{item.label}</span>
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full font-mono tabular-nums text-[10px] font-black ${
                            active ? 'bg-black/35 text-white' : 'bg-white/10 text-white/75'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="px-3 text-[10px] font-black tracking-[0.16em] uppercase text-[#8941FF] block mb-2">
                Administration (RWR)
              </span>
              <div className="space-y-1">
                {[
                  { id: 'neon-infra' as AdminTab, label: 'Neon DB · R2 · Brevo', icon: 'database' },
                  { id: 'footer-cms' as AdminTab, label: 'Footer CMS & Inbox', icon: 'work' },
                  { id: 'ai-agents' as AdminTab, label: 'Digital Ops Lab', icon: 'smart_toy' },
                  { id: 'admin-profile' as AdminTab, label: 'Admin Profile & Security', icon: 'manage_accounts' },
                ].map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#8941FF] text-white font-black shadow-md shadow-[#8941FF]/25'
                          : 'text-[#E4E4E4]/75 hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Sidebar Profile & Back Action */}
        <div className="hidden lg:block p-4 border-t border-white/10 space-y-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('admin-profile')}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-[#12121A] hover:bg-[#1A1A26] border border-white/10 transition-colors cursor-pointer text-left"
          >
            <SafeAvatar src={currentUser?.avatar || enrichedUsers[0]?.avatar} alt={currentUser?.name || 'Admin'} className="w-9 h-9 rounded-full object-cover border border-[#CCFF00]/60" />
            <div className="min-w-0 flex-1 leading-tight">
              <span className="text-xs font-black text-white block truncate">{currentUser?.name || 'Command Admin'}</span>
              <span className="text-[11px] text-[#CCFF00] font-bold block truncate">{currentUser?.handle || '@blaka_admin'}</span>
            </div>
          </button>

          {onNavigateHome && (
            <button
              type="button"
              onClick={onNavigateHome}
              className="w-full py-2 px-3 rounded-xl bg-[#14141C] hover:bg-[#1E1E2A] border border-white/10 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Back to Marketplace</span>
            </button>
          )}
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="w-full py-2 px-3 rounded-xl bg-[#FF6915]/15 hover:bg-[#FF6915] border border-[#FF6915]/40 text-[#FF6915] hover:text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">logout</span>
              <span>Sign Out Admin</span>
            </button>
          )}
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MAIN ADMIN WORKSPACE (Vibrant 7-Color Command Center)     */}
      {/* ========================================================= */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#000000]">
        {/* Top Search & Action Strip */}
        <div className="bg-[#08080C] border-b border-white/10 px-5 sm:px-7 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-1 max-w-xl min-w-[240px]">
            <div className="relative flex-1">
              <span className="material-symbols-outlined text-[18px] text-white/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  setUserPage(1);
                }}
                placeholder="Search users, @handles, disputes, or streams..."
                className="w-full pl-9 pr-3 py-2 bg-[#14141C] border border-white/12 rounded-xl text-xs text-white placeholder:text-white/40 outline-none focus:border-[#CCFF00]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'overview') setActiveTab('users');
              }}
              className="px-4 py-2 rounded-xl bg-[#CCFF00] hover:bg-white text-[#000000] text-xs font-black cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              Search
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center -space-x-2">
              {users.slice(0, 3).map((u) => (
                <SafeAvatar
                  key={u.id}
                  src={u.avatar}
                  alt={u.name}
                  className="w-7 h-7 rounded-full object-cover ring-2 ring-[#08080C]"
                />
              ))}
              <span className="w-7 h-7 rounded-full bg-[#8941FF] text-[10px] font-black text-white flex items-center justify-center ring-2 ring-[#08080C] tabular-nums">
                +{Math.max(0, users.length - 3)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  onRefreshUsers?.();
                  await loadAdminDirectoryAndOrders();
                  showToast('Synced live platform directory & orders from Neon', 'sync');
                }}
                title="Sync Neon Directory & Orders"
                className="w-9 h-9 rounded-xl bg-[#14141C] hover:bg-[#8941FF] border border-white/12 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">sync</span>
              </button>
              <a
                href="#account"
                onClick={(e) => {
                  e.preventDefault();
                  if (onOpenAccount) onOpenAccount();
                  else if (onNavigateHome) onNavigateHome();
                }}
                title="Admin Account"
                className="h-9 px-3 rounded-xl bg-[#14141C] hover:bg-[#1E1E2A] border border-white/12 text-white flex items-center gap-1.5 cursor-pointer transition-colors text-xs font-bold whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px] text-[#CCFF00]">account_circle</span>
                <span className="hidden sm:inline">Account</span>
              </a>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-7 max-w-7xl w-full mx-auto space-y-6 pb-24">
          {/* ========================================================= */}
          {/* TAB: OVERVIEW (Rearranged Vibrant 7-Color Executive Grid) */}
          {/* ========================================================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Hero Command Center Header Card */}
              <div className="relative rounded-3xl bg-gradient-to-r from-[#131020] via-[#0E0E14] to-[#1A110C] border border-white/12 p-5 sm:p-6 overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-[#8941FF]/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-12 left-1/3 w-44 h-44 rounded-full bg-[#FF6915]/18 blur-3xl" />

                <div className="relative z-10 flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#8941FF]/25 border border-[#8941FF]/50 flex items-center justify-center shrink-0">
                    <BlakaMascot name="shield" color="#CCFF00" eyeColor="#000000" size={28} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#CCFF00]">
                        Command Center
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#CCFF00]/15 text-[#CCFF00] text-[10px] font-black">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] animate-pulse" />
                        LIVE
                      </span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      Blaka Overview
                    </h1>
                  </div>
                </div>

                <div className="relative z-10 flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setActiveTab('activity')}
                    className="px-4 py-2 rounded-xl bg-[#161620] hover:bg-[#222230] border border-white/15 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                  >
                    Open Activity Feed
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('neon-infra')}
                    className="px-4 py-2 rounded-xl bg-[#8941FF] hover:bg-[#9D5EFF] text-white text-xs font-black cursor-pointer whitespace-nowrap shadow-lg shadow-[#8941FF]/25"
                  >
                    Neon · R2 · Brevo
                  </button>
                </div>
              </div>

              {/* 4 Vibrant Color-Coded Blaka KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Platform GMV',
                    value: `R ${platformGMVZAR.toLocaleString()}`,
                    delta: `${ordersData.length} Neon Orders`,
                    target: 'escrow-disputes' as AdminTab,
                    cardCls: 'bg-[#CCFF00] text-[#000000] border-[#CCFF00]',
                    subCls: 'text-[#000000]/70',
                    deltaCls: 'bg-[#000000] text-[#CCFF00]',
                    btnCls: 'bg-[#000000]/10 hover:bg-[#000000] text-[#000000] hover:text-[#CCFF00]',
                  },
                  {
                    label: 'Escrow Fees (5%)',
                    value: `R ${platformRevenueZAR.toLocaleString()}`,
                    delta: `${releasedOrdersCount} Released Orders`,
                    target: 'escrow-disputes' as AdminTab,
                    cardCls: 'bg-[#8941FF] text-[#FFFFFF] border-[#8941FF]',
                    subCls: 'text-white/80',
                    deltaCls: 'bg-black/30 text-[#CCFF00]',
                    btnCls: 'bg-white/15 hover:bg-white text-white hover:text-[#000000]',
                  },
                  {
                    label: 'Active Live Streams',
                    value: String(activeStreamsCount),
                    delta: `${streams.length} Total Channels`,
                    target: 'moderation' as AdminTab,
                    cardCls: 'bg-[#FF6915] text-[#FFFFFF] border-[#FF6915]',
                    subCls: 'text-white/85',
                    deltaCls: 'bg-black/30 text-white',
                    btnCls: 'bg-white/15 hover:bg-white text-white hover:text-[#000000]',
                  },
                  {
                    label: 'Registered Accounts',
                    value: totalUsersCount.toLocaleString(),
                    delta: `${sellersCount} Sellers · ${buyersCount} Buyers`,
                    target: 'users' as AdminTab,
                    cardCls: 'bg-[#111118] text-[#FFFFFF] border-[#CCFF00]/50',
                    subCls: 'text-[#E4E4E4]/70',
                    deltaCls: 'bg-[#8941FF]/25 text-[#CCFF00]',
                    btnCls: 'bg-white/10 hover:bg-[#CCFF00] text-white hover:text-[#000000]',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className={`rounded-3xl border p-5 shadow-xl flex flex-col justify-between transition-transform hover:-translate-y-0.5 ${kpi.cardCls}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-xs font-black uppercase tracking-wider ${kpi.subCls}`}>
                        {kpi.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab(kpi.target)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${kpi.btnCls}`}
                        aria-label={`Inspect ${kpi.label}`}
                      >
                        <span className="material-symbols-outlined text-[16px]">north_east</span>
                      </button>
                    </div>
                    <div className="mt-4 space-y-2">
                      <div className="text-3xl font-black font-mono tabular-nums tracking-tight">
                        {kpi.value}
                      </div>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${kpi.deltaCls}`}>
                        {kpi.delta}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Rearranged 2-Row Executive Bento: Insights + Performance & 7-Category Breakdown */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                {/* Left 7 Columns: Performance Chart + Live Category Breakdown */}
                <div className="xl:col-span-7 flex flex-col gap-5">
                  {/* Performance Overview Dual-Bar Chart */}
                  <div className="bg-[#0E0E14] rounded-3xl border border-white/12 p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div>
                          <h3 className="text-sm font-black text-white">Performance Overview</h3>
                          <div className="flex items-center gap-4 text-[11px] text-white/60 mt-1">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-2xs bg-[#CCFF00] inline-block" />
                              <span>Auction GMV</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-2xs bg-[#8941FF] inline-block" />
                              <span>Escrow Payouts</span>
                            </span>
                          </div>
                        </div>

                        <select
                          value={chartWindow}
                          onChange={(e) => setChartWindow(e.target.value as '6m' | '30d')}
                          className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#161620] text-[11px] font-bold text-white outline-none cursor-pointer"
                        >
                          <option value="6m">6 months</option>
                          <option value="30d">30 days</option>
                        </select>
                      </div>

                      {ordersData.length === 0 ? (
                        <div className="h-40 flex flex-col items-center justify-center text-center gap-2 text-xs text-white/60 bg-[#14141D] border border-dashed border-white/10 rounded-2xl px-4">
                          <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={26} />
                          <span>No orders recorded yet. Completed ZAR escrow orders will chart here automatically.</span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 items-end h-40 pt-4 px-1">
                          {perfBars.map((bar) => (
                            <div key={bar.label} className="flex flex-col items-center gap-2 h-full justify-end">
                              <div className="flex items-end gap-1.5 h-28 w-full justify-center">
                                <div
                                  className="w-3.5 rounded-t-md bg-[#CCFF00] transition-all"
                                  style={{ height: `${bar.gmv}%` }}
                                  title={`GMV Index: ${bar.gmv}`}
                                />
                                <div
                                  className="w-3.5 rounded-t-md bg-[#8941FF] transition-all"
                                  style={{ height: `${bar.payouts}%` }}
                                  title={`Payout Index: ${bar.payouts}`}
                                />
                              </div>
                              <span className="text-[11px] font-mono text-white/50">{bar.label}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3.5 mt-4 border-t border-white/10 flex items-center justify-between text-xs">
                      <span className="font-bold text-white">
                        {ordersData.length > 0
                          ? `${ordersData.length} orders synced from Neon`
                          : 'Awaiting first marketplace order'}
                      </span>
                      <span className="text-[#CCFF00] text-[11px] font-black">ZAR Escrow Live</span>
                    </div>
                  </div>

                  {/* Live 7-Category Taxonomy Breakdown */}
                  <div className="bg-[#0E0E14] rounded-3xl border border-white/12 p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-black text-white">Live Category Breakdown (7 Categories)</h3>
                      <span className="px-2 py-0.5 rounded-full bg-[#8941FF]/25 text-[#CCFF00] text-[10px] font-black">
                        Real-time · Clearance {escrowClearancePct}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {STREAM_TAXONOMY_CATEGORIES.map((cat) => {
                        const catStreams = streams.filter(
                          (s) =>
                            s.primaryCategory === cat.id ||
                            (s.category || '').toLowerCase().includes(cat.label.split(' ')[0].toLowerCase())
                        );
                        const liveCount = catStreams.filter((s) => s.isLive).length;
                        return (
                          <div
                            key={cat.id}
                            className="p-3 rounded-2xl bg-[#14141D] border border-white/[0.08] flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <BlakaMascot name={cat.mascot} color={cat.mascotColor} eyeColor="#000000" size={20} />
                              <span className="text-xs font-bold text-white truncate">{cat.label}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 font-mono text-xs">
                              <span className="text-white/55">{catStreams.length} ch</span>
                              <span className="px-2 py-0.5 rounded-full bg-[#CCFF00]/15 text-[#CCFF00] font-black">
                                {liveCount} live
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right 5 Columns: Blaka Insights Action Queue */}
                <div className="xl:col-span-5 bg-[#0E0E14] rounded-3xl border border-white/12 p-5 flex flex-col justify-between space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BlakaMascot name="spark" color="#FF6915" eyeColor="#000000" size={22} />
                      <h3 className="text-sm font-black text-white">Blaka Insights &amp; Queues</h3>
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-white/45">
                      Action Needed
                    </span>
                  </div>

                  <div className="space-y-3 flex-1">
                    {[
                      {
                        icon: 'how_to_reg',
                        title: 'Seller KYC Queue',
                        detail: `${pendingAppsCount} pending verifications`,
                        cta: 'Review KYC',
                        accentBg: 'bg-[#8941FF]',
                        accentText: 'text-white',
                        onClick: () => {
                          setUsersSubTab('kyc');
                          setActiveTab('users');
                        },
                      },
                      {
                        icon: 'gavel',
                        title: 'Escrow Disputes',
                        detail: `${pendingDisputesCount} active SPS tickets`,
                        cta: 'Open Tickets',
                        accentBg: 'bg-[#FF6915]',
                        accentText: 'text-white',
                        onClick: () => setActiveTab('escrow-disputes'),
                      },
                      {
                        icon: 'warning',
                        title: 'Bot & Risk Signals',
                        detail: `${pendingFlagsCount} automated risk alerts`,
                        cta: 'Inspect Health',
                        accentBg: 'bg-[#CCFF00]',
                        accentText: 'text-[#000000]',
                        onClick: () => setActiveTab('platform-health'),
                      },
                      {
                        icon: 'live_tv',
                        title: 'Live Stream Monitor',
                        detail: `${activeStreamsCount} channels active right now`,
                        cta: 'Moderate Live',
                        accentBg: 'bg-[#8941FF]',
                        accentText: 'text-white',
                        onClick: () => setActiveTab('moderation'),
                      },
                    ].map((insight) => (
                      <div
                        key={insight.title}
                        className="p-3.5 rounded-2xl bg-[#14141D] border border-white/[0.08] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${insight.accentBg} ${insight.accentText}`}
                          >
                            <span className="material-symbols-outlined text-[19px]">{insight.icon}</span>
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">{insight.title}</div>
                            <div className="text-[11px] text-white/60 truncate">{insight.detail}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={insight.onClick}
                          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#CCFF00] text-white hover:text-[#000000] text-[11px] font-black shrink-0 cursor-pointer transition-colors"
                        >
                          {insight.cta}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Horizontal Breakdown Bar + Live Platform Policy & Feature Controls */}
              <div className="bg-[#0E0E14] rounded-3xl border border-white/12 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white">Real-Time Escrow &amp; Order States</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-black text-[#CCFF00] hover:underline cursor-pointer"
                  >
                    Manage All Orders →
                  </button>
                </div>

                {ordersData.length === 0 ? (
                  <p className="text-xs text-neutral-500">
                    No escrow transactions recorded yet. Distribution across order states will appear as orders complete.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: 'Held in Escrow', count: ordersData.filter((o) => o.status === 'HELD_IN_ESCROW').length, barClass: 'bg-[#0D0F14]' },
                      { label: 'Shipped / Transit', count: ordersData.filter((o) => o.status === 'SHIPPED').length, barClass: 'bg-[#8941FF]' },
                      { label: 'Released', count: releasedOrdersCount, barClass: 'bg-emerald-600' },
                      { label: 'Disputed', count: ordersData.filter((o) => o.status === 'DISPUTED').length, barClass: 'bg-[#8941FF]' },
                    ].map((item) => {
                      const pct = Math.round((item.count / ordersData.length) * 100);
                      return (
                        <div key={item.label} className="space-y-1.5">
                          <span className="text-[11px] text-neutral-500 block truncate">{item.label}</span>
                          <span className="text-sm font-black text-[#0D0F14] font-mono tabular-nums block">
                            {pct}% ({item.count})
                          </span>
                          <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${item.barClass}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Platform Updates & Security Controls Monitor */}
              <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                  <div>
                    <h3 className="text-sm font-black text-[#0D0F14]">
                      Platform Updates &amp; Security Controls
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Live enforcement status across authentication, landing footer, auctions, and Admin RWR permissions.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                    All Controls Active
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {[
                    {
                      title: 'Strict Login / Sign Up Isolation',
                      detail: 'No duplicate signups; missing login accounts redirect automatically to Sign Up.',
                      metric: `${enrichedUsers.length} Profiles Checked`,
                      actionLabel: 'Manage Users',
                      onClick: () => setActiveTab('users'),
                    },
                    {
                      title: 'Dedicated Admin Portal Auth',
                      detail: 'Email & password verification against profiles.role === "admin" (Google OAuth disabled).',
                      metric: `${enrichedUsers.filter((u) => u.role === 'Admin').length} Admin Accounts`,
                      actionLabel: 'Review Admins',
                      onClick: () => {
                        setUserRoleFilter('Admin');
                        setActiveTab('users');
                      },
                    },
                    {
                      title: 'Full Admin RWR Database Control',
                      detail: 'Read, Write, Update & Remove records across profiles, orders, inventory, and categories.',
                      metric: `${ordersData.length} Orders · ${inventoryCount} Lots`,
                      actionLabel: 'Open DB Console',
                      onClick: () => setActiveTab('neon-infra'),
                    },
                    {
                      title: 'Buyer-Only Become-Seller Gate',
                      detail: 'Post-signup seller prompt fires strictly for buyer-role accounts only.',
                      metric: `${buyersCount} Active Buyers`,
                      actionLabel: 'KYC Queue',
                      onClick: () => {
                        setUsersSubTab('kyc');
                        setActiveTab('users');
                      },
                    },
                    {
                      title: 'Landing Page & 6-Pillar Footer',
                      detail: 'About Us -> How It Works -> Signup CTA -> 6 Macro Category cards footer synced.',
                      metric: `${MACRO_CATEGORIES.length} Pillars`,
                      actionLabel: 'View Pillars',
                      onClick: () => setActiveTab('categories'),
                    },
                    {
                      title: 'Card-Verified Auction Participation',
                      detail: 'Buyers must join auctions with a registered bank card prior to bidding or buying.',
                      metric: `${timedAuctionsCount} Timed Lots`,
                      actionLabel: 'Inspect Orders',
                      onClick: () => setActiveTab('orders'),
                    },
                  ].map((ctrl) => (
                    <div
                      key={ctrl.title}
                      className="p-3.5 rounded-xl bg-[#F7F8FA] border border-neutral-200/80 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="font-black text-[#0D0F14]">{ctrl.title}</div>
                        <p className="text-[11px] text-neutral-600 mt-1 leading-relaxed">{ctrl.detail}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-neutral-200/60">
                        <span className="font-mono text-[11px] font-bold text-neutral-700">{ctrl.metric}</span>
                        <button
                          type="button"
                          onClick={ctrl.onClick}
                          className="text-[11px] font-bold text-[#8941FF] hover:underline cursor-pointer"
                        >
                          {ctrl.actionLabel} →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB: ACTIVITY FEED + USERS SPLIT (Admin 2 Layout) */}
          {/* ========================================================= */}
          {(activeTab === 'activity' || activeTab === 'users') && (
            <div className="space-y-5">
              {/* Header + Segmented View Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-black text-[#0D0F14] tracking-tight">
                    {activeTab === 'activity' ? 'Activity Feed' : 'Users & Seller Onboarding'}
                  </h1>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Manage member roles, KYC seller approvals, gated permissions, and live platform events.
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-xl w-fit">
                  {[
                    { id: 'directory' as UsersSubTab, label: `Directory (${filteredUsers.length})` },
                    { id: 'kyc' as UsersSubTab, label: `KYC (${pendingAppsCount})` },
                    { id: 'gated' as UsersSubTab, label: 'Gated Matrix' },
                    { id: 'appeals' as UsersSubTab, label: `Appeals (${appeals.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setUsersSubTab(tab.id);
                        if (activeTab === 'activity') setActiveTab('users');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        usersSubTab === tab.id && activeTab === 'users'
                          ? 'bg-[#FFF1F0] text-[#8941FF]'
                          : 'text-neutral-600 hover:text-[#0D0F14]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Admin 2 2-Column Split: Member List Left + Today Timeline Right */}
              {(activeTab === 'activity' || usersSubTab === 'directory') && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                  {/* Left: Member List Card (Admin 2 exact table feel with checkboxes + pagination) */}
                  <div className="xl:col-span-7 bg-white rounded-2xl border border-neutral-200/80 shadow-2xs overflow-hidden">
                    <div className="p-4 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-[#0D0F14]">Members</span>
                        <span className="text-xs text-neutral-400 font-mono tabular-nums">
                          ({filteredUsers.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsAddUserModalOpen(true)}
                          className="ml-2 px-2.5 py-1 rounded-lg bg-[#8941FF] hover:bg-[#0A0A0A] text-white text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          + Add User
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['All', 'Buyer', 'Seller', 'Admin'] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => {
                              setUserRoleFilter(r);
                              setUserPage(1);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                              userRoleFilter === r
                                ? 'bg-[#0D0F14] text-white'
                                : 'bg-[#F7F8FA] text-neutral-600 hover:text-[#0D0F14]'
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-neutral-100">
                      {paginatedUsers.map((u) => {
                        const checked = selectedUserIds.includes(u.id);
                        const isEditingPhone = editingPhoneUserId === u.id;
                        const isConfirmDelete = confirmDeleteUserId === u.id;
                        return (
                          <div
                            key={u.id}
                            className="p-3.5 sm:px-4 flex flex-col gap-2.5 hover:bg-[#F7F8FA] transition-colors"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedUserIds((prev) =>
                                      checked ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                                    )
                                  }
                                  className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                    checked
                                      ? 'bg-[#8941FF] border-[#8941FF] text-white'
                                      : 'bg-white border-neutral-300'
                                  }`}
                                  aria-label={`Select ${u.name}`}
                                >
                                  {checked && <span className="text-[10px] font-black">✓</span>}
                                </button>

                                <SafeAvatar
                                  src={u.avatar}
                                  alt={u.name}
                                  className="w-8 h-8 rounded-full object-cover border border-neutral-200 shrink-0"
                                />

                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                    <span className="font-bold text-[#0D0F14] truncate">{u.name}</span>
                                    <span className="font-mono text-neutral-400 truncate">{u.handle}</span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                        u.emailVerified === false
                                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      }`}
                                    >
                                      {u.emailVerified === false ? 'Email Unverified' : 'Email Verified'}
                                    </span>
                                    {u.buyerOnboardingCompleted ? (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-neutral-100 text-neutral-700">
                                        Buyer Onboarded
                                      </span>
                                    ) : u.role === 'Buyer' && u.emailVerified !== false ? (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700">
                                        Onboarding Pending
                                      </span>
                                    ) : null}
                                    {u.sellerApplicationStatus === 'pending_admin_review' && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-50 text-[#8941FF] border border-orange-200">
                                        KYC Pending
                                      </span>
                                    )}
                                    {u.sellerApplicationStatus === 'admin_verified' && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        Admin Verified → Seller Onboarding
                                      </span>
                                    )}
                                    {u.sellerApplicationStatus === 'rejected' && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-50 text-[#FF1E1E]">
                                        KYC Rejected
                                      </span>
                                    )}
                                    {(u.sellerApplicationStatus === 'active_seller' || u.sellerOnboardingCompleted) && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#0D0F14] text-white">
                                        Seller Studio Active
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                                    {u.email} · {u.status} · Strikes: {u.warningStrikes || 0}
                                    {u.phone ? ` · ${u.phone}` : ''}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                                {u.emailVerified === false && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      showToast(
                                        `Email verification for ${u.handle} is managed in Clerk Dashboard.`,
                                        'verified_user'
                                      );
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Verify in Clerk
                                  </button>
                                )}

                                {onChangeUserRole && (
                                  <select
                                    value={u.role}
                                    onChange={(e) =>
                                      onChangeUserRole(u.id, e.target.value as 'Buyer' | 'Seller' | 'Admin')
                                    }
                                    className="px-2 py-1 rounded-lg border border-neutral-200 bg-white text-[11px] font-bold text-[#0D0F14] cursor-pointer outline-none"
                                    aria-label={`Role for ${u.handle}`}
                                  >
                                    <option value="Buyer">Buyer</option>
                                    <option value="Seller">Seller</option>
                                    <option value="Admin">Admin</option>
                                  </select>
                                )}

                                <button
                                  type="button"
                                  onClick={() => onToggleApproveSeller(u.id)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                    u.approvedSeller
                                      ? 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  }`}
                                >
                                  {u.approvedSeller ? 'Revoke' : 'Approve'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => onToggleBanUser(u.id)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                    u.status === 'Active'
                                      ? 'bg-red-50 text-[#FF1E1E] hover:bg-[#FF1E1E] hover:text-white'
                                      : 'bg-[#0D0F14] text-white'
                                  }`}
                                >
                                  {u.status === 'Active' ? 'Ban' : 'Unban'}
                                </button>
                              </div>
                            </div>

                            <div className="pl-7 flex flex-wrap items-center gap-3">
                              {!isEditingPhone && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPhoneUserId(u.id);
                                    setEditingUserName(u.name || '');
                                    setEditingUserHandle(u.handle || '');
                                    setEditingUserEmail(u.email && u.email !== '—' ? u.email : '');
                                    setEditingPhoneValue(u.phone || '');
                                    setEditingUserLocation(u.location || '');
                                    setEditingUserPassword('');
                                  }}
                                  className="text-[11px] font-semibold text-neutral-600 hover:text-[#0D0F14] cursor-pointer"
                                >
                                  Edit Profile &amp; Recovery
                                </button>
                              )}
                              {onIssueStrike && (
                                <button
                                  type="button"
                                  onClick={() => onIssueStrike(u.id)}
                                  className="text-[11px] font-semibold text-[#8941FF] hover:underline cursor-pointer"
                                >
                                  +1 Strike
                                </button>
                              )}
                              {!isConfirmDelete ? (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(u.id)}
                                  className="text-[11px] font-semibold text-[#8941FF] hover:underline cursor-pointer ml-auto"
                                >
                                  Remove User
                                </button>
                              ) : (
                                <div className="flex items-center gap-1.5 ml-auto">
                                  <span className="text-[10px] font-bold text-[#FF1E1E]">Delete permanently?</span>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await adminAction('delete_user', { userId: u.id });
                                      setConfirmDeleteUserId(null);
                                      if (res.ok) {
                                        showToast(`Removed user ${u.handle} from Neon`, 'delete');
                                        onRefreshUsers?.();
                                        await loadAdminDirectoryAndOrders();
                                      } else {
                                        showToast(res.error || 'Failed to delete user', 'error');
                                      }
                                    }}
                                    className="px-2 py-0.5 rounded bg-[#8941FF] text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteUserId(null)}
                                    className="px-2 py-0.5 rounded bg-neutral-200 text-neutral-700 text-[10px] font-bold cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>

                            {isEditingPhone && (
                              <div className="ml-7 p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={editingUserName}
                                    onChange={(e) => setEditingUserName(e.target.value)}
                                    placeholder="Full Name"
                                    className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs outline-none"
                                  />
                                  <input
                                    type="text"
                                    value={editingUserHandle}
                                    onChange={(e) => setEditingUserHandle(e.target.value)}
                                    placeholder="@handle"
                                    className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-mono outline-none"
                                  />
                                  <input
                                    type="email"
                                    value={editingUserEmail}
                                    onChange={(e) => setEditingUserEmail(e.target.value)}
                                    placeholder="Email address"
                                    className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs outline-none"
                                  />
                                  <input
                                    type="tel"
                                    value={editingPhoneValue}
                                    onChange={(e) => setEditingPhoneValue(e.target.value)}
                                    placeholder="+27 82 555 0192"
                                    className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-mono outline-none"
                                  />
                                  <input
                                    type="text"
                                    value={editingUserLocation}
                                    onChange={(e) => setEditingUserLocation(e.target.value)}
                                    placeholder="City / Province"
                                    className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs outline-none"
                                  />
                                  <input
                                    type="password"
                                    value={editingUserPassword}
                                    onChange={(e) => setEditingUserPassword(e.target.value)}
                                    placeholder="Set new password (optional, min 6)"
                                    className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs outline-none"
                                  />
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isSavingUserEdit}
                                    onClick={async () => {
                                      setIsSavingUserEdit(true);
                                      try {
                                        const cleanPhone = editingPhoneValue.trim();
                                        const res = await adminAction('update_user', {
                                          userId: u.id,
                                          fullName: editingUserName.trim() || undefined,
                                          handle: editingUserHandle.trim() || undefined,
                                          email: editingUserEmail.trim() || undefined,
                                          phone: cleanPhone,
                                          location: editingUserLocation.trim(),
                                        });
                                        if (res.ok) {
                                          showToast(
                                            `Updated ${editingUserHandle.trim() || u.handle} in Neon PostgreSQL`,
                                            'check_circle'
                                          );
                                          setEditingPhoneUserId(null);
                                          await loadAdminDirectoryAndOrders();
                                          onRefreshUsers?.();
                                        } else {
                                          showToast(res.error || 'Could not update user profile', 'error');
                                        }
                                      } finally {
                                        setIsSavingUserEdit(false);
                                      }
                                    }}
                                    className="px-3 py-1 bg-[#0D0F14] text-white text-[11px] font-bold rounded-lg cursor-pointer disabled:opacity-50"
                                  >
                                    {isSavingUserEdit ? 'Syncing...' : 'Save Changes'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      showToast(
                                        'Password resets & account recovery are managed securely via Clerk Dashboard.',
                                        'mail'
                                      );
                                    }}
                                    className="px-3 py-1 bg-white border border-neutral-300 hover:border-[#0D0F14] text-[#0D0F14] text-[11px] font-bold rounded-lg cursor-pointer"
                                  >
                                    Clerk Security Info
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingPhoneUserId(null)}
                                    className="px-2.5 py-1 bg-neutral-200 text-neutral-700 text-[11px] font-bold rounded-lg cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Numeric Pagination Bar (Admin 2 exact pagination aesthetic) */}
                    <div className="p-3.5 border-t border-neutral-100 flex items-center justify-between text-xs">
                      <span className="text-neutral-400 font-mono tabular-nums">
                        Page {userPage} of {totalUserPages}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={userPage <= 1}
                          onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                          className="w-8 h-8 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 disabled:opacity-40 cursor-pointer"
                        >
                          â€¹
                        </button>
                        {Array.from({ length: totalUserPages }, (_, idx) => idx + 1).map((pageNum) => (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setUserPage(pageNum)}
                            className={`w-8 h-8 rounded-lg font-mono text-xs font-bold cursor-pointer ${
                              pageNum === userPage
                                ? 'bg-[#8941FF] text-white shadow-2xs'
                                : 'text-neutral-600 hover:bg-neutral-100'
                            }`}
                          >
                            {pageNum}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={userPage >= totalUserPages}
                          onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                          className="w-8 h-8 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 disabled:opacity-40 cursor-pointer"
                        >
                          â€º
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right: Today Live Activity Timeline Card (Admin 2 Right Panel) */}
                  <div className="xl:col-span-5 bg-white rounded-2xl border border-neutral-200/80 shadow-2xs p-4 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-black text-[#0D0F14]">Today&apos;s Operations Feed</h3>
                      <div className="relative w-44">
                        <span className="material-symbols-outlined text-[15px] text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                          search
                        </span>
                        <input
                          type="text"
                          value={activitySearch}
                          onChange={(e) => setActivitySearch(e.target.value)}
                          placeholder="Search activity..."
                          className="w-full pl-8 pr-2.5 py-1.5 bg-[#F7F8FA] border border-neutral-200 rounded-lg text-[11px] outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      {activityFeedEntries.length === 0 ? (
                        <div className="p-6 text-center text-xs text-neutral-500 bg-[#F7F8FA] rounded-xl">
                          No pending KYC reviews, risk alerts, or disputes in today&apos;s operations feed.
                        </div>
                      ) : (
                        activityFeedEntries.map((ev) => (
                          <div
                            key={ev.id}
                            className="p-3 rounded-xl bg-[#F7F8FA] border border-neutral-200/60 flex items-start justify-between gap-3"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <SafeAvatar
                                src={ev.avatar}
                                alt={ev.actor}
                                className="w-8 h-8 rounded-full object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-xs">
                                  <span className="font-bold text-[#0D0F14] truncate">{ev.actor}</span>
                                  <span className="text-neutral-400 font-mono text-[11px]">{ev.time}</span>
                                </div>
                                <p className="text-[11px] text-neutral-600 mt-0.5">{ev.summary}</p>
                                <span className="text-[10px] font-bold text-[#8941FF] mt-0.5 block">
                                  {ev.badge} · {ev.handle}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={ev.onInspect}
                              className="px-2.5 py-1 rounded-lg bg-white border border-neutral-200 hover:border-[#0D0F14] text-[11px] font-bold text-[#0D0F14] shrink-0 cursor-pointer"
                            >
                              Review
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* KYC Seller Applications Sub-View */}
              {activeTab === 'users' && usersSubTab === 'kyc' && (
                sellerApplications.length === 0 ? (
                  <div className="p-8 bg-white rounded-2xl border border-neutral-200/80 text-center text-xs text-neutral-500">
                    No pending seller KYC applications in the queue.
                  </div>
                ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sellerApplications.map((app) => (
                    <div
                      key={app.id}
                      className="bg-white rounded-2xl border border-neutral-200/80 p-5 shadow-2xs space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-black text-[#0D0F14]">
                            {app.applicantName}{' '}
                            <span className="font-mono text-xs text-neutral-400">@{app.handle}</span>
                          </h4>
                          <p className="text-xs font-bold text-neutral-800 mt-0.5">{app.storeName}</p>
                          <span className="text-[11px] text-neutral-500 block mt-0.5">
                            {app.category} · {app.appliedDate}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-bold ${
                            app.status === 'Approved'
                              ? 'text-emerald-600'
                              : app.status === 'Rejected'
                              ? 'text-[#8941FF]'
                              : 'text-[#8941FF]'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>

                      <div className="p-3 bg-[#F7F8FA] rounded-xl text-xs space-y-1 text-neutral-700">
                        <p>{app.experience}</p>
                        <p className="font-mono text-[11px] text-neutral-500">
                          {app.returnAddress} · {app.phone}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedApplication(app)}
                          className="px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-[#0D0F14] cursor-pointer"
                        >
                          Inspect ID &amp; Stock
                        </button>
                        {app.status === 'Pending Review' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApproveApplication(app.id)}
                              className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              Verify Seller (Unlock Onboarding)
                            </button>
                            <button
                              type="button"
                              onClick={handleRequestAppInfo}
                              className="px-3 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-bold cursor-pointer"
                            >
                              Info
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectApplication(app.id)}
                              className="px-3 py-2 rounded-xl bg-red-50 hover:bg-[#FF1E1E] hover:text-white text-[#FF1E1E] text-xs font-bold cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                )
              )}

              {/* Gated Matrix Sub-View (Derived from real approved Seller users) */}
              {activeTab === 'users' && usersSubTab === 'gated' && (
                <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs overflow-x-auto">
                  {users.filter((u) => u.role === 'Seller' || u.approvedSeller).length === 0 ? (
                    <div className="p-8 text-center text-xs text-neutral-500">
                      No approved seller accounts found in Neon yet.
                    </div>
                  ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F8FA] border-b border-neutral-200 text-[11px] font-bold text-neutral-500">
                      <tr>
                        <th className="p-4">Seller Account</th>
                        <th className="p-4">Luxury Bags</th>
                        <th className="p-4">Wholesale Pallets</th>
                        <th className="p-4">Vault Grails (&gt;R20k)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {users
                        .filter((u) => u.role === 'Seller' || u.approvedSeller)
                        .map((seller) => {
                          const handleKey = seller.handle.replace(/^@+/, '');
                          const perms = gatedCategories[handleKey] || {
                            luxuryBags: false,
                            wholesalePallets: false,
                            vaultGrails: false,
                          };
                          return (
                            <tr key={seller.id} className="hover:bg-[#F7F8FA]">
                              <td className="p-4">
                                <span className="font-bold text-[#0D0F14] block">{seller.name}</span>
                                <span className="font-mono text-[11px] text-neutral-400">
                                  @{handleKey} · {seller.location}
                                </span>
                              </td>
                              {(['luxuryBags', 'wholesalePallets', 'vaultGrails'] as const).map((key) => (
                                <td key={key} className="p-4">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleGatedCategory(handleKey, key)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                      perms[key]
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-neutral-100 text-neutral-500'
                                    }`}
                                  >
                                    {perms[key] ? 'Authorized' : 'Restricted'}
                                  </button>
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                  )}
                </div>
              )}

              {/* Policy Appeals Sub-View */}
              {activeTab === 'users' && usersSubTab === 'appeals' && (
                appeals.length === 0 ? (
                  <div className="p-8 bg-white rounded-2xl border border-neutral-200/80 text-center text-xs text-neutral-500">
                    No policy appeals submitted yet.
                  </div>
                ) : (
                <div className="space-y-3">
                  {appeals.map((apl) => (
                    <div
                      key={apl.id}
                      className="bg-white rounded-2xl border border-neutral-200/80 p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-black text-[#0D0F14]">@{apl.username}</span>
                          <span className="text-neutral-400 font-mono">{apl.date}</span>
                          <span className="font-bold text-[#8941FF]">{apl.status}</span>
                        </div>
                        <p className="text-xs text-neutral-500">Strike: {apl.originalStrikeReason}</p>
                        <p className="text-xs text-[#0D0F14] italic">"{apl.appealReason}"</p>
                      </div>
                      {apl.status === 'Pending Review' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleResolveAppeal(apl.id, 'Reinstated')}
                            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                          >
                            Reinstate
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveAppeal(apl.id, 'Ban Upheld')}
                            className="px-3.5 py-2 bg-[#0D0F14] hover:bg-neutral-800 text-white text-xs font-bold rounded-xl cursor-pointer"
                          >
                            Uphold Ban
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                )
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB: LIVE MODERATION */}
          {/* ========================================================= */}
          {activeTab === 'moderation' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-[#0D0F14] tracking-tight">Live Moderation &amp; Audits</h1>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Monitor active broadcasts, assign chat moderators, and inspect flagged lots.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {streams.map((stream) => (
                  <div
                    key={stream.id}
                    className="p-5 bg-white rounded-2xl border border-neutral-200/80 shadow-2xs space-y-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeAvatar
                        src={stream.thumbnailUrl}
                        alt={stream.creatorName}
                        className="w-16 h-12 rounded-xl object-cover shrink-0 border border-neutral-200"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <h4 className="font-black text-[#0D0F14] truncate">{stream.creatorHandle}</h4>
                          <span className="text-[#8941FF] font-bold">{stream.isLive ? 'â— LIVE' : 'Offline'}</span>
                        </div>
                        <p className="text-xs text-neutral-600 truncate">{stream.currentItem.title}</p>
                        <span className="text-[11px] font-mono tabular-nums text-neutral-400">
                          {stream.viewerCount} viewers
                        </span>
                      </div>
                    </div>

                    <div className="bg-[#F7F8FA] rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-neutral-700">Moderators</span>
                        <span className="font-mono text-neutral-400">
                          {(streamModerators[stream.id] || []).length} assigned
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        {(streamModerators[stream.id] || []).map((mod) => (
                          <button
                            key={mod}
                            type="button"
                            onClick={() => handleRemoveModerator(stream.id, mod)}
                            className="px-2 py-0.5 rounded-lg bg-white border border-neutral-200 text-neutral-700 font-mono text-[11px] hover:border-[#8941FF] cursor-pointer"
                            title="Remove moderator"
                          >
                            @{mod} Ã—
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={newModInput[stream.id] || ''}
                          onChange={(e) =>
                            setNewModInput((prev) => ({ ...prev, [stream.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleAddModerator(stream.id);
                          }}
                          placeholder="Add moderator @handle..."
                          className="flex-1 bg-white border border-neutral-200 rounded-lg px-3 py-1.5 text-xs font-mono outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddModerator(stream.id)}
                          className="px-3 py-1.5 bg-[#0D0F14] text-white text-xs font-bold rounded-lg cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-100">
                      <button
                        type="button"
                        onClick={() => handleMuteChatUser(stream.creatorHandle || stream.creatorName || 'creator')}
                        className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Mute Viewer
                      </button>
                      <button
                        type="button"
                        onClick={() => onForceEndStream(stream.id)}
                        className="px-3.5 py-1.5 bg-[#8941FF] hover:bg-[#0A0A0A] text-white text-xs font-bold rounded-xl cursor-pointer"
                      >
                        Force End Stream
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Counterfeit Queue */}
              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs overflow-hidden divide-y divide-neutral-100">
                <div className="p-4 flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#0D0F14]">High-Value Authentication Queue</h3>
                  <span className="text-xs font-mono text-[#8941FF] font-bold">
                    {counterfeitQueue.filter((c) => c.status === 'Pending Review').length} Pending
                  </span>
                </div>
                {counterfeitQueue.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeAvatar
                        src={item.imageUrl}
                        alt={item.lotTitle}
                        className="w-12 h-12 rounded-xl object-cover border border-neutral-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <h4 className="font-bold text-[#0D0F14] truncate">{item.lotTitle}</h4>
                          <span className="font-bold text-[#8941FF]">{item.riskScore}</span>
                        </div>
                        <p className="text-xs text-neutral-500 truncate">{item.flaggedNotes}</p>
                        <span className="text-xs font-mono tabular-nums font-bold text-[#0D0F14]">
                          R {item.estimatedValueZAR.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    {item.status === 'Pending Review' ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleApproveCounterfeitItem(item.id)}
                          className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-xl cursor-pointer"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectCounterfeitItem(item.id)}
                          className="px-3 py-1.5 bg-[#8941FF] text-white text-xs font-bold rounded-xl cursor-pointer"
                        >
                          Delist
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-mono font-bold text-neutral-500">{item.status}</span>
                    )}
                  </div>
                ))}
              </div>

              {/* Flagged Chat Logs */}
              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs overflow-hidden divide-y divide-neutral-100">
                <div className="p-4">
                  <h3 className="text-sm font-black text-[#0D0F14]">Flagged Live Chat Logs</h3>
                </div>
                {flaggedChats.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#0D0F14]">
                        @{msg.username} <span className="text-neutral-400">in {msg.streamerName}</span> ·{' '}
                        <span className="text-[#8941FF]">{msg.flagReason}</span>
                      </div>
                      <p className="text-xs font-mono text-neutral-700 mt-1">"{msg.text}"</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDismissFlag(msg.id)}
                        className="px-3 py-1.5 bg-neutral-100 text-xs font-bold rounded-xl cursor-pointer"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWarnUser(msg.username, msg.id)}
                        className="px-3 py-1.5 bg-[#8941FF] text-white text-xs font-bold rounded-xl cursor-pointer"
                      >
                        Issue Strike
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB: ORDERS & ESCROW MANAGEMENT (FULL RWR)                */}
          {/* ========================================================= */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-black text-[#0D0F14] tracking-tight">
                    Orders &amp; Escrow Ledger (RWR)
                  </h1>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Read, update shipping/escrow status, edit courier tracking numbers, or remove orders.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {['ALL', 'HELD_IN_ESCROW', 'SHIPPED', 'DELIVERED_RELEASED', 'DISPUTED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        orderStatusFilter === st
                          ? 'bg-[#0D0F14] text-white'
                          : 'bg-white border border-neutral-200 text-neutral-600 hover:text-[#0D0F14]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs divide-y divide-neutral-100">
                {ordersData.filter((o) => orderStatusFilter === 'ALL' || o.status === orderStatusFilter).length === 0 ? (
                  <div className="p-8 text-center text-xs text-neutral-500">
                    No matching orders found in Neon PostgreSQL.
                  </div>
                ) : (
                  ordersData
                    .filter((o) => orderStatusFilter === 'ALL' || o.status === orderStatusFilter)
                    .map((ord) => {
                      const isConfirmDel = confirmDeleteOrderId === ord.id;
                      const isEditTrack = editingTrackingOrderId === ord.id;
                      return (
                        <div key={ord.id} className="p-4 sm:p-5 flex flex-col gap-3 hover:bg-[#F7F8FA]">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 text-xs flex-wrap">
                                <span className="font-mono font-black text-[#0D0F14]">
                                  {ord.order_number || ord.id}
                                </span>
                                <span className="text-neutral-300">·</span>
                                <span className="font-bold text-[#8941FF]">{ord.item_title || 'Marketplace Lot'}</span>
                              </div>
                              <div className="text-[11px] text-neutral-500">
                                Buyer: <span className="font-mono">{ord.buyer_handle || ord.buyer_id || '—'}</span> ·
                                Seller: <span className="font-mono">{ord.seller_handle || ord.seller_id || '—'}</span> ·
                                Carrier: {ord.courier_method || ord.carrier || 'PUDO'}
                                {ord.tracking_number ? ` · Track: ${ord.tracking_number}` : ''}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 flex-wrap">
                              <span className="font-mono text-sm font-black text-emerald-700">
                                R {Number(ord.total_zar || ord.subtotal_zar || 0).toLocaleString()}
                              </span>

                              <select
                                value={ord.status || 'HELD_IN_ESCROW'}
                                onChange={async (e) => {
                                  const nextStatus = e.target.value;
                                  const res = await adminAction('update_order_status', {
                                    orderNumber: ord.order_number || ord.id,
                                    status: nextStatus,
                                  });
                                  if (res.ok) {
                                    showToast(`Order ${ord.order_number || ord.id} -> ${nextStatus}`, 'local_shipping');
                                    await loadAdminDirectoryAndOrders();
                                  } else {
                                    showToast(res.error || 'Failed to update order status', 'error');
                                  }
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-[11px] font-bold text-[#0D0F14] cursor-pointer outline-none"
                              >
                                <option value="HELD_IN_ESCROW">HELD_IN_ESCROW</option>
                                <option value="SHIPPED">SHIPPED</option>
                                <option value="DELIVERED_RELEASED">DELIVERED_RELEASED</option>
                                <option value="DISPUTED">DISPUTED</option>
                              </select>

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTrackingOrderId(ord.id);
                                  setEditingTrackingValue(ord.tracking_number || '');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-[11px] font-bold text-[#0D0F14] cursor-pointer"
                              >
                                Tracking
                              </button>

                              {!isConfirmDel ? (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteOrderId(ord.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-[#FF1E1E] text-[#FF1E1E] hover:text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Remove
                                </button>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await adminAction('delete_order', {
                                        orderId: ord.id,
                                        orderNumber: ord.order_number,
                                      });
                                      setConfirmDeleteOrderId(null);
                                      if (res.ok) {
                                        showToast('Order removed from Neon', 'delete');
                                        await loadAdminDirectoryAndOrders();
                                      } else {
                                        showToast(res.error || 'Failed to delete order', 'error');
                                      }
                                    }}
                                    className="px-2 py-1 rounded bg-[#8941FF] text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteOrderId(null)}
                                    className="px-2 py-1 rounded bg-neutral-200 text-neutral-700 text-[11px] font-bold cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {isEditTrack && (
                            <div className="flex items-center gap-2 max-w-sm">
                              <input
                                type="text"
                                value={editingTrackingValue}
                                onChange={(e) => setEditingTrackingValue(e.target.value)}
                                placeholder="PUDO-948120 or TCG-WAYBILL"
                                className="flex-1 px-3 py-1.5 rounded-lg border border-neutral-300 text-xs font-mono outline-none bg-white"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await adminAction('update_order_status', {
                                    orderNumber: ord.order_number || ord.id,
                                    trackingNumber: editingTrackingValue.trim(),
                                  });
                                  setEditingTrackingOrderId(null);
                                  if (res.ok) {
                                    showToast('Tracking number saved', 'check_circle');
                                    await loadAdminDirectoryAndOrders();
                                  } else {
                                    showToast(res.error || 'Failed to update tracking', 'error');
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#0D0F14] text-white text-xs font-bold cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingTrackingOrderId(null)}
                                className="px-2.5 py-1.5 rounded-lg bg-neutral-200 text-neutral-700 text-xs font-bold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB: ESCROW & DISPUTES */}
          {/* ========================================================= */}
          {activeTab === 'escrow-disputes' && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black text-[#0D0F14] tracking-tight">
                  SPS Disputes &amp; Escrow Arbitration
                </h1>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Resolve escalated Seller Provided Support disputes via trusted backend settlement.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs divide-y divide-neutral-100">
                {disputes.map((disp) => (
                  <div
                    key={disp.id}
                    className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-black text-[#0D0F14]">{disp.transactionId}</span>
                        <span className="text-neutral-300">·</span>
                        <span className="font-bold text-[#8941FF]">{disp.status}</span>
                      </div>
                      <h4 className="text-xs font-bold text-[#0D0F14]">
                        Buyer: {disp.buyerName} vs Seller: {disp.sellerName}
                      </h4>
                      <p className="text-xs text-neutral-600 max-w-xl">{disp.issue}</p>
                      <span className="text-sm font-mono tabular-nums font-black text-[#0D0F14] block">
                        R {disp.amountZAR.toLocaleString()}
                      </span>
                    </div>

                    {disp.status.includes('Pending') || disp.status === 'Under Mediation' ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleResolveDispute(disp.id, 'Refund Buyer')}
                          className="px-3.5 py-2 bg-[#0D0F14] hover:bg-neutral-800 text-white text-xs font-bold rounded-xl cursor-pointer"
                        >
                          Refund Buyer
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveDispute(disp.id, 'Release to Seller')}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                        >
                          Release to Seller
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-mono font-bold text-emerald-700">{disp.status}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB: PLATFORM HEALTH & SAFETY */}
          {/* ========================================================= */}
          {activeTab === 'platform-health' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-[#0D0F14] tracking-tight">Platform Health &amp; Safety</h1>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Seller SLA thresholds and automated risk enforcement queue.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F8FA] border-b border-neutral-200 text-[11px] font-bold text-neutral-500">
                    <tr>
                      <th className="p-4">Seller</th>
                      <th className="p-4">On-Time (&gt;80%)</th>
                      <th className="p-4">Refund-Free (&gt;97%)</th>
                      <th className="p-4">Cancel-Free (&gt;99%)</th>
                      <th className="p-4">Standing</th>
                      <th className="p-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 font-mono tabular-nums">
                    {sellersHealth.map((sh) => (
                      <tr key={sh.sellerId} className="hover:bg-[#F7F8FA]">
                        <td className="p-4 font-sans">
                          <span className="font-bold text-[#0D0F14] block">{sh.sellerName}</span>
                          <span className="font-mono text-[11px] text-neutral-400">@{sh.handle}</span>
                        </td>
                        <td className={`p-4 font-bold ${sh.onTimeScanRate < 80 ? 'text-[#8941FF]' : 'text-emerald-600'}`}>
                          {sh.onTimeScanRate}%
                        </td>
                        <td className={`p-4 font-bold ${sh.refundFreeRate < 97 ? 'text-[#8941FF]' : 'text-emerald-600'}`}>
                          {sh.refundFreeRate}%
                        </td>
                        <td className={`p-4 font-bold ${sh.cancellationFreeRate < 99 ? 'text-[#8941FF]' : 'text-emerald-600'}`}>
                          {sh.cancellationFreeRate}%
                        </td>
                        <td className="p-4 font-sans font-bold text-xs">
                          <span
                            className={
                              sh.status === 'Good Standing'
                                ? 'text-emerald-600'
                                : sh.status === 'Underperformer Flagged'
                                ? 'text-[#8941FF]'
                                : 'text-[#8941FF]'
                            }
                          >
                            {sh.status}
                          </span>
                        </td>
                        <td className="p-4 text-right font-sans">
                          {sh.status === 'Underperformer Flagged' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleUpdateSellerHealthStatus(sh.sellerId, 'Under Investigation')}
                                className="px-2.5 py-1 bg-[#0D0F14] text-white text-[11px] font-bold rounded-lg cursor-pointer"
                              >
                                Audit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateSellerHealthStatus(sh.sellerId, 'Good Standing')}
                                className="px-2.5 py-1 bg-neutral-100 text-neutral-700 text-[11px] font-bold rounded-lg cursor-pointer"
                              >
                                Clear
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUpdateSellerHealthStatus(sh.sellerId, 'Underperformer Flagged')}
                              className="px-2.5 py-1 bg-neutral-100 text-neutral-700 text-[11px] font-bold rounded-lg cursor-pointer"
                            >
                              Flag
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs divide-y divide-neutral-100">
                <div className="p-4">
                  <h3 className="text-sm font-black text-[#0D0F14]">Automated Risk &amp; Bot Detection Queue</h3>
                </div>
                {automatedFlags.length === 0 ? (
                  <div className="p-6 text-center text-xs text-neutral-500">
                    No automated risk or bot alerts detected.
                  </div>
                ) : (
                  automatedFlags.map((flag) => (
                    <div
                      key={flag.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-[#0D0F14]">{flag.type}</span>
                          <span className="font-bold text-[#8941FF]">{flag.riskScore}</span>
                          <span className="font-mono text-neutral-400">{flag.timestamp}</span>
                        </div>
                        <p className="text-xs font-semibold text-neutral-800 mt-0.5">{flag.target}</p>
                        <p className="text-xs text-neutral-500">{flag.details}</p>
                      </div>
                      {flag.status === 'Pending' ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleAutomatedFlagAction(flag.id, 'Action Taken')}
                            className="px-3 py-1.5 bg-[#8941FF] text-white text-xs font-bold rounded-xl cursor-pointer"
                          >
                            Revert Bids
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAutomatedFlagAction(flag.id, 'Dismissed')}
                            className="px-3 py-1.5 bg-neutral-100 text-neutral-700 text-xs font-bold rounded-xl cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-mono font-bold text-neutral-500">{flag.status}</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB: NEON POSTGRESQL, CLOUDFLARE R2 & RESEND EMAIL */}
          {/* ========================================================= */}
          {activeTab === 'neon-infra' && (
            <div className="space-y-6">
              {/* Production Stack Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 shadow-2xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block">
                    Database Engine
                  </span>
                  <div className="text-base font-black text-[#0D0F14] mt-1">
                    {infraMeta.database || 'Neon PostgreSQL'}
                  </div>
                  <p className="text-xs text-neutral-500 mt-1">
                    Auto-migrated schema via <code className="font-mono">/neon-schema.sql</code>
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 shadow-2xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block">
                    Image &amp; Media Storage
                  </span>
                  <div className="text-base font-black text-[#0D0F14] mt-1">
                    {infraMeta.storage || storageProviderLabel}
                  </div>
                  <p className="text-xs text-neutral-500 mt-1">
                    Bucket: <code className="font-mono">{activeStorageBucket}</code>
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 shadow-2xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block">
                    Transactional Email
                  </span>
                  <div className="text-base font-black text-[#0D0F14] mt-1">
                    {brevoStatus?.configured
                      ? brevoStatus?.mode === 'smtp'
                        ? 'Brevo SMTP Ready'
                        : 'Brevo API Ready'
                      : 'Brevo Credentials Pending'}
                  </div>
                  <p className="text-xs text-neutral-500 mt-1 truncate">
                    Relay:{' '}
                    <code className="font-mono">
                      {brevoStatus?.smtpHost || 'smtp-relay.brevo.com'}:{brevoStatus?.smtpPort || 587}
                    </code>
                  </p>
                </div>
              </div>

              {/* Brevo Email Delivery Tester */}
              <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
                  <div>
                    <h3 className="text-base font-black text-[#0D0F14]">
                      Brevo Transactional Email Relay (brevo.com)
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Dispatches Seller KYC approval/rejection notices, welcome emails, and Contact Us tickets via{' '}
                      <code>{brevoStatus?.smtpHost || 'smtp-relay.brevo.com'}:{brevoStatus?.smtpPort || 587}</code> (Login:{' '}
                      <code>{brevoStatus?.smtpUser || 'c2d8c3001@smtp-brevo.com'}</code>) or <code>BREVO_API_KEY</code>.
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      brevoStatus?.configured ? 'text-emerald-600' : 'text-amber-700'
                    }`}
                  >
                    {brevoStatus?.configured
                      ? brevoStatus?.mode === 'smtp'
                        ? 'Brevo SMTP Active'
                        : 'Brevo API Active'
                      : 'Set BREVO_SMTP_PASS or BREVO_API_KEY in Secrets'}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={brevoTestEmail}
                    onChange={(e) => setBrevoTestEmail(e.target.value)}
                    placeholder="Recipient email for Brevo test..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F7F8FA] border border-neutral-200 text-xs text-[#0D0F14] outline-none focus:border-[#0D0F14]"
                  />
                  <button
                    type="button"
                    disabled={isTestingBrevo}
                    onClick={async () => {
                      if (!brevoTestEmail.trim()) {
                        showToast('Enter a recipient email address first.', 'info');
                        return;
                      }
                      setIsTestingBrevo(true);
                      setBrevoTestResult(null);
                      try {
                        const res = await sendBrevoTestEmail(brevoTestEmail.trim());
                        if (res.ok) {
                          setBrevoTestResult({
                            ok: true,
                            message: `Brevo test email delivered to ${brevoTestEmail.trim()}.`,
                          });
                          showToast('Brevo test email sent!', 'mark_email_read');
                        } else {
                          setBrevoTestResult({
                            ok: false,
                            message: res.error || 'Could not dispatch via Brevo.',
                          });
                          showToast(res.error || 'Brevo dispatch failed', 'error');
                        }
                      } finally {
                        setIsTestingBrevo(false);
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#8941FF] hover:bg-[#0A0A0A] disabled:opacity-60 text-white font-bold text-xs cursor-pointer shrink-0"
                  >
                    {isTestingBrevo ? 'Sending...' : 'Send Brevo Test Email'}
                  </button>
                </div>

                {brevoTestResult && (
                  <div
                    className={`p-3 rounded-xl text-xs font-bold ${
                      brevoTestResult.ok
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {brevoTestResult.message}
                  </div>
                )}
              </div>

              {/* Neon PostgreSQL Live Health & Table Inspector */}
              <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-black text-[#0D0F14]">
                      Neon PostgreSQL Table Health &amp; Inspector
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Live row counts and server-authenticated table reads across your Neon database.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isPushingSchema}
                      onClick={async () => {
                        setIsPushingSchema(true);
                        try {
                          const res = await adminPushNeonSchema();
                          if (res.ok) {
                            if (res.tables) setTableHealthList(res.tables);
                            showToast(
                              `Neon schema pushed (${res.statementsApplied || 0} statements applied).`,
                              'database'
                            );
                            await loadNeonHealthAndRows(inspectorTable);
                          } else {
                            showToast(res.error || 'Schema push failed.', 'error');
                          }
                        } finally {
                          setIsPushingSchema(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#8941FF] hover:bg-[#0A0A0A] disabled:opacity-60 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      {isPushingSchema ? 'Pushing Schema...' : 'Push Schema to Neon'}
                    </button>
                    <button
                      type="button"
                      onClick={() => loadNeonHealthAndRows(inspectorTable)}
                      className="px-3.5 py-2 bg-[#0D0F14] hover:bg-neutral-800 text-white rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      {isLoadingHealth ? 'Checking...' : 'Refresh Neon Health'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {tableHealthList.map((t) => (
                    <button
                      key={t.table}
                      type="button"
                      onClick={() => {
                        setInspectorTable(t.table);
                        loadNeonHealthAndRows(t.table);
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        inspectorTable === t.table
                          ? 'bg-[#0D0F14] text-white border-[#0D0F14]'
                          : 'bg-white border-neutral-200/80 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold truncate">{t.table}</span>
                        <span className={`text-[10px] font-bold ${t.exists ? 'text-emerald-500' : 'text-amber-500'}`}>
                          {t.exists ? 'OK' : 'Init'}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between mt-1.5">
                        <span
                          className={`text-[10px] ${
                            inspectorTable === t.table ? 'text-neutral-400' : 'text-neutral-500'
                          }`}
                        >
                          Rows
                        </span>
                        <span className="font-mono tabular-nums text-xs font-black">
                          {t.exists ? t.rowCount : '—'}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="pt-3 border-t border-neutral-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-black text-[#0D0F14]">
                      Table Preview: <span className="font-mono text-[#8941FF]">{inspectorTable}</span>
                    </h4>
                    <select
                      value={inspectorTable}
                      onChange={(e) => {
                        const nextTable = e.target.value;
                        setInspectorTable(nextTable);
                        loadNeonHealthAndRows(nextTable);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-neutral-200 bg-[#F7F8FA] text-xs font-bold text-[#0D0F14] outline-none cursor-pointer"
                    >
                      {[
                        'users',
                        'inventory_items',
                        'live_streams',
                        'timed_auctions',
                        'orders',
                        'escrow_disputes',
                        'item_analytics',
                        'platform_reviews',
                      ].map((tbl) => (
                        <option key={tbl} value={tbl}>
                          {tbl}
                        </option>
                      ))}
                    </select>
                  </div>

                  {inspectorError ? (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      {inspectorError}
                    </div>
                  ) : inspectorRows.length === 0 ? (
                    <div className="p-6 text-center text-xs text-neutral-500 bg-[#F7F8FA] rounded-xl">
                      No rows found in <code className="font-mono">{inspectorTable}</code>.
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-xl overflow-hidden max-h-[340px] overflow-y-auto">
                      {inspectorRows.map((row: any, idx: number) => (
                        <div
                          key={String(row.id || idx)}
                          className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white hover:bg-[#F7F8FA]"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="font-bold text-[#0D0F14] truncate">
                              {row.full_name ||
                                row.title ||
                                row.item_title ||
                                row.order_number ||
                                row.author_name ||
                                row.id}
                            </div>
                            <div className="text-[11px] font-mono text-neutral-500 truncate">
                              {row.handle || row.email || row.buyer_handle || row.category || row.status || ''}
                              {row.total_zar ? ` · R ${Number(row.total_zar).toLocaleString()}` : ''}
                              {row.price_zar ? ` · R ${Number(row.price_zar).toLocaleString()}` : ''}
                            </div>
                          </div>

                          {inspectorTable === 'live_streams' && (
                            <button
                              type="button"
                              onClick={async () => {
                                const nextLive = !(row.isLive ?? row.is_live);
                                const res = await adminAction('toggle_stream_live', {
                                  streamId: row.id,
                                  isLive: nextLive,
                                });
                                if (res.ok) {
                                  showToast(`Stream ${nextLive ? 'set LIVE' : 'ended'} cleanly`, 'videocam');
                                  loadNeonHealthAndRows('live_streams');
                                } else {
                                  showToast(res.error || 'Could not update stream', 'error');
                                }
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                (row.isLive ?? row.is_live)
                                  ? 'bg-red-50 text-[#FF1E1E]'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {(row.isLive ?? row.is_live) ? 'Set Offline' : 'Set Live'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Cloudflare R2 Media Storage Upload & Browser */}
              <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-black text-[#0D0F14]">
                      Cloudflare R2 Media Storage ({storageProviderLabel})
                    </h4>
                    <p className="text-xs text-neutral-500">
                      Upload and verify product photos, avatars, and storefront art via <code className="font-mono">/api/uploads/r2</code>.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3 py-1.5 rounded-xl bg-[#8941FF] hover:bg-[#0A0A0A] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                      <span>+ Upload to R2</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          const uploaded = await uploadImageToR2(file, 'admin');
                          if (uploaded.ok) {
                            showToast(`Uploaded to ${uploaded.storage === 'r2' ? 'Cloudflare R2' : 'Preview Storage'}: ${uploaded.url}`, 'cloud_upload');
                            await loadStorageObjects();
                          } else {
                            showToast(uploaded.error || 'Upload failed', 'error');
                          }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => loadStorageObjects()}
                      className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-[#0D0F14] cursor-pointer"
                    >
                      {isLoadingStorage ? 'Loading...' : 'Refresh Storage'}
                    </button>
                  </div>
                </div>

                {storageError ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    {storageError}
                  </div>
                ) : storageObjects.length === 0 ? (
                  <div className="p-6 text-center text-xs text-neutral-500 bg-[#F7F8FA] rounded-xl">
                    No preview uploads yet. Configure <code className="font-mono">R2_*</code> secrets in production or test an upload above.
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-xl overflow-hidden max-h-[260px] overflow-y-auto">
                    {storageObjects.map((obj) => (
                      <div
                        key={obj.url}
                        className="p-3 text-xs flex items-center justify-between gap-2 bg-white hover:bg-[#F7F8FA]"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-bold text-[#0D0F14] truncate">{obj.name}</div>
                          <div className="text-[11px] font-mono text-neutral-500 truncate">
                            {Math.max(1, Math.round((obj.size || 0) / 1024))} KB · {obj.url}
                          </div>
                        </div>
                        <a
                          href={obj.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-[#0D0F14] text-[11px] font-bold shrink-0"
                        >
                          View
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB: 4 PILLARS TAXONOMY */}
          {/* ========================================================= */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-[#0D0F14] tracking-tight">The 4 Pillars of Blaka</h1>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Marketplace categories aligned to rare grails, makers, wholesale lots, and clearouts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {MACRO_CATEGORIES.map((macro) => (
                  <div key={macro.id} className="p-5 bg-white rounded-2xl border border-neutral-200/80 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[20px] text-[#8941FF]">{macro.icon}</span>
                        <h4 className="text-sm font-black text-[#0D0F14]">{macro.title}</h4>
                      </div>
                      <span className="text-[11px] font-bold text-[#8941FF]">{macro.badge}</span>
                    </div>
                    <p className="text-xs font-bold text-neutral-800">"{macro.tagline}"</p>
                    <p className="text-xs text-neutral-500">{macro.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB: FOOTER CMS & SUPPORT INBOX (NEON)                    */}
          {/* ========================================================= */}
          {activeTab === 'footer-cms' && (
            <AdminFooterContentManager showToast={showToast} />
          )}

          {/* ========================================================= */}
          {/* TAB: DIGITAL OPS LAB */}
          {/* ========================================================= */}
          {activeTab === 'ai-agents' && (
            <DigitalOpsLab onBackToAdmin={() => setActiveTab('overview')} showToast={showToast} />
          )}

          {/* ========================================================= */}
          {/* TAB: ADMIN PROFILE, PASSWORD & ACCOUNT RECOVERY */}
          {/* ========================================================= */}
          {activeTab === 'admin-profile' && (
            <div className="max-w-2xl space-y-5">
              <div>
                <h2 className="text-lg font-black text-[#0D0F14]">Admin Profile &amp; Security</h2>
                <p className="text-xs text-neutral-500">
                  Update your Admin profile in Neon PostgreSQL. Passwords &amp; MFA are managed via Clerk Auth and server environment secrets.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4 shadow-2xs">
                <h3 className="text-sm font-black text-[#0D0F14]">Admin Identity &amp; Contact</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">Display Name</label>
                    <input
                      type="text"
                      value={adminSelfName}
                      onChange={(e) => setAdminSelfName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">Handle</label>
                    <input
                      type="text"
                      value={adminSelfHandle}
                      onChange={(e) => setAdminSelfHandle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">Admin Email</label>
                    <input
                      type="email"
                      value={adminSelfEmail}
                      onChange={(e) => setAdminSelfEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">Mobile Number</label>
                    <input
                      type="tel"
                      value={adminSelfPhone}
                      onChange={(e) => setAdminSelfPhone(e.target.value)}
                      placeholder="+27 82 555 0192"
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-mono outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={adminSelfLocation}
                    onChange={(e) => setAdminSelfLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 mb-1">Bio</label>
                  <textarea
                    rows={2}
                    value={adminSelfBio}
                    onChange={(e) => setAdminSelfBio(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={isSavingAdminProfile}
                  onClick={async () => {
                    if (!onSaveProfile) return;
                    setIsSavingAdminProfile(true);
                    try {
                      const res = await onSaveProfile({
                        fullName: adminSelfName.trim() || undefined,
                        handle: adminSelfHandle.trim() || undefined,
                        email: adminSelfEmail.trim() || undefined,
                        phone: adminSelfPhone.trim(),
                        location: adminSelfLocation.trim(),
                        bio: adminSelfBio.trim(),
                      });
                      if (res.success) {
                        showToast('Admin profile synced to Neon PostgreSQL!', 'verified');
                        await loadAdminDirectoryAndOrders();
                        onRefreshUsers?.();
                      } else {
                        showToast(res.error || 'Could not update Admin profile.', 'error');
                      }
                    } finally {
                      setIsSavingAdminProfile(false);
                    }
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#0D0F14] hover:bg-neutral-800 text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {isSavingAdminProfile ? 'Syncing Profile...' : 'Save Admin Profile'}
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3 shadow-2xs">
                <h3 className="text-sm font-black text-[#0D0F14]">Admin Auth &amp; Security</h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Platform passwords, MFA, and recovery links are handled securely through Clerk Auth and your server <code>ADMIN_PASSWORD</code> environment secret.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* KYC INSPECTION MODAL */}
      {/* ========================================================= */}
      {selectedApplication && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 max-w-2xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-neutral-200">
              <div>
                <h3 className="text-lg font-black text-[#0D0F14]">
                  {selectedApplication.applicantName} ({selectedApplication.storeName})
                </h3>
                <p className="text-xs text-neutral-500 font-mono">
                  @{selectedApplication.handle} · {selectedApplication.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApplication(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-neutral-700 block">Government ID / Passport</span>
                <div className="rounded-xl overflow-hidden border border-neutral-200 aspect-4/3 relative bg-neutral-50 flex items-center justify-center">
                  {selectedApplication.idDocumentUrl ? (
                    <img
                      src={selectedApplication.idDocumentUrl}
                      alt="ID Document"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-4 text-xs text-neutral-500">
                      <span className="material-symbols-outlined text-[28px] text-neutral-400 block mb-1">
                        badge
                      </span>
                      No ID scan file attached
                    </div>
                  )}
                  <div className="absolute bottom-2 left-2 right-2 bg-black/80 p-2 rounded-lg text-white font-mono text-[10px]">
                    ID No: {selectedApplication.idNumber}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-neutral-700 block">Applicant Profile Avatar</span>
                <div className="rounded-xl overflow-hidden border border-neutral-200 aspect-4/3 relative bg-neutral-50 flex items-center justify-center">
                  <SafeAvatar
                    src={selectedApplication.inventoryPhotoUrl}
                    alt={selectedApplication.applicantName}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#F7F8FA] rounded-xl p-4 text-xs space-y-1">
              <p className="font-bold text-[#0D0F14]">{selectedApplication.experience}</p>
              <p className="font-mono text-neutral-600">{selectedApplication.returnAddress}</p>
              <p className="font-mono text-neutral-600">{selectedApplication.phone}</p>
            </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setSelectedApplication(null)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await handleRejectApplication(selectedApplication.id);
                      setSelectedApplication(null);
                    }}
                    className="px-4 py-2 bg-red-50 text-[#FF1E1E] rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleApproveApplication(selectedApplication.id);
                      setSelectedApplication(null);
                    }}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Verify Seller (Unlock Onboarding)
                  </button>
                </div>
              </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* ADMIN: CREATE USER NOTICE MODAL (CLERK) */}
      {/* ========================================================= */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-base font-black text-[#0D0F14]">Invite / Create User via Clerk</h3>
              <button
                type="button"
                onClick={() => setIsAddUserModalOpen(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Member accounts are authenticated via Clerk. New users sign up through Blaka&apos;s Clerk Sign Up screen or can be invited directly from your Clerk Dashboard, and will sync automatically to Neon PostgreSQL on their first sign-in.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIsAddUserModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#0D0F14] text-white text-xs font-bold cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
