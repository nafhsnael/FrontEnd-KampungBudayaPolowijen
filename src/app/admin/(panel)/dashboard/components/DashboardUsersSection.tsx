"use client";

import {
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Search,
  UsersRound,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  fetchUsersPageFromApi,
  type UserListPagination,
  type UserRecord,
} from "@/services/users";

const USERS_PER_PAGE = 10;

function accessLabel(user: UserRecord): string {
  return user.access === "admin" ? "Admin" : "Pengguna";
}

function roleLabel(user: UserRecord): string {
  return (
    user.roleTitle ??
    (user.access === "admin" ? "Administrator" : "Pengguna")
  );
}

export default function DashboardUsersSection() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [pagination, setPagination] = useState<UserListPagination | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("Semua");
  const [status, setStatus] = useState("Semua");
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);

  useEffect(() => {
    let active = true;
    fetchUsersPageFromApi({
      page,
      limit: USERS_PER_PAGE,
      search,
      role,
      status,
    })
      .then((result) => {
        if (!active) return;
        setUsers(result.users);
        setPagination(result.pagination);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setUsers([]);
        setPagination(null);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat data user.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, refreshKey, role, search, status]);

  function refresh() {
    setLoading(true);
    setError(null);
    setRefreshKey((current) => current + 1);
  }

  function changeSearch(value: string) {
    setLoading(true);
    setError(null);
    setPage(1);
    setSearch(value);
  }

  function changeRole(value: string) {
    setLoading(true);
    setError(null);
    setPage(1);
    setRole(value);
  }

  function changeStatus(value: string) {
    setLoading(true);
    setError(null);
    setPage(1);
    setStatus(value);
  }

  const totalPages = Math.max(pagination?.totalPages ?? 0, 1);

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-[#E8DED0] bg-white shadow-[0_2px_10px_rgba(74,46,35,.05)]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE9E1] px-4 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4EBDD] text-[#9A6E3A]">
              <UsersRound size={17} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#A35C43]">
                Akun dan akses
              </p>
              <h2 className="text-sm font-bold text-[#4A2E23]">Data User</h2>
              <p className="mt-0.5 text-[10px] text-[#91867E]">
                Hanya melihat informasi pengguna; perubahan tidak tersedia di sini.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            aria-label="Muat ulang data user"
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8DED0] px-3 py-2 text-[10px] font-semibold text-[#715B4A] hover:bg-[#FBF7F0] disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={loading ? "animate-spin" : ""}
              aria-hidden="true"
            />
            Muat ulang
          </button>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EBE5] px-4 py-3">
          <label className="relative min-w-[180px] flex-1 sm:max-w-xs">
            <span className="sr-only">Cari pengguna</span>
            <Search
              size={14}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A1968B]"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => changeSearch(event.target.value)}
              placeholder="Cari nama, email, username..."
              className="h-9 w-full rounded-lg border border-[#E8DED0] bg-white pl-9 pr-3 text-[10px] text-[#4A2E23] outline-none focus:border-[#B9945A]"
            />
          </label>
          <div className="flex gap-2">
            <label>
              <span className="sr-only">Filter akses</span>
              <select
                value={role}
                onChange={(event) => changeRole(event.target.value)}
                className="h-9 rounded-lg border border-[#E8DED0] bg-white px-2 text-[10px] text-[#715B4A] outline-none focus:border-[#B9945A]"
              >
                <option value="Semua">Semua akses</option>
                <option value="admin">Admin</option>
                <option value="user">Pengguna</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Filter status</span>
              <select
                value={status}
                onChange={(event) => changeStatus(event.target.value)}
                className="h-9 rounded-lg border border-[#E8DED0] bg-white px-2 text-[10px] text-[#715B4A] outline-none focus:border-[#B9945A]"
              >
                <option value="Semua">Semua status</option>
                <option value="Aktif">Aktif</option>
                <option value="Suspended">Suspended</option>
              </select>
            </label>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EACCC2] bg-[#FFF3EF] px-3 py-2 text-xs text-[#9B3D32]"
          >
            <span>{error}</span>
            <button type="button" onClick={refresh} className="font-semibold underline">
              Coba lagi
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead className="border-b border-[#F0EBE5] bg-[#FFFCF8] text-[9px] text-[#958A81]">
              <tr>
                <th className="px-4 py-3 font-medium">Nama pengguna</th>
                <th className="px-3 py-3 font-medium">Email</th>
                <th className="px-3 py-3 font-medium">Username</th>
                <th className="px-3 py-3 font-medium">Role / akses</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Lihat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EEE9]">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-[#8D8278]">
                    Memuat data user...
                  </td>
                </tr>
              )}
              {!loading && !error && users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-[#8D8278]">
                    Belum ada data user yang sesuai.
                  </td>
                </tr>
              )}
              {!loading &&
                users.map((user) => {
                  const name = user.fullName || user.username || "Nama belum tersedia";
                  return (
                    <tr key={user.id} className="text-[10px] text-[#685A51] hover:bg-[#FFFCF7]">
                      <td className="px-4 py-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4EBDD] text-[10px] font-bold text-[#9A6E3A]">
                            {name.slice(0, 1).toLocaleUpperCase("id-ID")}
                          </span>
                          <span className="truncate font-semibold text-[#4A342A]">{name}</span>
                        </div>
                      </td>
                      <td className="max-w-[200px] truncate px-3 py-3" title={user.email}>
                        {user.email}
                      </td>
                      <td className="px-3 py-3">{user.username || "—"}</td>
                      <td className="px-3 py-3">
                        <span className="block font-medium text-[#4A342A]">
                          {roleLabel(user)}
                        </span>
                        <span className="mt-0.5 block text-[9px] text-[#91867E]">
                          {accessLabel(user)}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-semibold ${
                            user.status === "Aktif"
                              ? "bg-[#E8F3E9] text-[#4C7955]"
                              : "bg-[#FCE9E8] text-[#AD334A]"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              user.status === "Aktif" ? "bg-[#5C9B65]" : "bg-[#D85A68]"
                            }`}
                          />
                          {user.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          aria-label={`Lihat data ${name}`}
                          className="inline-flex rounded-lg border border-[#E8DED0] p-2 text-[#806B5C] hover:bg-[#F7F0E6]"
                        >
                          <Eye size={14} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-[#EFE9E1] px-4 py-3 text-[9px] text-[#8A8178]">
          <p aria-live="polite">
            Halaman {page} dari {totalPages}
            {pagination ? ` · ${pagination.total} pengguna` : ""}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setPage((current) => Math.max(current - 1, 1));
              }}
              disabled={loading || page <= 1}
              aria-label="Halaman user sebelumnya"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E7DED2] text-[#827970] hover:bg-[#F7F4EF] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={13} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setPage((current) => Math.min(current + 1, totalPages));
              }}
              disabled={loading || page >= totalPages}
              aria-label="Halaman user berikutnya"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E7DED2] text-[#827970] hover:bg-[#F7F4EF] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={13} aria-hidden="true" />
            </button>
          </div>
        </footer>
      </section>

      {selectedUser && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#211711]/65 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedUser(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashboard-user-title"
            className="w-full max-w-md rounded-2xl border border-[#E8DED0] bg-[#FFF9F1] p-5 shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#A35C43]">
                  Detail pengguna
                </p>
                <h2 id="dashboard-user-title" className="mt-1 text-lg font-bold text-[#4A2E23]">
                  {selectedUser.fullName || selectedUser.username || "Nama belum tersedia"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup detail pengguna"
                onClick={() => setSelectedUser(null)}
                className="rounded-full p-2 text-[#806B5C] hover:bg-[#F1E7DA]"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </header>
            <dl className="mt-5 grid grid-cols-[110px_minmax(0,1fr)] gap-x-3 gap-y-3 text-xs">
              <dt className="text-[#918477]">Nama lengkap</dt>
              <dd className="break-words font-medium text-[#4A2E23]">
                {selectedUser.fullName || "—"}
              </dd>
              <dt className="text-[#918477]">Email</dt>
              <dd className="break-words font-medium text-[#4A2E23]">
                {selectedUser.email || "—"}
              </dd>
              <dt className="text-[#918477]">Username</dt>
              <dd className="break-words font-medium text-[#4A2E23]">
                {selectedUser.username || "—"}
              </dd>
              <dt className="text-[#918477]">Role</dt>
              <dd className="break-words font-medium text-[#4A2E23]">
                {roleLabel(selectedUser)}
              </dd>
              <dt className="text-[#918477]">Akses</dt>
              <dd className="break-words font-medium text-[#4A2E23]">
                {accessLabel(selectedUser)}
              </dd>
              <dt className="text-[#918477]">Status</dt>
              <dd className="break-words font-medium text-[#4A2E23]">
                {selectedUser.status}
              </dd>
            </dl>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-xl border border-[#E8DED0] px-4 py-2 text-xs font-semibold text-[#715B4A] hover:bg-white"
              >
                Tutup
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
