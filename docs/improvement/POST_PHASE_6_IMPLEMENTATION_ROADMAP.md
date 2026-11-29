# Roadmap Implementasi Pasca-Phase 6 (*Phase 7 – Phase 10*): Remediasi Audit Arsitektur `MyBookshelf`

Dokumen ini memecah keseluruhan temuan **`F-01` s.d. `F-20`** serta urutan migrasi **`M1 – M7`** pada **[Audit Arsitektur & Struktur Pasca-Phase 6](POST_PHASE_6_ARCHITECTURE_AUDIT.md)** menjadi **4 fase implementasi berurutan (`Phase 7` s.d. `Phase 10`)**, melanjutkan penomoran resmi setelah selesai­nya *Phase 0 – Phase 6* di [IMPLEMENTATION_PHASES_ROADMAP.md](IMPLEMENTATION_PHASES_ROADMAP.md).

Setiap fase dirancang agar:
- Dapat dikirim sebagai **1–3 Pull Request terfokus** yang mudah ditinjau tanpa merusak alur kerja aktif aplikasi.
- Selaras dengan temuan keamanan pada **[Audit Keamanan Komunikasi](COMMUNICATION_SECURITY_AUDIT.md)** (`SEC-01`–`SEC-20`) sehingga file yang bersinggungan langsung dirapikan sekaligus dalam fase terkait.
- Memiliki **Prasyarat (*Entry Criteria*)**, **Keputusan yang Harus Ditetapkan Sebelum Mulai** (bila ada), **Langkah Pekerjaan Konkret**, **Strategi Kompatibilitas**, dan **Exit Gate (Verifikasi Wajib)**.

---

## Ringkasan Peta Eksekusi (*Phase 7 – Phase 10*)

```text
[Phase 7] Blocker CI Style Gate, Production Boot Safety & Otorisasi Kurs Global
          (F-07, F-01 / M1, F-02 / M2  |  Sinergi: SEC-02, SEC-03, SEC-13 Pint)
    │
    ▼
[Phase 8] Kontrak BudgetTracker, Penghapusan N+1, Siklus Layanan & Batas Storage
          (F-03, F-04 / M3, F-05, F-13, F-14 / M4, F-06 / M5  |  Sinergi: SEC-04 media, SEC-12, SEC-15)
    │
    ▼
[Phase 9] Isolasi Batas Frontend, Alignment Cache/OpenAPI, Controller & Retry Safety
          (F-08, F-09, F-10, F-16 / M6, F-11 / M5  |  Sinergi: SEC-07, SEC-08, SEC-10, SEC-12)
    │
    ▼
[Phase 10] Dekomposisi Modul Monolitik, Pembersihan Orphan, Tooling & Rute Paralel
           (F-12, F-15, F-17, F-18, F-19, F-20 / M7  |  Sinergi: SEC-18, SEC-20)
```

| Fase | Temuan & Migrasi | Fokus Utama | Estimasi PR | Risiko Regresi | Prasyarat |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Phase 7** | `F-07`, `F-01` (`M1`), `F-02` (`M2`) | Perbaiki `Pint` (`5` berkas), amankan boot `--no-dev` `IdeHelperServiceProvider`, dan kunci mutasi global `currency_rates` | `1–2 PR` | Rendah–Sedang | Baseline Phase 6 (`PHPUnit 63 passed`, `Oxlint`, `Vitest`) |
| **Phase 8** | `F-03`, `F-04` (`M3`), `F-05`, `F-13`, `F-14` (`M4`), `F-06` (`M5`) | Selaraskan kontrak `BudgetTracker` ↔ `BudgetResource`, hapus N+1 `Budget`/`ExpenseCategory`, ekstrak `ReadingProgressSynchronizer`, dan enforce `MediaStorageInterface` | `2–3 PR` | Sedang | Phase 7 lulus penuh di CI |
| **Phase 9** | `F-08`, `F-09`, `F-10`, `F-16` (`M6`), `F-11` (`M5`) | Hilangkan `14` impor lintas-fitur SPA, ikat hook Akuntansi ke `queryKeys` + `useAuthUser()` + unwrap `.data`, matikan `mutations.retry`, hubungkan `schema.d.ts`, & rapikan controller Akuntansi | `2 PR` | Sedang | Phase 8 selesai (`BudgetResource` & `Analytics` kontrak stabil) |
| **Phase 10** | `F-12`, `F-15`, `F-17`–`F-20` (`M7`) | Pecah TSX/Service `500–805` LOC, finalisasi rute paralel `/v1/reading-sessions` & UI verify email, bersihkan `shared/` & orphan/IDE stubs, aktifkan `noUnusedLocals: true`, serta perbaiki `chunkById` & P3 UX | `2–3 PR` | Rendah | Phase 9 selesai |

