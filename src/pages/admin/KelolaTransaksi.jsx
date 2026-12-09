import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ReceiptText,
  CalendarDays,
  Eye,
} from "lucide-react";
import "../../index.css";

// Konfigurasi URL API Backend
const API_URL = import.meta.env.VITE_API_URL;

function KelolaTransaksi() {
  const [transaksi, setTransaksi] = useState([]);
  const [statistik, setStatistik] = useState({});
  const [pencarian, setPencarian] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua Status");
  const [transaksiDipilih, setTransaksiDipilih] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Mengambil data transaksi dari backend
  useEffect(() => {
    const ambilTransaksi = async () => {
      try {
        setLoading(true);
        setError("");

        if (!API_URL) {
          throw new Error(
            "VITE_API_URL belum dikonfigurasi. Periksa Environment Variables Vercel."
          );
        }

        const response = await fetch(
          `${API_URL}/admin/transaksi`
        );

        const hasil = await response.json();

        if (!response.ok) {
          throw new Error(
            hasil.message || "Gagal mengambil data transaksi."
          );
        }

        const dataTransaksi = (hasil.transaksi || []).map((item) => {
          let status = "Gagal";

          if (item.status_pembayaran === "Success") {
            status = "Berhasil";
          } else if (item.status_pembayaran === "Pending") {
            status = "Menunggu";
          }

          return {
            id: String(item.id_transaksi),
            nama: item.nama_pemberi || "Nama tidak tersedia",
            jenis: item.jenis_dana || "-",
            tanggal: item.tanggal_bayar,
            nominal: item.nominal,
            status,
            metode: item.metode_pembayaran || "-",
            idPemberi: item.id_pemberi,
            idEvent: item.id_event,
          };
        });

        setTransaksi(dataTransaksi);
        setStatistik(hasil.statistik || {});
      } catch (error) {
        console.error("Gagal mengambil transaksi:", error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    ambilTransaksi();
  }, []);

  // Menghitung jumlah transaksi bulan ini dari backend
  const jumlahBulanIni = Number(
    statistik.transaksi_bulan_ini || 0
  );

  // Memfilter transaksi berdasarkan pencarian dan status
  const daftarTransaksi = useMemo(() => {
    return transaksi.filter((item) => {
      const kataKunci = pencarian.toLowerCase();

      const cocokPencarian =
        item.id.toLowerCase().includes(kataKunci) ||
        item.nama.toLowerCase().includes(kataKunci) ||
        item.jenis.toLowerCase().includes(kataKunci);

      const cocokStatus =
        filterStatus === "Semua Status" ||
        item.status === filterStatus;

      return cocokPencarian && cocokStatus;
    });
  }, [transaksi, pencarian, filterStatus]);

  // Format tanggal transaksi
  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";

    const tanggalObj = new Date(tanggal);

    if (Number.isNaN(tanggalObj.getTime())) {
      return "-";
    }

    return tanggalObj.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // Format nominal rupiah
  const formatRupiah = (nominal) => {
    return Number(nominal || 0).toLocaleString("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    });
  };

  return (
    <div className="admin-transaksi">
      <div className="transaksi-header">
        <h1>Kelola Transaksi</h1>
        <p>
          Pantau dan kelola seluruh transaksi zakat, infak,
          sedekah, dan donasi kegiatan.
        </p>
      </div>

      <div className="transaksi-statistik">
        <div className="transaksi-stat-card">
          <div className="transaksi-stat-icon">
            <ReceiptText size={24} />
          </div>

          <div>
            <p>Total Transaksi</p>
            <h2>{transaksi.length}</h2>
            <span>Seluruh transaksi tercatat</span>
          </div>
        </div>

        <div className="transaksi-stat-card">
          <div className="transaksi-stat-icon">
            <CalendarDays size={24} />
          </div>

          <div>
            <p>Transaksi Bulan Ini</p>
            <h2>{jumlahBulanIni}</h2>
            <span>Transaksi pada bulan berjalan</span>
          </div>
        </div>
      </div>

      <div className="transaksi-table-card">
        <div className="transaksi-table-header">
          <div>
            <h2>Daftar Transaksi</h2>
            <p>
              Pantau seluruh transaksi yang tercatat dalam sistem.
            </p>
          </div>
        </div>

        <div className="transaksi-toolbar">
          <div className="transaksi-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Cari ID atau nama transaksi..."
              value={pencarian}
              onChange={(event) => setPencarian(event.target.value)}
            />
          </div>

          <select
            value={filterStatus}
            onChange={(event) => setFilterStatus(event.target.value)}
          >
            <option>Semua Status</option>
            <option>Menunggu</option>
            <option>Berhasil</option>
            <option>Gagal</option>
          </select>
        </div>

        {loading ? (
          <div className="transaksi-empty">
            <p>Memuat data transaksi...</p>
          </div>
        ) : error ? (
          <div className="transaksi-empty">
            <h3>Gagal Memuat Transaksi</h3>
            <p>{error}</p>
          </div>
        ) : daftarTransaksi.length > 0 ? (
          <div className="transaksi-table-wrapper">
            <table className="transaksi-table">
              <thead>
                <tr>
                  <th>ID Transaksi</th>
                  <th>Nama</th>
                  <th>Jenis Transaksi</th>
                  <th>Tanggal</th>
                  <th>Nominal</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {daftarTransaksi.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.nama}</td>
                    <td>{item.jenis}</td>
                    <td>{formatTanggal(item.tanggal)}</td>
                    <td>{formatRupiah(item.nominal)}</td>
                    <td>
                      <span
                        className={`transaksi-status status-${item.status
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="transaksi-detail-button"
                        onClick={() => setTransaksiDipilih(item)}
                      >
                        <Eye size={16} />
                        Lihat Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="transaksi-empty">
            <div className="transaksi-empty-icon">
              <ReceiptText size={28} />
            </div>

            <h3>
              {pencarian || filterStatus !== "Semua Status"
                ? "Transaksi Tidak Ditemukan"
                : "Belum Ada Data Transaksi"}
            </h3>

            <p>
              {pencarian || filterStatus !== "Semua Status"
                ? "Coba ubah kata pencarian atau filter status."
                : "Data transaksi akan muncul di sini setelah tersedia."}
            </p>
          </div>
        )}
      </div>

      {transaksiDipilih && (
        <div
          className="transaksi-modal-overlay"
          onClick={() => setTransaksiDipilih(null)}
        >
          <div
            className="transaksi-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="transaksi-modal-header">
              <h2>Detail Transaksi</h2>

              <button
                className="transaksi-modal-close"
                onClick={() => setTransaksiDipilih(null)}
                aria-label="Tutup detail transaksi"
              >
                ×
              </button>
            </div>

            <div className="transaksi-modal-body">
              <div>
                <span>ID Transaksi</span>
                <strong>{transaksiDipilih.id}</strong>
              </div>

              <div>
                <span>Nama</span>
                <strong>{transaksiDipilih.nama}</strong>
              </div>

              <div>
                <span>Jenis Transaksi</span>
                <strong>{transaksiDipilih.jenis}</strong>
              </div>

              <div>
                <span>Tanggal Pembayaran</span>
                <strong>
                  {formatTanggal(transaksiDipilih.tanggal)}
                </strong>
              </div>

              <div>
                <span>Nominal</span>
                <strong>
                  {formatRupiah(transaksiDipilih.nominal)}
                </strong>
              </div>

              <div>
                <span>Metode Pembayaran</span>
                <strong>{transaksiDipilih.metode}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{transaksiDipilih.status}</strong>
              </div>
            </div>

            <button
              className="transaksi-modal-button"
              onClick={() => setTransaksiDipilih(null)}
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default KelolaTransaksi;
