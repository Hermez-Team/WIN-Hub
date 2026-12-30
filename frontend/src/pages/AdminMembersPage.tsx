import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Users,
  Search,
  UserPlus,
  ShieldCheck,
  Edit3,
  Loader2,
  Check,
} from 'lucide-react';
import { Modal } from '../components/common/Modal';
import {
  adminService,
  STAFF_SECTION_KEYS,
  type StaffSectionKey,
} from '../services/adminService';
import { authService } from '../services/authService';
import type { UserProfile, UserRole } from '../types/models';
import { useToast } from '../context/ToastContext';

const SECTION_LABELS: Record<StaffSectionKey, { ar: string; en: string }> = {
  overview: { ar: 'نظرة عامة والتحليلات', en: 'Overview & Analytics' },
  checkin: { ar: 'تسجيل الدخول QR', en: 'QR Check-In' },
  bookings: { ar: 'الحجوزات', en: 'Bookings' },
  inventory: { ar: 'المخزون', en: 'Inventory' },
  events: { ar: 'المجتمع والفعاليات', en: 'Community & Events' },
  spaces: { ar: 'المساحات والأسعار', en: 'Spaces & Pricing' },
  subscriptions: { ar: 'الباقات والاشتراكات', en: 'Subscriptions' },
  landing: { ar: 'إدارة الصفحة والواتساب', en: 'Landing & WhatsApp' },
};

