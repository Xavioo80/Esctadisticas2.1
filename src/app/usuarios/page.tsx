'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import {
  Users,
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  Search,
  Check,
  X,
  KeyRound,
  Mail,
  UserPlus,
  Shield,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';

interface UserItem {
  id: number;
  name: string;
  email: string;
  role: string;
  password_plain?: string;
  created_at: string | null;
  updated_at: string | null;
}

interface RoleItem {
  id: number;
  slug: string;
  nombre: string;
  descripcion: string | null;
  permisos: string | null;
  color: string;
}

const ROLE_COLORS: Record<string, { label: string; badge: string }> = {
  indigo: { label: 'Índigo', badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30' },
  emerald: { label: 'Esmeralda', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30' },
  sky: { label: 'Azul Cielo', badge: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300 border-sky-200 dark:border-sky-500/30' },
  pink: { label: 'Rosa', badge: 'bg-pink-100 text-pink-800 dark:bg-pink-500/20 dark:text-pink-300 border-pink-200 dark:border-pink-500/30' },
  amber: { label: 'Ámbar', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border-amber-200 dark:border-amber-500/30' },
  purple: { label: 'Púrpura', badge: 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300 border-purple-200 dark:border-purple-500/30' },
  rose: { label: 'Carmesí', badge: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border-rose-200 dark:border-rose-500/30' },
};

export default function UsuariosPage() {
  const [activeTab, setActiveTab] = useState<'usuarios' | 'roles'>('usuarios');
  const [users, setUsers] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Modal Crear / Editar Usuario
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRole, setURole] = useState('analista');
  const [uPassword, setUPassword] = useState('');
  const [showAllPasswords, setShowAllPasswords] = useState(false);
  const [visiblePassIds, setVisiblePassIds] = useState<Record<number, boolean>>({});
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [editingPassUserId, setEditingPassUserId] = useState<number | null>(null);
  const [editingPassVal, setEditingPassVal] = useState('');
  const [savingPassId, setSavingPassId] = useState<number | null>(null);

  // Modal Crear / Editar Rol
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [rNombre, setRNombre] = useState('');
  const [rSlug, setRSlug] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rPermisos, setRPermisos] = useState('');
  const [rColor, setRColor] = useState('indigo');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/usuarios', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setUsers(data.users || []);
        setRoles(data.roles || []);
      }
    } catch (err) {
      console.error('Error cargando usuarios:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  const roleMap = useMemo(() => {
    const map: Record<string, RoleItem> = {};
    for (const r of roles) map[r.slug.toLowerCase()] = r;
    return map;
  }, [roles]);

  const openNewUser = () => {
    setEditingUser(null);
    setUName('');
    setUEmail('');
    setURole(roles[1]?.slug || roles[0]?.slug || 'analista');
    setUPassword('');
    setShowModalPassword(false);
    setUserModalOpen(true);
  };

  const openEditUser = (u: UserItem) => {
    setEditingUser(u);
    setUName(u.name);
    setUEmail(u.email);
    setURole(u.role || 'analista');
    setUPassword(u.password_plain || 'password');
    setShowModalPassword(false);
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isEdit = Boolean(editingUser);
      const res = await fetch('/api/usuarios', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingUser?.id,
          name: uName.trim(),
          email: uEmail.trim(),
          role: uRole,
          password: uPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo guardar el usuario');
      }
      setUserModalOpen(false);
      await loadData();
      Swal.fire({
        icon: 'success',
        title: isEdit ? 'Usuario actualizado' : 'Usuario creado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInlinePassword = async (u: UserItem) => {
    const clean = editingPassVal.trim();
    if (!clean) return;
    setSavingPassId(u.id);
    try {
      const res = await fetch('/api/usuarios', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          password: clean,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo actualizar la contraseña');
      }
      setEditingPassUserId(null);
      await loadData();
      Swal.fire({
        icon: 'success',
        title: 'Contraseña actualizada',
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setSavingPassId(null);
    }
  };

  const handleDeleteUser = async (u: UserItem) => {
    const confirm = await Swal.fire({
      title: `¿Eliminar a "${u.name}"?`,
      text: `Correo: ${u.email}. Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#e11d48',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await fetch(`/api/usuarios?id=${u.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo eliminar');
      }
      await loadData();
      Swal.fire({ icon: 'success', title: 'Usuario eliminado', timer: 1400, showConfirmButton: false });
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const openNewRole = () => {
    setEditingRole(null);
    setRNombre('');
    setRSlug('');
    setRDesc('');
    setRPermisos('informes,ingresos');
    setRColor('indigo');
    setRoleModalOpen(true);
  };

  const openEditRole = (r: RoleItem) => {
    setEditingRole(r);
    setRNombre(r.nombre);
    setRSlug(r.slug);
    setRDesc(r.descripcion || '');
    setRPermisos(r.permisos || '');
    setRColor(r.color || 'indigo');
    setRoleModalOpen(true);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_role',
          id: editingRole?.id,
          nombre: rNombre.trim(),
          slug: rSlug.trim(),
          descripcion: rDesc.trim(),
          permisos: rPermisos.trim(),
          color: rColor,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo guardar el rol');
      }
      setRoleModalOpen(false);
      await loadData();
      Swal.fire({ icon: 'success', title: 'Rol guardado', timer: 1400, showConfirmButton: false });
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async (r: RoleItem) => {
    const confirm = await Swal.fire({
      title: `¿Eliminar el rol "${r.nombre}"?`,
      text: 'Los usuarios con este rol conservarán su acceso pero deberás reasignar su rol.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#e11d48',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_role', id: r.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo eliminar el rol');
      }
      await loadData();
      Swal.fire({ icon: 'success', title: 'Rol eliminado', timer: 1400, showConfirmButton: false });
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)] rounded-xl border border-[var(--border-color)]">
      {/* Encabezado */}
      <div className="shrink-0 border-b border-[var(--border-color)] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <ShieldCheck size={19} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight leading-tight">
              Gestión de Usuarios y Roles
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Creación, edición y control de cuentas de acceso y perfiles del sistema
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'usuarios' ? (
            <button
              type="button"
              onClick={openNewUser}
              className="h-8 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <UserPlus size={14} />
              <span>Nuevo Usuario</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openNewRole}
              className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Plus size={14} />
              <span>Nuevo Rol</span>
            </button>
          )}

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="h-8 px-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Recargar</span>
          </button>
        </div>
      </div>

      {/* Barra de Toggle Buttons + Buscador */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-color)] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('usuarios')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
              activeTab === 'usuarios'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border-color)] hover:bg-[var(--bg-surface-hover)]'
            }`}
          >
            <Users size={14} />
            <span>Usuarios del Sistema ({users.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('roles')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
              activeTab === 'roles'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border-color)] hover:bg-[var(--bg-surface-hover)]'
            }`}
          >
            <Shield size={14} />
            <span>Roles y Permisos ({roles.length})</span>
          </button>
        </div>

        {activeTab === 'usuarios' && (
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar usuario, correo o rol..."
              className="w-full h-8 pl-8 pr-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs outline-none focus:border-indigo-500"
            />
          </div>
        )}
      </div>

      {/* Tabla Principal */}
      <div className="flex-1 min-h-0 p-3 overflow-hidden flex flex-col">
        <div className="flex-1 min-h-0 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-lg overflow-auto table-responsive-container">
          {loading ? (
            <div className="h-full flex items-center justify-center p-12 text-xs text-[var(--text-muted)] gap-2">
              <RefreshCw size={18} className="animate-spin text-indigo-500" />
              <span>Cargando usuarios y roles...</span>
            </div>
          ) : activeTab === 'usuarios' ? (
            <table className="w-full min-w-[880px] border-collapse table-crosshair table-custom-font text-xs">
              <thead className="sticky top-0 z-30">
                <tr>
                  <th className="px-3 py-2.5 text-center w-14">ID</th>
                  <th className="px-3 py-2.5 text-left">Nombre / Usuario</th>
                  <th className="px-3 py-2.5 text-left">Correo Electrónico</th>
                  <th className="px-3 py-2.5 text-left w-56">
                    <div className="flex items-center justify-between gap-2">
                      <span>Contraseña</span>
                      <button
                        type="button"
                        onClick={() => setShowAllPasswords((prev) => !prev)}
                        title={showAllPasswords ? 'Ocultar todas las contraseñas' : 'Ver todas las contraseñas'}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200/70 dark:bg-slate-700/70 hover:bg-slate-300/80 dark:hover:bg-slate-600 transition cursor-pointer"
                      >
                        {showAllPasswords ? <EyeOff size={12} /> : <Eye size={12} />}
                        <span>{showAllPasswords ? 'Ocultar' : 'Ver todas'}</span>
                      </button>
                    </div>
                  </th>
                  <th className="px-3 py-2.5 text-center w-44">Rol Asignado</th>
                  <th className="px-3 py-2.5 text-center w-40">Registro</th>
                  <th className="px-3 py-2.5 text-center w-32">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[var(--text-muted)]">
                      No se encontraron usuarios.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const roleInfo = roleMap[(u.role || '').toLowerCase()];
                    const badgeCls =
                      ROLE_COLORS[roleInfo?.color || 'indigo']?.badge || ROLE_COLORS.indigo.badge;
                    const plainPass = u.password_plain || 'password';
                    const isPassVisible = showAllPasswords || Boolean(visiblePassIds[u.id]);
                    const isEditingPass = editingPassUserId === u.id;
                    return (
                      <tr key={u.id}>
                        <td className="px-3 py-2 text-center font-mono">{u.id}</td>
                        <td className="px-3 py-2 text-left font-bold">{u.name}</td>
                        <td className="px-3 py-2 text-left">{u.email}</td>
                        <td className="px-3 py-2 text-left">
                          {isEditingPass ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                autoFocus
                                value={editingPassVal}
                                onChange={(e) => setEditingPassVal(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSaveInlinePassword(u);
                                  } else if (e.key === 'Escape') {
                                    setEditingPassUserId(null);
                                  }
                                }}
                                placeholder="Nueva contraseña..."
                                className="h-7 w-32 px-2 rounded border border-indigo-400 dark:border-indigo-500 bg-white dark:bg-slate-900 text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500/30"
                              />
                              <button
                                type="button"
                                disabled={savingPassId === u.id}
                                onClick={() => handleSaveInlinePassword(u)}
                                title="Guardar contraseña"
                                className="p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer disabled:opacity-50"
                              >
                                {savingPassId === u.id ? (
                                  <RefreshCw size={12} className="animate-spin" />
                                ) : (
                                  <Check size={13} />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPassUserId(null)}
                                title="Cancelar"
                                className="p-1 rounded border border-[var(--border-color)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs tracking-wide select-all">
                                {isPassVisible ? plainPass : '••••••••'}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setVisiblePassIds((prev) => ({
                                      ...prev,
                                      [u.id]: !prev[u.id],
                                    }))
                                  }
                                  title={isPassVisible ? 'Ocultar contraseña' : 'Ver contraseña'}
                                  className="p-1 rounded hover:bg-[var(--bg-surface-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  {isPassVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPassUserId(u.id);
                                    setEditingPassVal(plainPass);
                                  }}
                                  title="Editar contraseña en línea"
                                  className="p-1 rounded hover:bg-[var(--bg-surface-hover)] text-indigo-600 dark:text-indigo-400 cursor-pointer"
                                >
                                  <Pencil size={12} />
                                </button>
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeCls}`}>
                            {roleInfo?.nombre || u.role}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center text-[var(--text-muted)]">
                          {u.created_at ? String(u.created_at).slice(0, 10) : '—'}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              className="p-1.5 rounded-md btn-crud-edit cursor-pointer"
                              title="Editar usuario"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 rounded-md btn-crud-delete cursor-pointer"
                              title="Eliminar usuario"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[720px] border-collapse table-crosshair table-custom-font text-xs">
              <thead className="sticky top-0 z-30">
                <tr>
                  <th className="px-3 py-2.5 text-left w-44">Identificador (Slug)</th>
                  <th className="px-3 py-2.5 text-left w-48">Nombre del Rol</th>
                  <th className="px-3 py-2.5 text-left">Descripción y Alcance</th>
                  <th className="px-3 py-2.5 text-center w-28">Usuarios</th>
                  <th className="px-3 py-2.5 text-center w-28">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => {
                  const badgeCls = ROLE_COLORS[r.color || 'indigo']?.badge || ROLE_COLORS.indigo.badge;
                  const count = users.filter((u) => (u.role || '').toLowerCase() === r.slug.toLowerCase()).length;
                  return (
                    <tr key={r.id}>
                      <td className="px-3 py-2 text-left font-mono">{r.slug}</td>
                      <td className="px-3 py-2 text-left">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeCls}`}>
                          {r.nombre}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-left concept-cell-wrap">
                        {r.descripcion || '—'}
                      </td>
                      <td className="px-3 py-2 text-center font-bold">{count}</td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditRole(r)}
                            className="p-1.5 rounded-md btn-crud-edit cursor-pointer"
                            title="Editar rol"
                          >
                            <Pencil size={13} />
                          </button>
                          {r.slug !== 'administrador' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRole(r)}
                              className="p-1.5 rounded-md btn-crud-delete cursor-pointer"
                              title="Eliminar rol"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal Usuario */}
      {userModalOpen && (
        <div className="fixed inset-0 z-[95] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-modal-enter">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60">
              <h3 className="text-sm font-extrabold flex items-center gap-2">
                <UserPlus size={16} className="text-indigo-500" />
                <span>{editingUser ? 'Editar Usuario' : 'Crear Nuevo Usuario'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold mb-1">Nombre / Usuario *</label>
                <input
                  type="text"
                  required
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                  placeholder="Ej: Dra. María López"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 flex items-center gap-1.5">
                  <Mail size={13} className="text-slate-400" /> Correo Electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={uEmail}
                  onChange={(e) => setUEmail(e.target.value)}
                  placeholder="usuario@cissm.com"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 flex items-center gap-1.5">
                  <Shield size={13} className="text-slate-400" /> Rol del Usuario *
                </label>
                <select
                  value={uRole}
                  onChange={(e) => setURole(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                >
                  {roles.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {r.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1 flex items-center gap-1.5">
                  <KeyRound size={13} className="text-slate-400" />
                  <span>
                    {editingUser ? 'Contraseña (editable)' : 'Contraseña *'}
                  </span>
                </label>
                <div className="relative">
                  <input
                    type={showModalPassword ? 'text' : 'password'}
                    required={!editingUser}
                    value={uPassword}
                    onChange={(e) => setUPassword(e.target.value)}
                    placeholder={editingUser ? 'Dejar vacío para mantener la actual' : 'Mínimo 6 caracteres'}
                    className="w-full h-9 pl-3 pr-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword((prev) => !prev)}
                    tabIndex={-1}
                    title={showModalPassword ? 'Ocultar' : 'Mostrar'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showModalPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  <span>{saving ? 'Guardando...' : 'Guardar Usuario'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Rol */}
      {roleModalOpen && (
        <div className="fixed inset-0 z-[95] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-modal-enter">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60">
              <h3 className="text-sm font-extrabold flex items-center gap-2">
                <Shield size={16} className="text-emerald-500" />
                <span>{editingRole ? 'Editar Rol' : 'Crear Nuevo Rol'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold mb-1">Nombre Visible *</label>
                <input
                  type="text"
                  required
                  value={rNombre}
                  onChange={(e) => setRNombre(e.target.value)}
                  placeholder="Ej: Coordinador Epidemiológico"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Identificador (Slug)</label>
                <input
                  type="text"
                  value={rSlug}
                  onChange={(e) => setRSlug(e.target.value)}
                  placeholder="Opcional (ej: coordinador)"
                  disabled={editingRole?.slug === 'administrador'}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Descripción / Alcance</label>
                <input
                  type="text"
                  value={rDesc}
                  onChange={(e) => setRDesc(e.target.value)}
                  placeholder="Describe los módulos permitidos para este rol"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Color de Insignia</label>
                <select
                  value={rColor}
                  onChange={(e) => setRColor(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                >
                  {Object.entries(ROLE_COLORS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  <span>{saving ? 'Guardando...' : 'Guardar Rol'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
