# Roadmap Implementasi Keamanan Komunikasi (*Sec-Phase 0 – Sec-Phase 3*): Remediasi Audit `MyBookshelf`

Dokumen ini memecah keseluruhan **`20` temuan risiko komunikasi (`SEC-01` s.d. `SEC-20`)** pada **[Audit Keamanan Komunikasi Backend & Frontend](COMMUNICATION_SECURITY_AUDIT.md)** menjadi **4 fase eksekusi berurutan (`Sec-Phase 0` s.d. `Sec-Phase 3`)**, sejalan dengan peta gelombang perbaikan (`Gelombang 0 – Gelombang 3`) dan status kesiapan rilis *Conditional No-Go*.

Setiap fase dirancang agar:
- Terpecah menjadi **1–3 Pull Request kecil (*incremental PRs*)** yang dapat diuji secara terisolasi tanpa memutus alur autentikasi maupun API aktif.
- Tersinkronisasi langsung dengan roadmap arsitektur **[Phase 7 – Phase 10](POST_PHASE_6_IMPLEMENTATION_ROADMAP.md)** sehingga temuan yang bersinggungan tidak dikerjakan dua kali atau menimbulkan konflik penggabungan (*merge conflict*).
- Memuat **Prasyarat & Keputusan Pra-Eksekusi**, **Ruang Lingkup Pekerjaan Konkret**, **Strategi Kompatibilitas**, dan **Exit Gate (Verifikasi Wajib)**.

---

## Ringkasan Peta Eksekusi & Sinkronisasi (*Sec-Phase 0 – Sec-Phase 3*)

```text
[Sec-Phase 0] Blocker CI Style Gate, Boot --no-dev, Otorisasi Kurs & Isolasi Media Privat
              (SEC-13 Pint, SEC-02, SEC-03, SEC-04  |  Sinkron: Phase 7 + Phase 8 Storage)
    │
    ▼
[Sec-Phase 1] Topologi Cookie Lintas-Domain, CSRF, Proxy, Validasi Input, Ekspor & Siklus Auth
              (SEC-01, SEC-05, SEC-06, SEC-07, SEC-08, SEC-09, SEC-10  |  Sinkron: Phase 9)
    │
    ▼
[Sec-Phase 2] Security Headers, Integritas Skema/Kurs, Anti-Amplifikasi, CORS & Env Produksi
              (SEC-11, SEC-12, SEC-13 Budget, SEC-14, SEC-15, SEC-19  |  Sinkron: Phase 8 & 9)
    │
    ▼
[Sec-Phase 3] Observability Korelasi Request, Antrean, Unifikasi Klien & Matriks Uji 27 Rute
              (SEC-16, SEC-17, SEC-18, SEC-20  |  Sinkron: Phase 10 Release Readiness)
```

| Fase Keamanan | Cakupan Temuan | Fokus Utama | Sinkronisasi dengan `Phase 7–10` | Estimasi PR | Risiko Regresi |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **Sec-Phase 0** *(Blocker Rilis P0)* | `SEC-13` (Pint), `SEC-02`, `SEC-03`, `SEC-04` | Pulihkan `Pint` (`5` berkas), isolasi `IdeHelperServiceProvider` untuk `--no-dev`, kunci endpoint mutasi `currency_rates`, dan tutup celah MIME/disk privat struk & ekspor | Seluruh `Phase 7` + subset Storage `Phase 8` | `2 PR` | Rendah–Sedang |
| **Sec-Phase 1** *(Sesi, Proxy & Input P0/P1)* | `SEC-01`, `SEC-05`–`SEC-10` | Tetapkan topologi cookie Sanctum lintas-domain/proxy, cabut pengecualian CSRF login/register, tambah `TrustProxies`, ketatkan validasi `uuid`/sortir/`per_page`, lindungi CSV formula & nama file ekspor, amankan `ProfileService`, & reset cache `401` | Selaras dengan `Phase 9` (`apiClient`, `auth` hooks, `FormRequest` Akuntansi) | `2–3 PR` | Sedang–Tinggi |
| **Sec-Phase 2** *(Headers, Skema & Amplifikasi P1/P2)* | `SEC-11`–`SEC-15`, `SEC-19` | Tambah CSP/HSTS/headers + keluarkan inline `<script>` `index.html`, set `mutations.retry: 0` + selaraskan `BudgetResource`/`BudgetTracker`/`BookObserver`, aktifkan `SESSION_ENCRYPT=true`, lebarkan `budgets` `decimal(14,2)`, pusatkan FX, ketatkan CORS & paginasi relasi `show`, serta rapikan `.env.example` + throttle signed URL | Selaras dengan `Phase 8` (`BudgetTracker`, `BookObserver`, `CurrencyRateService`) & `Phase 9` (`reactQuery`) | `2 PR` | Sedang |
| **Sec-Phase 3** *(Observability, Queue & Test P2/P3)* | `SEC-16`, `SEC-17`, `SEC-18`, `SEC-20` | Pasang `user_id` log & `x-request-id` per-response, validasi skema URL eksternal & akses `/docs/api`, aktifkan `after_commit` + `$timeout`/`$backoff` job, satukan `uploadCover`/`getCsrfCookie` ke `apiClient`, & lengkapi tes untuk `27` rute + matriks keamanan komunikasi | Melengkapi `Phase 10` sebelum tag rilis produksi | `2 PR` | Rendah |

