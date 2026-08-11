# NexusFlow: Advanced Team & Task Management System 🚀

**NexusFlow** adalah sistem manajemen proyek dan alur kerja operasional untuk mengelola *deliverables* pada tim skala menengah hingga besar yang melibatkan lintas disiplin (Product Management, UI/UX, Frontend, dan Backend), sekaligus menyajikan visibilitas data yang terkontrol dan aman bagi pihak **Client Guest**.

Sistem ini berfokus pada penanganan kompleksitas logika bisnis seperti *State-Based & Attribute-Based Permissions*, *Inter-Task Dependency Chains*, *Optimistic Concurrency Control* untuk mencegah konflik data, serta *Multi-Tenant Data Masking*.

Repositori ini berisi **Backend RESTful API** yang dibangun menggunakan **Bun Runtime**, **Hono Web Framework**, **Prisma ORM v7**, dan **PostgreSQL Database**.

---

## ✨ Fitur Unggulan Sistem

1. **Dependency-Aware Task Board** 🧩
   Papan tugas cerdas dengan pengunci otomatis. Jika Task A (UI Design) dan Task B (Backend API) adalah prasyarat untuk Task C (Frontend Slicing), maka Task C secara otomatis berstatus `BLOCKED` dan tidak dapat dikerjakan sampai Task A dan Task B berstatus `DO`.

2. **Advanced Access Control (RBAC + ABAC + State-Based Rules)** 🛡️
   - **Product Manager (PM)**: Akses penuh ke proyek dan tugas, menentukan dependensi tugas, serta menandai visibilitas klien — namun tidak dapat mengubah status tugas menjadi `DO`.
   - **Internal Team (UI/UX, Frontend, Backend)**: Hanya dapat melihat detail tugas pada proyek yang ditugaskan, mengunggah lampiran kerja, dan mengubah status tugas yang menjadi tanggung jawabnya berdasarkan aturan prasyarat.
   - **Client Guest (Multi-Tenant Isolation)**: Isolasi data secara mutlak. Hanya dapat melihat metrik agregat proyek dan tugas yang secara eksplisit ditandai *Client-Visible*. Semua identitas tim internal, foto profil, dan riwayat komentar difilter otomatis di tingkat API.

3. **Concurrency & Optimistic Locking** ⚡
   Penanganan *race condition* saat banyak pengguna memperbarui data bersamaan (misal: PM mengubah deskripsi tugas saat Engineer mengubah status menjadi `DO` di detik yang sama) melalui mekanisme **Optimistic Locking** berbasis `version` dan penolakan skenario konflik dengan **HTTP 409 Conflict**.

4. **Immutable Audit Trail & Soft Deletes** 📜
   Seluruh penghapusan data bersifat non-destruktif (*Soft Delete*). Setiap perubahan field pada tugas dicatat permanen pada tabel `TaskAuditLog` terpisah mencakup **User ID**, **Timestamp**, **Changed Column**, **Old Value**, dan **New Value**.

5. **Standardized Query Contract** 🔍
   Dukungan **Filtering** (exact match), **Searching** (partial, case-insensitive), **Ranged Filter**, dan **Pagination** yang terstandarisasi untuk pemrosesan query data backend secara efisien.

6. **Daily Standup Auto-Summary** 📊
   Endpoint khusus untuk merangkum entitas Audit Log menjadi ringkasan JSON terstruktur mengenai tugas yang selesai dan yang terhambat per departemen dalam 24 jam terakhir.

---

## 🛠️ Teknologi yang Digunakan