---

## Phase 7 — Blocker CI Style Gate, Production Boot Safety & Otorisasi Kurs Global

**Tujuan:** Mengembalikan status hijau CI pada job `backend-quality` (*Laravel Pint*), menghilangkan risiko fatal crash saat container produksi dipasang dengan `--no-dev`, dan menutup celah mutasi lintas-tenant pada data referensi `currency_rates`.  
**Cakupan Temuan:** `F-07`, `F-01` (`M1`), `F-02` (`M2`) *(bersinggungan dengan `SEC-02`, `SEC-03`, dan `SEC-13` pada audit keamanan).*

### Prasyarat & Keputusan Pra-Eksekusi
- **Baseline:** Seluruh tes PHPUnit (`63 passed`) dan Frontend (`Oxlint`, `tsc`, `Vitest`, `Vite build`) lulus.
- **Keputusan Wajib (`F-02` / `SEC-03`):** Tetapkan model kepemilikan `currency_rates`:
  - **Opsi A *(Direkomendasikan)*:** Data referensi global hanya boleh dimutasi oleh peran admin (melalui `CurrencyPolicy` / middleware role) — atau hapus endpoint HTTP mutasi dan kelola sinkronisasi kurs semata lewat jadwal CLI `currency:sync-rates`.
  - **Opsi B:** Tambahkan `user_id` pada `currency_rates` bila setiap pengguna memang harus diizinkan mengatur kurs kustom masing-masing.

### Ruang Lingkup Pekerjaan
1. **Memulihkan Style Gate `Laravel Pint` (`F-07`):**
   - Jalankan `./vendor/bin/pint` untuk memformat 5 berkas yang gagal (`CurrencyRateResource.php`, `AchievementResource.php`, `BookResource.php`, `AchievementService.php`, dan `BookCostService.php`) agar sesuai `pint.json`.
   - Verifikasi `php vendor/bin/pint --test` keluar dengan status `0`.
2. **Isolasi `IdeHelperServiceProvider` dari Boot Produksi (`F-01` / `M1`):**
   - Hapus `use Barryvdh\LaravelIdeHelper\IdeHelperServiceProvider;` beserta registrasinya dari `bootstrap/providers.php` (baris `4, 8`).
   - Daftarkan provider tersebut secara kondisional di `app/Providers/AppServiceProvider.php::register()` hanya bila `$this->app->isLocal() && class_exists(\Barryvdh\LaravelIdeHelper\IdeHelperServiceProvider::class)`.
3. **Otorisasi Mutasi Kurs Mata Uang Global (`F-02` / `M2`):**
   - Buat `app/Policies/CurrencyPolicy.php` (atau migrasi skema + policy bila memilih Opsi B) dan terapkan `Gate::authorize(...)` di `CurrencyController::setRate()`, `syncRates()`, `bulkUpsertRates()`, dan `deactivateOldRates()`, atau keluarkan keempat rute tulis tersebut dari `routes/api/v1/accounting.php` (`baris 43–47`) jika pembaruan kurs dikunci khusus scheduler CLI.
   - *(Opsional sinergi keamanan)* Hapus pengembalian `$e->getMessage()` mentah pada `CurrencyRateService::bulkUpsertRates()` (`baris 317`) dan `syncLiveRates()` (`baris 208`).
   - Tambahkan skenario tes `403 Forbidden` (user reguler) di `tests/Feature/Phase6ObservabilityAndMatrixTest.php`.