> **Catatan Urutan Eksekusi:** Apabila tim memprioritaskan pembukaan status **Conditional No-Go** untuk rilis multi-pengguna terpisah, selesaikan **Sec-Phase 0** dan **Sec-Phase 1** terlebih dahulu (atau jalankan **Sec-Phase 0** tepat di atas **Phase 7**) sebelum melakukan dekomposisi komponen besar pada **Phase 10**.

---

## Sec-Phase 0 — Blocker CI, Boot `--no-dev`, Otorisasi Kurs & Isolasi Media Privat

**Tujuan:** Memulihkan CI style gate, meniadakan crash boot produksi tanpa dependensi dev, menutup eskalasi hak akses mutasi nilai tukar global, serta menutup celah upload base64 MIME bypass dan kebocoran path berkas privat.  
**Cakupan Temuan:** `SEC-13` (bagian `Pint`), `SEC-02`, `SEC-03`, `SEC-04`.

### Prasyarat & Keputusan Pra-Eksekusi
- **Baseline:** PHPUnit `63 passed`, `Larastan` bersih, `Composer Audit` bersih, Frontend (`Oxlint`, `tsc`, `Vitest`, `Vite build`) lulus.
- **Keputusan Wajib (`SEC-03`):** Tentukan kepemilikan tabel `currency_rates`:
  - **Opsi A *(Direkomendasikan)*:** Data referensi global hanya boleh diubah melalui peran admin (`CurrencyPolicy`) — atau keempat rute tulis di `routes/api/v1/accounting.php` (`POST /rates`, `/rates/sync`, `/rates/bulk-upsert`, `/rates/deactivate-old`) dihapus dan pembaruan dijalankan semata via jadwal CLI `currency:sync-rates`.
  - **Opsi B:** Tambahkan kolom `user_id` pada tabel `currency_rates` beserta isolasi kepemilikan jika tiap pengguna diizinkan mengelola kurs pribadi.

### Ruang Lingkup Pekerjaan
1. **Gerbang `Pint` & Isolasi Boot Produksi (`SEC-13` Pint, `SEC-02`):**
   - Jalankan `./vendor/bin/pint` untuk memformat 5 berkas yang gagal (`CurrencyRateResource.php`, `AchievementResource.php`, `BookResource.php`, `AchievementService.php`, `BookCostService.php`) dan verifikasi `php vendor/bin/pint --test` keluar `0`.
   - Hapus `Barryvdh\LaravelIdeHelper\IdeHelperServiceProvider` dari `bootstrap/providers.php` (baris `4, 8`) dan pindahkan ke `AppServiceProvider::register()` di bawah kondisi `$this->app->isLocal() && class_exists(\Barryvdh\LaravelIdeHelper\IdeHelperServiceProvider::class)`.
