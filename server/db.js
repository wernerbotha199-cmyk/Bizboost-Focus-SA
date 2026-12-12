import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { adminSeedProblem } from './config.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(here, 'data');
fs.mkdirSync(dataDir, { recursive: true });
export const db = new Database(path.join(dataDir, 'bizboost.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'owner' CHECK(role IN ('owner','admin')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS communities (
 id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
 province TEXT NOT NULL, city TEXT NOT NULL, industry TEXT NOT NULL DEFAULT 'professional-business-services',
 platforms TEXT NOT NULL DEFAULT '["WhatsApp"]', description TEXT NOT NULL DEFAULT '',
 whatsapp_url TEXT, facebook_url TEXT, member_count INTEGER NOT NULL DEFAULT 0,
 featured INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'active',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS businesses (
 id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
 category TEXT NOT NULL, province TEXT NOT NULL, city TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '',
 website TEXT NOT NULL DEFAULT '', owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','rejected')),
 demo INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS reviews (
 id INTEGER PRIMARY KEY AUTOINCREMENT, community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
 body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','hidden')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(community_id,user_id)
);
CREATE TABLE IF NOT EXISTS partners (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
 province TEXT NOT NULL, city TEXT NOT NULL, experience TEXT NOT NULL DEFAULT '', motivation TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS messages (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, subject TEXT NOT NULL DEFAULT '',
 message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_communities_province ON communities(province);
CREATE INDEX IF NOT EXISTS idx_businesses_status ON businesses(status);
CREATE INDEX IF NOT EXISTS idx_reviews_community ON reviews(community_id,status);
`);
const count = db.prepare('SELECT COUNT(*) AS n FROM communities').get().n;
const seedDemo = process.env.SEED_DEMO_DATA !== 'false';
if (!count && seedDemo) {
 const seed = [
  ['Gauteng Business Owners Network','gauteng','Johannesburg','professional-business-services','WhatsApp',8400,1,'Referrals, supplier leads and daily conversations with owners across Gauteng.'],
  ['Cape Town Entrepreneurs Circle','western-cape','Cape Town','creative-media-digital','WhatsApp,Facebook',5100,1,'Founders, freelancers and small teams sharing clients, collaborations and honest advice.'],
  ['Durban Traders & Service Pros','kwazulu-natal','Durban','retail-wholesale-commerce','Facebook',3300,1,'A KZN trading floor for retail, logistics and service businesses along the coast.'],
  ['Pretoria Trades & Artisans','gauteng','Pretoria','trades-industrial-technical','WhatsApp',2400,1,'Qualified artisans, builders and installers sharing jobs and supplier knowledge.'],
  ['Free State Small Business Hub','free-state','Bloemfontein','professional-business-services','Facebook',1200,1,'A supportive group for micro and small businesses, from traders to professional services.'],
  ['Lowveld Local Business Connect','mpumalanga','Mbombela','professional-business-services','WhatsApp,Facebook',960,1,'Mpumalanga owners connecting across Mbombela, White River and the Lowveld.'],
  ['West Coast Business Network','western-cape','Vredenburg','professional-business-services','WhatsApp',620,1,'Business owners and service providers across the West Coast.'],
  ['Langebaan Local Business Circle','western-cape','Langebaan','retail-wholesale-commerce','Facebook',410,0,'Local referrals, events and business support around Langebaan.'],
  ['Winelands Business Connect','western-cape','Stellenbosch','food-hospitality-events','WhatsApp',780,0,'Hospitality, tourism, food and professional businesses in the Winelands.'],
  ['Garden Route Entrepreneurs','western-cape','George','creative-media-digital','Facebook',530,0,'A place for founders and independent businesses along the Garden Route.'],
  ['Sandton Business Exchange','gauteng','Sandton','professional-business-services','WhatsApp',1100,0,'Professional services, founders and B2B referrals in Sandton.'],
  ['Midrand Small Business Network','gauteng','Midrand','retail-wholesale-commerce','Facebook',720,0,'Local trading and service businesses in the Midrand corridor.'],
  ['East Rand Enterprise Circle','gauteng','Germiston','trades-industrial-technical','WhatsApp',640,0,'Industrial, technical and trade businesses on the East Rand.'],
  ['Tshwane Business Connect','gauteng','Centurion','professional-business-services','WhatsApp',590,0,'Business networking and supplier referrals in Tshwane.'],
  ['KZN Midlands Business Hub','kwazulu-natal','Pietermaritzburg','agriculture-outdoor-rural','Facebook',480,0,'Rural enterprise, services and business connections in the Midlands.'],
  ['North Coast Business Circle','kwazulu-natal','Ballito','property-real-estate-moving','WhatsApp',560,0,'Property, hospitality and local services on the North Coast.'],
  ['Richards Bay Trade Network','kwazulu-natal','Richards Bay','automotive-transport-logistics','Facebook',390,0,'Logistics, industrial and local business connections.'],
  ['Gqeberha Business Forum','eastern-cape','Gqeberha','professional-business-services','WhatsApp',610,0,'Entrepreneurs and established businesses in Nelson Mandela Bay.'],
  ['East London Enterprise Network','eastern-cape','East London','retail-wholesale-commerce','Facebook',340,0,'Local retail, services and small business support.'],
  ['Welkom Business Connect','free-state','Welkom','trades-industrial-technical','WhatsApp',260,0,'Trades, suppliers and local business referrals in Welkom.'],
  ['Northern Free State Entrepreneurs','free-state','Sasolburg','professional-business-services','Facebook',220,0,'Local founders and service providers in the northern Free State.'],
  ['Polokwane Business Network','limpopo','Polokwane','retail-wholesale-commerce','WhatsApp',520,0,'Local suppliers, retailers and service businesses in Polokwane.'],
  ['Limpopo Enterprise Circle','limpopo','Tzaneen','agriculture-outdoor-rural','Facebook',290,0,'Agriculture, tourism and rural business connections.'],
  ['Mpumalanga Business Exchange','mpumalanga','Secunda','trades-industrial-technical','WhatsApp',310,0,'Industrial, engineering and support businesses in Mpumalanga.'],
  ['Potchefstroom Business Network','north-west','Potchefstroom','kids-education-training','Facebook',370,0,'Education, retail and local service businesses.'],
  ['Rustenburg Enterprise Forum','north-west','Rustenburg','trades-industrial-technical','WhatsApp',440,0,'Mining suppliers, contractors and service providers.'],
  ['Upington Business Connect','northern-cape','Upington','agriculture-outdoor-rural','Facebook',250,0,'Business owners and agricultural services in the Northern Cape.']
 ];
 const ins = db.prepare('INSERT INTO communities(slug,name,province,city,industry,platforms,member_count,featured,description) VALUES(?,?,?,?,?,?,?,?,?)');
 const tx = db.transaction(rows => rows.forEach((r,i)=>ins.run(`${r[0].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}`,r[0],r[1],r[2],r[3],JSON.stringify(r[4].split(',')),r[5],r[6],r[7])));
 tx(seed);
}
if (seedDemo && db.prepare('SELECT COUNT(*) AS n FROM businesses').get().n === 0) {
 const items = [
  ['Demo: West Coast Digital Studio','creative-media-digital','western-cape','Langebaan','Digital marketing, websites and small-business technology support.'],
  ['Demo: Cape Artisan Builders','home-property-construction','western-cape','Cape Town','Residential renovations, maintenance and building services.'],
  ['Demo: Gauteng Office Supplies','retail-wholesale-commerce','gauteng','Johannesburg','Office consumables and business procurement.'],
  ['Demo: Durban Logistics Co.','automotive-transport-logistics','kwazulu-natal','Durban','Local delivery, transport and logistics services.'],
  ['Demo: Winelands Events Kitchen','food-hospitality-events','western-cape','Stellenbosch','Catering, private functions and event hospitality.'],
  ['Demo: Lowveld Garden Care','agriculture-outdoor-rural','mpumalanga','Mbombela','Garden maintenance and outdoor services.'],
  ['Demo: Pretoria Wellness Collective','beauty-health-wellness','gauteng','Pretoria','Wellness and personal-care services.'],
  ['Demo: Kimberley Technical Services','trades-industrial-technical','northern-cape','Kimberley','Technical maintenance and repair services.']
 ];
 const ins=db.prepare('INSERT INTO businesses(slug,name,category,province,city,description,status,demo) VALUES(?,?,?,?,?,?,?,1)');
 items.forEach((x,i)=>ins.run(`demo-${i+1}`,x[0],x[1],x[2],x[3],x[4],'published'));
}
const adminEmail=(process.env.ADMIN_EMAIL||'admin@bizboostsa.local').toLowerCase();
if (!db.prepare('SELECT id FROM users WHERE email=?').get(adminEmail)) {
 const problem=adminSeedProblem(); if(problem)throw new Error(problem);
 const pass=process.env.ADMIN_PASSWORD||'ChangeThisAdminPassword!2026';
 db.prepare('INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)').run('BizBoost Administrator',adminEmail,bcrypt.hashSync(pass,12),'admin');
}