### Exit Gate (Verifikasi Wajib Phase 7)
- `php vendor/bin/pint --test` keluar `0`, `composer analyse` (`[OK] No errors`), dan `php artisan test --compact` lulus 100%.
- Verifikasi boot CLI `php artisan about` tetap berhasil (serta uji build tanpa `require-dev` di lingkungan staging/CI).
- User biasa yang mencoba memanggil endpoint tulis `currency/rates*` selalu menerima `403` (atau `404` bila endpoint HTTP mutasi dihapus).

---

## Phase 8 — Kontrak `BudgetTracker`, Penghapusan *N+1*, Siklus Layanan & Batas Storage

**Tujuan:** Memperbaiki ketidakcocokan data antara `BudgetResource`/`BudgetService` dan `BudgetTracker.tsx`, menghapus kueri `SUM()` N+1 di model Akuntansi, memutus siklus runtime `app()` antara `BookService` dan `ReadingSessionService`, serta menormalkan kontrak `MediaStorageInterface` agar aman memakai S3/CDN dan menyembunyikan key privat.  
**Cakupan Temuan:** `F-03`, `F-04` (`M3`), `F-05`, `F-13`, `F-14` (`M4`), `F-06` (`M5` bagian Storage).

### Prasyarat
- Phase 7 selesai.

### Ruang Lingkup Pekerjaan
1. **Kontrak `BudgetTracker` & Penghapusan *N+1* SQL/HTTP (`F-03`, `F-04` / `M3`):**
   - Refactor `app/Services/Accounting/BudgetService.php` agar menghitung `total_spent` seluruh budget milik user dalam kueri agregasi SQL terbatch (bukan memanggil accessor `Budget::getTotalSpentAttribute()` berkali-kali), hapus eager load `'user'` (`baris 32, 64`) yang tidak terpakai, dan refactor `ExpenseCategoryService::listForUser()` agar memakai `withSum('expenses as total_expenses', 'amount_base_currency')` alih-alih memuat seluruh relasi `expenses`.
   - Jadikan getter pada `app/Models/Budget.php` dan `app/Models/ExpenseCategory.php` sebagai kalkulasi memori murni atas nilai agregat yang sudah dimuat.
   - Lengkapi `app/Http/Resources/Api/V1/Accounting/BudgetResource.php` dengan nilai numerik terhitung (`total_spent`, `remaining_amount`, `usage_percentage`, `status`, serta field terformat yang relevan) dan perluas presisi kolom `budgets` dari `decimal(10, 2)` menjadi `decimal(14, 2)` bila belum selaras dengan `expenses` (`SEC-15`).
   - Perbarui `accounting.api.ts`, `useBudgets.ts`, `accounting.ts`, dan `BudgetTracker.tsx`: buka pembungkus `.data` di API layer, baca metrik langsung dari item `Budget` agar kartu anggaran tidak memicu `N` panggilan `useBudgetProgress(budget.id)` + polling 5 menit (`refetchInterval`), dan lengkapi atau sembunyikan sementara tombol create/edit/delete anggaran yang saat ini memiliki handler kosong (`L29, 201–206`).