2. **Penguncian Mutasi Kurs Global (`SEC-03`):**
   - Implementasikan `CurrencyPolicy` / pemeriksaan otorisasi admin pada `CurrencyController::setRate()`, `syncRates()`, `bulkUpsertRates()`, dan `deactivateOldRates()`, atau keluarkan keempat rute tersebut dari `routes/api/v1/accounting.php` (`baris 43–46`).
   - Pastikan pengguna standar menerima `403` (atau `404` bila rute tulis dihapus) serta hapus pengembalian `$e->getMessage()` mentah di `CurrencyRateService`.
3. **Pengetatan Validasi Magic Bytes & Pemisahan Storage Privat (`SEC-04`):**
   - Pada `app/Services/Accounting/ExpenseService.php::storeReceiptPayload()` (`baris 323–338`), hapus seluruh fallback `$hintMime` ketika hasil `\finfo::buffer($binary)` tidak cocok dengan whitelist `['image/jpeg', 'image/png', 'image/webp', 'application/pdf']`; wajibkan verifikasi header `%PDF-` untuk `application/pdf` dan pertahankan `@getimagesizefromstring()` untuk berkas gambar.
   - Pada `app/Http/Requests/Api/V1/Accounting/UploadExpenseReceiptRequest.php` (`baris 15–18`), tambahkan batas panjang maksimum yang ketat pada field base64 `data` (setara batas `10 MB` sebelum/sesudah decoding) serta sanitasi nama berkas `filename` (strip path traversal & karakter kontrol).
   - Pisahkan media privat (`receipts/` dan `exports/`) dari disk `'public'` (`config/filesystems.php` `media_disk` default `'public'`): arahkan berkas sensitif ke disk `'local'` (`storage/app/private`) atau bucket S3/R2 privat yang tidak memiliki eksposur HTTP publik, lalu sesuaikan `SignedMediaController` + `MediaStorageInterface`.
   - Hapus `'receipt_path'` dari `app/Http/Resources/Api/V1/Accounting/ExpenseResource.php` dan hapus `'storage_key'` dari payload cache/status di `app/Jobs/ExportAccountingReportJob.php` (`baris 56`) sehingga klien hanya menerima `signed` download URL.
   - Pada `app/Http/Controllers/Api/V1/System/SignedMediaController.php`, delegasikan streaming respons melalui `MediaStorageInterface` serta sematkan header `X-Content-Type-Options: nosniff` dan `Content-Disposition: attachment` untuk seluruh berkas non-gambar (seperti PDF dan CSV/JSON).

### Strategi Kompatibilitas
- Pastikan komponen frontend struk (`ExpenseList` / `ExpenseModal`) mengonsumsi URL signed dari endpoint `/v1/accounting/expenses/{expense}/receipt` sebelum `receipt_path` dihapus dari `ExpenseResource`.
- Pastikan aset sampul buku publik (`covers/`) tetap menggunakan disk publik/CDN sementara `receipts/` dan `exports/` berada di storage privat agar URL gambar sampul lama tidak putus.

### Exit Gate (Verifikasi Wajib Sec-Phase 0)
- `php vendor/bin/pint --test` keluar `0`, `composer analyse` bersih, dan `php artisan test --compact` lulus penuh.
- Simulasi `--no-dev` (atau pengujian boot `IdeHelperServiceProvider` non-lokal) memastikan `php artisan about` & HTTP request berjalan tanpa fatal error.
- Tes PHPUnit membuktikan:
  - Pengguna reguler mendapat `403` (atau `404` jika rute dihapus) saat memanggil mutasi kurs.
  - Payload HTML/SVG yang disamarkan dengan header/hint `data:application/pdf;base64,...` atau `mime_type: application/pdf` ditolak (`422`), dan payload `data` melebihi batas gagal validasi.
  - `ExpenseResource` & respons status ekspor tidak lagi memuat `receipt_path` atau `storage_key`; `SignedMediaController` mengembalikan header `X-Content-Type-Options: nosniff` serta `Content-Disposition: attachment` untuk non-gambar.

---

## Sec-Phase 1 — Topologi Cookie Lintas-Domain, CSRF, Proxy, Validasi Input, Ekspor & Siklus Auth