export const AdminMembersPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Create Staff/Admin modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'STAFF' as UserRole,
    staffPermissions: ['checkin', 'bookings', 'inventory'] as string[],
  });
  const [savingCreate, setSavingCreate] = useState(false);

  // Edit user profile & permissions modal
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: '',
    phone: '',
    affiliation: '',
    role: 'MEMBER' as UserRole,
    staffPermissions: [] as string[],
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const loadUsers = async (query?: string) => {
    setLoading(true);
    try {
      const data = await adminService.listUsers(query);
      setUsers(data);
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadUsers(search);
  };

  const toggleSection = (list: string[], key: string): string[] =>
    list.includes(key) ? list.filter((k) => k !== key) : [...list, key];

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCreate(true);
    try {
      await adminService.createUser({
        fullName: createForm.fullName.trim(),
        email: createForm.email.trim(),
        phone: createForm.phone.trim() || undefined,
        password: createForm.password,
        role: createForm.role,
        staffPermissions: createForm.role === 'STAFF' ? createForm.staffPermissions : undefined,
      });
      showToast(isAr ? 'تم إنشاء الحساب بنجاح' : 'Account created successfully', 'success');
      setCreateOpen(false);
      setCreateForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        role: 'STAFF',
        staffPermissions: ['checkin', 'bookings', 'inventory'],
      });
      await loadUsers(search);
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to create user', 'error');
    } finally {
      setSavingCreate(false);
    }
  };

  const openEditModal = (u: UserProfile) => {
    setEditingUser(u);
    setEditForm({
      fullName: u.fullName || '',
      phone: u.phone || '',
      affiliation: u.affiliation || '',
      role: u.role,
      staffPermissions: u.staffPermissions ?? ['checkin', 'bookings', 'inventory'],
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    try {
      await authService.updateProfile(editingUser.userId, {
        fullName: editForm.fullName.trim(),
        phone: editForm.phone.trim(),
        affiliation: editForm.affiliation.trim(),
      });
      if (editForm.role !== editingUser.role) {
        await adminService.updateUserRole(editingUser.userId, editForm.role);
      }
      if (editForm.role === 'STAFF') {
        await adminService.updateUserPermissions(editingUser.userId, editForm.staffPermissions);
      }
      showToast(isAr ? 'تم تحديث بيانات العضو والصلاحيات' : 'Member & permissions updated', 'success');
      setEditingUser(null);
      await loadUsers(search);
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to update user', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
            {isAr ? 'إدارة الأعضاء والموظفين' : 'Members & Staff Management'}
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {isAr
              ? 'إدارة حسابات الأعضاء، إنشاء حسابات الموظفين، وتحديد صلاحيات الأقسام بدقة'
              : 'Search members, switch roles, provision staff accounts, and manage section permissions'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>{isAr ? 'إضافة موظف / مشرف' : 'Add Staff / Admin'}</span>
        </button>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث بالاسم، البريد الإلكتروني، الهاتف، أو كود العضوية...'
                : 'Search by name, email, phone, or member code...'
            }
            className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#F49A38]"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#202648] text-white text-sm font-bold hover:bg-[#2d3561]"
        >
          {isAr ? 'بحث' : 'Search'}
        </button>
      </form>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] card-shadow overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#64748B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#F49A38]" />
            <span>{isAr ? 'جاري تحميل الحسابات...' : 'Loading accounts...'}</span>
          </div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            <Users className="w-8 h-8 mx-auto mb-2 text-[#94A3B8]" />
            {isAr ? 'لا توجد حسابات مطابقة' : 'No matching users found'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F9FC] border-b border-[#E5E7EB] text-[#64748B] text-xs">
                <tr>
                  <th className="text-start py-3.5 px-4 font-bold">{isAr ? 'الاسم' : 'Name'}</th>
                  <th className="text-start py-3.5 px-4 font-bold">{isAr ? 'التواصل' : 'Contact'}</th>
                  <th className="text-start py-3.5 px-4 font-bold">{isAr ? 'الدور' : 'Role'}</th>
                  <th className="text-start py-3.5 px-4 font-bold">{isAr ? 'الصلاحيات' : 'Permissions'}</th>
                  <th className="text-end py-3.5 px-4 font-bold">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {users.map((u) => (
                  <tr key={u.userId} className="hover:bg-[#FBFBFD]">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-[#1A1E36]">{u.fullName}</p>
                      <p className="text-xs text-[#64748B] font-num">{u.memberCode}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs text-[#1A1E36] font-num">{u.email}</p>
                      <p className="text-xs text-[#64748B] font-num">{u.phone || '—'}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold ${
                          u.role === 'ADMIN'
                            ? 'bg-[#202648] text-white'
                            : u.role === 'STAFF'
                              ? 'bg-[#FEEDDA] text-[#C26A0D]'
                              : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {u.role === 'ADMIN' ? (
                        <span className="text-xs font-semibold text-[#16A34A]">
                          {isAr ? 'صلاحية كاملة' : 'Full Access'}
                        </span>
                      ) : u.role === 'STAFF' ? (
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(u.staffPermissions ?? []).map((p) => (
                            <span
                              key={p}
                              className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#334155] text-[11px] font-semibold"
                            >
                              {isAr
                                ? SECTION_LABELS[p as StaffSectionKey]?.ar ?? p
                                : SECTION_LABELS[p as StaffSectionKey]?.en ?? p}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-bold text-[#202648] hover:border-[#F49A38]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Staff/Admin Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={isAr ? 'إنشاء حساب موظف أو مشرف' : 'Create Staff or Admin Account'}
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'الاسم الكامل' : 'Full Name'}
              </label>
              <input
                required
                value={createForm.fullName}
                onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'الدور' : 'Role'}
              </label>
              <select
                value={createForm.role}
                onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as UserRole })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white"
              >
                <option value="STAFF">STAFF</option>
                <option value="ADMIN">ADMIN</option>
                <option value="MEMBER">MEMBER</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'البريد الإلكتروني' : 'Email'}
              </label>
              <input
                required
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'رقم الهاتف (اختياري)' : 'Phone (optional)'}
              </label>
              <input
                value={createForm.phone}
                onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1">
              {isAr ? 'كلمة المرور' : 'Password'}
            </label>
            <input
              required
              minLength={6}
              type="password"
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
            />
          </div>

          {createForm.role === 'STAFF' && (
            <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#202648]">
                <ShieldCheck className="w-4 h-4 text-[#F49A38]" />
                <span>{isAr ? 'صلاحيات الأقسام للموظف' : 'Granular Staff Section Permissions'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STAFF_SECTION_KEYS.map((key) => {
                  const checked = createForm.staffPermissions.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setCreateForm({
                          ...createForm,
                          staffPermissions: toggleSection(createForm.staffPermissions, key),
                        })
                      }
                      className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${
                        checked
                          ? 'bg-[#FEEDDA] border-[#F49A38] text-[#202648]'
                          : 'bg-white border-[#E5E7EB] text-[#64748B]'
                      }`}
                    >
                      <span>{isAr ? SECTION_LABELS[key].ar : SECTION_LABELS[key].en}</span>
                      {checked && <Check className="w-3.5 h-3.5 text-[#F49A38]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E5E7EB] text-sm font-bold text-[#64748B]"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={savingCreate}
              className="px-5 py-2 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] disabled:opacity-60"
            >
              {savingCreate ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'إنشاء الحساب' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit User & Permissions Modal */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={isAr ? 'تعديل بيانات العضو والصلاحيات' : 'Edit Member & Permissions'}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'الاسم الكامل' : 'Full Name'}
              </label>
              <input
                required
                value={editForm.fullName}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'الدور' : 'Role'}
              </label>
              <select
                value={editForm.role}
                onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UserRole })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white"
              >
                <option value="MEMBER">MEMBER</option>
                <option value="STAFF">STAFF</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'الهاتف' : 'Phone'}
              </label>
              <input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'الجامعة / العمل' : 'Affiliation'}
              </label>
              <input
                value={editForm.affiliation}
                onChange={(e) => setEditForm({ ...editForm, affiliation: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
          </div>

          {editForm.role === 'STAFF' && (
            <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#202648]">
                <ShieldCheck className="w-4 h-4 text-[#F49A38]" />
                <span>{isAr ? 'الأقسام المسموح بها للموظف' : 'Allowed Staff Sections'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STAFF_SECTION_KEYS.map((key) => {
                  const checked = editForm.staffPermissions.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setEditForm({
                          ...editForm,
                          staffPermissions: toggleSection(editForm.staffPermissions, key),
                        })
                      }
                      className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${
                        checked
                          ? 'bg-[#FEEDDA] border-[#F49A38] text-[#202648]'
                          : 'bg-white border-[#E5E7EB] text-[#64748B]'
                      }`}
                    >
                      <span>{isAr ? SECTION_LABELS[key].ar : SECTION_LABELS[key].en}</span>
                      {checked && <Check className="w-3.5 h-3.5 text-[#F49A38]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="px-4 py-2 rounded-xl border border-[#E5E7EB] text-sm font-bold text-[#64748B]"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-5 py-2 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] disabled:opacity-60"
            >
              {savingEdit ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ التغييرات' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
