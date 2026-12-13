import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import { Icon } from '../components/Icons';
import './Landing.css';

export default function Landing() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <nav className="landing-nav">
          <Link to="/" className="landing-brand">
            <BrandLogo size="md" />
          </Link>

          <div className="landing-links">
            <a href="#services">Services</a>
            <a href="#process">How it works</a>
            <a href="#about">About</a>
            <Link to="/status">Track repair</Link>
          </div>

          <div className="landing-nav-actions">
            <Link className="btn btn-secondary btn-sm" to="/register">
              Create account
            </Link>
            <Link className="btn btn-primary btn-sm" to="/login">
              Sign in <Icon name="arrow" size={16} />
            </Link>
          </div>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <p className="eyebrow">MULTI-BRANCH DEVICE REPAIR</p>
          <h1>
            Fast, transparent repairs.
            <br />
            <em>Tracked every step.</em>
          </h1>
          <p className="landing-hero-lead">
            From broken screens and battery replacements to diagnostics and warranty care—check
            your live repair status anytime or create a customer account to request service online.
          </p>

          <div className="landing-cta-group">
            <Link className="btn btn-primary" to="/register">
              Create customer account <Icon name="arrow" size={17} />
            </Link>
            <Link className="btn btn-secondary" to="/status">
              <Icon name="search" size={17} />
              Track repair status
            </Link>
          </div>

          <div className="landing-trust-row">
            <span><Icon name="check" size={16} /> Transparent quotes before repair</span>
            <span><Icon name="shield" size={16} /> 30-day warranty coverage</span>
            <span><Icon name="printer" size={16} /> Official claim stubs &amp; receipts</span>
          </div>
        </div>

        <div className="landing-hero-card">
          <div className="hero-preview">
            <div className="hero-preview-top">
              <div>
                <small>LIVE JOB ORDER</small>
                <strong>RJ-2026-0001</strong>
              </div>
              <span className="status-pill tone-blue">Repairing</span>
            </div>

            <div className="hero-preview-device">
              <div className="hero-device-icon">
                <Icon name="phone" size={22} />
              </div>
              <div>
                <strong>Apple iPhone 13</strong>
                <small>OLED Screen Replacement · Main Branch</small>
              </div>
            </div>

            <div className="hero-preview-steps">
              <div className="preview-step done">
                <span />
                <strong>Received &amp; Claim Stub Issued</strong>
              </div>
              <div className="preview-step done">
                <span />
                <strong>Technician Diagnosis &amp; Quote Approved</strong>
              </div>
              <div className="preview-step active">
                <span />
                <strong>Repair &amp; Quality Testing in Progress</strong>
              </div>
              <div className="preview-step">
                <span />
                <strong>Ready for Pickup &amp; Warranty Release</strong>
              </div>
            </div>

            <div className="hero-preview-footer">
              <div>
                <small>Quotation</small>
                <strong>₱3,000.00</strong>
              </div>
              <div>
                <small>Warranty</small>
                <strong>30 Days</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section" id="services">
        <div className="section-head">
          <p className="eyebrow">WHAT WE REPAIR</p>
          <h2>Precision service for phones &amp; devices</h2>
          <p>Every branch runs on RepairFlow so your parts, diagnosis, and warranty stay connected.</p>
        </div>

        <div className="services-grid">
          <article className="card service-card">
            <span className="service-icon"><Icon name="phone" size={22} /></span>
            <h3>Screen &amp; Display Repair</h3>
            <p>Cracked glass, dead pixels, and touch issues fixed with quality-tested replacement displays.</p>
          </article>
          <article className="card service-card">
            <span className="service-icon"><Icon name="wrench" size={22} /></span>
            <h3>Battery &amp; Charging Ports</h3>
            <p>Fast turnaround for swollen batteries, slow charging, and worn-out USB-C or Lightning ports.</p>
          </article>
          <article className="card service-card">
            <span className="service-icon"><Icon name="clipboard" size={22} /></span>
            <h3>Diagnostics &amp; Board Care</h3>
            <p>Full hardware inspection with upfront quotation approval—no surprise repair charges.</p>
          </article>
          <article className="card service-card">
            <span className="service-icon"><Icon name="shield" size={22} /></span>
            <h3>Verified Warranty Service</h3>
            <p>Every released repair automatically tracks its warranty expiration date across branches.</p>
          </article>
        </div>
      </section>

      <section className="landing-section" id="about">
        <div className="about-grid">
          <div className="about-copy">
            <p className="eyebrow">BUILT FOR CLARITY</p>
            <h2>Every stage logged from drop-off to release.</h2>
            <p>
              RepairFlow replaces paper notebooks and guesswork with a clear workflow: customers get
              claim stubs at check-in, approve quotations before technicians begin work, and receive
              official receipts upon pickup.
            </p>
            <ul className="about-checklist">
              <li><Icon name="check" size={17} /> Walk-in tracking with job number &amp; mobile number</li>
              <li><Icon name="check" size={17} /> Optional customer account for online repair requests</li>
              <li><Icon name="check" size={17} /> Multi-branch parts inventory and technician assignment</li>
              <li><Icon name="check" size={17} /> Complete audit history for every device repaired</li>
            </ul>
            <div className="landing-cta-group">
              <Link className="btn btn-primary" to="/register">
                Get started free <Icon name="arrow" size={17} />
              </Link>
              <Link className="btn btn-secondary" to="/login">
                Staff sign in
              </Link>
            </div>
          </div>

          <div className="about-media">
            <img src="/apple-repair.jpg" alt="Smartphone components laid out for precision repair" />
          </div>
        </div>
      </section>

      <section className="landing-section" id="process">
        <div className="section-head">
          <p className="eyebrow">HOW IT WORKS</p>
          <h2>Four clear steps to a working device</h2>
        </div>

        <div className="process-grid">
          <div className="card process-card">
            <span className="step-num">01</span>
            <h3>Check in or request online</h3>
            <p>Submit a repair request from your account or visit any branch counter to receive a claim stub.</p>
          </div>
          <div className="card process-card">
            <span className="step-num">02</span>
            <h3>Diagnosis &amp; quotation</h3>
            <p>An assigned technician inspects your device and sends a transparent cost breakdown for approval.</p>
          </div>
          <div className="card process-card">
            <span className="step-num">03</span>
            <h3>Repair &amp; testing</h3>
            <p>Approved jobs reserve the right spare parts, complete the fix, and pass quality testing.</p>
          </div>
          <div className="card process-card">
            <span className="step-num">04</span>
            <h3>Payment, receipt &amp; warranty</h3>
            <p>Settle your balance, receive an official receipt, and enjoy automatic warranty coverage.</p>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <BrandLogo size="sm" />
          <p className="footer-tagline">Transparent multi-branch device repair management.</p>
          <div className="footer-links">
            <Link to="/status">Track repair</Link>
            <Link to="/register">Create account</Link>
            <Link to="/login">Sign in</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