**Tujuan:** Menjamin sesi Sanctum & token CSRF bekerja andal di deployment terpisah Vercel ↔ Laravel tanpa melemahkan proteksi login CSRF, menormalkan pembacaan IP/skema di balik proxy, memblokir kesalahan SQL akibat query non-UUID/paginasi ekstrem, mengamankan ekspor CSV, serta menegakkan pembersihan sesi saat perubahan kredensial & error `401`.  
**Cakupan Temuan:** `SEC-01`, `SEC-05`, `SEC-06`, `SEC-07`, `SEC-08`, `SEC-09`, `SEC-10`.

### Prasyarat & Keputusan Pra-Eksekusi
- **Prasyarat:** Sec-Phase 0 selesai.
- **Keputusan Wajib (`SEC-01`):** Pilih arsitektur origin produksi agar `SameSite` cookie sesi & pembacaan `XSRF-TOKEN` berjalan resmi tanpa fallback rapuh:
  - **Opsi A *(Direkomendasikan)*** — *Subdomain Same-Site*: Letakkan SPA dan Laravel API di subdomain di bawah satu *apex domain* yang sama, dengan `SESSION_DOMAIN=.<domain>`, `SESSION_SECURE_COOKIE=true`, dan `SESSION_SAME_SITE=lax`.
  - **Opsi B** — *Vercel Same-Origin Proxy*: Tambahkan aturan rewrite di `vercel.json` untuk `/api/:path*` dan `/sanctum/:path*` menuju host backend Laravel (disertai penerusan header asal dan penyesuaian proxy).
- **Keputusan Kebijakan (`SEC-09`):** Tentukan kapan middleware `verified` mulai ditegakkan pada rute `/api/v1/*` inti selaras dengan ketersediaan halaman/banner verifikasi email di SPA.

### Ruang Lingkup Pekerjaan
1. **Topologi Sanctum, Cookie & Pencabutan Pengecualian CSRF (`SEC-01`, `SEC-05`, `SEC-06`):**
   - Terapkan pilihan topologi `SEC-01` di `vercel.json` dan/atau variabel sesi (`config/session.php`: dukungan env `SESSION_DOMAIN`, `SESSION_SECURE_COOKIE`, `SESSION_SAME_SITE`, `SESSION_PARTITIONED_COOKIE` terdokumentasi jelas).
   - Perbarui `config/sanctum.php` (`baris 21–30`) agar pada mode produksi `stateful` fallback mengambil host + port dari `FRONTEND_URL` (tidak pernah kosong `''` yang membuat `AuthController::login()` mengabaikan pembuatan sesi saat env lupa disetel).
   - Hapus pengecualian `'api/v1/auth/login'` dan `'api/v1/auth/register'` dari `$middleware->validateCsrfTokens(except: [...])` pada `bootstrap/app.php` (`baris 31–35`) sehingga seluruh mutasi autentikasi wajib membawa `X-XSRF-TOKEN`.
   - Tambahkan `$middleware->trustProxies(at: ...)` di `bootstrap/app.php` yang dikonfigurasi melalui `TRUSTED_PROXIES` agar IP rate limiter dan verifikasi skema HTTPS pada URL bertanda tangan (`api.v1.media.signed`, `verification.verify`) akurat di balik reverse proxy.
2. **Validasi Query Parameter & Urutan Rule UUID Sebelum `ownedRule()` (`SEC-07`):**
   - Buat/terapkan `FormRequest` tervalidasi pada `ExpenseController::index`, `BudgetController::index`, `BudgetController::getExpenses`, dan `ExpenseCategoryController::index` dengan:
     - `Rule::in(...)` (*allowlist*) untuk `sort_by` dan `sort_order` (`asc`/`desc`),
     - Batas tegas `per_page` (`integer|min:1|max:100`),
     - Validasi `'uuid'` pada filter `category_id` dan `book_id`.
   - Perbaiki seluruh FormRequest di domain Library & Reading yang mengirim string non-UUID ke PostgreSQL (`BookIndexRequest` untuk `shelf_id` -> tambah `'uuid'` & turunkan batas `per_page` bila perlu; tambah rule `'uuid'` sebelum `$this->ownedRule(...)` di `AddBookToCollectionRequest`, `BookMutationRequest`, `DeleteShelfRequest`, `MoveBookToShelfRequest`, dan `StoreReadingSessionRequest`; serta validasi `'uuid'` pada `book_id` di `ReadingSessionController::index`).