2. **Pemutusan Siklus `BookService` ↔ `ReadingSessionService` & Konsistensi Event (`F-05`, `F-13`, `F-14` / `M4`):**
   - Buat kelas koordinator asiklik baru `app/Services/Reading/ReadingProgressSynchronizer.php` untuk menampung satu implementasi kanonik sinkronisasi progres sesi ke buku (`read_dates` deduplikasi/sorting, transisi `'finished'`, format `TimelineEvent` terstandar, dispatch `BookFinished`).
   - Suntikkan `ReadingProgressSynchronizer` melalui konstruktor ke `BookService` dan `ReadingSessionService`, lalu hapus `syncProgressFromSessions()` / `syncBookProgress()` yang duplikat beserta saling-panggil `app(...)` (`BookService.php:560,612` & `ReadingSessionService.php:266`).
   - Pindahkan `Collection::updateProgress()` (`Collection.php:58–73`) ke `CollectionService::refreshProgressForBook()` yang dipicu oleh listener event `BookFinished` (memastikan koleksi selalu mutakhir saat buku selesai dibaca).
   - Alihkan pemanggilan sinkron `app(AchievementService::class)->evaluateForUser(...)` pada `BookService.php` (`169, 360, 395`) dan `ShelfService.php` (`40`) ke event/queued job (`EvaluateUserAchievements`) serta tambahkan `is_paused`, `last_paused_at`, dan `paused_seconds` ke `$fillable` & `$casts` pada `app/Models/ReadingSession.php`.
   - Deprekasikan metode konversi statis di `app/Models/CurrencyRate.php` (`L74–125`) dan pusatkan konversi `ExpenseService` (`L355–383`) pada `CurrencyRateService` (`convertToIdrWithFallback`).
   - *(Sinergi amplifikasi)* Batasi eksekusi `BookObserver::saved()` dengan `$book->wasChanged(['purchase_price', 'purchase_currency', 'purchase_date', 'is_gift', 'title'])` agar klik *favorite* atau progres halaman tidak memicu sinkronisasi akuntansi berulang.
3. **Penegakan Abstraksi `MediaStorageInterface` & Perlindungan `receipt_path` (`F-06` / `M5` Storage):**
   - Suntikkan `MediaStorageInterface` ke `app/Services/Analytics/DashboardAnalyticsService.php` agar `topReadBooks`, `recentBooks`, dan `recentlyFinished` mengembalikan URL ternormalisasi via `publicUrl()` (sama seperti `BookResource`).
   - Tambahkan `streamResponse(string $key, bool $download = false)` pada `MediaStorageInterface` & `DiskMediaStorage`, dan pindahkan pemanggilan `Storage::disk(...)` di `SignedMediaController.php` ke antarmuka tersebut (disertai `X-Content-Type-Options: nosniff` + `Content-Disposition: attachment` untuk non-gambar).
   - Hapus eksposur `'receipt_path'` dari `app/Http/Resources/Api/V1/Accounting/ExpenseResource.php` (`baris 44`) setelah dipastikan frontend memakai endpoint signed `/receipt`.

### Strategi Kompatibilitas
- Pastikan `BudgetResource` mempertahankan seluruh kunci lama (`id`, `name`, `amount`, `period`, `start_date`, `end_date`, `category`) sambil menambahkan properti terhitung baru secara aditif agar konsumen maupun E2E test tidak pecah di tengah transisi.
- Standarkan payload `TimelineEvent` sebelum menghapus dua implementasi lama agar tampilan riwayat `BookTimelineController` konsisten.

### Exit Gate (Verifikasi Wajib Phase 8)
- PHPUnit menambahkan asersi `DB::enableQueryLog()` untuk memastikan `GET /api/v1/accounting/budgets` dan `/categories` berjalan dalam jumlah kueri konstan (`O(1)` tanpa SQL `SUM()` N+1).
- `tests/Unit/Services/` dan Feature test membuktikan `BookService` & `ReadingSessionService` ter-resolusi asiklik dan `Collection` progress ter-update otomatis saat buku selesai.
- Uji unit/feature memastikan `/api/v1/analytics/dashboard` mengembalikan URL CDN/S3 `publicUrl()` saat `MEDIA_CDN_URL` atau disk `s3` dikonfigurasi, dan `ExpenseResource` tidak lagi mengembalikan `receipt_path`.
- Vitest `BudgetTracker.test.tsx` lulus memverifikasi status, progres numerik, dan nihilnya waterfall N+1 request `getBudgetProgress`.

