import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import {
  ArrowDown, ArrowRight, Check, ChevronDown, Clock3, Construction, HardHat, LoaderCircle,
  MapPin, Menu, MessageCircle, Phone, Plus, ShieldCheck, Truck, X,
} from 'lucide-react';
import { requireSupabase, supabase } from './lib/supabase.js';

const STATUSES = ['new', 'contacted', 'quoted', 'confirmed', 'completed', 'cancelled'];
const phone = import.meta.env.VITE_BUSINESS_PHONE || '9884215991';
const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER || '919962780991').replace(/\D/g, '');
const email = import.meta.env.VITE_BUSINESS_EMAIL || '';
const address = import.meta.env.VITE_BUSINESS_ADDRESS || 'Redhills, near SKLS Godown, Chennai-52';
const apiUrl = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')).replace(/\/$/, '');
const SAMPLE_CATALOGUE = [
  { id: 'sample-material-1', item_type: 'material', name: 'River sand', description: 'Naturally sourced sand for construction and site requirements.', sort_order: 1 },
  { id: 'sample-material-2', item_type: 'material', name: 'M-sand', description: 'Manufactured sand for dependable construction use.', sort_order: 2 },
  { id: 'sample-material-3', item_type: 'material', name: 'P-sand', description: 'Plastering sand for smooth finishing work.', sort_order: 3 },
  { id: 'sample-material-4', item_type: 'material', name: 'Jelly / blue metal', description: 'Blue metal aggregate available for project requirements.', sort_order: 4 },
  { id: 'sample-material-5', item_type: 'material', name: 'Savudu', description: 'Savudu soil for approved filling and site work.', sort_order: 5 },
  { id: 'sample-material-6', item_type: 'material', name: 'Rubble', description: 'Rubble for groundwork and site requirements.', sort_order: 6 },
  { id: 'sample-material-7', item_type: 'material', name: 'Sand', description: 'Construction sand for general project requirements.', sort_order: 7 },
  { id: 'sample-service-1', item_type: 'service', name: 'Demolition', description: 'Site demolition support coordinated for your project.', sort_order: 1 },
  { id: 'sample-service-2', item_type: 'service', name: 'Land cleaning', description: 'Land and site cleaning before the next stage of work.', sort_order: 2 },
  { id: 'sample-service-3', item_type: 'service', name: 'Land filling', description: 'Land filling and site preparation services.', sort_order: 3 },
  { id: 'sample-service-4', item_type: 'service', name: 'Road milling', description: 'Road milling service for resurfacing and site works.', sort_order: 4 },
  { id: 'sample-service-5', item_type: 'service', name: 'Material transportation', description: 'Reliable material transportation to your project location.', sort_order: 5 },
];