3. **Pengamanan Artefak Ekspor CSV & Retry Job Ekspor (`SEC-08`):**
   - Pada `app/Services/Accounting/AccountingReportService.php::buildExportArtifact()` (`baris 288–304`), loloskan (*escape*) seluruh nilai sel string CSV yang diawali karakter pemicu formula (`=`, `+`, `-`, `@`, `\t`, `\r`) dengan menambahkan prefix kutip tunggal `'` sebelum `fputcsv()`.
   - Sertakan `$exportId` (atau parameter pembeda unik dari caller/job) dalam penamaan berkas artefak pada `buildExportArtifact()` agar dua permintaan ekspor pada detik `Ymd_His` yang sama tidak saling menimpa.
   - Pada `app/Jobs/ExportAccountingReportJob.php` (`baris 60–75`), lempar ulang pengecualian (`throw $e;`) setelah mencatat kegagalan ke log dan cache agar mekanisme `$tries = 2` Laravel dan tabel `failed_jobs` berfungsi benar.
4. **Hardening Siklus Profil, Password, Verifikasi Email & Interceptor `401` (`SEC-09`, `SEC-10`):**
   - Pada `app/Services/Auth/ProfileService.php`:
     - Saat `email` berubah di `updateProfile()`, reset `email_verified_at = null` dan picu pengiriman ulang email verifikasi (`$user->sendEmailVerificationNotification()`).
     - Saat kata sandi berhasil diganti di `updatePassword()`, putuskan sesi perangkat lain (`Auth::logoutOtherDevices()` / hapus sesi DB selain sesi aktif) serta revoke seluruh `personal_access_tokens` milik user tersebut.
     - Perketat aturan kata sandi di `RegisterRequest` dan `UpdatePasswordRequest` dengan rule `Password::defaults()` (atau minimum huruf besar/kecil/angka yang konsisten) dan dokumentasikan / implementasikan alur *forgot/reset password* bila siap di UI.
   - Pada `frontend/src/shared/api/apiClient.ts`:
     - Tambahkan konfigurasi `timeout` eksplisit pada instance `axios.create(...)` (misalnya `15_000`–`30_000` ms).
     - Pada interceptor respons `401`, selain menghapus `localStorage("user")`, hentikan/bersihkan seluruh cache terautentikasi (`queryClient.clear()` atau invalidasi & hapus query user/domain) dan arahkan sesi kembali ke `/login` secara bersih tanpa loop infinitif jika sudah berada di rute publik.
     - *(Sinkron Phase 9)* Pastikan hook Akuntansi menggunakan guard `enabled: isAuthenticated` dan kunci `queryKeys.accounting.*`.

### Strategi Kompatibilitas
- Pastikan alur login/register frontend tetap memanggil `/sanctum/csrf-cookie` sebelum `POST /v1/auth/login` & `/v1/auth/register` agar pencabutan pengecualian CSRF tidak memutus registrasi maupun pengujian E2E/Vitest.
- Saat menambah rule `'uuid'` pada query filter, pastikan query string kosong (`?shelf_id=` atau tidak dikirim) tetap ditoleransi via `nullable|uuid`.

### Exit Gate (Verifikasi Wajib Sec-Phase 1)
- PHPUnit memverifikasi:
  - `POST /api/v1/auth/login` & `/register` dengan header Origin stateful tanpa `X-XSRF-TOKEN` ditolak `419`.
  - Input `sort_by=invalid`, `per_page=999999`, atau `shelf_id=not-a-uuid` / `book_id=abc` mengembalikan `422 Validation failed` (bukan `500` PostgreSQL error).
  - Ekspor CSV yang mengandung nilai `=cmd|'/C calc'!A0` atau `+SUM(A1:A2)` tersanitasi dengan awalan `'`, ekspor paralel tidak menimpa file, dan kegagalan `ExportAccountingReportJob` melakukan retry & masuk `failed_jobs`.
  - Ganti email mereset `email_verified_at`, dan ganti password menonaktifkan token/sesi lain.
- Vitest/MSW mengonfirmasi respons `401` membersihkan cache `queryClient` & `localStorage("user")`, dan request melewati batas `timeout` gagal terukur.

