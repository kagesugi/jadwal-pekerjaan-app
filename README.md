# Jadwal Tim PHSLO — aplikasi (PWA)

Tampilan aplikasi Jadwal Tim PHSLO milik PT Pelita Hati SLO yang bisa dipasang di HP dan laptop.
Isi repository ini dibuat otomatis dari folder `pwa/` di repository sumber (private) dengan `node tools/build-pwa.js`.

- Hanya berisi tampilan (HTML, ikon, service worker). Tidak ada data dan tidak ada URL server di kode.
- Data diambil dari Web App Apps Script. Buka aplikasi dengan link `?api=<URL Web App>` dari Admin, lalu masuk dengan kode yang dikirim ke email terdaftar.

Jangan edit file di sini secara langsung; ubah `Index.html` di repository sumber, jalankan build, lalu salin ulang isi folder `pwa/`.