const whatsappUrl = (message = 'Hello Maruthi Transport, I would like to enquire about materials or site services.') =>
  whatsappNumber ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}` : '#contact';

function Brand({ inverse = false }) {
  return <Link className={`brand${inverse ? ' brand-inverse' : ''}`} to="/" aria-label="Maruthi Transport home">
    <img className="brand-logo" src="/images/maruthi-transport-logo-circle.png" alt="Maruthi Transport logo" />
  </Link>;
}

function Header() {
  const [open, setOpen] = useState(false);
  return <header className="site-header">
    <div className="container nav-wrap">
      <Brand />
      <button className="mobile-menu" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>
      <nav id="main-navigation" className={open ? 'main-nav nav-open' : 'main-nav'} aria-label="Main navigation">
        <a href="#materials" onClick={() => setOpen(false)}>Materials</a>
        <a href="#services" onClick={() => setOpen(false)}>Services</a>
        <a href="#about" onClick={() => setOpen(false)}>About us</a>
        <a href="#contact" onClick={() => setOpen(false)}>Contact</a>
        <a className="nav-cta" href="#enquiry" onClick={() => setOpen(false)}>Request a quote <ArrowRight size={16} /></a>
      </nav>
    </div>
  </header>;
}

function Hero() {
  return <section className="hero">
    <div className="container hero-grid">
      <div className="hero-copy">
        <span className="eyebrow"><span className="eyebrow-dot" /> BUILT ON TRUST. DELIVERED ON TIME.</span>
        <h1>Materials for the ground you’re <em>building on.</em></h1>
        <p>Reliable construction materials, transport and on-site services for projects across Chennai and surrounding areas.</p>
        <div className="hero-actions">
          <a className="button button-dark" href="#enquiry">Request a quote <ArrowRight size={17} /></a>
          <a className="text-link" href={whatsappUrl()} target={whatsappNumber ? '_blank' : undefined} rel="noreferrer"><MessageCircle size={18} /> Chat on WhatsApp</a>
        </div>
        <div className="hero-proof"><span className="proof-icon"><MapPin size={16} /></span><span>Serving Chennai & nearby districts</span><span className="proof-divider" /><span>Materials · Transport · Site work</span></div>
      </div>
      <figure className="hero-art">
        <img className="hero-photo" src="/images/freight-truck-road.jpg" alt="A covered freight truck traveling along a sunlit mountain road" fetchpriority="high" decoding="async" />
        <figcaption className="photo-caption"><span>Materials · Transport · Site work</span><strong>Dependable delivery, from source to site.</strong></figcaption>
      </figure>
    </div>
    <a className="scroll-hint" href="#materials"><span>Explore what we do</span><ArrowDown size={15} /></a>
  </section>;
}

function SectionHeading({ label, title, description, light = false }) {
  return <div className={`section-heading${light ? ' heading-light' : ''}`}>
    <span className="eyebrow">{label}</span><h2>{title}</h2>{description && <p>{description}</p>}
  </div>;
}

function CatalogSection({ type, items, onChoose, loading, error }) {
  const isMaterial = type === 'material';
  if (!items.length) {
    return <p className="catalogue-empty" role="status">{loading
      ? `Loading ${isMaterial ? 'materials' : 'services'}…`
      : error || 'Please contact us to ask about current availability.'}</p>;
  }
  return <div className={`catalog-grid ${isMaterial ? 'materials-grid' : 'services-grid'}`}>
    {items.map((item, index) => <article key={item.id} className="catalog-card">
      <span className="catalog-number">{String(index + 1).padStart(2, '0')}</span>
      <div className="catalog-icon">{isMaterial ? <Construction size={22} /> : <HardHat size={22} />}</div>
      <h3>{item.name}</h3>
      {item.description && <p>{item.description}</p>}
      <button className="card-action" onClick={() => onChoose(item)} aria-label={`Enquire about ${item.name}`}>Enquire <ArrowRight size={15} /></button>
    </article>)}
  </div>;
}

function EnquiryForm({ catalogue, initialItem }) {
  const [values, setValues] = useState({ name: '', phone: '', email: '', location: '', item_id: '', quantity: '', details: '', privacyConsent: false });
  const [message, setMessage] = useState({ kind: '', text: '' });
  const [busy, setBusy] = useState(false);
  const options = useMemo(() => catalogue || [], [catalogue]);

  useEffect(() => {
    if (initialItem?.id) setValues(current => ({ ...current, item_id: initialItem.id }));
    else if (initialItem?.name) setValues(current => ({ ...current, item_id: '' }));
  }, [initialItem]);

  const update = (event) => setValues(current => ({ ...current, [event.target.name]: event.target.value }));
  async function submit(event) {
    event.preventDefault();
    setMessage({ kind: '', text: '' });
    if (!options.length) return setMessage({ kind: 'error', text: 'The enquiry form is temporarily unavailable because the catalogue is not connected. Please call or message us directly.' });
    const cleanedPhone = values.phone.replace(/[^\d+]/g, '');
    if (values.name.trim().length < 2) return setMessage({ kind: 'error', text: 'Please enter your name (at least 2 characters).' });
    if (!/^\+?\d{7,15}$/.test(cleanedPhone)) return setMessage({ kind: 'error', text: 'Enter a valid phone number with 7–15 digits.' });
    if (!values.location.trim()) return setMessage({ kind: 'error', text: 'Please tell us the delivery area or site location.' });
    if (!values.item_id) return setMessage({ kind: 'error', text: 'Please choose a material or service.' });
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return setMessage({ kind: 'error', text: 'Please enter a valid email address or leave it blank.' });
    if (!values.privacyConsent) return setMessage({ kind: 'error', text: 'Please confirm that we may use your details to respond to this enquiry.' });
    setBusy(true);
    try {
      if (!apiUrl) throw new Error('The enquiry service is not configured for this website yet. Please contact us directly.');
      if (window.location.protocol === 'https:' && new URL(apiUrl, window.location.origin).protocol !== 'https:') {
        throw new Error('The enquiry service must use HTTPS on this website. Please contact us directly.');
      }
      const response = await fetch(`${apiUrl}/api/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(), phone: cleanedPhone, email: values.email.trim() || null,
          location: values.location.trim(), item_id: values.item_id,
          quantity: values.quantity.trim() || null, details: values.details.trim() || null,
          privacy_consent: values.privacyConsent,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = result.detail;
        throw new Error(typeof detail === 'string' ? detail : 'We could not submit your enquiry. Please try again.');
      }
      setValues({ name: '', phone: '', email: '', location: '', item_id: '', quantity: '', details: '', privacyConsent: false });
      setMessage(result.notification_sent === true
        ? { kind: 'success', text: 'Thank you — your enquiry has been sent to our team by email. We’ll be in touch shortly.' }
        : { kind: 'warning', text: 'Your enquiry was saved, but the email notification could not be delivered. Please call or message us if you need an immediate response.' });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Unable to submit. Check your connection and try again.' });
    } finally { setBusy(false); }
  }
  return <form className="enquiry-form" onSubmit={submit} noValidate>
    <div className="form-row">
      <label>Your name<input name="name" autoComplete="name" maxLength="100" required value={values.name} onChange={update} placeholder="e.g. Arun Kumar" /></label>
      <label>Phone number<input name="phone" autoComplete="tel" inputMode="tel" maxLength="20" required value={values.phone} onChange={update} placeholder="+91 98765 43210" /></label>
    </div>
    <div className="form-row">
      <label>Email <span className="optional">Optional</span><input name="email" type="email" autoComplete="email" maxLength="254" value={values.email} onChange={update} placeholder="you@example.com" /></label>
      <label>Area / delivery location<input name="location" autoComplete="address-level2" maxLength="200" required value={values.location} onChange={update} placeholder="e.g. Porur, Chennai" /></label>
    </div>
    <div className="form-row">
      <label>Material or service<select name="item_id" required disabled={!options.length} value={values.item_id} onChange={update}>
        <option value="">{options.length ? 'Select what you need' : 'Catalogue unavailable — contact us directly'}</option>
        <optgroup label="Materials">{options.filter(x => x.item_type === 'material').map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>
        <optgroup label="Services">{options.filter(x => x.item_type === 'service').map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>
      </select></label>
      <label>Quantity / scale <span className="optional">Optional</span><input name="quantity" maxLength="100" value={values.quantity} onChange={update} placeholder="e.g. 2 loads, 500 sq. ft." /></label>
    </div>
    <label>Additional details <span className="optional">Optional</span><textarea name="details" maxLength="2000" rows="3" value={values.details} onChange={update} placeholder="Share any timing or site details that will help us quote accurately." /></label>
    <label className="privacy-consent"><input type="checkbox" checked={values.privacyConsent} onChange={event => setValues(current => ({ ...current, privacyConsent: event.target.checked }))} /><span>I consent to MARUTHI TRANSPORT using these details to respond to my enquiry, as explained in the <Link to="/privacy-policy">Privacy Policy</Link>.</span></label>
    {!options.length && <div className="form-message warning" role="status">Online enquiries are unavailable until the live catalogue is connected. Please call or message us to confirm availability.</div>}
    {message.text && <div className={`form-message ${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'}>{message.kind === 'success' && <Check size={17} />}{message.text}</div>}
    <button className="button button-dark submit-button" type="submit" disabled={busy || !options.length}>{busy ? <><LoaderCircle className="spin" size={17} /> Sending…</> : <>Send enquiry <ArrowRight size={17} /></>}</button>
    <p className="form-privacy"><ShieldCheck size={14} /> Your choice is recorded with this enquiry. You can withdraw consent by contacting us.</p>
  </form>;
}

function Home({ catalogue, catalogueError, catalogueConfigured }) {
  const [selected, setSelected] = useState(null);
  const hasLiveCatalogue = catalogueConfigured && !catalogueError;
  const displayedCatalogue = hasLiveCatalogue ? catalogue || [] : SAMPLE_CATALOGUE;
  const materials = displayedCatalogue.filter(item => item.item_type === 'material');
  const services = displayedCatalogue.filter(item => item.item_type === 'service');
  const catalogueNotice = hasLiveCatalogue
    ? null
    : `${catalogueError ? 'The live catalogue could not be loaded. Apply supabase/schema.sql in your Supabase SQL Editor. ' : ''}Sample catalogue only. Confirm current availability and delivery by phone or WhatsApp.`;
  const unavailableMessage = catalogueError ? 'Please call or message us while we restore the catalogue.' : null;
  const scrollToForm = item => { setSelected(item); document.getElementById('enquiry')?.scrollIntoView({ behavior: 'smooth' }); };
  return <>
    <Header /><main>
      <Hero />
      <section id="materials" className="section materials-section"><div className="container">
        <SectionHeading label="SUPPLY YOU CAN COUNT ON" title={<>The right materials,<br /><em>delivered right.</em></>} description="Quality construction aggregates, sourced and delivered to keep your project moving." />
        {catalogueNotice && <div className="inline-note" role="status">{catalogueNotice}</div>}
        <CatalogSection type="material" items={materials} onChoose={scrollToForm} loading={!catalogue && !catalogueError} error={unavailableMessage} />
      </div></section>
      <section id="services" className="section services-section"><div className="container">
        <SectionHeading label="FROM SITE PREP TO DELIVERY" title={<>One call for the<br /><em>work that moves you.</em></>} description="Practical site and transport support, coordinated by a local team that understands your schedule." />
        <CatalogSection type="service" items={services} onChoose={scrollToForm} loading={!catalogue && !catalogueError} error={unavailableMessage} />
      </div></section>
      <section id="about" className="promise-section"><div className="container promise-wrap">
        <figure className="promise-art"><img src="/images/construction-site-team.jpg" alt="Construction workers in safety gear coordinating work at an active building site" loading="lazy" decoding="async" /><figcaption>Practical support for the people doing the work.</figcaption></figure>
        <div className="promise-copy"><span className="eyebrow">A LOCAL PARTNER FOR YOUR PROJECT</span><h2>Good work starts with a <em>dependable partner.</em></h2>
          <p>Maruthi Transport supports contractors, builders and property owners with dependable material supply and site services throughout Chennai and nearby areas.</p>
          <ul className="promise-list"><li><Check size={17} /> Clear communication from enquiry to delivery</li><li><Check size={17} /> Flexible support for projects big and small</li><li><Check size={17} /> Chennai-area service with local knowledge</li></ul>
          <a className="text-link" href="#enquiry">Tell us about your project <ArrowRight size={17} /></a></div>
      </div></section>
      <section id="enquiry" className="section enquiry-section"><div className="container enquiry-layout">
        <div className="enquiry-intro" id="contact"><span className="eyebrow">LET’S GET YOUR PROJECT MOVING</span><h2>Tell us what<br />you <em>need.</em></h2>
          <p>Share a few details and our team will get back to you with availability and a quote.</p>
          <div className="contact-card"><span className="contact-icon"><Phone size={18} /></span><div><small>Prefer to talk?</small><a href={phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '#enquiry'}>{phone || 'Contact us through the form'}</a></div></div>
          <a className="whatsapp-card" href={whatsappUrl('Hello Maruthi Transport, I would like to request a quote.')} target={whatsappNumber ? '_blank' : undefined} rel="noreferrer"><MessageCircle size={20} /><span><strong>Message us on WhatsApp</strong><small>Usually the quickest way to reach us</small></span><ArrowRight size={17} /></a>
        </div>
        <div className="form-panel"><EnquiryForm catalogue={displayedCatalogue} initialItem={selected} /></div>
      </div></section>
    </main><Footer />
  </>;
}

function Footer() {
  return <footer className="site-footer"><div className="container footer-main">
    <div className="footer-brand"><Brand inverse /><p>Construction materials, transport and site services across Chennai.</p></div>
    <div className="footer-column"><h3>Explore</h3><a href="#materials">Materials</a><a href="#services">Services</a><a href="#about">About us</a><a href="#enquiry">Request a quote</a></div>
    <div className="footer-column"><h3>Get in touch</h3><span><MapPin size={15} /> {address}</span>{phone && <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}><Phone size={15} /> {phone}</a>}{email && <a href={`mailto:${email}`}>{email}</a>}<a href="/contact-privacy">Privacy request</a></div>
    <div className="footer-column footer-legal"><h3>Legal</h3><Link to="/privacy-policy">Privacy Policy</Link><button type="button" className="footer-link-button" onClick={() => window.dispatchEvent(new CustomEvent('maruthi:open-cookie-modal'))}>Cookie Preferences</button><Link to="/cookie-policy">Cookie Policy</Link><Link to="/terms-and-conditions">Terms & Conditions</Link><Link to="/delivery-policy">Shipping & Delivery</Link><Link to="/cancellation-refund-policy">Cancellation & Refund</Link><Link to="/disclaimer">Disclaimer</Link><Link to="/accessibility">Accessibility</Link></div>
  </div><div className="container footer-bottom"><span>© {new Date().getFullYear()} Maruthi Transport. All rights reserved.</span><Link to="/admin" className="admin-link">Admin sign in</Link><span>Serving Chennai & surrounding areas</span></div></footer>;
}

function AuthPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function signIn(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const client = requireSupabase();
      const { error: signInError } = await client.auth.signInWithPassword(form);
      if (signInError) throw signInError;
      navigate('/admin');
    } catch (err) { setError(err.message || 'Sign in failed.'); }
    finally { setBusy(false); }
  }
  return <div className="auth-page"><div className="auth-card"><Brand /><span className="eyebrow">ADMINISTRATOR ACCESS</span><h1>Welcome back.</h1><p>Sign in with your approved admin account to manage enquiries and catalogue.</p>
    <form className="enquiry-form" onSubmit={signIn}><label>Email address<input type="email" autoComplete="username" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
      <label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
      {error && <div className="form-message error" role="alert">{error}</div>}<button className="button button-dark submit-button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'} <ArrowRight size={17} /></button></form>
    <Link to="/" className="back-link">← Return to website</Link></div><div className="auth-aside"><Truck size={38} /><h2>MARUTHI<br />TRANSPORT</h2><p>Materials. Movement. Site services.</p></div></div>;
}

function Admin({ onSignOut }) {
  const [section, setSection] = useState('enquiries');
  const [enquiries, setEnquiries] = useState([]);
  const [catalogue, setCatalogue] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [catalogueModal, setCatalogueModal] = useState(null);
  const [notice, setNotice] = useState('');
  const client = requireSupabase();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [enquiryResult, itemResult, summaryResult] = await Promise.all([
        client.from('customer_enquiries').select('*').order('created_at', { ascending: false }).limit(1000),
        client.from('catalogue_items').select('*').order('item_type').order('sort_order').order('name'),
        client.from('admin_dashboard_summary').select('*').single(),
      ]);
      if (enquiryResult.error) throw enquiryResult.error;
      if (itemResult.error) throw itemResult.error;
      if (summaryResult.error) throw summaryResult.error;
      setEnquiries(enquiryResult.data || []); setCatalogue(itemResult.data || []); setSummary(summaryResult.data);
    } catch (err) { setError(err.message || 'Could not load dashboard data.'); }
    finally { setLoading(false); }
  }, [client]);
  useEffect(() => { load(); }, [load]);

  async function setStatus(id, status) {
    const { error: updateError } = await client.from('customer_enquiries').update({ status }).eq('id', id);
    if (updateError) return setError(`Could not update status: ${updateError.message}`);
    const previousStatus = enquiries.find(item => item.id === id)?.status;
    setEnquiries(current => current.map(item => item.id === id ? { ...item, status } : item));
    if (previousStatus && previousStatus !== status) {
      setSummary(current => current && ({
        ...current,
        new_enquiries: Number(current.new_enquiries) + Number(status === 'new') - Number(previousStatus === 'new'),
        confirmed_work: Number(current.confirmed_work) + Number(status === 'confirmed') - Number(previousStatus === 'confirmed'),
      }));
    }
    if (selectedEnquiry?.id === id) setSelectedEnquiry(current => ({ ...current, status }));
    setNotice('Enquiry status updated.');
  }
  async function saveItem(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const record = {
      item_type: form.get('item_type'), name: String(form.get('name')).trim(),
      description: String(form.get('description')).trim() || null,
      sort_order: Number(form.get('sort_order') || 0), is_active: form.get('is_active') === 'on',
    };
    try {
      const query = catalogueModal?.id
        ? client.from('catalogue_items').update(record).eq('id', catalogueModal.id)
        : client.from('catalogue_items').insert(record);
      const { error: saveError } = await query;
      if (saveError) throw saveError;
      setCatalogueModal(null); setNotice('Catalogue item saved.'); await load();
    } catch (err) { setError(`Could not save item: ${err.message}`); }
  }
  async function toggleItem(item) {
    const { error: toggleError } = await client.from('catalogue_items').update({ is_active: !item.is_active }).eq('id', item.id);
    if (toggleError) return setError(`Could not update item: ${toggleError.message}`);
    setCatalogue(current => current.map(entry => entry.id === item.id ? { ...entry, is_active: !entry.is_active } : entry));
    setNotice(item.is_active ? 'Item hidden from customers.' : 'Item is now visible to customers.');
  }

  const filtered = enquiries.filter(item => (statusFilter === 'all' || item.status === statusFilter) &&
    `${item.name} ${item.phone} ${item.email || ''} ${item.location} ${item.item_name}`.toLowerCase().includes(query.toLowerCase()));
  const customers = Number(summary?.total_customers ?? new Set(enquiries.map(item => item.phone)).size);
  const confirmed = Number(summary?.confirmed_work ?? enquiries.filter(item => item.status === 'confirmed').length);
  const newCount = Number(summary?.new_enquiries ?? enquiries.filter(item => item.status === 'new').length);
  const history = selectedEnquiry ? enquiries.filter(item => item.phone === selectedEnquiry.phone) : [];
  return <div className="admin-shell">
    <aside className="admin-sidebar"><Brand inverse /><div className="sidebar-label">WORKSPACE</div>
      <button className={section === 'enquiries' ? 'side-link active' : 'side-link'} onClick={() => setSection('enquiries')}><MessageCircle size={18} /> Enquiries <span>{newCount}</span></button>
      <button className={section === 'catalogue' ? 'side-link active' : 'side-link'} onClick={() => setSection('catalogue')}><Construction size={18} /> Catalogue</button>
      <div className="sidebar-foot"><span className="admin-status-dot" /> Secure admin session<button onClick={onSignOut}>Sign out</button></div>
    </aside>
    <main className="admin-main"><header className="admin-topbar"><div><span className="eyebrow">MARUTHI TRANSPORT · ADMIN</span><h1>{section === 'enquiries' ? 'Enquiries' : 'Catalogue'}</h1></div><div className="admin-actions"><a href="/" target="_blank" rel="noreferrer" className="admin-view-site">View website <ArrowRight size={15} /></a><button className="refresh-button" onClick={load} aria-label="Refresh dashboard"><Clock3 size={17} /></button></div></header>
      {error && <div className="admin-alert error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error"><X size={16} /></button></div>}
      {notice && <div className="admin-alert success" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={16} /></button></div>}
      {section === 'enquiries' ? <>
        <div className="stats-grid"><StatCard label="Total enquiries" number={Number(summary?.total_enquiries ?? enquiries.length)} icon={<MessageCircle />} /><StatCard label="New enquiries" number={newCount} icon={<Clock3 />} accent /><StatCard label="Confirmed work" number={confirmed} icon={<Check />} /><StatCard label="Customers" number={customers} icon={<Truck />} /></div>
        <section className="admin-panel"><div className="panel-heading"><div><h2>Customer enquiries</h2><p>Review requests and keep each customer updated.</p></div><span className="result-count">{filtered.length} records</span></div>
          <div className="table-controls"><input aria-label="Search enquiries" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, phone, item or area…" /><select aria-label="Filter by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">All statuses</option>{STATUSES.map(status => <option key={status} value={status}>{status}</option>)}</select></div>
          {loading ? <Loading /> : filtered.length ? <div className="table-scroll"><table><thead><tr><th>Customer</th><th>Request</th><th>Area</th><th>Received</th><th>Status</th><th></th></tr></thead><tbody>
            {filtered.map(item => <tr key={item.id}><td><button className="customer-cell" onClick={() => setSelectedEnquiry(item)}><strong>{item.name}</strong><span>{item.phone}</span></button></td><td><strong>{item.item_name}</strong><span className="table-sub">{item.quantity || 'Quantity not specified'}</span></td><td>{item.location}</td><td>{new Date(item.created_at).toLocaleDateString()}</td><td><select className={`status-select status-${item.status}`} aria-label={`Status for ${item.name}`} value={item.status} onChange={e => setStatus(item.id, e.target.value)}>{STATUSES.map(status => <option key={status} value={status}>{status}</option>)}</select></td><td><button className="icon-button" onClick={() => setSelectedEnquiry(item)} aria-label={`View ${item.name} enquiry`}><ArrowRight size={17} /></button></td></tr>)}
          </tbody></table></div> : <div className="empty-state"><MessageCircle size={27} /><h3>No enquiries found</h3><p>New website enquiries will appear here.</p></div>}
        </section>
      </> : <section className="admin-panel"><div className="panel-heading"><div><h2>Materials & services</h2><p>Manage what appears in the customer catalogue.</p></div><button className="button button-dark compact-button" onClick={() => setCatalogueModal({ item_type: 'material', is_active: true, sort_order: 0 })}><Plus size={17} /> Add item</button></div>
        {loading ? <Loading /> : <div className="catalog-admin-grid">{catalogue.map(item => <article className={`catalog-admin-card${item.is_active ? '' : ' hidden-item'}`} key={item.id}><div className="catalog-admin-top"><span className="admin-item-type">{item.item_type}</span><span className={item.is_active ? 'visibility visible' : 'visibility hidden'}>{item.is_active ? 'Visible' : 'Hidden'}</span></div><h3>{item.name}</h3><p>{item.description || 'No description added.'}</p><div className="catalog-admin-actions"><button onClick={() => setCatalogueModal(item)}>Edit</button><button onClick={() => toggleItem(item)}>{item.is_active ? 'Hide' : 'Show'}</button></div></article>)}</div>}
      </section>}
    </main>
    {selectedEnquiry && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedEnquiry(null); }}><section className="detail-drawer" role="dialog" aria-modal="true" aria-labelledby="detail-title"><button className="drawer-close" aria-label="Close enquiry details" onClick={() => setSelectedEnquiry(null)}><X /></button><span className="eyebrow">CUSTOMER ENQUIRY</span><h2 id="detail-title">{selectedEnquiry.name}</h2><p className="drawer-date">Received {new Date(selectedEnquiry.created_at).toLocaleString()}</p>
      <div className="detail-status"><label htmlFor="drawer-status">Status</label><select id="drawer-status" className={`status-select status-${selectedEnquiry.status}`} value={selectedEnquiry.status} onChange={e => setStatus(selectedEnquiry.id, e.target.value)}>{STATUSES.map(status => <option key={status} value={status}>{status}</option>)}</select></div>
      <Detail label="Phone" value={selectedEnquiry.phone} href={`tel:${selectedEnquiry.phone}`} /><Detail label="Email" value={selectedEnquiry.email || 'Not provided'} href={selectedEnquiry.email ? `mailto:${selectedEnquiry.email}` : undefined} /><Detail label="Delivery area" value={selectedEnquiry.location} /><Detail label="Request" value={`${selectedEnquiry.item_name} · ${selectedEnquiry.item_type}`} /><Detail label="Quantity / scale" value={selectedEnquiry.quantity || 'Not specified'} /><Detail label="Additional details" value={selectedEnquiry.details || 'No extra details'} /><Detail label="Privacy consent" value={selectedEnquiry.privacy_consent_at ? `Recorded ${new Date(selectedEnquiry.privacy_consent_at).toLocaleString()} · notice ${selectedEnquiry.privacy_notice_version}` : 'No consent record for this enquiry'} />
      <h3 className="history-title">Enquiry history · {history.length}</h3>{history.map(entry => <div className="history-entry" key={entry.id}><span>{new Date(entry.created_at).toLocaleDateString()}</span><strong>{entry.item_name}</strong><span className={`status-pill status-${entry.status}`}>{entry.status}</span></div>)}
      <a className="button button-dark drawer-contact" href={whatsappUrl(`Hello ${selectedEnquiry.name}, following up on your ${selectedEnquiry.item_name} enquiry.`)} target={whatsappNumber ? '_blank' : undefined} rel="noreferrer"><MessageCircle size={17} /> Follow up on WhatsApp</a></section></div>}
    {catalogueModal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setCatalogueModal(null); }}><section className="catalog-modal" role="dialog" aria-modal="true" aria-labelledby="catalog-modal-title"><button className="drawer-close" aria-label="Close" onClick={() => setCatalogueModal(null)}><X /></button><span className="eyebrow">CUSTOMER CATALOGUE</span><h2 id="catalog-modal-title">{catalogueModal.id ? 'Edit item' : 'Add an item'}</h2>
      <form className="enquiry-form" onSubmit={saveItem}><label>Category<select name="item_type" defaultValue={catalogueModal.item_type}><option value="material">Material</option><option value="service">Service</option></select></label><label>Name<input name="name" maxLength="100" required defaultValue={catalogueModal.name || ''} /></label><label>Description <span className="optional">Optional</span><textarea name="description" rows="3" maxLength="500" defaultValue={catalogueModal.description || ''} /></label><label>Display order<input name="sort_order" type="number" min="0" max="10000" defaultValue={catalogueModal.sort_order || 0} /></label><label className="checkbox-label"><input name="is_active" type="checkbox" defaultChecked={catalogueModal.is_active} /> Visible on customer website</label><div className="modal-actions"><button className="button button-outline" type="button" onClick={() => setCatalogueModal(null)}>Cancel</button><button className="button button-dark" type="submit">Save item <Check size={16} /></button></div></form></section></div>}
  </div>;
}

function StatCard({ label, number, icon, accent }) { return <article className={`stat-card${accent ? ' stat-accent' : ''}`}><span>{label}</span><strong>{number}</strong><i>{icon}</i></article>; }
function Detail({ label, value, href }) { return <div className="detail-row"><span>{label}</span>{href ? <a href={href}>{value}</a> : <strong>{value}</strong>}</div>; }
function Loading() { return <div className="loading-state"><LoaderCircle className="spin" size={24} /> Loading dashboard…</div>; }

function AdminGate() {
  const [state, setState] = useState({ loading: true, user: null, authorized: false, error: '' });
  const navigate = useNavigate();
  useEffect(() => {
    let alive = true;
    async function verify(session) {
      if (!alive) return;
      if (!session?.user) { setState({ loading: false, user: null, authorized: false, error: '' }); return; }
      try {
        const client = requireSupabase();
        const { data, error } = await client.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle();
        if (error) throw error;
        if (alive) setState({ loading: false, user: session.user, authorized: Boolean(data), error: '' });
      } catch (err) { if (alive) setState({ loading: false, user: session.user, authorized: false, error: err.message }); }
    }
    if (!supabase) { setState({ loading: false, user: null, authorized: false, error: 'Supabase is not configured.' }); return undefined; }
    supabase.auth.getSession().then(({ data }) => verify(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { void verify(session); });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);
  async function signOut() { if (supabase) await supabase.auth.signOut(); navigate('/admin/login'); }
  if (state.loading) return <div className="loading-state full-loading"><LoaderCircle className="spin" /> Checking access…</div>;
  if (state.error && !state.user) return <div className="auth-page"><div className="auth-card"><Brand /><div className="form-message error">{state.error}</div><Link to="/" className="back-link">← Return to website</Link></div></div>;
  if (!state.user) return <AuthPage />;
  if (!state.authorized) return <div className="auth-page"><div className="auth-card"><Brand /><span className="eyebrow">ACCESS RESTRICTED</span><h1>Not approved.</h1><p>This account is not on the approved Maruthi Transport admin list. Contact the project administrator if you believe this is an error.</p>{state.error && <div className="form-message error">{state.error}</div>}<button className="button button-dark" onClick={signOut}>Sign out</button></div></div>;
  return <Admin onSignOut={signOut} />;
}

function usePageMeta(title, description) {
  useEffect(() => {
    document.title = title;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', description);
  }, [title, description]);
}

function LegalPage({ title, description, lastUpdated, children }) {
  usePageMeta(title, description);
  return <>
    <Header />
    <main className="legal-page-main">
      <div className="container legal-page-shell">
        <article className="legal-card">
          <header className="legal-header">
            <span className="eyebrow">MARUTHI TRANSPORT</span>
            <h1>{title}</h1>
            <p>{description}</p>
          </header>
          <div className="legal-body">{children}</div>
          <footer className="legal-footer"><span>Last updated: {lastUpdated}</span><Link to="/contact-privacy">Contact privacy team</Link></footer>
        </article>
      </div>
    </main>
    <Footer />
  </>;
}

function PrivacyPolicyPage() {
  return <LegalPage title="Privacy Policy" description="How MARUTHI TRANSPORT handles enquiry and privacy-request information under India's Digital Personal Data Protection Act, 2023." lastUpdated="23 October 2026">
    <section><h2>1. Personal data we collect</h2><p>When you submit an enquiry, we collect the details you provide: name, phone number, optional email address, delivery area, selected material or service, and optional quantity and notes. Privacy requests may include your contact details and the information needed to identify and respond to the request. The enquiry service also temporarily processes the connecting IP address to enforce an in-memory rate limit and prevent abuse.</p></section>
    <section><h2>2. Purposes and processing</h2><p>We use enquiry details to respond to you, prepare quotations, coordinate requested materials or services, arrange delivery, and maintain records needed to manage the customer relationship and resolve disputes. We record the enquiry consent time and the version of this notice presented when the enquiry is submitted.</p><p>Enquiry records are stored in the configured Supabase database and a notification may be sent through the configured email provider. Those providers process information to operate the service. We do not sell enquiry data or use it for unrelated marketing.</p></section>
    <section><h2>3. Consent and withdrawal</h2><p>Before submitting an enquiry, you can review this notice and choose whether to consent to the stated use of your details. You may withdraw consent by contacting us; withdrawal does not affect processing already carried out, and we may retain information where required to complete a request, resolve a dispute, or meet a legal obligation.</p><p>Cookie preferences are separate from enquiry consent. Choosing a cookie option does not constitute acceptance of these Terms &amp; Conditions or consent to submit an enquiry.</p></section>
    <section><h2>4. Retention and security</h2><p>We retain personal data only for as long as reasonably needed for the purposes above, to maintain relevant business records, resolve disputes, or comply with applicable law. Retention periods depend on the enquiry and applicable requirements. We use access controls and server-side validation to protect enquiry records; no online service can guarantee absolute security.</p></section>
    <section><h2>5. Your rights and complaints</h2><p>Subject to applicable law, you may request access to information about your personal data, correction or completion of inaccurate details, erasure where retention is no longer necessary, withdrawal of consent, and a response to a privacy grievance. You may also nominate another individual where the law provides for it. We may need to verify your identity before acting on a request.</p><p>To make a request or raise a grievance, contact us using the details below. If you are not satisfied with our response, you may approach the Data Protection Board of India as permitted by applicable law.</p></section>
    <section><h2>6. Contact the business</h2><p>MARUTHI TRANSPORT is the business responsible for the personal data described in this notice. For privacy requests and grievances, contact:</p><ul className="legal-list"><li>Email: <a href="mailto:thebillionaireprashanth2007@gmail.com">thebillionaireprashanth2007@gmail.com</a></li><li>Phone: <a href="tel:+919884215991">9884215991</a></li><li>WhatsApp: <a href="https://wa.me/919962780991" target="_blank" rel="noreferrer">9962780991</a></li><li>Address: Near SKLS Godown, Red Hills, Chennai - 600052, Tamil Nadu, India.</li></ul></section>
  </LegalPage>;
}

function CookiePolicyPage() {
  return <LegalPage title="Cookie Policy" description="What browser storage this website uses and how to manage your optional cookie preferences." lastUpdated="23 October 2026">
    <section><h2>1. Browser storage</h2><p>This website saves your cookie-preference choice in your browser's local storage so it can remember your selection. This is browser storage, not a cookie. The admin sign-in flow may also use browser storage required to maintain an authenticated session.</p></section>
    <section><h2>2. Optional tracking</h2><p>Analytics and advertising tools are not currently connected to this website. The preference controls let you record your choice; they do not load tracking tools. If optional tracking is introduced, this policy will be updated and those tools will remain off until you consent.</p></section>
    <section><h2>3. Your choices</h2><p>You can accept or reject optional categories, or choose them individually in Cookie Preferences. Required browser storage cannot be disabled through this control because it remembers your choice and supports essential functions. Cookie preferences are not acceptance of the Terms &amp; Conditions.</p></section>
    <section><h2>4. Change or clear your choice</h2><p>Use Cookie Preferences in the website footer to update your selection. You can also clear this website's local storage in your browser settings; if you do, the preference dialog will appear again.</p></section>
  </LegalPage>;
}

function TermsAndConditionsPage() {
  return <LegalPage title="Terms & Conditions" description="Website use terms, enquiry handling, delivery expectations, and customer responsibilities for MARUTHI TRANSPORT services." lastUpdated="21 October 2026">
    <section><h2>1. Website use</h2><p>This website is provided for general information and enquiry purposes. Customers are responsible for providing accurate information, checking the details of their request, and ensuring that the material or service requested is suitable for their intended use and site conditions.</p><p>We may update information, adjust catalogue content, and revise site details from time to time. We reserve the right to reject or pause enquiries or orders if the information provided is inaccurate, incomplete, or not suitable for the intended work.</p></section>
    <section><h2>2. Enquiries, quotations, and orders</h2><p>Enquiries submitted through this website are requests for information or quotation. They do not automatically create a confirmed order. Quotation acceptance and final confirmation remain subject to material availability, site conditions, scheduling, and business-owner approval.</p><p>Any payment arrangements, if applicable, must be confirmed in writing by the business before work proceeds. Prices, scheduling, and availability are subject to confirmation and may change without notice.</p></section>
    <section><h2>3. Delivery scheduling</h2><p>Material availability and delivery timing depend on stock levels, site access, weather conditions, and operational constraints. We will do our best to confirm reasonable delivery dates but cannot guarantee a fixed delivery window unless the schedule is confirmed in writing.</p><p>Customers are responsible for providing accurate delivery addresses, access instructions, and any site information that affects loading, unloading, or site entry.</p></section>
    <section><h2>4. Site access and delays</h2><p>Delivery delays may occur due to traffic, weather, project conditions, access restrictions, or operational constraints. We will inform the customer as soon as practical if a delay arises.</p><p>Customers must ensure safe and lawful access to the site, including driveway access, loading space, and site conditions suitable for vehicles and staff. Where access is delayed or unsafe, delivery may be rescheduled or refused.</p></section>
    <section><h2>5. Cancellation and disputes</h2><p>Cancellation, refund, and complaint terms are described in the separate Cancellation & Refund Policy. Where a dispute arises, both parties should attempt to resolve the matter fairly and promptly.</p><p>All business operations, proposals, and disputes are subject to applicable law and the terms and conditions approved by the business owner.</p></section>
  </LegalPage>;
}

function DeliveryPolicyPage() {
  return <LegalPage title="Shipping & Delivery Policy" description="How material supply and transport services are scheduled, confirmed, and carried out by MARUTHI TRANSPORT." lastUpdated="21 October 2026">
    <section><h2>1. Service scope</h2><p>This policy applies to materials supply and transport or site-related services within Red Hills, Chennai, and nearby areas, subject to availability and operational feasibility.</p></section>
    <section><h2>2. Delivery confirmation</h2><p>Delivery dates and time windows must be confirmed after the enquiry is reviewed and accepted. Availability may vary depending on stock levels, route conditions, and site access.</p></section>
    <section><h2>3. Site access and customer responsibility</h2><p>Customers must provide clear access instructions and ensure the site can safely receive material deliveries or service vehicles. Road conditions, barriers, cranes, worksite restrictions, and vehicle restrictions may affect delivery scheduling.</p></section>
    <section><h2>4. Delays</h2><p>We will notify the customer as soon as a material delay or service reschedule is identified. Delivery delays are not always predictable, and all dates remain subject to confirmation.</p></section>
    <section><h2>5. Final confirmation</h2><p>Final delivery or service dates depend on confirmed quotations, stock availability, and site readiness. Any delivery or timing statement before confirmation is an estimate only.</p></section>
  </LegalPage>;
}

function CancellationRefundPolicyPage() {
  return <LegalPage title="Cancellation & Refund Policy" description="Customer rights and procedures for cancellation, rescheduling, and refund-related requests for MARUTHI TRANSPORT services." lastUpdated="21 October 2026">
    <section><h2>1. Enquiry requests</h2><p>Website enquiries are not confirmed orders and may be cancelled at any time before acceptance by the business. Once a quotation is accepted and a work order or dispatch is confirmed, cancellation terms may depend on the agreed arrangement.</p></section>
    <section><h2>2. Rescheduling or cancellation</h2><p>Customers may request cancellation or rescheduling before confirmation of service execution. Any fees, deposits, or conditions related to cancellation are subject to business-owner approval and the specific agreement reached for the work.</p></section>
    <section><h2>3. Refunds</h2><p>Refunds are not automatically available for construction materials, transport, or site services unless a specific business arrangement or legal requirement applies. Where a refund is due, the amount and process will be communicated in writing by the business.</p></section>
    <section><h2>4. Complaints</h2><p>If a customer has a complaint about service quality, delivery, material issues, or quotation outcome, the matter should be raised promptly with MARUTHI TRANSPORT for review and resolution.</p></section>
  </LegalPage>;
}

function DisclaimerPage() {
  return <LegalPage title="Disclaimer" description="General website disclaimer relating to pricing, availability, delivery dates, and material suitability." lastUpdated="21 October 2026">
    <section><h2>1. Prices and availability</h2><p>All material prices, availability, and service schedules shown on the website are for information and quotation purposes only. A final price or confirmed availability must be confirmed by MARUTHI TRANSPORT before the customer relies on it for purchase or scheduling.</p></section>
    <section><h2>2. Delivery and project conditions</h2><p>Delivery dates and material suitability are subject to stock availability, route conditions, site access, weather, and project requirements. We are not responsible for delays caused by circumstances outside our reasonable control.</p></section>
    <section><h2>3. Customer responsibility</h2><p>Customers are responsible for verifying site conditions, site access, quantity requirements, and project-specific requirements before placing an order.</p></section>
  </LegalPage>;
}

function FaqPage() {
  return <LegalPage title="FAQ" description="Common questions about materials, quotations, delivery, and enquiries for MARUTHI TRANSPORT services." lastUpdated="21 October 2026">
    <section><h2>What materials do you supply?</h2><p>MARUTHI TRANSPORT supplies sand, M-sand, P-sand, jelly or blue metal, savudu, and rubble for construction and site-use requirements.</p></section>
    <section><h2>How do I request a quotation?</h2><p>Use the enquiry form on the website or contact the business by phone or WhatsApp with your required material or service, quantity, and delivery area. We will respond with the best available information and confirm availability.</p></section>
    <section><h2>Do you provide delivery services?</h2><p>Yes, transport and material delivery are provided subject to confirmed availability, route feasibility, and site access. Final delivery dates are confirmed after initial review.</p></section>
    <section><h2>Can I ask about a specific material or service?</h2><p>Yes. The enquiry form allows you to choose the material or service and describe your quantity and delivery requirements. You may also contact us directly to discuss your project.</p></section>
    <section><h2>Are prices listed online?</h2><p>Prices are quote-based and are not displayed as fixed published rates. Contact the business for current pricing and availability.</p></section>
  </LegalPage>;
}

function ContactPrivacyPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', requestType: 'general', message: '', privacyConsent: false });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!form.name.trim()) return setError('Please enter your name.');
    if (!form.email.trim() && !form.phone.trim()) return setError('Please provide either an email address or phone number.');
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Please enter a valid email address or remove it.');
    if (form.phone.trim() && !/^\+?[0-9\s()-]{7,20}$/.test(form.phone.trim())) return setError('Please enter a valid phone number or leave it blank.');
    if (!form.message.trim()) return setError('Please describe your request or concern.');
    if (!form.privacyConsent) return setError('Please confirm that we may use your contact details to respond to your request.');

    const subject = encodeURIComponent(`MARUTHI TRANSPORT | ${form.requestType}`);
    const body = encodeURIComponent(`Name: ${form.name}\nEmail: ${form.email || 'Not provided'}\nPhone: ${form.phone || 'Not provided'}\nRequest type: ${form.requestType}\n\nMessage:\n${form.message}`);
    window.location.href = `mailto:thebillionaireprashanth2007@gmail.com?subject=${subject}&body=${body}`;
    setSuccess('Your request has been prepared in your email app. Please send it to complete the request.');
    setForm({ name: '', email: '', phone: '', requestType: 'general', message: '', privacyConsent: false });
  };

  return <LegalPage title="Contact & Privacy Requests" description="Contact MARUTHI TRANSPORT or submit a privacy request, correction, deletion, or complaint." lastUpdated="21 October 2026">
    <div className="contact-privacy-layout">
      <section className="contact-details-panel"><h2>Contact details</h2><ul className="legal-list compact-list"><li><strong>Business:</strong> MARUTHI TRANSPORT</li><li><strong>Phone:</strong> <a href="tel:+919884215991">9884215991</a></li><li><strong>WhatsApp:</strong> <a href="https://wa.me/919962780991" target="_blank" rel="noreferrer">9962780991</a></li><li><strong>Email:</strong> <a href="mailto:thebillionaireprashanth2007@gmail.com">thebillionaireprashanth2007@gmail.com</a></li><li><strong>Address:</strong> Near SKLS Godown, Red Hills, Chennai - 600052, Tamil Nadu, India.</li><li><strong>Service area:</strong> Red Hills, Chennai, and surrounding areas, subject to availability.</li></ul></section>
      <section className="privacy-form-panel"><h2>Privacy request or support form</h2><form className="privacy-request-form" onSubmit={handleSubmit} noValidate><label>Full name<input type="text" name="name" value={form.name} onChange={handleChange} placeholder="Your full name" /></label><div className="form-row split-two"><label>Email address<input type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" /></label><label>Phone number<input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+91 98765 43210" /></label></div><label>Request type<select name="requestType" value={form.requestType} onChange={handleChange}><option value="general">General enquiry</option><option value="privacy">Privacy question</option><option value="access">Data access request</option><option value="correction">Correction request</option><option value="deletion">Deletion request</option><option value="complaint">Complaint</option></select></label><label>Details<textarea name="message" rows="6" value={form.message} onChange={handleChange} placeholder="Please explain your request, the data involved, or the issue you need help with." /></label><label className="privacy-consent"><input type="checkbox" checked={form.privacyConsent} onChange={event => setForm(current => ({ ...current, privacyConsent: event.target.checked }))} /><span>I consent to MARUTHI TRANSPORT using my contact details to respond to this request, as explained in the <Link to="/privacy-policy">Privacy Policy</Link>.</span></label>{error && <div className="form-message error" role="alert">{error}</div>}{success && <div className="form-message success" role="status">{success}</div>}<button className="button button-dark" type="submit">Prepare email request</button><p className="form-privacy">Your email app will open so you can send this request. The website does not store this form.</p></form></section>
    </div>
  </LegalPage>;
}

function AccessibilityPage() {
  return <LegalPage title="Accessibility Statement" description="How MARUTHI TRANSPORT works to make the website usable for a wide range of visitors and how to report issues." lastUpdated="21 October 2026">
    <section><h2>1. Our aim</h2><p>MARUTHI TRANSPORT is committed to making this website accessible and usable for as many people as possible. We aim to support keyboard access, readable text, clear navigation, labelled forms, and responsive layouts across common devices and screen sizes.</p></section>
    <section><h2>2. Accessibility features</h2><p>We implement semantic headings, descriptive link text, consistent navigation, readable form labels, and responsive pages that work on mobile and desktop. We also keep the site structure straightforward so users can move through the website with keyboard navigation and assistive technologies.</p></section>
    <section><h2>3. Reporting issues</h2><p>If you experience an accessibility problem or need assistance using this website, please contact us with details of the issue. We will review the report and do our best to remedy it promptly.</p><ul className="legal-list"><li>Phone: <a href="tel:+919884215991">9884215991</a></li><li>Email: <a href="mailto:thebillionaireprashanth2007@gmail.com">thebillionaireprashanth2007@gmail.com</a></li><li>WhatsApp: <a href="https://wa.me/919962780991" target="_blank" rel="noreferrer">9962780991</a></li></ul></section>
  </LegalPage>;
}

function CookieConsentDialog({ onAcceptAll, onRejectOptional, onCustomize }) {
  return <div className="modal-backdrop cookie-modal-backdrop">
    <section className="cookie-modal consent-modal" role="dialog" aria-modal="true" aria-labelledby="consent-title" aria-describedby="consent-description">
      <div className="consent-brand"><img src="/images/maruthi-transport-logo-circle.png" alt="" /><span>MARUTHI TRANSPORT</span></div>
      <h2 id="consent-title">Your privacy matters</h2>
      <p id="consent-description">Choose whether to allow optional analytics and advertising technologies. These tools are not currently connected to this website; your choice will be saved and respected if they are added later.</p>
      <p>Submitting an enquiry requires a separate, unchecked consent to use your details to respond. Choosing cookies does not accept our terms.</p>
      <nav className="consent-policy-links" aria-label="Website policies">
        <Link to="/privacy-policy">Privacy Policy</Link>
        <Link to="/cookie-policy">Cookie Policy</Link>
        <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>
      </nav>
      <div className="consent-actions">
        <button type="button" className="button button-outline" onClick={onRejectOptional}>Reject optional</button>
        <button type="button" className="button button-light" onClick={onCustomize}>Customize</button>
        <button type="button" className="button button-dark" onClick={onAcceptAll}>Accept all</button>
      </div>
      <p className="consent-storage-note">Your choice is stored in this browser. You can change it later using Cookie Preferences in the footer.</p>
    </section>
  </div>;
}

function CookiePreferencesModal({ open, onClose, preferences, setPreferences, onSave }) {
  if (!open) return null;
  const togglePreference = (key) => setPreferences((current) => ({ ...current, [key]: !current[key] }));
  return <div className="modal-backdrop cookie-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="cookie-modal" role="dialog" aria-modal="true" aria-labelledby="cookie-preferences-title"><button className="drawer-close" type="button" aria-label="Close cookie preferences" onClick={onClose}><X size={18} /></button><span className="eyebrow">COOKIES</span><h2 id="cookie-preferences-title">Cookie preferences</h2><p>Required browser storage remembers your choice and supports essential functions. Optional tracking tools are not currently connected to this website.</p><div className="cookie-option-row"><div><strong>Essential browser storage</strong><small>Used to remember your selection and maintain essential functions.</small></div><span className="cookie-enabled-pill">Always on</span></div><div className="cookie-option-row"><div><strong>Analytics</strong><small>Optional measurement of website usage. No analytics tool is currently connected.</small></div><label className="switch"><input type="checkbox" checked={preferences.analytics} onChange={() => togglePreference('analytics')} /><span className="slider" /></label></div><div className="cookie-option-row"><div><strong>Advertising</strong><small>Optional advertising personalisation. No advertising tool is currently connected.</small></div><label className="switch"><input type="checkbox" checked={preferences.advertising} onChange={() => togglePreference('advertising')} /><span className="slider" /></label></div><div className="cookie-modal-actions"><button type="button" className="button button-outline" onClick={() => { onSave({ necessary: true, analytics: false, advertising: false, isSet: true }); onClose(); }}>Reject optional</button><button type="button" className="button button-dark" onClick={() => { onSave({ necessary: true, analytics: true, advertising: true, isSet: true }); onClose(); }}>Accept all</button></div><button type="button" className="button button-dark submit-button" onClick={() => { onSave({ ...preferences, necessary: true, isSet: true }); onClose(); }}>Save preferences</button></section></div>;
}

function CookieConsentBanner() {
  const defaultPreferences = { necessary: true, analytics: false, advertising: false, isSet: false };
  const [preferences, setPreferences] = useState(() => {
    if (typeof window === 'undefined') return defaultPreferences;
    try {
      const stored = JSON.parse(window.localStorage.getItem('maruthi-cookie-preferences') || 'null');
      return stored && typeof stored === 'object' ? { ...defaultPreferences, ...stored } : defaultPreferences;
    } catch { return defaultPreferences; }
  });
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const stored = JSON.parse(window.localStorage.getItem('maruthi-cookie-preferences') || 'null');
      return !(stored && typeof stored === 'object' && stored.isSet === true);
    } catch { return true; }
  });

  useEffect(() => {
    const openHandler = () => setCustomizeOpen(true);
    window.addEventListener('maruthi:open-cookie-modal', openHandler);
    return () => window.removeEventListener('maruthi:open-cookie-modal', openHandler);
  }, []);

  const savePreferences = (nextPreferences) => {
    const normalized = { necessary: true, analytics: Boolean(nextPreferences.analytics), advertising: Boolean(nextPreferences.advertising), isSet: true };
    setPreferences(normalized);
    setVisible(false);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('maruthi-cookie-preferences', JSON.stringify(normalized));
    }
  };

  return <>
    <CookiePreferencesModal open={customizeOpen} onClose={() => setCustomizeOpen(false)} preferences={preferences} setPreferences={setPreferences} onSave={savePreferences} />
    {visible && !customizeOpen && <CookieConsentDialog
      onAcceptAll={() => savePreferences({ analytics: true, advertising: true })}
      onRejectOptional={() => savePreferences({ analytics: false, advertising: false })}
      onCustomize={() => setCustomizeOpen(true)}
    />}
  </>;
}

export default function App() {
  const [catalogue, setCatalogue] = useState(SAMPLE_CATALOGUE);
  const [catalogueError, setCatalogueError] = useState('');
  useEffect(() => {
    let alive = true;
    async function fetchCatalogue() {
      if (!supabase) { setCatalogue([]); setCatalogueError('Online catalogue and enquiries are not configured yet.'); return; }
      const { data, error } = await supabase.from('catalogue_items').select('id,item_type,name,description,sort_order').eq('is_active', true).order('item_type').order('sort_order').order('name');
      if (!alive) return;
      if (error) {
        setCatalogue([]);
        setCatalogueError('We could not load the catalogue. Please contact us directly while we resolve this.');
      } else {
        setCatalogue(data || []);
        setCatalogueError('');
      }
    }
    fetchCatalogue();
    return () => { alive = false; };
  }, []);
  return <><Routes><Route path="/" element={<Home catalogue={catalogue} catalogueError={catalogueError} catalogueConfigured={Boolean(supabase)} />} /><Route path="/privacy-policy" element={<PrivacyPolicyPage />} /><Route path="/cookie-policy" element={<CookiePolicyPage />} /><Route path="/terms-and-conditions" element={<TermsAndConditionsPage />} /><Route path="/delivery-policy" element={<DeliveryPolicyPage />} /><Route path="/cancellation-refund-policy" element={<CancellationRefundPolicyPage />} /><Route path="/disclaimer" element={<DisclaimerPage />} /><Route path="/faq" element={<FaqPage />} /><Route path="/contact-privacy" element={<ContactPrivacyPage />} /><Route path="/accessibility" element={<AccessibilityPage />} /><Route path="/about-us" element={<div><Header /><main className="plain-page"><div className="container"><div className="legal-card about-card"><span className="eyebrow">ABOUT MARUTHI TRANSPORT</span><h1>Reliable support for construction materials and transport.</h1><p>MARUTHI TRANSPORT helps contractors, builders, and property owners with dependable construction materials, transport, and site services across Red Hills, Chennai, and surrounding areas. We focus on practical service, clear communication, and reliable completion.</p><p>Our work is based on project needs, timely coordination, and a straightforward approach to site support.</p><Link to="/" className="back-link">← Return home</Link></div></div></main><Footer /></div>} /><Route path="/admin" element={<AdminGate />} /><Route path="/admin/login" element={<AdminGate />} /><Route path="*" element={<Home catalogue={catalogue} catalogueError={catalogueError} catalogueConfigured={Boolean(supabase)} />} /></Routes><CookieConsentBanner /></>;
}