---

## Sec-Phase 2 — Security Headers, Integritas Skema/Kurs, Anti-Amplifikasi, CORS & Konfigurasi Produksi

**Tujuan:** Memasang header keamanan browser (CSP/HSTS/anti-clickjacking), menyelaraskan presisi skema & konversi kurs, memutus amplifikasi mutasi/N+1/observer antara SPA dan API, serta mengunci konfigurasi default produksi untuk sesi, CORS, paginasi relasi, dan media throttling.  
**Cakupan Temuan:** `SEC-11`, `SEC-12`, `SEC-13` (bagian `BudgetTracker`/`BudgetResource`), `SEC-14`, `SEC-15`, `SEC-19`.

### Prasyarat
- Sec-Phase 1 selesai *(khususnya penghilangan inline script tetap aman bersama tema dark/light SPA)*.

### Ruang Lingkup Pekerjaan
1. **Security Headers Produksi & Pembersihan Inline Script (`SEC-11`):**
   - Pindahkan skrip anti-flicker tema di `frontend/index.html` (`baris 28–39`) ke berkas statis di bawah `public/` atau modul awal bundel sebelum mount React sehingga `<script>` inline dapat dilarang oleh CSP tanpa `'unsafe-inline'`.
   - Tambahkan header keamanan (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`) pada `vercel.json` dan middleware Laravel untuk respons non-dokumen / API.
2. **Penghentian Amplifikasi Mutasi, Kontrak `BudgetTracker`, Observer & FX (`SEC-12`, `SEC-13`, `SEC-15` — *Sinkron Phase 8 & 9*):**
   - Ubah `mutations: { retry: 0 }` pada `frontend/src/shared/api/reactQuery.ts` (`baris 16–19`) agar mutasi `POST`/`PUT`/`DELETE` non-idempoten tidak dijalankan ulang saat timeout jaringan.
   - Selaraskan kontrak `BudgetResource`, `BudgetService`, `ExpenseCategoryService`, dan `BudgetTracker.tsx` *(lihat detail Phase 8 & Phase 9 di [POST_PHASE_6_IMPLEMENTATION_ROADMAP.md](POST_PHASE_6_IMPLEMENTATION_ROADMAP.md))* sehingga kartu budget tidak memicu N+1 SQL `SUM()`, waterfall `useBudgetProgress`, maupun polling 5 menit per kartu.
   - Pada `AccountingDashboard.tsx`, pastikan perubahan periode selain `"month"` hanya memicu satu permintaan `/v1/accounting/reports/overview` alih-alih dua panggilan paralel.
   - Batasi `BookObserver::saved()` hanya saat atribut finansial/identitas terkait biaya berubah (`purchase_price`, `purchase_currency`, `purchase_date`, `is_gift`, `title`).
   - Buat migrasi untuk memperluas kolom nilai anggaran pada tabel `budgets` dari `decimal(10, 2)` ke `decimal(14, 2)` (`SEC-15`), dan pusatkan `ExpenseService::convertToBaseCurrency()` / `getExchangeRate()` pada `CurrencyRateService` (menghilangkan fallback diam-diam `1:1`).
3. **Konfigurasi Bawaan Produksi, Throttling Media, CORS Ketat & Paginasi Relasi (`SEC-14`, `SEC-19`):**
   - Perbarui `.env.example` menjadi baseline produksi-siap (`DB_CONNECTION=pgsql`, driver Redis/antrean non-sqlite, placeholder lengkap `FRONTEND_URL`, `SANCTUM_STATEFUL_DOMAINS`, `CORS_ALLOWED_ORIGINS`, `TRUSTED_PROXIES`, `SESSION_ENCRYPT=true`, `SESSION_SECURE_COOKIE`, `FILESYSTEM_MEDIA_DISK`, `MEDIA_CDN_URL`, S3/R2, Sentry), dan ubah default `'encrypt' => env('SESSION_ENCRYPT', true)` di `config/session.php` (`baris 50`) *(atau dokumentasikan tegas beserta cek preflight env produksi)*.
   - Tambahkan middleware rate limiter (`throttle:api` atau throttle khusus media) pada rute `GET v1/media/signed` di `routes/api.php` (`baris 12–14`).
   - Perketat `config/cors.php`: ganti `'allowed_methods' => ['*']` dan `'allowed_headers' => ['*']` menjadi daftar metode dan header yang benar-benar diperlukan (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`; serta `Content-Type`, `Accept`, `Authorization`, `X-Requested-With`, `X-XSRF-TOKEN`, `X-Request-Id`), serta terapkan `rtrim($origin, '/')` pada setiap item `allowed_origins`.
   - Pada `ExpenseCategoryController::show`, `ShelfController::show`, dan `CollectionController::show` (serta `Resource` terkait), batasi/paginasi relasi anak bervolume besar dan pastikan kunci internal `user_id` serta `deleted_at` tidak diekspos pada respons JSON publik/API.

