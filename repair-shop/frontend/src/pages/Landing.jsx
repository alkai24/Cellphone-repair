import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icons';
import BrandLogo from '../components/BrandLogo';
import './Landing.css';

const PHONE_VARIANTS = [
  {
    id: 'sage',
    label: 'Alpine Sage',
    dotColor: '#3a543f',
    image: '/hero-phone-sage.jpg',
    alt: 'Alpine Sage smartphone with lifted precision OLED display and micro-screwdriver',
  },
  {
    id: 'black',
    label: 'Basalt Black',
    dotColor: '#191d1a',
    image: '/hero-phone-black.jpg',
    alt: 'Basalt Black smartphone with lifted precision OLED display and micro-screwdriver',
  },
  {
    id: 'silver',
    label: 'Glacier Silver',
    dotColor: '#bcc3be',
    image: '/hero-phone-silver.jpg',
    alt: 'Glacier Silver smartphone with lifted precision OLED display and micro-screwdriver',
  },
];

export default function Landing() {
  const [selectedId, setSelectedId] = useState('sage');
  const activeVariant = PHONE_VARIANTS.find((v) => v.id === selectedId) || PHONE_VARIANTS[0];

  return (
    <main className="landing-page">
      <header className="landing-header">
        <nav className="landing-nav">
          <Link to="/" className="landing-brand">
            <BrandLogo size="sm" />
          </Link>

          <div className="landing-nav-right">
            <div className="landing-links">
              <a href="#services">Services</a>
              <a href="#process">Process</a>
              <Link to="/status">Track</Link>
              <Link to="/login">Sign in</Link>
            </div>

            <div className="landing-icon-actions">
              <Link
                to="/status"
                className="landing-circle-btn"
                title="Track repair status"
                aria-label="Track repair status"
              >
                <Icon name="search" size={16} />
              </Link>
              <Link
                to="/register"
                className="landing-circle-btn landing-circle-badge"
                title="Create customer account"
                aria-label="Create customer account"
              >
                <Icon name="user" size={16} />
                <span className="circle-dot" aria-hidden="true">+</span>
              </Link>
            </div>
          </div>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="hero-topo" aria-hidden="true" />

        <div className="landing-hero-inner">
          <div className="landing-hero-copy">
            <h1>
              Built for
              <br />
              precision.
            </h1>
            <p className="landing-hero-lead">
              A dedicated smartphone repair service made for everyday drops and hardware wear,
              restoring screens, batteries, and boards with live tracking from drop-off to pickup.
            </p>

            <div className="landing-cta-group">
              <Link className="lp-btn lp-btn-solid" to="/register">
                Book Repair
              </Link>
              <Link className="lp-btn lp-btn-outline" to="/status">
                Track Status <span aria-hidden="true">↘</span>
              </Link>
            </div>
          </div>

          <div className="landing-hero-visual">
            <div className="hero-phone-stage">
              <img
                key={activeVariant.id}
                src={activeVariant.image}
                alt={activeVariant.alt}
                className="hero-phone-img"
              />
            </div>

            <div className="variant-switcher" role="tablist" aria-label="Device finish preview">
              {PHONE_VARIANTS.map((variant) => {
                const isSelected = variant.id === activeVariant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`variant-pill ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedId(variant.id)}
                  >
                    <span
                      className="variant-dot"
                      style={{ backgroundColor: variant.dotColor }}
                      aria-hidden="true"
                    />
                    {variant.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section" id="services">
        <div className="lp-container">
          <div className="lp-section-head">
            <p className="lp-eyebrow">WHAT WE REPAIR</p>
            <h2>Precision care for every component.</h2>
            <p>
              Every branch runs on Calibr so your diagnosis, genuine spare parts, and warranty
              stay connected.
            </p>
          </div>

          <div className="lp-cards-grid">
            <article className="lp-card">
              <span className="lp-card-icon"><Icon name="phone" size={20} /></span>
              <h3>Screen &amp; Display</h3>
              <p>Cracked glass, dead pixels, and touch issues restored with quality-tested OLED and LCD assemblies.</p>
            </article>
            <article className="lp-card">
              <span className="lp-card-icon"><Icon name="wrench" size={20} /></span>
              <h3>Battery &amp; Charging</h3>
              <p>Fast turnaround for degraded batteries, loose ports, and power-delivery diagnostics.</p>
            </article>
            <article className="lp-card">
              <span className="lp-card-icon"><Icon name="clipboard" size={20} /></span>
              <h3>Upfront Diagnostics</h3>
              <p>Complete hardware inspection with transparent quotation approval before repair begins.</p>
            </article>
            <article className="lp-card">
              <span className="lp-card-icon"><Icon name="shield" size={20} /></span>
              <h3>30-Day Warranty</h3>
              <p>Every released repair automatically tracks warranty coverage across all shop branches.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="lp-section lp-section-tinted" id="about">
        <div className="lp-container lp-about-grid">
          <div className="lp-about-copy">
            <p className="lp-eyebrow">TRANSPARENT OPERATIONS</p>
            <h2>Every stage logged from drop-off to release.</h2>
            <p>
              Walk-in customers receive an official claim stub at check-in and can track live status
              online without an account—or sign up to submit requests and manage all their devices.
            </p>
            <ul className="lp-checklist">
              <li><Icon name="check" size={17} /> Live status lookup with job number &amp; mobile number</li>
              <li><Icon name="check" size={17} /> Customer portal for online repair requests &amp; history</li>
              <li><Icon name="check" size={17} /> Multi-branch parts inventory &amp; technician assignment</li>
              <li><Icon name="check" size={17} /> Official printable claim stubs &amp; payment receipts</li>
            </ul>
            <div className="landing-cta-group">
              <Link className="lp-btn lp-btn-solid" to="/register">
                Create free account
              </Link>
              <Link className="lp-btn lp-btn-outline" to="/login">
                Staff sign in <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          <div className="lp-about-media">
            <img src="/apple-repair.jpg" alt="Precision smartphone components arranged for repair" />
          </div>
        </div>
      </section>

      <section className="lp-section" id="process">
        <div className="lp-container">
          <div className="lp-section-head">
            <p className="lp-eyebrow">HOW IT WORKS</p>
            <h2>Four clear steps to a working device.</h2>
          </div>

          <div className="lp-cards-grid">
            <div className="lp-card">
              <span className="lp-step-num">01</span>
              <h3>Check in or request online</h3>
              <p>Submit a repair request from your account or visit any branch counter for a claim stub.</p>
            </div>
            <div className="lp-card">
              <span className="lp-step-num">02</span>
              <h3>Diagnosis &amp; quote</h3>
              <p>Your assigned technician inspects the device and sends an upfront quotation for approval.</p>
            </div>
            <div className="lp-card">
              <span className="lp-step-num">03</span>
              <h3>Repair &amp; testing</h3>
              <p>Approved repairs reserve genuine branch parts, complete the fix, and pass quality checks.</p>
            </div>
            <div className="lp-card">
              <span className="lp-step-num">04</span>
              <h3>Receipt &amp; warranty</h3>
              <p>Settle your balance, receive an official receipt, and take your device home with warranty.</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <Link to="/" className="landing-brand">
            <BrandLogo size="sm" />
          </Link>
          <p className="lp-footer-note">Minimalist multi-branch smartphone repair management.</p>
          <div className="lp-footer-links">
            <Link to="/status">Track repair</Link>
            <Link to="/register">Create account</Link>
            <Link to="/login">Sign in</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
