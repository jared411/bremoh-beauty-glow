-- Bremoh Beauty Glow: copy of current Supabase data (services, gallery, products).
-- Bookings and orders were empty, so nothing to copy for them.
-- Run AFTER db/schema.sql. Safe to run more than once.

insert into services (id, name, description, price, duration_minutes, image_url, active, created_at) values
('1cced20d-8c7d-4f6f-aa5f-65b32dedbeed','Bridal Makeup','Flawless, long-lasting makeup for your big day, including a trial on request.',8000.00,120,'assets/photos/bridal-makeup.jpg',true,'2026-11-18 11:28:03+00'),
('1d80c8eb-c805-4b6e-bae6-ed196aa1fbe7','HENNA TATTOO',null,1000.00,60,'https://njknqytgefgmgjljlgwe.supabase.co/storage/v1/object/public/beauty-images/1795172403028-xb61il.jpg',true,'2026-11-20 10:47:01+00'),
('760b7d37-7fb7-4bee-8d38-84863c536315','Luxury Pedicure','Soak, scrub, massage and polish for soft, pretty feet.',2000.00,60,'assets/photos/pedicure.jpg',true,'2026-11-18 11:28:03+00'),
('79aa7157-951b-422b-ae5d-0f50e995a94d','Makeup Application','Full-face makeup for weddings, events and photoshoots.',5000.00,75,'assets/photos/makeup-application.jpg',true,'2026-11-18 08:36:00+00'),
('9512c2c1-0370-4318-86b6-c745f4e78b21','Manicure & Pedicure','Relaxing nail care with polish of your choice.',2500.00,90,'assets/photos/nails-manicure.jpg',true,'2026-11-18 08:36:00+00'),
('b6231535-e985-4d4a-bbca-3f0238f15864','Braids & Styling','Professional hair braiding and styling.',4000.00,180,'assets/photos/makeup-artist.jpg',true,'2026-11-18 08:36:00+00'),
('bd149ed9-1dd2-4fa6-8f54-2ec3787dfea7','Gel Nails & Nail Art','Gel and acrylic nails with custom colours, shapes and art.',3500.00,90,'assets/photos/nail-art.jpg',true,'2026-11-18 11:28:03+00'),
('c1d1f2e4-c101-4513-8b47-9d097c9455e6','Lash Extensions','Full, fluffy lashes that last, shaped to suit your eyes.',3000.00,90,'assets/photos/lashes.jpg',true,'2026-11-18 11:28:03+00'),
('e895f183-03b4-4793-8a20-3a45ece32b62','Signature Glow Facial','Deep cleanse, exfoliation, massage and hydrating mask for radiant skin.',3500.00,60,'assets/photos/glam-portrait.jpg',true,'2026-11-18 08:36:00+00')
on conflict (id) do nothing;

insert into gallery (id, image_url, caption, created_at) values
('2be20695-6074-4064-8c8c-0a5dcb852582','assets/photos/nails-manicure.jpg','Classic manicure','2026-11-18 11:28:03+00'),
('4d5ab3c1-05fe-466f-9db0-7c30ba03231a','assets/photos/glam-portrait.jpg','Glam makeup and styling','2026-11-18 11:28:03+00'),
('8aac8324-a9df-4b6e-9de3-1fa8b752d67e','assets/photos/makeup-application.jpg','Makeup in progress','2026-11-18 11:28:03+00'),
('ba3db403-3da1-485e-9393-83146cbfe5aa','assets/photos/nail-art.jpg','Gel nails and nail art','2026-11-18 11:28:03+00'),
('d2a2ccee-a4cc-45a8-a37c-36c9d84d29b8','assets/photos/lashes.jpg','Lash extensions','2026-11-18 11:28:03+00'),
('d6c8d86b-639b-4490-8662-5a3c80d3eac0','assets/photos/pedicure.jpg','Luxury pedicure','2026-11-18 11:28:03+00'),
('f6d47532-8dce-42ea-ac68-026db5c07f61','assets/photos/makeup-artist.jpg','Our makeup artist','2026-11-18 11:28:03+00')
on conflict (id) do nothing;

insert into products (id, name, description, price, stock, image_url, active, created_at) values
('2e509758-be9e-4577-a631-97e67a9282a2','Glow Vitamin C Serum','Brightening serum for an even, radiant complexion.',1800.00,25,null,true,'2026-11-18 08:38:38+00'),
('b6f48890-5f79-4f26-b7f4-30d8a52c101c','Shea Body Butter','Rich, nourishing body butter with natural shea.',1200.00,40,null,true,'2026-11-18 08:38:38+00'),
('c915cee4-830c-422e-9981-f16a8ef896b8','Hydrating Lip Gloss','Non-sticky shine with all-day moisture.',650.00,60,null,true,'2026-11-18 08:38:38+00')
on conflict (id) do nothing;