---

## Phase 9 — Isolasi Batas Frontend, Alignment Cache/OpenAPI, Controller & Retry Safety

**Tujuan:** Menghapus seluruh `14` pelanggaran impor lintas-fitur pada `frontend/src/`, menyambungkan manajemen cache Akuntansi beserta kontrak OpenAPI `schema.d.ts`, mencegah pengulangan mutasi non-idempoten, dan mengeluarkan koordinasi job/cache ekspor beserta `53` `try/catch` boilerplate dari HTTP controller.  
**Cakupan Temuan:** `F-08`, `F-09`, `F-10`, `F-16` (`M6`), dan `F-11` (`M5` bagian Controller).

### Prasyarat
- Phase 8 selesai (`BudgetResource` dan `BudgetService` stabil).

### Ruang Lingkup Pekerjaan
1. **Eliminasi `14` Impor Silang Antar-Fitur (`F-08` / `M6` Boundary):**
   - Pindahkan read-model bersama `useDashboardSummary.ts` dari `features/analytics/hooks/` ke `frontend/src/shared/hooks/useDashboardSummary.ts`.
   - Konsolidasikan aksi sesi akun bersama (`useLogout`, `useUpdateProfile`, `useUpdatePassword` dari `features/auth/hooks/useAuth.ts`) ke `frontend/src/shared/hooks/useAuthSession.ts` (atau pecah pemanggilan profil/pengaturan ke `shared/`).
   - Pindahkan `LandingLanguageToggle.tsx` & `LandingThemeToggle.tsx` dari `shared/components/ui/` ke `features/landing/components/`, dan `ReadingCalendarModal.tsx` dari `shared/components/modals/` ke `features/reading/components/`.
   - Sederhanakan barrel `features/library/index.ts` agar hanya mengekspor antarmuka publik yang memang diizinkan untuk komposisi tingkat `app/`; hilangkan ketergantungan lintas-fitur langsung di `ExpenseModal`, `DemoBookDetailModal`, `DashboardStatCardsSection`, `AccountSettings`, `SettingsPage`, serta modul `reading/` (`ReadingPage`, `ReadingCollectionSection`, `YearlyBooksDrilldown`, `useYearlyStats`).
2. **Standarisasi Cache Akuntansi, Penjagaan Auth, OpenAPI Types & Mutation Retry (`F-09`, `F-10`, `F-16` / `M6` State):**
   - Ubah `mutations: { retry: 0 }` pada `frontend/src/shared/api/reactQuery.ts` (`baris 16–19`). *(Pertimbangkan sekaligus menambal interceptor `401` di `apiClient.ts` & menambah `timeout` sesuai `SEC-10`.)*
   - Perluas `queryKeys.accounting` di `frontend/src/shared/api/queryKeys.ts` untuk `overview`, `budgetSummary`, `reports`, dan `currency`.
   - Migrasikan seluruh 5 hook Akuntansi (`useExpenses.ts`, `useBudgets.ts`, `useExpenseCategories.ts`, `useAccountingReports.ts`, serta siapkan/rapikan `useCurrencyRates.ts`) agar memakai `queryKeys.accounting.*`, guard `enabled: isAuthenticated` dari `useAuthUser()`, dan invalidasi silang ke `budgets`, `categories`, serta `queryKeys.analytics.dashboard()` saat mutasi expense.
   - Normalisasi pembukaan pembungkus `.data` di `accounting.api.ts`, dan sambungkan DTO di `shared/types/api.ts` serta modul API fitur (`accounting.api.ts`, `books.api.ts`) terhadap tipe hasil generasi `frontend/src/shared/api/schema.d.ts` (`components["schemas"]` / `paths`).