### Backend (Repositori Ini)
- **Language & Runtime**: TypeScript, [Bun Runtime](https://bun.sh/)
- **HTTP Framework**: [Hono.js](https://hono.dev/)
- **ORM & Database**: [Prisma ORM v7](https://www.prisma.io/) (`@prisma/adapter-pg`), PostgreSQL
- **Authentication**: JWT (`jsonwebtoken`), Hashing Password (`bcryptjs`)
- **Filtering Engine**: Custom `@nodewave/prisma-ezfilter`-style utility (`src/utils/ezfilter.ts`)
- **Validation**: [Zod](https://zod.dev/)
- **File Storage**: [Cloudinary SDK](https://cloudinary.com/)
- **API Documentation**: `@hono/swagger-ui` & OpenAPI 3.0

### Frontend (Ekosistem NexusFlow)
- **Framework**: Next.js 16 (App Router)
- **UI & Styling**: React 19, TypeScript (Strict), Tailwind CSS v4, Radix UI / shadcn
- **Data Fetching & State**: TanStack Query v5, Axios, Zustand v5
- **Forms & Tooling**: React Hook Form + Zod, Biome, Husky, Commitlint

---

## 💻 Cara Instalasi & Jalankan Aplikasi (Panduan Orang Awam)

### 1. Prasyarat Sistem
Pastikan komputer Anda sudah terinstal:
- **Bun** (v1.0.0 atau lebih baru) -> [Cara Install Bun](https://bun.sh/)
- **PostgreSQL Database** -> [Cara Install PostgreSQL](https://www.postgresql.org/)

---

### 2. Kloning Repository & Install Dependensi

```bash
git clone <repository-url>
cd nexus-flow-be
bun install
```

---

### 3. Setup Konfigurasi Environment (`.env`)

Buat file `.env` dengan menyalin dari `.env.example`:

```bash
cp .env.example .env
```

Buka file `.env` di text editor Anda, lalu sesuaikan koneksi database dan kredensial Cloudinary:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nexusflow_db?schema=public"
JWT_SECRET="super-secret-jwt-key-nexusflow"

# Kredensial Cloudinary (untuk upload file)
CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"
CLOUDINARY_UPLOAD_PRESET="your_upload_preset"
```

---

### 4. Sinkronisasi Database PostgreSQL

```bash
# Generate Prisma Client
bun run db:generate

# Push skema tabel ke PostgreSQL
bunx prisma db push
```

---

### 5. Mengisi Data Dummy Awal (Database Seeder)

```bash
bun run db:seed
```

---

### 6. Mereset Total Database (Reset & Seed)

```bash
# Reset total database bersih (kosong tanpa data)
bun run db:reset

# Reset total database + otomatis isi ulang data seeder
bun run db:reset:seed
```

---

### 7. Menjalankan Server API

```bash
bun run dev
```

Server Anda sekarang siap dan berjalan di **`http://localhost:5000`**! 🎉

---

## 📑 Cara Mengakses Dokumentasi Swagger UI

Setelah server berjalan, buka browser Anda dan kunjungi:

👉 **Swagger UI**: [http://localhost:5000/docs](http://localhost:5000/docs)
👉 **OpenAPI JSON Spec**: [http://localhost:5000/swagger.json](http://localhost:5000/swagger.json)

Di halaman Swagger UI, Anda dapat melihat dan mencoba seluruh endpoint API yang telah dikelompokkan rapi berdasarkan **TABEL** (`Auth`, `User`, `Project`, `Task`, `Audit`) dan **ROLE** (`PM`, `INTERNAL`, `CLIENT`).

---

## 📮 Dokumentasi Postman

Selain Swagger UI, dokumentasi API juga tersedia di **Postman**:

👉 **Postman Documentation**: [https://documenter.getpostman.com/view/30150423/2sBY4WoGR7](https://documenter.getpostman.com/view/30150423/2sBY4WoGR7)

Di dokumentasi Postman Anda dapat menjelajahi koleksi request endpoint (Auth, User, Project, Task, Audit), melihat contoh request & response, serta mengimpornya langsung ke Postman untuk pengujian.

---

## 🧪 Menjalankan Pengujian Otomatis (Testing)

```bash
bun test
```

---

## ☁️ Deployment di Vercel

Proyek ini mendukung deployment serverless di **Vercel**:

```bash
# Build production untuk Vercel
bun run vercel-build

# Menjalankan vercel dev secara lokal
bun run vercel-dev
```

Aplikasi memakai *dual/triple route mounting* (`/auth`, `/api/auth`, `/api/v1/auth`, dst.) agar seluruh endpoint selalu terbaca di Vercel.

---

## 📁 Struktur Direktori Proyek

```text
nexus-flow-be/
├── prisma/                    # Skema database PostgreSQL & script seeder
│   ├── schema.prisma          # Model skema Prisma ORM
│   └── seed.ts                # Script pengisi data awal (database seeder)
├── prisma.config.ts           # Konfigurasi Prisma (schema, migrations, datasource)
├── src/                       # Kode sumber utama
│   ├── config/                # Konfigurasi Env & Prisma Database
│   ├── docs/                  # Spesifikasi OpenAPI Swagger (/docs)
│   ├── middlewares/           # Middleware Auth & RBAC/ABAC Access Control
│   ├── modules/               # Modul Domain Fitur (Auth, Users, Projects, Tasks)
│   │   ├── auth/              # Handler Login, Register, Profile
│   │   ├── users/             # Management Pengguna (PM Only)
│   │   ├── projects/          # Management Proyek, Member, Audit Log & Standup
│   │   └── tasks/             # Management Task Board, Dependency & Concurrency
│   ├── utils/                 # Utility Cloudinary, JWT, Password, EzFilter & Response
│   └── index.ts               # Main Application Bootstrap (Hono App)
├── tests/                     # Berkas pengujian otomatisasi API (Unit & Integration Tests)
│   ├── endpoints/             # Test endpoint per modul (auth, users, projects, tasks, audit)
│   ├── middlewares/           # Test middleware (auth, rbac, error handler)
│   └── utils/                 # Test utility (jwt, password, ezfilter, response, dll)
├── README.md                  # Dokumentasi resmi proyek
└── package.json               # Dependensi & script aplikasi
```