### Strategi Kompatibilitas
- Pastikan CSP mengizinkan origin API, origin CDN media (`MEDIA_CDN_URL` / S3/R2 jika dipakai untuk gambar sampul), dan endpoint Sentry (bila `VITE_SENTRY_DSN` terpasang) agar telemetry & gambar cover tidak terblokir di browser.
- Uji CORS `OPTIONS` preflight di browser dan tes otomasi setelah memperketat `allowed_methods` dan `allowed_headers` untuk memastikan header `X-Request-Id` dan `X-XSRF-TOKEN` tetap diizinkan.

### Exit Gate (Verifikasi Wajib Sec-Phase 2)
- Header keamanan CSP/HSTS/nosniff/X-Frame-Options terverifikasi di build preview Vercel & respons middleware API tanpa error CSP di console browser.
- Migrasi `budgets` `decimal(14, 2)` berhasil di PostgreSQL; konversi biaya asing tanpa kurs di DB ditangani konsisten oleh `CurrencyRateService` tanpa diam-diam `1:1`.
- PHPUnit + Vitest memverifikasi: `mutations.retry` bernilai `0` (tidak ada retry mutasi `503`), `GET /v1/media/signed` terkena throttling, CORS menolak header/method tak diizinkan & menerima trailing-slash-trimmed origin, dan `ExpenseCategory/Shelf/Collection` `show` membatasi relasi serta menyembunyikan `user_id` & `deleted_at`.

---

## Sec-Phase 3 — Observability Korelasi Request, Antrean, Unifikasi Klien & Matriks Uji `27` Rute

**Tujuan:** Menghilangkan celah pelacakan log/error paralel, menjaga keandalan transaksi database terhadap antrean job, menyatukan klien HTTP SPA pada `apiClient`, memverifikasi akses `/docs/api` & validasi URL eksternal storage, serta menutup seluruh kekurangan cakupan pengujian keamanan untuk `27` rute dan skenario protokol HTTP.  
**Cakupan Temuan:** `SEC-16`, `SEC-17`, `SEC-18`, `SEC-20`.

### Prasyarat
- Sec-Phase 2 selesai.

### Ruang Lingkup Pekerjaan
1. **Korelasi Request Mid-Execution & Telemetry Per-Request (`SEC-16`):**
   - Pada `app/Http/Middleware/AttachRequestId.php`, isi konteks `user_id` sedini mungkin di `Log::withContext` dan scope Sentry (`Auth::id()` bila session sudah terautentikasi atau callback konteks setelah resolusi auth sebelum eksekusi controller/service utama selesai), sehingga exception atau log warning yang terbit di tengah siklus request tetap membawa `user_id`.
   - Di frontend, hentikan ketergantungan pada variabel global tunggal `lastRequestId` (`frontend/src/shared/lib/telemetry.ts`) untuk pelaporan galat paralel: lewati/baca `x-request-id` langsung dari `error.response?.headers?.['x-request-id']` saat meneruskan metadata ke `reportClientError()` di `apiClient.ts`.