3. **Orkestrasi Ekspor Service & Pembersihan `53` `try/catch` Controller (`F-11` / `M5` Controllers):**
   - Pindahkan logika UUID ekspor, inisialisasi/pembacaan cache, dan pemanggilan `ExportAccountingReportJob::dispatch(...)` dari `AccountingReportController::export()` & `exportStatus()` (`baris 131–171`) ke `AccountingReportService::queueExport()` & `getExportStatus()`.
   - Hapus `53` blok generik `try { ... } catch (\Exception $e) { return $this->serverErrorResponse(...); }` di enam controller Akuntansi/Biaya (`AccountingReportController`, `BudgetController`, `CurrencyController`, `ExpenseCategoryController`, `ExpenseController`, `BookCostController`) sehingga pengecualian ditangani seragam oleh renderer `bootstrap/app.php`.
   - *(Sinergi validasi query `SEC-07`)* Gantikan `$request->input(...)` sebaris di `ExpenseController::index`, `BudgetController::index`, `BudgetController::getExpenses`, dan `ExpenseCategoryController::index` dengan `FormRequest` tervalidasi (`sort_by` allowlist, `per_page` max `100`, `uuid`).

### Exit Gate (Verifikasi Wajib Phase 9)
- Audit grafik impor atas `frontend/src/` melaporkan **`0` impor silang antar-fitur** (`@features/A -> @features/B`) dan `0` impor ke atas dari `shared/`.
- `tsc -p tsconfig.app.json --noEmit` memverifikasi keterhubungan `schema.d.ts` terhadap API DTO (perubahan skema resource diuji langsung ditangkap compiler).
- Vitest/MSW mengonfirmasi mutasi `POST` yang menerima `503` gagal segera tanpa duplikasi request, dan `useCreateExpense()` menginvalidasi cache `budgets` serta `analytics.dashboard`.
- PHPUnit (`AccountingErrorHandlingTest`, `Phase5ProductionHardeningTest`) lulus penuh setelah penghapusan 53 blok `try/catch`.

---

## Phase 10 — Dekomposisi Modul Monolitik, Pembersihan Orphan, Tooling & Rute Paralel

**Tujuan:** Memecah komponen TSX dan service backend berukuran `500–805` LOC agar mudah diuji secara terisolasi, menyatukan konstanta/formatter/CSRF client terduplikasi, menyingkirkan berkas yatim dan stub IDE ter-track, mengaktifkan strict unused TypeScript checks, serta mengeksekusi keputusan final atas rute API yang menggantung.  
**Cakupan Temuan:** `F-12`, `F-15`, `F-17`, `F-18`, `F-19`, dan `F-20` (`M7`).

### Prasyarat & Keputusan Pra-Eksekusi
- Phase 9 selesai.
- **Keputusan Wajib (`F-15`):** Putuskan status rute paralel `/api/v1/reading-sessions*` pada `ReadingSessionController` (beserta method `pause()` yang tak terdaftar di route) untuk dideprekasi agar seluruh fitur memakai `/api/v1/books/{book}/reading-sessions/*`, serta jadwalkan penerapan UI verifikasi email di SPA bila `MustVerifyEmail` diaktifkan penuh.

### Ruang Lingkup Pekerjaan
1. **Dekomposisi Modul Monolitik `500–805` Baris (`F-12`):**
   - Pecah komponen frontend besar menjadi sub-komponen berfokus tunggal:
     - `features/accounting/components/`: pecah `AccountingDashboard.tsx` (`805`), `ExpenseModal.tsx` (`698` -> `expense-form/*`), `CategoryManager.tsx` (`571`), dan `ExpenseList.tsx` (`553`).
     - `features/analytics/components/dashboard/`: pecah `DashboardWidgets.tsx` (`768`) dan `DashboardReadingSection.tsx` (`668`).
     - `features/library/components/modals/`: sederhanakan `BookDetailModal.tsx` (`534`) dan `EditBookModal.tsx` (`500`).
   - Rampingkan layanan backend gemuk (`ExpenseService.php` `697`, `BookService.php` `620`, `BudgetService.php` `556`) ke kolaborator terpisah (misal pengelolaan cover/timeline/pinjaman atau sub-kalkulator pelaporan).
