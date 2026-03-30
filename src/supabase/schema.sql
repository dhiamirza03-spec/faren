-- Schema Laundry App
-- Jalankan file ini di SQL Editor Supabase

-- 1. Tabel Outlet
CREATE TABLE IF NOT EXISTS tb_outlet (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    alamat TEXT,
    tlp VARCHAR(15)
);

-- 2. Tabel User (Karyawan/Owner)
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'kasir', 'owner');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS tb_user (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    username VARCHAR(30) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    id_outlet INT REFERENCES tb_outlet(id) ON DELETE SET NULL,
    role user_role NOT NULL
);

-- 3. Tabel Member (Pelanggan)
DO $$ BEGIN
    CREATE TYPE jenis_kelamin_enum AS ENUM ('L', 'P');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS tb_member (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    alamat TEXT,
    jenis_kelamin jenis_kelamin_enum,
    tlp VARCHAR(15)
);

-- 4. Tabel Paket Laundry
DO $$ BEGIN
    CREATE TYPE jenis_paket AS ENUM ('kiloan', 'selimut', 'bed_cover', 'kaos', 'lain');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS tb_paket (
    id SERIAL PRIMARY KEY,
    id_outlet INT REFERENCES tb_outlet(id) ON DELETE CASCADE,
    jenis jenis_paket NOT NULL,
    nama_paket VARCHAR(100) NOT NULL,
    harga INT NOT NULL
);

-- 5. Tabel Transaksi
DO $$ BEGIN
    CREATE TYPE status_transaksi AS ENUM ('baru', 'proses', 'selesai', 'diambil');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE status_bayar AS ENUM ('dibayar', 'belum_dibayar');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS tb_transaksi (
    id SERIAL PRIMARY KEY,
    id_outlet INT REFERENCES tb_outlet(id) ON DELETE CASCADE,
    kode_invoice VARCHAR(100) UNIQUE NOT NULL,
    id_member INT REFERENCES tb_member(id) ON DELETE CASCADE,
    tgl TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    batas_waktu TIMESTAMP WITH TIME ZONE,
    tgl_bayar TIMESTAMP WITH TIME ZONE,
    biaya_tambahan INT DEFAULT 0,
    diskon DOUBLE PRECISION DEFAULT 0,
    pajak INT DEFAULT 0,
    status status_transaksi DEFAULT 'baru',
    dibayar status_bayar DEFAULT 'belum_dibayar',
    id_user INT REFERENCES tb_user(id) ON DELETE SET NULL
);

-- 6. Tabel Detail Transaksi
CREATE TABLE IF NOT EXISTS tb_detail_transaksi (
    id SERIAL PRIMARY KEY,
    id_transaksi INT REFERENCES tb_transaksi(id) ON DELETE CASCADE,
    id_paket INT REFERENCES tb_paket(id) ON DELETE CASCADE,
    qty DOUBLE PRECISION NOT NULL DEFAULT 1,
    keterangan TEXT
);

-- Data awal agar login bisa langsung dites
INSERT INTO tb_outlet (nama, alamat, tlp)
SELECT 'Outlet Pusat', 'Jl. Contoh No. 1', '081234567890'
WHERE NOT EXISTS (
    SELECT 1 FROM tb_outlet WHERE nama = 'Outlet Pusat'
);

INSERT INTO tb_user (nama, username, password, id_outlet, role)
SELECT 'Admin Laundry', 'admin', 'admin123', id, 'admin'
FROM tb_outlet
WHERE nama = 'Outlet Pusat'
AND NOT EXISTS (
    SELECT 1 FROM tb_user WHERE username = 'admin'
);

INSERT INTO tb_user (nama, username, password, id_outlet, role)
SELECT 'Kasir Laundry', 'kasir', 'kasir123', id, 'kasir'
FROM tb_outlet
WHERE nama = 'Outlet Pusat'
AND NOT EXISTS (
    SELECT 1 FROM tb_user WHERE username = 'kasir'
);

INSERT INTO tb_user (nama, username, password, id_outlet, role)
SELECT 'Owner Laundry', 'owner', 'owner123', id, 'owner'
FROM tb_outlet
WHERE nama = 'Outlet Pusat'
AND NOT EXISTS (
    SELECT 1 FROM tb_user WHERE username = 'owner'
);