2. **Keamanan Dokumentasi Scramble, URL Eksternal Media & Klien Auth/Upload (`SEC-17`):**
   - Verifikasi dan lengkapi proteksi rute `/docs/api` di `config/scramble.php` (`RestrictedDocsAccess` + pemisahan `SCRAMBLE_DEV_TOOLS` di non-local) dengan pengujian HTTP otomatis (memastikan akses produksi tanpa izin ditolak sesuai kebijakan lingkungan).
   - Pada `app/Services/Storage/DiskMediaStorage.php::publicUrl()`, pastikan URL eksternal yang disimpan di kolom cover divalidasi hanya mengizinkan skema `https://` / `http://` yang aman (menolak skema `javascript:`, `data:`, atau host tidak valid).
   - Hilangkan manipulasi URL rapuh `API_BASE_URL.replace("/api", "")` di `frontend/src/features/auth/api/auth.api.ts` (`baris 8, 32–39`) dengan helper URL dasar Laravel/Sanctum yang aman dan panggil melalui `apiClient` *(sinkron dengan pemindahan `booksApi.uploadCover` dari `fetch()` ke `apiClient` pada Phase 10)*.
3. **Kematangan Antrean Database & Pengaman UI Minor (`SEC-18`, `SEC-20` bagian UI):**
   - Setel `'after_commit' => true` pada seluruh koneksi antrean transaksional di `config/queue.php` (`database`, `redis`, `sqs`, `beanstalkd`) agar worker tidak membaca record yang belum di-commit.
   - Tambahkan properti batas `$timeout` dan `$backoff` yang eksplisit pada seluruh kelas job latar belakang non-ekspor (seperti `ProcessBookCoverJob`, dll.).
   - *(Sinkron Phase 10)* Ganti `localStorage.clear()` (`SettingsPage.tsx`) menjadi penghapusan kunci spesifik aplikasi dan ganti `window.alert()` (`ExpenseList.tsx`, `AddBookModal.tsx`) dengan notifikasi UI.
4. **Penutupan Matriks Tes Keamanan Komunikasi `27` Rute (`SEC-20`):**
   - Tambahkan Feature tests di `tests/Feature/` untuk menguji secara langsung seluruh `27` rute yang sebelumnya belum memiliki tes HTTP langsung.
   - Tambahkan skenario uji keamanan komunikasi di PHPUnit dan Vitest/MSW yang mencakup:
     - Penolakan `419 Page Expired` tanpa `X-XSRF-TOKEN` (termasuk login & register setelah `SEC-05`),
     - Uji `OPTIONS` CORS preflight dengan origin diizinkan vs ditolak (`config/cors.php`),
     - Penanganan kadaluarsa sesi cookie (`120` menit) dan pembersihan state `401` di frontend,
     - Akses `/v1/media/signed` dengan signature dimanipulasi (`403`), kedaluwarsa (`403`), serta validasi header `nosniff` & `attachment`,
     - Uji status/kontrol akses endpoint `/docs/api`,
     - Uji kegagalan & mekanisme retry `ExportAccountingReportJob`.

### Strategi Kompatibilitas
- Pastikan perubahan `authApi.getCsrfCookie()` dan `booksApi.uploadCover()` tetap mengirimkan `withCredentials: true` dan `X-XSRF-TOKEN` tanpa menimpa header `Content-Type: multipart/form-data` otomatis pada unggahan berkas.
- Pastikan skenario test `OPTIONS` / `419` tetap berjalan terisolasi di lingkungan `testing` (`phpunit.xml`) tanpa mengubah database lokal/produksi.

### Exit Gate (Verifikasi Wajib Sec-Phase 3 — Security Sign-Off Final)
- Seluruh pipeline kualitas lulus tanpa pengecualian: `php vendor/bin/pint --test`, `composer analyse`, `composer audit`, `php artisan test --compact`, `npm --prefix frontend run lint`, `npm --prefix frontend run typecheck`, `npm --prefix frontend run test:unit`, `npm --prefix frontend run build`, `npm --prefix frontend run check:budget`, dan `npm --prefix frontend run test:e2e`.
- Seluruh `118` rute HTTP tercakup pengujian otomatis, dan seluruh skenario `419`, CORS preflight, `/v1/media/signed`, `after_commit`, serta `/docs/api` lulus hijau.
- Status audit `COMMUNICATION_SECURITY_AUDIT.md` beralih dari **Conditional No-Go** menjadi **Production Ready** sesuai topologi `SEC-01` dan kebijakan `SEC-03`/`SEC-09` yang ditetapkan.