2. **Konsolidasi Duplikasi & Pembersihan Berkas Yatim (`F-17`, `F-18`):**
   - Satukan `STATUS_CFG` (4 versi terpisah di `BookDetailModal`, `DemoBookDetailModal`, `bookConstants.ts`, `dashboardTheme.ts`) menjadi satu sumber kanonik `frontend/src/shared/constants/bookStatuses.ts`.
   - Ganti `30+` pemformatan `Rp ...toLocaleString()` dan tanggal inline dengan utilitas terpusat di `frontend/src/shared/utils/formatters.ts`, dan hilangkan duplikasi `INDONESIAN_MONTHS` pada `BookCostService.php`.
   - Migrasikan unggahan cover ber-`fetch()` di `books.api.ts:340–365` serta `axios` langsung di `auth.api.ts:33` melalui `apiClient.ts`, dan ekstrak fungsi helper terpusat pengelolaan sesi `localStorage("user")` dari 4 lokasi berulang (`useAuth.ts`, `useAuthSession.ts`, `apiClient.ts`, `SettingsPage.tsx`).
   - Evaluasi dan adopsi `Pagination.tsx` atau hapus berkas yatim terverifikasi: `LayoutPicker.tsx` (`177`), `BookStatusBadge.tsx` (`36`), `useCurrencyRates.ts` (jika tidak dipakai pasca-Phase 7/9), keempat barrel `index.ts` tak terpakai (`accounting/components`, `accounting/hooks`, `landing`, `settings`), dan stub kosong `app/Helpers/ResponseMacros.php`.
3. **Strict Tooling, Kebersihan Git, CLI Batching & Polish UX/Rute (`F-15`, `F-19`, `F-20`):**
   - Ubah `43` impor relatif dalam (`../../`) di `analytics`, `library`, dan `reading` ke alias `@features/*` / `@shared/*`.
   - Hapus paket npm tak terpakai (`@floating-ui/react-dom`, `@types/animejs`, dan verifikasi `react-is`) dari `frontend/package.json` serta aktifkan `"noUnusedLocals": true` dan `"noUnusedParameters": true` di `frontend/tsconfig.app.json`.
   - Keluarkan `_ide_helper.php`, `_ide_helper_models.php`, `_ide_helper_macros.php`, dan `.phpstorm.meta.php` dari indeks Git (`.gitignore` + `git rm --cached`) serta hapus berkas yatim `.claude/settings.json`.
   - Ubah `app/Console/Commands/SyncBookExpensesCommand.php` (`L32–34`) agar memproses buku berharga menggunakan `chunkById(200)`.
   - Ganti `localStorage.clear()` di `SettingsPage.tsx:98` dengan penghapusan kunci spesifik autentikasi/aplikasi, ganti `window.alert()` (`ExpenseList.tsx:93`, `AddBookModal.tsx:84`) dengan sistem toast/notifikasi, tambah `FormRequest` validasi query di `StatisticsController`, `AchievementController`, dan `BookCostController::purchaseHistory` (plus batas `per_page` & ringkasan Wishlist agar tidak memuat 500 baris hanya untuk top genre/author), eksekusi keputusan `F-15`, dan perbarui `frontend/README.md`.

### Exit Gate (Verifikasi Wajib Phase 10 — Release Readiness Final)
- Seluruh pipeline kualitas lulus tanpa terkecuali: `php vendor/bin/pint --test`, `composer analyse`, `composer audit`, `php artisan test --compact`, `npm --prefix frontend run lint` (`oxlint --deny-warnings`), `npm --prefix frontend run typecheck` (dengan `noUnusedLocals: true`), `npm --prefix frontend run test:unit`, `npm --prefix frontend run build`, `npm --prefix frontend run check:budget`, dan `npm --prefix frontend run test:e2e`.
- `git ls-files` bersih dari berkas generator IDE `_ide_helper*`, `.phpstorm.meta.php`, dan `.claude/settings.json`.
