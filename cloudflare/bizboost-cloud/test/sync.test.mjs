import assert from 'node:assert';
import { planSync } from '../src/contact-sync.js';
const L = (id, name, email = '', extra = {}) => ({ id, name, email, status: 'published', demo: 0, created: id, ...extra });
const C = (id, name, email = '', extra = {}) => ({ id, name, company: '', email, sample: 0, created: id, ...extra });
const listings = [L('a', 'Lynies Real Estate', 'm@l.co'), L('b', 'Lynies Real Estate', 'm@l.co', { description: 'x', image: 'i' }), L('s', 'SA-iLabs™ Business Innovations', 's@x.co')];
const contacts = [C('1', 'Chris', 'c@x.co'), C('2', 'Denique', 'd@x.co', { company: 'Silver Connect SA', phone: '1' }), C('3', 'Silver connect SA ', 'd@x.co'), C('4', 'Demo Client'), C('5', 'TEST KPI', 'inbox@bizboost-ai.online')];
const p = planSync(contacts, listings);
assert.deepStrictEqual(p.mergeListings.map((m) => [m.keep.id, m.drop.map((d) => d.id)]), [['b', ['a']]]);
assert.deepStrictEqual(p.mergeContacts.map((m) => [m.keep.id, m.drop.map((d) => d.id)]), [['2', ['3']]]);
assert.deepStrictEqual(p.addListings.map((c) => c.id).sort(), ['1', '2']);
assert.deepStrictEqual(p.addContacts.map((b) => b.id).sort(), ['b', 's']);
// idempotent after applying
const p2 = planSync([...contacts.filter((c) => c.id !== '3'), C('n1', 'Lynies Real Estate', 'm@l.co'), C('n2', 'SA-iLabs™ Business Innovations', 's@x.co')], [listings[1], listings[2], L('x', 'Chris', 'c@x.co'), L('y', 'Silver Connect SA', 'd@x.co')]);
assert.strictEqual(p2.addListings.length + p2.addContacts.length + p2.mergeListings.length + p2.mergeContacts.length, 0);
console.log('sync test ok');
