
"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Menu,
  X,
  Mail,
  Sparkles,
  Users,
  BarChart3,
  Zap,
  ShieldCheck,
  Target,
  Send,
  MessageSquare,
  Play,
} from "lucide-react";
import { useState } from "react";

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  const features = [
    {
      icon: <Sparkles />,
      title: "AI-powered personalization",
      description:
        "Create personalized emails that sound natural and relevant to every prospect.",
    },
    {
      icon: <Target />,
      title: "Smarter lead management",
      description:
        "Organize your prospects and keep your outreach pipeline structured.",
    },
    {
      icon: <Zap />,
      title: "Automated follow-ups",
      description:
        "Plan consistent follow-ups without manually tracking every conversation.",
    },
    {
      icon: <BarChart3 />,
      title: "Campaign insights",
      description:
        "Understand campaign performance through clear, useful analytics.",
    },
    {
      icon: <ShieldCheck />,
      title: "Outreach control",
      description:
        "Manage sending preferences, contact exclusions and campaign settings.",
    },
    {
      icon: <MessageSquare />,
      title: "One organized workspace",
      description:
        "Keep your leads, drafts and campaign activity in one place.",
    },
  ];

  return (
    <main>
      <nav className="navbar">
        <a href="#" className="brand">
          <span className="brand-icon"><Mail size={21} /></span>
          <span>ColdMail<span className="brand-dot">.</span></span>
        </a>

        <div className={`nav-links ${menuOpen ? "open" : ""}`}>
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="#pricing" onClick={() => setMenuOpen(false)}>Pricing</a>
          <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
        </div>

        <div className="nav-actions">
          <a href="/login" className="login-link">Log in</a>
          <a href="/signup" className="nav-cta">
            Get started <ArrowUpRight size={16} />
          </a>
        </div>

        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </nav>

      <section className="hero">
        <div className="hero-glow" />

        <div className="hero-content">
          <div className="announcement">
            <span className="announcement-dot" />
            AI-powered email outreach
            <ArrowRight size={14} />
          </div>

          <h1>
            Cold emails.
            <br />
            <span>Warm conversations.</span>
          </h1>

          <p className="hero-description">
            Find the right people, write emails that feel personal,
            and manage your outreach from one simple workspace.
          </p>

          <div className="hero-actions">
            <a href="/dashboard" className="primary-btn">
              Start for free <ArrowRight size={18} />
            </a>
            <a href="#how-it-works" className="secondary-btn">
              <Play size={16} /> See how it works
            </a>
          </div>

          <div className="hero-note">
            <Check size={15} /> Free to get started
            <span>·</span>
            No credit card required
          </div>
        </div>

        <div className="dashboard-preview">
          <div className="preview-window">
            <div className="preview-topbar">
              <div className="window-dots"><i /><i /><i /></div>
              <span>app.coldmail.ai</span>
              <span className="preview-avatar">C</span>
            </div>

            <div className="preview-body">
              <aside className="preview-sidebar">
                <div className="preview-logo"><Mail size={17} /> ColdMail</div>
                <div className="side-item active"><BarChart3 size={15} /> Overview</div>
                <div className="side-item"><Users size={15} /> Leads</div>
                <div className="side-item"><Mail size={15} /> Campaigns</div>
                <div className="side-item"><MessageSquare size={15} /> Inbox</div>
              </aside>

              <div className="preview-main">
                <div className="preview-heading">
                  <div>
                    <span className="preview-muted">WORKSPACE / OVERVIEW</span>
                    <h3>Welcome back!</h3>
                    <p>Here&apos;s what&apos;s happening with your outreach.</p>
                  </div>
                  <span className="preview-date">Last 30 days⌄</span>
                </div>

                <div className="stat-grid">
                  <div className="stat-card">
                    <span>Total leads</span>
                    <strong>2,480</strong>
                    <small>Workspace preview</small>
                  </div>
                  <div className="stat-card">
                    <span>Campaigns</span>
                    <strong>12</strong>
                    <small>Workspace preview</small>
                  </div>
                  <div className="stat-card">
                    <span>Replies</span>
                    <strong>186</strong>
                    <small>Workspace preview</small>
                  </div>
                </div>

                <div className="activity-card">
                  <div className="activity-header">
                    <strong>Recent activity</strong>
                    <span>View all</span>
                  </div>
                  <div className="activity-row">
                    <span className="activity-icon"><Send size={15} /></span>
                    <div><strong>Product launch outreach</strong><small>Campaign workspace preview</small></div>
                    <span className="status-badge">Draft</span>
                  </div>
                  <div className="activity-row">
                    <span className="activity-icon"><Sparkles size={15} /></span>
                    <div><strong>AI email generation</strong><small>Personalized draft preview</small></div>
                    <span className="status-badge">Ready</span>
                  </div>
                  <div className="activity-row">
                    <span className="activity-icon"><Users size={15} /></span>
                    <div><strong>New lead list</strong><small>Contact organization preview</small></div>
                    <span className="status-badge">Saved</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <p>EVERYTHING YOU NEED FOR SMARTER OUTREACH</p>
        <div>
          <span><Sparkles size={17} /> AI writing</span>
          <span><Users size={17} /> Lead management</span>
          <span><Send size={17} /> Campaigns</span>
          <span><BarChart3 size={17} /> Analytics</span>
        </div>
      </section>

      <section className="section features-section" id="features">
        <div className="section-heading">
          <span className="eyebrow">THE COLDMAIL ADVANTAGE</span>
          <h2>Outreach, without the busywork.</h2>
          <p>Everything you need to organize your workflow and create better conversations.</p>
        </div>

        <div className="feature-grid">
          {features.map((feature, index) => (
            <div className="feature-card" key={index}>
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <ArrowUpRight className="feature-arrow" size={18} />
            </div>
          ))}
        </div>
      </section>

      <section className="workflow-section" id="how-it-works">
        <div className="section-heading">
          <span className="eyebrow">HOW IT WORKS</span>
          <h2>From prospect to conversation.</h2>
          <p>A simple workflow that keeps your outreach organized.</p>
        </div>

        <div className="steps-grid">
          <div className="step-card">
            <span>01</span>
            <Users size={25} />
            <h3>Organize leads</h3>
            <p>Bring your contacts into one organized workspace.</p>
          </div>
          <div className="step-card">
            <span>02</span>
            <Sparkles size={25} />
            <h3>Create with AI</h3>
            <p>Generate relevant email drafts based on prospect context.</p>
          </div>
          <div className="step-card">
            <span>03</span>
            <Send size={25} />
            <h3>Manage campaigns</h3>
            <p>Review, schedule and manage your outreach responsibly.</p>
          </div>
        </div>
      </section>

      <section className="pricing-section section" id="pricing">
        <div className="section-heading">
          <span className="eyebrow">SIMPLE PRICING</span>
          <h2>Start small. Grow smarter.</h2>
          <p>We&apos;ll start with a free development and testing experience.</p>
        </div>
        <div className="price-card">
          <span className="eyebrow">STARTER</span>
          <h3>Free</h3>
          <p>Explore the ColdMail workspace while we build the platform.</p>
          <ul>
            <li><Check size={16} /> Lead organization</li>
            <li><Check size={16} /> AI draft preview</li>
            <li><Check size={16} /> Campaign workspace</li>
            <li><Check size={16} /> Basic insights</li>
          </ul>
          <a href="/dashboard" className="primary-btn">Get started <ArrowRight size={17} /></a>
          <small>Features are subject to implementation and availability.</small>
        </div>
      </section>

      <section className="cta-section" id="get-started">
        <div>
          <span className="eyebrow">YOUR NEXT CONVERSATION STARTS HERE</span>
          <h2>Make every email count.</h2>
          <p>Build a more organized and thoughtful outreach workflow with ColdMail.</p>
          <a href="/dashboard" className="primary-btn">
            Explore ColdMail <ArrowRight size={18} />
          </a>
        </div>
      </section>

      <section className="faq-section section" id="faq">
        <div className="section-heading">
          <span className="eyebrow">FAQ</span>
          <h2>Frequently asked questions</h2>
        </div>
        <div className="faq-list">
          <details>
            <summary>What is ColdMail? <ChevronDown size={18} /></summary>
            <p>ColdMail is an AI-assisted email outreach workspace designed to help organize leads, create personalized drafts and manage campaigns.</p>
          </details>
          <details>
            <summary>Does ColdMail send emails automatically? <ChevronDown size={18} /></summary>
            <p>Email sending and provider integrations will be added in later development milestones.</p>
          </details>
          <details>
            <summary>Can I use ColdMail for free? <ChevronDown size={18} /></summary>
            <p>We&apos;ll begin with a free development experience. Any external provider may have separate usage limits or charges.</p>
          </details>
        </div>
      </section>

      <footer className="footer">
        <a href="#" className="brand">
          <span className="brand-icon"><Mail size={20} /></span>
          <span>ColdMail<span className="brand-dot">.</span></span>
        </a>
        <p>Thoughtful outreach starts here.</p>
        <span>© 2026 ColdMail. All rights reserved.</span>
      </footer>
    </main>
  );
}
