import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UsersRound,
  Search,
  UserPlus,
  X,
  Eye,
} from "lucide-react";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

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

  // Mengambil data seluruh pengguna
  const ambilDataPengguna = useCallback(async () => {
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
          nama: item.nama_lengkap || "-",
          noHp: item.no_hp || "-",
          tanggal: item.created_at,
          role: "Muzakki",
          detail: item,
        })),

        ...daftarPenerima.map((item) => ({
          id: item.nik,
          nama: item.nama_lengkap || "-",
          noHp: item.no_hp || "-",
          tanggal: item.created_at,
          role: "Mustahik",
          detail: item,
        })),

        ...daftarAdmin.map((item) => ({
          id: item.id_admin,
          nama: item.nama_lengkap || "-",
          noHp: item.no_hp || "-",
          tanggal: item.created_at,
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

  // Format tanggal pendaftaran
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

  // Pencarian dan filter pengguna
  const penggunaTersaring = useMemo(() => {
    const keyword = pencarian.toLowerCase().trim();

    return pengguna.filter((item) => {
      const cocokPencarian =
        item.nama.toLowerCase().includes(keyword) ||
        String(item.noHp).toLowerCase().includes(keyword);

      const cocokRole =
        filterRole === "Semua" || item.role === filterRole;

      return cocokPencarian && cocokRole;
    });
  }, [pengguna, pencarian, filterRole]);

  // Perubahan input form
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Reset form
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

  // Tutup modal
  const tutupModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
  };

  // Tambah admin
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
        throw new Error(
          result.message || "Gagal menambahkan admin."
        );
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

  // Buka halaman detail pengguna
  const bukaDetail = (item) => {
    navigate(`/admin/pengguna/${encodeURIComponent(item.id)}`, {
      state: {
        pengguna: item.detail,
        role: item.role,
      },
    });
  };

  return (
    <div className="daftar-pengguna-container">
      <div className="daftar-pengguna-header">
        <div>
          <h2>Daftar Pengguna</h2>
          <p>Kelola data seluruh pengguna ZAKATARA.</p>
        </div>

        <button
          type="button"
          className="pengguna-tambah-button"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
        >
          <UserPlus size={18} />
          Tambah Admin
        </button>
      </div>

      <div className="pengguna-summary">
        <div className="pengguna-summary-icon">
          <UsersRound size={24} />
        </div>

        <div>
          <span>Total Pengguna</span>
          <h3>{pengguna.length}</h3>
        </div>
      </div>

      <div className="pengguna-toolbar">
        <div className="pengguna-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Cari nama atau nomor handphone..."
            value={pencarian}
            onChange={(e) => setPencarian(e.target.value)}
          />
        </div>

        <select
          className="pengguna-filter"
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
        >
          <option value="Semua">Semua Peran</option>
          <option value="Muzakki">Muzakki</option>
          <option value="Mustahik">Mustahik</option>
          <option value="Admin">Admin</option>
        </select>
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
                <td colSpan="6" className="pengguna-table-message">
                  Memuat data pengguna...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="6" className="pengguna-table-message">
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={ambilDataPengguna}
                    className="pengguna-detail-button"
                  >
                    Coba Lagi
                  </button>
                </td>
              </tr>
            ) : penggunaTersaring.length === 0 ? (
              <tr>
                <td colSpan="6" className="pengguna-table-message">
                  Data pengguna tidak ditemukan.
                </td>
              </tr>
            ) : (
              penggunaTersaring.map((item, index) => (
                <tr key={`${item.role}-${item.id || index}`}>
                  <td>{index + 1}</td>
                  <td>{item.nama}</td>
                  <td>{item.noHp}</td>
                  <td>{formatTanggal(item.tanggal)}</td>
                  <td>
                    <span
                      className={`pengguna-role-badge role-${item.role.toLowerCase()}`}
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
                      <Eye size={16} />
                      Detail
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div
          className="pengguna-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) tutupModal();
          }}
        >
          <div className="pengguna-modal">
            <div className="pengguna-modal-header">
              <div>
                <h3>Tambah Admin</h3>
                <p>Masukkan informasi akun admin baru.</p>
              </div>

              <button
                type="button"
                className="pengguna-modal-close"
                onClick={tutupModal}
                disabled={saving}
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={tambahAdmin}>
              <div className="pengguna-form-group">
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

              <div className="pengguna-form-group">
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

              <div className="pengguna-form-group">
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

              <div className="pengguna-form-group">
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

              <div className="pengguna-form-group">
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

              <div className="pengguna-form-group">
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
                <div className="pengguna-form-error">
                  {pesanError}
                </div>
              )}

              {pesanSukses && (
                <div className="pengguna-form-success">
                  {pesanSukses}
                </div>
              )}

              <div className="pengguna-modal-actions">
                <button
                  type="button"
                  className="pengguna-cancel-button"
                  onClick={tutupModal}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="pengguna-save-button"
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
