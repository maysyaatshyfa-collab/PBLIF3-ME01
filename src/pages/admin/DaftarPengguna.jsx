import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UsersRound,
  Search,
  UserPlus,
  X,
  Eye,
} from "lucide-react";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function DaftarPengguna() {
  const navigate = useNavigate();

  const [pengguna, setPengguna] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("Semua");

  const [showModal, setShowModal] = useState(false);
  const [loadingSimpan, setLoadingSimpan] = useState(false);
  const [pesanError, setPesanError] = useState("");
  const [pesanSukses, setPesanSukses] = useState("");

  const [formAdmin, setFormAdmin] = useState({
    nama_lengkap: "",
    alamat: "",
    email: "",
    no_hp: "",
    password: "",
    konfirmasi_password: "",
  });

  // =====================================
  // AMBIL DATA PENGGUNA
  // =====================================

  const ambilDataPengguna = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      if (!API_URL) {
        throw new Error("VITE_API_URL belum dikonfigurasi.");
      }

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

      const dataGabungan = [
        ...daftarPemberi.map((item) => ({
          id: item.id_pemberi,
          nama_lengkap: item.nama_lengkap || "-",
          no_hp: item.no_hp || "-",
          created_at: item.created_at,
          role: "Muzakki",
          detail: item,
        })),

        ...daftarPenerima.map((item) => ({
          id: item.nik,
          nama_lengkap: item.nama_lengkap || "-",
          no_hp: item.no_hp || "-",
          created_at: item.created_at,
          role: "Mustahik",
          detail: item,
        })),

        ...daftarAdmin.map((item) => ({
          id: item.id_admin,
          nama_lengkap: item.nama_lengkap || "-",
          no_hp: item.no_hp || "-",
          created_at: item.created_at,
          role: "Admin",
          detail: item,
        })),
      ];

      setPengguna(dataGabungan);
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

  // =====================================
  // FILTER DATA
  // =====================================

  const penggunaTersaring = useMemo(() => {
    return pengguna.filter((item) => {
      const cocokNama = (item.nama_lengkap || "")
        .toLowerCase()
        .includes(search.toLowerCase());

      const cocokTelepon = (item.no_hp || "")
        .toLowerCase()
        .includes(search.toLowerCase());

      const cocokRole =
        filterRole === "Semua" || item.role === filterRole;

      return (cocokNama || cocokTelepon) && cocokRole;
    });
  }, [pengguna, search, filterRole]);

  // =====================================
  // FORMAT TANGGAL
  // =====================================

  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";

    const date = new Date(tanggal);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // =====================================
  // BUKA DETAIL PENGGUNA
  // =====================================

  const bukaDetail = (item) => {
    navigate(`/admin/pengguna/${encodeURIComponent(item.id)}`, {
      state: {
        pengguna: item.detail,
        role: item.role,
      },
    });
  };

  // =====================================
  // INPUT FORM ADMIN
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormAdmin((prev) => ({
      ...prev,
      [name]: value,
    }));

    setPesanError("");
    setPesanSukses("");
  };

  // =====================================
  // TAMBAH ADMIN
  // =====================================

  const tambahAdmin = async (e) => {
    e.preventDefault();

    setPesanError("");
    setPesanSukses("");

    if (
      !formAdmin.nama_lengkap ||
      !formAdmin.alamat ||
      !formAdmin.email ||
      !formAdmin.no_hp ||
      !formAdmin.password ||
      !formAdmin.konfirmasi_password
    ) {
      setPesanError("Semua kolom wajib diisi.");
      return;
    }

    if (formAdmin.password.length < 8) {
      setPesanError("Password minimal 8 karakter.");
      return;
    }

    if (formAdmin.password !== formAdmin.konfirmasi_password) {
      setPesanError("Konfirmasi password tidak sesuai.");
      return;
    }

    try {
      setLoadingSimpan(true);

      const response = await fetch(`${API_URL}/admin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nama_lengkap: formAdmin.nama_lengkap,
          alamat: formAdmin.alamat,
          email: formAdmin.email,
          no_hp: formAdmin.no_hp,
          password: formAdmin.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal menambahkan admin.");
      }

      setPesanSukses("Admin berhasil ditambahkan.");

      await ambilDataPengguna();

      setFormAdmin({
        nama_lengkap: "",
        alamat: "",
        email: "",
        no_hp: "",
        password: "",
        konfirmasi_password: "",
      });

      setTimeout(() => {
        setShowModal(false);
        setPesanSukses("");
      }, 1000);
    } catch (err) {
      console.error("Gagal menambahkan admin:", err);
      setPesanError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoadingSimpan(false);
    }
  };

  // =====================================
  // HITUNG STATISTIK
  // =====================================

  const totalMuzakki = pengguna.filter(
    (item) => item.role === "Muzakki"
  ).length;

  const totalMustahik = pengguna.filter(
    (item) => item.role === "Mustahik"
  ).length;

  const totalAdmin = pengguna.filter(
    (item) => item.role === "Admin"
  ).length;

  // =====================================
  // RENDER
  // =====================================

  return (
    <div className="daftar-pengguna-container">
      {/* HEADER */}
      <div className="daftar-pengguna-header">
        <div>
          <h2>Daftar Pengguna</h2>
          <p>Kelola seluruh pengguna yang terdaftar di ZAKATARA.</p>
        </div>

        <button
          className="pengguna-tambah-button"
          onClick={() => {
            setShowModal(true);
            setPesanError("");
            setPesanSukses("");
          }}
        >
          <UserPlus size={18} />
          Tambah Admin
        </button>
      </div>

      {/* RINGKASAN */}
      <div className="pengguna-summary">
        <div className="pengguna-summary-icon">
          <UsersRound size={24} />
        </div>

        <div>
          <span>Total Pengguna</span>
          <h3>{pengguna.length}</h3>
        </div>
      </div>

      <div className="pengguna-summary">
        <div className="pengguna-summary-icon">
          <UsersRound size={24} />
        </div>

        <div>
          <span>Muzakki</span>
          <h3>{totalMuzakki}</h3>
        </div>
      </div>

      <div className="pengguna-summary">
        <div className="pengguna-summary-icon">
          <UsersRound size={24} />
        </div>

        <div>
          <span>Mustahik</span>
          <h3>{totalMustahik}</h3>
        </div>
      </div>

      <div className="pengguna-summary">
        <div className="pengguna-summary-icon">
          <UsersRound size={24} />
        </div>

        <div>
          <span>Admin</span>
          <h3>{totalAdmin}</h3>
        </div>
      </div>

      {/* FILTER DAN PENCARIAN */}
      <div className="pengguna-toolbar">
        <div className="pengguna-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Cari nama atau nomor telepon..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="pengguna-filter"
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
        >
          <option value="Semua">Semua Pengguna</option>
          <option value="Muzakki">Muzakki</option>
          <option value="Mustahik">Mustahik</option>
          <option value="Admin">Admin</option>
        </select>
      </div>

      {/* TABEL PENGGUNA */}
      <div className="pengguna-table-wrapper">
        <table className="pengguna-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Nama Pengguna</th>
              <th>Nomor Telepon</th>
              <th>Role</th>
              <th>Tanggal Daftar</th>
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
                  {error}
                  <br />
                  <button onClick={ambilDataPengguna}>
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

                  <td>{item.nama_lengkap}</td>

                  <td>{item.no_hp}</td>

                  <td>
                    <span
                      className={`pengguna-role-badge role-${item.role.toLowerCase()}`}
                    >
                      {item.role}
                    </span>
                  </td>

                  <td>{formatTanggal(item.created_at)}</td>

                  <td>
                    <button
                      className="pengguna-detail-button"
                      onClick={() => bukaDetail(item)}
                      title="Lihat detail pengguna"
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

      {/* MODAL TAMBAH ADMIN */}
      {showModal && (
        <div
          className="pengguna-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !loadingSimpan) {
              setShowModal(false);
            }
          }}
        >
          <div className="pengguna-modal">
            <div className="pengguna-modal-header">
              <div>
                <h3>Tambah Admin</h3>
                <p>Masukkan informasi akun admin baru.</p>
              </div>

              <button
                className="pengguna-modal-close"
                onClick={() => setShowModal(false)}
                disabled={loadingSimpan}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={tambahAdmin}>
              <div className="pengguna-form-group">
                <label>Nama Lengkap</label>
                <input
                  type="text"
                  name="nama_lengkap"
                  value={formAdmin.nama_lengkap}
                  onChange={handleChange}
                  placeholder="Masukkan nama lengkap"
                />
              </div>

              <div className="pengguna-form-group">
                <label>Alamat</label>
                <textarea
                  name="alamat"
                  value={formAdmin.alamat}
                  onChange={handleChange}
                  placeholder="Masukkan alamat"
                />
              </div>

              <div className="pengguna-form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formAdmin.email}
                  onChange={handleChange}
                  placeholder="Masukkan email"
                />
              </div>

              <div className="pengguna-form-group">
                <label>Nomor Telepon</label>
                <input
                  type="text"
                  name="no_hp"
                  value={formAdmin.no_hp}
                  onChange={handleChange}
                  placeholder="Masukkan nomor telepon"
                />
              </div>

              <div className="pengguna-form-group">
                <label>Password</label>
                <input
                  type="password"
                  name="password"
                  value={formAdmin.password}
                  onChange={handleChange}
                  placeholder="Minimal 8 karakter"
                />
              </div>

              <div className="pengguna-form-group">
                <label>Konfirmasi Password</label>
                <input
                  type="password"
                  name="konfirmasi_password"
                  value={formAdmin.konfirmasi_password}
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
                  onClick={() => setShowModal(false)}
                  disabled={loadingSimpan}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="pengguna-save-button"
                  disabled={loadingSimpan}
                >
                  {loadingSimpan ? "Menyimpan..." : "Simpan Admin"}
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
