import { Link } from 'react-router-dom';
import './Landing.css';

const Arrow = () => <span className="landing-arrow">↗</span>;

export default function Landing() {
  return <main className="landing-page">
    <section className="landing-hero">
      <nav className="landing-nav"><Link className="landing-logo" to="/"><span>R</span> RepairFlow</Link><div className="landing-links"><a href="#services">Services</a><a href="#process">How it works</a><Link to="/status">Check repair status</Link></div><Link className="plan-button" to="/login">Staff sign in <Arrow /></Link></nav>
      <div className="hero-landscape" aria-hidden="true"><div className="hero-sun" /><div className="hero-hill hero-hill-back" /><div className="hero-hill hero-hill-front" /><div className="hero-road" /><div className="hero-garage"><i /><b /><em /></div></div>
      <div className="landing-hero-copy"><p className="landing-kicker">REPAIR SHOP MANAGEMENT · BUILT FOR PEOPLE</p><h1>Keep your repairs<br /><em>moving forward.</em></h1><p>One calm place to manage every device, customer, and repair—from the first request to the final handoff.</p><Link className="landing-cta" to="/status">Check a repair status <Arrow /></Link></div>
      <div className="hero-note">Simple systems.<br />Better service.</div>
    </section>
    <section className="landing-section" id="services"><div className="section-intro"><h2>Everything your<br /><em>shop needs.</em></h2><p>Clear progress, connected teams, and a better experience for every customer who walks through your door.</p></div><div className="service-grid"><article className="service-card service-card-dark"><div className="service-art repair-art"><span>✦</span><i /></div><h3>Repair jobs</h3><p>From intake to release, see what needs attention next.</p><Link to="/login">Explore jobs <Arrow /></Link></article><article className="service-card"><div className="service-art team-art"><span>◌</span><i /><b /></div><h3>Team workspace</h3><p>Give owners, technicians, and cashiers the view they need.</p><Link to="/login">Meet the workflow <Arrow /></Link></article><article className="service-card"><div className="service-art customer-art"><span>⌁</span><i /><b /><em /></div><h3>Customer care</h3><p>Customers can check status without creating an account.</p><Link to="/status">Check a repair <Arrow /></Link></article></div></section>
    <section className="process-section" id="process"><p className="landing-kicker">A CLEARER WAY TO WORK</p><h2>How it works.</h2><div className="process-grid"><div><small>01</small><h3>Receive the request</h3><p>Customers describe their device and issue from their own portal.</p></div><div><small>02</small><h3>Assign the work</h3><p>Your team sees pending jobs and assigns the right technician.</p></div><div><small>03</small><h3>Keep everyone moving</h3><p>Progress, payments, and messages stay connected until pickup.</p></div></div><Link className="dark-cta" to="/login">Open your workspace <Arrow /></Link></section>
    <section className="landing-final" id="story"><div><p className="landing-kicker">READY WHEN YOU ARE</p><h2>Make room for<br /><em>better repairs.</em></h2><p>Set up your workspace and give every repair a clear next step.</p></div><Link className="landing-cta" to="/login">Open your workspace <Arrow /></Link></section>
    <footer className="landing-footer"><strong>RepairFlow</strong><span>Repair operations, made clear.</span><span>Staff sign in · Customer status</span></footer>
  </main>;
}
