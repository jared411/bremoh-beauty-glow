-- Bremoh Beauty Glow: Neon schema.
-- Run this whole file once in Neon > SQL Editor (safe to re-run).

create extension if not exists "pgcrypto";

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10,2) not null default 0 check (price >= 0),
  duration_minutes int not null default 60 check (duration_minutes > 0),
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  service_id uuid references services(id) on delete set null,
  customer_name text not null,
  phone text not null,
  email text,
  booking_date date not null,
  booking_time time not null,
  notes text,
  status text not null default 'pending'
    check (status in ('pending','confirmed','completed','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists gallery (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10,2) not null check (price >= 0),
  stock int not null default 0 check (stock >= 0),
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  email text,
  address text not null,
  items jsonb not null,
  total numeric(10,2) not null check (total >= 0),
  status text not null default 'new'
    check (status in ('new','confirmed','delivered','cancelled')),
  created_at timestamptz not null default now()
);
