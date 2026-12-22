import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UsersRound,
  Search,
  UserPlus,
  X,
  Eye,
  UserRound,
} from "lucide-react";
import "./DaftarPengguna.css";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function DaftarPengguna() {
  const navigate = useNavigate();

  const [pengguna, setPengguna] = useState([]);
  const [pencarian, setPencarian] = useState("");
  const [filterRole, setFilterRole] = useState("Semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pesanError, setPesanError] = useState("");
  const [pesanSukses, setPesanSukses] = useState("");

  const [form, setForm] = useState({
    nama: "",
    alamat: "",
    email: "",
    noHp: "",
    password: "",
    konfirmasiPassword: "",
  });

  const ambilDataPengguna = useCallback(async () => {
    if (!API_URL) {
      setError("URL API belum dikonfigurasi.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [resPemberi, resPenerima, resAdmin] = await Promise.all([
        fetch(`${API_URL}/pemberi`),
        fetch(`${API_URL}/penerima`),
        fetch(`${API_URL}/admin`),
      ]);

      if (!resPemberi.ok || !resPenerima.ok || !resAdmin.ok) {
        throw new Error("Gagal mengambil data pengguna dari server.");
      }

      const [dataPemberi, dataPenerima, dataAdmin] = await Promise.all([
        resPemberi.json(),
        resPenerima.json(),
        resAdmin.json(),
      ]);

      const daftarPemberi = Array.isArray(dataPemberi)
        ? dataPemberi
        : dataPemberi.pemberi || [];

      const daftarPenerima = Array.isArray(dataPenerima)
        ? dataPenerima
        : dataPenerima.penerima || [];

      const daftarAdmin = Array.isArray(dataAdmin)
        ? dataAdmin
        : dataAdmin.admins || dataAdmin.admin || [];

      const hasil = [
        ...daftarPemberi.map((item) => ({
          id: item.id_pemberi,
          nama: item.nama_lengkap || item.nama || "-",
          noHp: item.no_hp || item.nomor_hp || "-",
          tanggal: item.created_at || item.tanggal_daftar,
          role: "Muzakki",
          detail: item,
        })),

        ...daftarPenerima.map((item) => ({
          id: item.nik,
          nama: item.nama_lengkap || item.nama || "-",
          noHp: item.no_hp || item.nomor_hp || "-",
          tanggal: item.created_at || item.tanggal_daftar,
          role: "Mustahik",
          detail: item,
        })),

        ...daftarAdmin.map((item) => ({
          id: item.id_admin,
          nama: item.nama_lengkap || item.nama || "-",
          noHp: item.no_hp || item.nomor_hp || "-",
          tanggal: item.created_at || item.tanggal_daftar,
          role: "Admin",
          detail: item,
        })),
      ];

      setPengguna(hasil);
    } catch (err) {
      console.error("Gagal mengambil data pengguna:", err);
      setError(err.message || "Terjadi kesalahan saat mengambil data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ambilDataPengguna();
  }, [ambilDataPengguna]);

  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";

    const date = new Date(tanggal);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const penggunaTersaring = useMemo(() => {
    return pengguna.filter((item) => {
      const kataKunci = pencarian.toLowerCase();

      const cocokPencarian =
        item.nama.toLowerCase().includes(kataKunci) ||
        String(item.noHp).toLowerCase().includes(kataKunci);

      const cocokRole =
        filterRole === "Semua" || item.role === filterRole;

      return cocokPencarian && cocokRole;
    });
  }, [pengguna, pencarian, filterRole]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm({
      nama: "",
      alamat: "",
      email: "",
      noHp: "",
      password: "",
      konfirmasiPassword: "",
    });

    setPesanError("");
    setPesanSukses("");
  };

  const tutupModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
  };

  const tambahAdmin = async (e) => {
    e.preventDefault();

    setPesanError("");
    setPesanSukses("");

    if (
      !form.nama.trim() ||
      !form.alamat.trim() ||
      !form.email.trim() ||
      !form.noHp.trim() ||
      !form.password ||
      !form.konfirmasiPassword
    ) {
      setPesanError("Semua kolom wajib diisi.");
      return;
    }

    if (form.password.length < 8) {
      setPesanError("Password minimal 8 karakter.");
      return;
    }

    if (form.password !== form.konfirmasiPassword) {
      setPesanError("Konfirmasi password tidak sesuai.");
      return;
    }

    if (!API_URL) {
      setPesanError("URL API belum dikonfigurasi.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/admin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nama_lengkap: form.nama.trim(),
          alamat: form.alamat.trim(),
          email: form.email.trim(),
          no_hp: form.noHp.trim(),
          password: form.password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menambahkan admin.");
      }

      setPesanSukses("Admin berhasil ditambahkan.");

      await ambilDataPengguna();

      setTimeout(() => {
        setShowModal(false);
        resetForm();
      }, 1000);
    } catch (err) {
      console.error("Gagal menambahkan admin:", err);
      setPesanError(err.message || "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  };

  const bukaDetail = (item) => {
    navigate(`/admin/pengguna/${encodeURIComponent(item.id)}`, {
      state: {
        pengguna: item.detail,
        role: item.role,
      },
    });
  };

  return (
    <div className="admin-pengguna">
      <div className="pengguna-header">
        <div className="pengguna-heading-actions">
          <div>
            <h1>Daftar Pengguna</h1>
            <p>Kelola data seluruh pengguna ZAKATARA.</p>
          </div>

          <button
            type="button"
            className="pengguna-tambah-admin"
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
          >
            <UserPlus size={17} />
            Tambah Admin
          </button>
        </div>
      </div>

      <div className="pengguna-statistik">
        <div className="pengguna-statistik-icon">
          <UsersRound size={25} color="#c65b10" />
        </div>

        <div>
          <p>Total Pengguna</p>
          <h2>{pengguna.length}</h2>
          <span>Seluruh akun ZAKATARA</span>
        </div>
      </div>

      <div className="pengguna-toolbar">
        <div className="pengguna-tabs">
          {["Semua", "Muzakki", "Mustahik", "Admin"].map((role) => (
            <button
              key={role}
              type="button"
              className={`pengguna-tab ${
                filterRole === role ? "active" : ""
              }`}
              onClick={() => setFilterRole(role)}
            >
              {role === "Semua" ? "Semua Pengguna" : role}
              {filterRole === role && <span className="tab-indicator" />}
            </button>
          ))}
        </div>

        <div className="pengguna-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Cari nama atau nomor handphone..."
            value={pencarian}
            onChange={(e) => setPencarian(e.target.value)}
          />

          {pencarian && (
            <button
              type="button"
              className="pengguna-clear"
              onClick={() => setPencarian("")}
              aria-label="Hapus pencarian"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="pengguna-table-card">
        <div className="pengguna-table-heading">
          <div>
            <h2>Data Pengguna</h2>
            <p>Daftar akun pemberi, penerima, dan admin.</p>
          </div>

          <span className="pengguna-count">
            {penggunaTersaring.length} Pengguna
          </span>
        </div>

        <div className="pengguna-table-wrapper">
          <table className="pengguna-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Nama Pengguna</th>
                <th>No. HP</th>
                <th>Tanggal Pendaftaran</th>
                <th>Peran</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="pengguna-empty">
                    Memuat data pengguna...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="6" className="pengguna-empty">
                    <UserRound size={30} className="pengguna-empty-icon" />
                    <strong>Gagal Memuat Data</strong>
                    <p>{error}</p>
                    <button type="button" onClick={ambilDataPengguna}>
                      Coba Lagi
                    </button>
                  </td>
                </tr>
              ) : penggunaTersaring.length === 0 ? (
                <tr>
                  <td colSpan="6" className="pengguna-empty">
                    <UserRound size={30} className="pengguna-empty-icon" />
                    <strong>Data Pengguna Tidak Ditemukan</strong>
                    <p>Coba gunakan kata kunci atau filter lainnya.</p>
                  </td>
                </tr>
              ) : (
                penggunaTersaring.map((item, index) => (
                  <tr key={`${item.role}-${item.id || index}`}>
                    <td>{index + 1}</td>

                    <td>
                      <div className="pengguna-identitas">
                        <div className="pengguna-avatar">
                          {item.nama.charAt(0).toUpperCase()}
                        </div>
                        {item.nama}
                      </div>
                    </td>

                    <td>{item.noHp}</td>
                    <td>{formatTanggal(item.tanggal)}</td>

                    <td>
                      <span
                        className={`pengguna-role role-${item.role.toLowerCase()}`}
                      >
                        {item.role}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="pengguna-detail-button"
                        onClick={() => bukaDetail(item)}
                      >
                        <Eye size={15} />
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div
          className="admin-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) tutupModal();
          }}
        >
          <div className="admin-modal">
            <div className="admin-modal-header">
              <div>
                <h2>Tambah Admin</h2>
                <p>Masukkan informasi akun admin baru.</p>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={tutupModal}
                disabled={saving}
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={tambahAdmin}>
              <div className="admin-form-group">
                <label htmlFor="nama">Nama Lengkap</label>
                <input
                  id="nama"
                  name="nama"
                  type="text"
                  value={form.nama}
                  onChange={handleChange}
                  placeholder="Masukkan nama lengkap"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="alamat">Alamat</label>
                <textarea
                  id="alamat"
                  name="alamat"
                  value={form.alamat}
                  onChange={handleChange}
                  placeholder="Masukkan alamat"
                  rows="3"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Masukkan email"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="noHp">Nomor Handphone</label>
                <input
                  id="noHp"
                  name="noHp"
                  type="tel"
                  value={form.noHp}
                  onChange={handleChange}
                  placeholder="Masukkan nomor handphone"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Minimal 8 karakter"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="konfirmasiPassword">
                  Konfirmasi Password
                </label>
                <input
                  id="konfirmasiPassword"
                  name="konfirmasiPassword"
                  type="password"
                  value={form.konfirmasiPassword}
                  onChange={handleChange}
                  placeholder="Ulangi password"
                />
              </div>

              {pesanError && (
                <div className="admin-form-error">{pesanError}</div>
              )}

              {pesanSukses && (
                <div className="admin-form-success">{pesanSukses}</div>
              )}

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="admin-btn-batal"
                  onClick={tutupModal}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="admin-btn-simpan"
                  disabled={saving}
                >
                  {saving ? "Menyimpan..." : "Simpan Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DaftarPengguna;
