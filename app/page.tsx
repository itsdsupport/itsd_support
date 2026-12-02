"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Eye,
  EyeOff,
  GraduationCap,
  Headphones,
  LockKeyhole,
  LogOut,
  Mail,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Users,
  X
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { getSupabase, type Service, type Ticket as SupportTicket } from "@/lib/supabase";

type AdminPage = "dashboard" | "tickets" | "services" | "settings";
type Notice = { kind: "success" | "error"; message: string };

const FALLBACK_SERVICES: Service[] = [
  { id: "email-recovery", slug: "email-recovery", name: "Email Password Reset & Recovery", description: "Having trouble accessing your university email? Let's get you back in.", instructions: "Try these steps first. If you regain access, you can cancel without creating a ticket.", position: 1, is_active: true },
  { id: "email-activate", slug: "email-activate", name: "Email Activate", description: "Activate your official student email account.", instructions: "", position: 2, is_active: true },
  { id: "create-email", slug: "create-email", name: "Create New Email", description: "Request a new Southwestern University PHINMA email address.", instructions: "", position: 3, is_active: true },
  { id: "sis-reset", slug: "sis-reset", name: "SIS Password Reset", description: "Get back into your Student Information System account.", instructions: "Follow these steps before sending a request. SIS access requires current-semester enrollment.", position: 4, is_active: true },
  { id: "reid", slug: "reid", name: "ReID", description: "Get help with your ReID account or access.", instructions: "", position: 5, is_active: true },
  { id: "alumni-id", slug: "alumni-id", name: "Alumni ID", description: "Assistance with your alumni identification.", instructions: "", position: 6, is_active: true }
];

const SIS_STEPS = [
  <>Open the <a href="https://sis-swu.phinma.edu.ph/" target="_blank" rel="noreferrer">SIS portal <ArrowUpRight size={13} /></a>.</>,
  <>Make sure you are officially enrolled for the current semester.</>,
  <>Scroll down and choose <strong>Sign in with Google Account</strong>.</>,
  <>Sign in using your <strong>PHINMA Education account</strong>. Review the information carefully before agreeing.</>,
  <>If sign-in still doesn&apos;t work, choose <strong>Forgot password</strong> below the Google sign-in button.</>
];

const EMAIL_STEPS = [
  <>Open the <a href="https://outlook.office.com/" target="_blank" rel="noreferrer">Microsoft sign-in page <ArrowUpRight size={13} /></a> and try signing in with your full university email.</>,
  <>Choose <strong>Forgot my password</strong> and follow the verification steps. Use a recovery method already connected to your account.</>,
  <>If you can&apos;t verify your identity or the recovery option is unavailable, submit a ticket below.</>
];

function isConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
}

function dateLabel(date: Date) {
  return date.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" });
}

function timeLabel(value: string) {
  return new Date(value).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
}

function prettyDate(value: string) {
  return new Date(value).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

function NoticeBanner({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  return (
    <div className={`notice ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>
      {notice.kind === "success" ? <CheckCircle2 size={17} /> : <CircleHelp size={17} />}
      <span>{notice.message}</span>
      <button className="icon-button" aria-label="Dismiss message" onClick={onClose}><X size={15} /></button>
    </div>
  );
}

function SetupNotice() {
  return (
    <div className="setup-notice">
      <span className="setup-dot" />
      <span><strong>Connect your Supabase project</strong><small>Add the project URL and anon key to <code>.env.local</code> to enable tickets and admin access.</small></span>
    </div>
  );
}

function Logo({ small = false }: { small?: boolean }) {
  return (
    <div className={`brand-lockup${small ? " compact" : ""}`}>
      <Image src="/swu-logo.png" alt="Southwestern University PHINMA" width={48} height={48} priority />
      <span><strong>IT SERVICE DESK</strong><small>SOUTHWESTERN UNIVERSITY PHINMA</small></span>
    </div>
  );
}

export default function Home() {
  const supabase = useMemo(() => getSupabase(), []);
  const [services, setServices] = useState<Service[]>(FALLBACK_SERVICES);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [studentId, setStudentId] = useState("");
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [servicesReady, setServicesReady] = useState(!supabase);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAdminView, setIsAdminView] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [adminPage, setAdminPage] = useState<AdminPage>("dashboard");
  const [adminUser, setAdminUser] = useState<{ email: string; id: string } | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(Boolean(supabase));
  const studentIdInputRef = useRef<HTMLInputElement>(null);
  const studentServices = services.filter((service) => service.is_active && service.slug !== "admin-signin");

  useEffect(() => {
    if (!selectedService || !studentIdInputRef.current) return;
    const input = studentIdInputRef.current;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    input.focus({ preventScroll: true });
    input.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
  }, [selectedService]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.from("services").select("*").eq("is_active", true).order("position").then(({ data, error }) => {
      if (!active) return;
      if (error) setNotice({ kind: "error", message: `Could not load services: ${error.message}` });
      else {
        setServices((data ?? []) as Service[]);
        setServicesReady(true);
      }
    });
    return () => { active = false; };
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const verifySession = async () => {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (!active) return;
      if (sessionError) {
        setNotice({ kind: "error", message: `Could not verify your session: ${sessionError.message}` });
        setCheckingAuth(false);
        return;
      }
      if (!session) {
        setCheckingAuth(false);
        return;
      }
      const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", session.user.id).maybeSingle();
      if (!active) return;
      if (error || !data) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (!active) return;
        setAdminUser(null);
        setIsAdminView(false);
        setNotice({
          kind: "error",
          message: error
            ? `Could not verify administrator access: ${error.message}${signOutError ? ` Session cleanup failed: ${signOutError.message}` : ""}`
            : `This account is not authorized for the ITSD admin portal.${signOutError ? ` Session cleanup failed: ${signOutError.message}` : ""}`
        });
      } else {
        setAdminUser({ id: session.user.id, email: session.user.email ?? "" });
        setIsAdminView(true);
      }
      setCheckingAuth(false);
    };
    void verifySession();
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setAdminUser(null);
        setIsAdminView(false);
        setAdminPage("dashboard");
      }
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  const openService = (service: Service) => {
    setSelectedService(service);
    setStudentId("");
    setTicket(null);
  };

  const submitTicket = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedService || !supabase || !servicesReady) {
      setNotice({ kind: "error", message: "The ticket system is not connected yet. Please try again later." });
      return;
    }
    const normalizedId = studentId.trim();
    if (!normalizedId) {
      setNotice({ kind: "error", message: "Enter your Student ID number to continue." });
      return;
    }
    setIsSubmitting(true);
    const { data, error } = await supabase.rpc("create_itsd_ticket", {
      p_student_id: normalizedId,
      p_service_id: selectedService.id
    });
    setIsSubmitting(false);
    if (error) {
      setNotice({ kind: "error", message: `Ticket request failed: ${error.message}` });
      return;
    }
    const created = Array.isArray(data) ? data[0] : data;
    if (!created) {
      setNotice({ kind: "error", message: "The ticket was not returned by the database. Please try again." });
      return;
    }
    setTicket(created as SupportTicket);
    setNotice({ kind: "success", message: "Your priority ticket is ready." });
  };

  const showAdmin = () => {
    setIsAdminView(true);
    setIsMobileMenuOpen(false);
    setNotice(null);
  };

  const signOut = async (): Promise<boolean> => {
    if (!supabase) return false;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setNotice({ kind: "error", message: `Could not log out: ${error.message}` });
      return false;
    }
    setAdminUser(null);
    setAdminPage("dashboard");
    setIsAdminView(false);
    setNotice({ kind: "success", message: "You have been logged out." });
    return true;
  };

  return (
    <main>
      {!isConfigured() && <div className="setup-wrap"><SetupNotice /></div>}
      {checkingAuth ? (
        <div className="auth-restore-screen" role="status" aria-live="polite">Checking administrator session…</div>
      ) : isAdminView ? (
        adminUser ? (
          <AdminPortal
            supabase={supabase}
            page={adminPage}
            setPage={setAdminPage}
            user={adminUser}
            onLogout={signOut}
            notice={notice}
            clearNotice={() => setNotice(null)}
          />
        ) : (
          <AdminLogin
            supabase={supabase}
            checking={checkingAuth}
            onBack={() => { setIsAdminView(false); setNotice(null); }}
            onSuccess={(user) => { setAdminUser(user); setNotice({ kind: "success", message: "Welcome back to your admin workspace." }); }}
            onError={(message) => setNotice({ kind: "error", message })}
            notice={notice}
            clearNotice={() => setNotice(null)}
          />
        )
      ) : (
        <>
          <header className="topbar">
            <Logo />
            <nav className={`top-nav${isMobileMenuOpen ? " open" : ""}`}>
              <a href="#services" onClick={() => setIsMobileMenuOpen(false)}>Services</a>
              <a href="#how-it-works" onClick={() => setIsMobileMenuOpen(false)}>How it works</a>
              <Link href="/about" onClick={() => setIsMobileMenuOpen(false)}>About</Link>
              <button className="nav-admin" onClick={showAdmin}><LockKeyhole size={15} /> Admin sign in</button>
            </nav>
            <button className="mobile-menu icon-button" aria-label="Toggle menu" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>{isMobileMenuOpen ? <X /> : <Menu />}</button>
          </header>
          {notice && <div className="floating-notice"><NoticeBanner notice={notice} onClose={() => setNotice(null)} /></div>}
          <section className="hero">
            <div className="hero-photo" />
            <div className="hero-shade" />
            <div className="hero-content">
              <span className="eyebrow"><span className="eyebrow-line" /> YOUR CAMPUS, CONNECTED</span>
              <h1>We&apos;re here to<br />help you <em>get it done.</em></h1>
              <p>Quick, friendly tech support for your student accounts. Pick a service, share your Student ID, and we&apos;ll take it from here.</p>
              <a href="#services" className="button button-light">Explore services <ArrowDown size={16} /></a>
              <div className="hero-note"><span className="status-pulse" /> Student support, made simple</div>
            </div>
            <div className="hero-stamp"><Headphones size={17} /><span>IT SERVICE<br />DESK</span></div>
          </section>

          <section className="service-section page-width" id="services">
            <div className="section-heading">
              <div><span className="eyebrow eyebrow-dark">HOW CAN WE HELP?</span><h2>Choose what you<br className="desktop-break" /> need help with.</h2></div>
              <p>Most requests take less than a minute. We&apos;ll send your ticket straight to our support team.</p>
            </div>
            <div className="service-grid">
              {studentServices.map((service, index) => (
                <button className={`service-card${selectedService?.id === service.id ? " selected" : ""}`} key={service.id} onClick={() => openService(service)} aria-pressed={selectedService?.id === service.id}>
                  <span className="service-index">0{index + 1}</span>
                  <span className="service-icon">{iconForService(service.slug)}</span>
                  <span className="service-title">{service.name}</span>
                  <span className="service-description">{service.description}</span>
                  <span className="service-arrow"><ArrowUpRight size={18} /></span>
                </button>
              ))}
            </div>
            {servicesReady && studentServices.length === 0 && <div className="empty-support">There are no support services available right now. Please check back soon.</div>}
            {selectedService && (
              <section className="request-panel" aria-live="polite">
                <button className="panel-close icon-button" aria-label="Close request" onClick={() => { setSelectedService(null); setTicket(null); }}><X size={18} /></button>
                {ticket ? (
                  <div className="ticket-success">
                    <span className="success-icon"><Check size={25} /></span>
                    <span className="eyebrow eyebrow-dark">REQUEST RECEIVED</span>
                    <h3>You&apos;re all set.</h3>
                    <p>Your request is in the queue. Keep your ticket number handy.</p>
                    <div className="ticket-number"><small>YOUR PRIORITY TICKET</small><strong>{ticket.ticket_number}</strong><span>Requested {timeLabel(ticket.created_at)} · {selectedService.name}</span></div>
                    <button className="button button-outline" onClick={() => { setSelectedService(null); setTicket(null); }}>Done <ArrowRight size={16} /></button>
                  </div>
                ) : (
                  <>
                    <div className="request-header"><span className="eyebrow eyebrow-dark">GET SUPPORT</span><h3>{selectedService.name}</h3><p>{selectedService.description}</p></div>
                    {selectedService.instructions && <div className="service-prelude">{selectedService.instructions}</div>}
                    {selectedService.slug === "email-recovery" && <InstructionBlock title="Before you request a reset" steps={EMAIL_STEPS} onCancel={() => { setSelectedService(null); setStudentId(""); setNotice({ kind: "success", message: "Glad you got back in. No ticket was created." }); }} />}
                    {selectedService.slug === "sis-reset" && <InstructionBlock title="Try these steps first" steps={SIS_STEPS} />}
                    <form className="ticket-form" onSubmit={submitTicket}>
                      <label htmlFor="student-id">Student ID number <span>Required for every request</span></label>
                      <input ref={studentIdInputRef} id="student-id" type="text" inputMode="text" autoComplete="off" placeholder="Enter your Student ID number" value={studentId} onChange={(event) => setStudentId(event.target.value)} required maxLength={40} />
                      <p className="privacy-note"><ShieldCheck size={15} /> Your Student ID is only shared with authorized ITSD administrators.</p>
                      <button className="button button-primary" disabled={isSubmitting || !supabase || !servicesReady}>{isSubmitting ? "Sending request…" : "Get a Priority Ticket Number"} <ArrowRight size={16} /></button>
                      {!supabase && <small className="disabled-hint">Ticket submission will be available once the database is connected.</small>}
                      {supabase && !servicesReady && <small className="disabled-hint">Loading service information. Please try again in a moment.</small>}
                    </form>
                  </>
                )}
              </section>
            )}
          </section>

          <section className="steps-section" id="how-it-works">
            <div className="page-width steps-inner">
              <div className="steps-heading"><span className="eyebrow">NO RUNAROUND. JUST SUPPORT.</span><h2>A little help,<br /><em>right when you need it.</em></h2></div>
              <div className="step-list">
                <div className="step-item"><span>01</span><div><strong>Choose your service</strong><p>Tell us what you need help with. Some fixes can be done in just a few clicks.</p></div></div>
                <div className="step-item"><span>02</span><div><strong>Enter your Student ID</strong><p>Your ID helps our support team route your request to the right place.</p></div></div>
                <div className="step-item"><span>03</span><div><strong>Keep your ticket number</strong><p>That&apos;s it! Your request is in our queue and ready for the team.</p></div></div>
              </div>
            </div>
          </section>
          <footer className="site-footer page-width">
            <Logo small />
            <span>Here for every step of your student journey.</span>
            <span className="footer-copy">© {new Date().getFullYear()} Southwestern University PHINMA</span>
          </footer>
        </>
      )}
    </main>
  );
}

function iconForService(slug: string) {
  if (slug.includes("email") || slug.includes("mail")) return <Mail size={21} strokeWidth={1.7} />;
  if (slug.includes("sis")) return <GraduationCap size={22} strokeWidth={1.7} />;
  if (slug.includes("alumni")) return <Users size={20} strokeWidth={1.7} />;
  if (slug.includes("admin")) return <LockKeyhole size={20} strokeWidth={1.7} />;
  if (slug.includes("reid")) return <ShieldCheck size={21} strokeWidth={1.7} />;
  return <CircleHelp size={21} strokeWidth={1.7} />;
}

function InstructionBlock({ title, steps, onCancel }: { title: string; steps: React.ReactNode[]; onCancel?: () => void }) {
  return (
    <div className="instructions">
      <div className="instructions-heading"><span className="instruction-icon"><Sparkles size={16} /></span><strong>{title}</strong></div>
      <ol>{steps.map((step, index) => <li key={index}><span>{index + 1}</span><div>{step}</div></li>)}</ol>
      {onCancel && <button className="self-resolved" type="button" onClick={onCancel}><CheckCircle2 size={16} /> I&apos;m back in — cancel my request</button>}
    </div>
  );
}

function AdminLogin({
  supabase,
  checking,
  onBack,
  onSuccess,
  onError,
  notice,
  clearNotice
}: {
  supabase: ReturnType<typeof getSupabase>;
  checking: boolean;
  onBack: () => void;
  onSuccess: (user: { email: string; id: string }) => void;
  onError: (message: string) => void;
  notice: Notice | null;
  clearNotice: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      onError(error.message);
      setLoading(false);
      return;
    }
    const { data: admin, error: adminError } = await supabase.from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle();
    if (adminError || !admin) {
      await supabase.auth.signOut();
      setLoading(false);
      onError("This account is not authorized for the ITSD admin portal.");
      return;
    }
    onSuccess({ id: data.user.id, email: data.user.email ?? email.trim() });
    setLoading(false);
  };

  return (
    <div className="admin-login-page">
      <header className="topbar"><Logo /><button className="back-link" onClick={onBack}><ArrowLeft size={16} /> Back to student support</button></header>
      <div className="admin-login-layout">
        <div className="login-image"><div><span className="eyebrow">ITSD ADMINISTRATION</span><h1>Good support<br /><em>starts here.</em></h1><p>Your workspace for keeping campus connected.</p></div></div>
        <div className="login-form-wrap">
          <div className="login-form-card">
            <span className="login-badge"><LockKeyhole size={18} /></span><span className="eyebrow eyebrow-dark">WELCOME BACK</span>
            <h2>Admin sign in</h2><p>Sign in with your authorized ITSD admin account.</p>
            {notice && <NoticeBanner notice={notice} onClose={clearNotice} />}
            {!supabase && <div className="inline-warning">Connect Supabase to enable administrator sign-in.</div>}
            <form onSubmit={submit}>
              <label htmlFor="admin-email">Email address</label>
              <input id="admin-email" type="email" placeholder="you@swu.edu.ph" value={email} onChange={(event) => setEmail(event.target.value)} required />
              <label htmlFor="admin-password">Password</label>
              <div className="password-input-wrap">
                <input id="admin-password" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
                <button type="button" className="password-visibility" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <button className="button button-primary login-submit" disabled={!supabase || loading || checking}>{loading || checking ? "Please wait…" : "Sign in to dashboard"} <ArrowRight size={16} /></button>
            </form>
            <div className="login-security"><ShieldCheck size={16} /> Protected access for authorized administrators only</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminPortal({
  supabase,
  page,
  setPage,
  user,
  onLogout,
  notice,
  clearNotice
}: {
  supabase: ReturnType<typeof getSupabase>;
  page: AdminPage;
  setPage: (page: AdminPage) => void;
  user: { email: string; id: string };
  onLogout: () => Promise<boolean>;
  notice: Notice | null;
  clearNotice: () => void;
}) {
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const title: Record<AdminPage, string> = { dashboard: "Dashboard", tickets: "Ticket hub", services: "Services", settings: "Settings" };
  const confirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    const loggedOut = await onLogout();
    if (!loggedOut) {
      setIsLoggingOut(false);
      setLogoutConfirmOpen(false);
    }
  };
  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${mobileSidebar ? " expanded" : ""}`}>
        <div className="sidebar-brand"><Logo small /><button className="mobile-menu icon-button" aria-label="Close menu" onClick={() => setMobileSidebar(false)}><X size={18} /></button></div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav">
          <AdminNavButton active={page === "dashboard"} icon={<BarChart3 />} label="Dashboard" onClick={() => { setPage("dashboard"); setMobileSidebar(false); }} />
          <AdminNavButton active={page === "tickets"} icon={<Ticket />} label="Ticket hub" onClick={() => { setPage("tickets"); setMobileSidebar(false); }} />
          <AdminNavButton active={page === "services"} icon={<Sparkles />} label="Services" onClick={() => { setPage("services"); setMobileSidebar(false); }} />
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-bottom">
          <AdminNavButton active={page === "settings"} icon={<Settings />} label="Settings" onClick={() => { setPage("settings"); setMobileSidebar(false); }} />
          <div className="sidebar-user"><span className="avatar">{(user.email[0] ?? "A").toUpperCase()}</span><span><strong>ITSD Admin</strong><small>{user.email}</small></span><button className="icon-button" aria-label="Log out" onClick={() => setLogoutConfirmOpen(true)}><LogOut size={17} /></button></div>
        </div>
      </aside>
      {mobileSidebar && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileSidebar(false)} />}
      <section className="admin-main">
        <header className="admin-topbar"><button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMobileSidebar(true)}><Menu /></button><div className="breadcrumb">Workspace <span>/</span> <strong>{title[page]}</strong></div><div className="admin-top-right"><span className="admin-live"><span /> System live</span><div className="avatar avatar-small">{(user.email[0] ?? "A").toUpperCase()}</div></div></header>
        <div className="admin-content">
          {notice && <NoticeBanner notice={notice} onClose={clearNotice} />}
          {!supabase && <div className="inline-warning">Supabase is not configured. Admin data cannot be loaded.</div>}
          {page === "dashboard" && <Dashboard supabase={supabase} onGoTickets={() => setPage("tickets")} />}
          {page === "tickets" && <TicketHub supabase={supabase} />}
          {page === "services" && <ServicesManager supabase={supabase} />}
          {page === "settings" && <SettingsPage supabase={supabase} />}
        </div>
      </section>
      {logoutConfirmOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !isLoggingOut) setLogoutConfirmOpen(false); }}>
          <section className="service-modal logout-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="logout-confirm-title" aria-describedby="logout-confirm-description" onKeyDown={(event) => { if (event.key === "Escape" && !isLoggingOut) setLogoutConfirmOpen(false); }}>
            <span className="logout-confirm-icon"><LogOut size={18} /></span>
            <h2 id="logout-confirm-title">Log out of the admin workspace?</h2>
            <p id="logout-confirm-description">You&apos;ll need to sign in again to manage ITSD tickets and services.</p>
            <div className="modal-actions ticket-confirm-actions">
              <button type="button" className="button button-outline" onClick={() => setLogoutConfirmOpen(false)} disabled={isLoggingOut} autoFocus>Stay signed in</button>
              <button type="button" className="button button-danger" onClick={() => void confirmLogout()} disabled={isLoggingOut}>
                <LogOut size={15} /> {isLoggingOut ? "Logging out…" : "Log out"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function AdminNavButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return <button className={`admin-nav-item${active ? " active" : ""}`} onClick={onClick}>{icon}<span>{label}</span>{label === "Ticket hub" && <span className="nav-dot" />}</button>;
}

function Dashboard({ supabase, onGoTickets }: { supabase: ReturnType<typeof getSupabase>; onGoTickets: () => void }) {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [serviceNames, setServiceNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(Boolean(supabase));
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    Promise.all([
      supabase.from("tickets").select("id,ticket_number,student_id,service_id,service_name,status,created_at").order("created_at", { ascending: false }),
      supabase.from("services").select("id,name,slug")
    ]).then(([{ data: ticketData, error: ticketError }, { data: serviceData, error: serviceError }]) => {
      if (!active) return;
      if (ticketError || serviceError) {
        setLoadError(ticketError?.message ?? serviceError?.message ?? "Could not load dashboard data.");
        setLoading(false);
        return;
      }
      const names = Object.fromEntries((serviceData ?? []).map((item) => [item.id, item.name]));
      setServiceNames(names);
      setTickets((ticketData ?? []).map((item) => ({ ...item, service: { name: names[item.service_id ?? ""] ?? item.service_name, slug: "" } })) as SupportTicket[]);
      setLoading(false);
    });
    return () => { active = false; };
  }, [supabase]);

  const todayKey = new Date().toLocaleDateString("en-CA");
  const todayTickets = tickets.filter((item) => new Date(item.created_at).toLocaleDateString("en-CA") === todayKey);
  const pendingCount = tickets.filter((item) => item.status === "pending").length;
  const last7Days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - index));
    const key = day.toLocaleDateString("en-CA");
    return { label: day.toLocaleDateString("en", { weekday: "short" }), count: tickets.filter((item) => new Date(item.created_at).toLocaleDateString("en-CA") === key).length };
  });
  const maxActivity = Math.max(...last7Days.map((day) => day.count), 1);
  const topServices = Object.entries(tickets.reduce<Record<string, number>>((acc, item) => {
    const name = item.service_name ?? serviceNames[item.service_id ?? ""] ?? "Other";
    acc[name] = (acc[name] ?? 0) + 1;
    return acc;
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 4);

  return (
    <div className="admin-page">
      <div className="admin-page-heading"><div><span className="eyebrow eyebrow-dark">{dateLabel(new Date()).toUpperCase()}</span><h1>Good day, admin <span>✦</span></h1><p>Here&apos;s what&apos;s happening at your service desk today.</p></div><div className="last-updated"><span className="status-pulse" /> Live overview</div></div>
      {loadError && <div className="inline-warning" role="alert">{loadError}</div>}
      {loading ? <div className="loading-state">Loading your dashboard…</div> : (
        <>
          <div className="metric-grid">
            <MetricCard label="All requests" value={tickets.length} icon={<Ticket />} note="Since the service desk opened" />
            <MetricCard label="Today" value={todayTickets.length} icon={<Clock3 />} note="Requests received today" tone="blush" />
            <MetricCard label="Waiting for action" value={pendingCount} icon={<CircleHelp />} note="Pending support requests" tone="sand" />
            <MetricCard label="Resolved today" value={todayTickets.filter((item) => item.status === "done").length} icon={<CheckCircle2 />} note="Requests marked done" tone="sage" />
          </div>
          <div className="dashboard-grid">
            <section className="admin-card activity-card">
              <div className="card-heading"><div><h2>Daily activity</h2><p>Ticket requests over the last 7 days</p></div><span className="chart-total">{tickets.length}<small> total</small></span></div>
              <div className="activity-chart" role="img" aria-label="Ticket requests in the last seven days">
                {last7Days.map((day, index) => <div className="chart-column" key={`${day.label}-${index}`}><div className="chart-bar-space"><div className={`chart-bar${index === 6 ? " current" : ""}`} style={{ height: `${Math.max((day.count / maxActivity) * 100, day.count ? 18 : 4)}%` }} title={`${day.count} requests`} /></div><span>{day.label}</span></div>)}
              </div>
            </section>
            <section className="admin-card service-summary">
              <div className="card-heading"><div><h2>Popular services</h2><p>Most requested support</p></div><Sparkles size={18} /></div>
              {topServices.length ? topServices.map(([name, count], index) => <div className="popular-row" key={name}><span className="popular-index">0{index + 1}</span><span>{name}</span><strong>{count}</strong></div>) : <div className="empty-mini">Service activity will show here.</div>}
            </section>
          </div>
          <section className="admin-card recent-tickets">
            <div className="card-heading"><div><h2>Recent requests</h2><p>The latest tickets from your students</p></div><button className="text-button" onClick={onGoTickets}>View ticket hub <ArrowRight size={15} /></button></div>
            {tickets.length ? <div className="table-scroll"><table><thead><tr><th>Ticket</th><th>Service</th><th>Student ID</th><th>Requested at</th><th>Status</th></tr></thead><tbody>{tickets.slice(0, 5).map((item) => <tr key={item.id}><td className="ticket-code">{item.ticket_number}</td><td>{item.service?.name}</td><td>{item.student_id}</td><td>{prettyDate(item.created_at)} · {timeLabel(item.created_at)}</td><td><StatusPill status={item.status} /></td></tr>)}</tbody></table></div> : <EmptyState title="No tickets just yet" text="New student requests will appear here." /> }
          </section>
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value, icon, note, tone = "" }: { label: string; value: number; icon: React.ReactNode; note: string; tone?: string }) {
  return <div className={`metric-card ${tone}`}><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><strong>{value.toLocaleString()}</strong><small>{note}</small></div>;
}

function StatusPill({ status }: { status: "pending" | "done" }) {
  return <span className={`status-pill ${status}`}>{status === "pending" ? "Pending" : "Done"}</span>;
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="empty-state"><span><Ticket size={21} /></span><strong>{title}</strong><p>{text}</p></div>;
}

function TicketHub({ supabase }: { supabase: ReturnType<typeof getSupabase> }) {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(Boolean(supabase));
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [ticketToDelete, setTicketToDelete] = useState<SupportTicket | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.from("tickets").select("id,ticket_number,student_id,service_id,service_name,status,created_at,services(name,slug)").order("created_at", { ascending: false }).then(({ data, error: ticketError }) => {
      if (!active) return;
      if (ticketError) setError(ticketError.message);
      else setTickets((data ?? []).map((item) => {
        const service = Array.isArray(item.services) ? item.services[0] : item.services;
        return { ...item, service: (service ?? { name: item.service_name, slug: "" }) as SupportTicket["service"] };
      }) as SupportTicket[]);
      setLoading(false);
    });
    return () => { active = false; };
  }, [supabase]);
  const updateStatus = async (item: SupportTicket) => {
    if (!supabase) return;
    setWorkingId(item.id);
    const nextStatus = item.status === "pending" ? "done" : "pending";
    const { error: updateError } = await supabase.from("tickets").update({ status: nextStatus }).eq("id", item.id);
    if (updateError) setError(`Could not update ticket: ${updateError.message}`);
    else setTickets((current) => current.map((ticket) => ticket.id === item.id ? { ...ticket, status: nextStatus } : ticket));
    setWorkingId(null);
  };
  const removeTicket = async () => {
    if (!supabase || !ticketToDelete) return;
    const item = ticketToDelete;
    setWorkingId(item.id);
    setError("");
    const { error: deleteError } = await supabase.from("tickets").delete().eq("id", item.id);
    if (deleteError) {
      setError(`Could not remove ticket: ${deleteError.message}`);
      setTicketToDelete(null);
    }
    else {
      setTickets((current) => current.filter((ticket) => ticket.id !== item.id));
      setTicketToDelete(null);
    }
    setWorkingId(null);
  };
  const visible = tickets.filter((item) => (filter === "all" || item.status === filter) && `${item.ticket_number} ${item.student_id} ${item.service?.name ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="admin-page">
      <div className="admin-page-heading"><div><span className="eyebrow eyebrow-dark">STUDENT REQUESTS</span><h1>Ticket hub</h1><p>Review and update every request sent to your team.</p></div><div className="ticket-count"><strong>{tickets.length}</strong><span>total tickets</span></div></div>
      {error && <div className="inline-warning" role="alert">{error}</div>}
      <section className="admin-card hub-card">
        <div className="hub-toolbar"><div className="filter-tabs">{(["all", "pending", "done"] as const).map((item) => <button key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item === "all" ? "All tickets" : item === "pending" ? "Pending" : "Done"}<span>{item === "all" ? tickets.length : tickets.filter((ticket) => ticket.status === item).length}</span></button>)}</div><label className="search-field"><Search size={16} /><input placeholder="Search tickets…" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
        {loading ? <div className="loading-state">Loading tickets…</div> : visible.length ? (
          <div className="table-scroll"><table className="hub-table"><thead><tr><th>Ticket number</th><th>Student ID</th><th>Service</th><th>Time received</th><th>Status</th><th>Actions</th></tr></thead><tbody>{visible.map((item) => <tr key={item.id}><td className="ticket-code">{item.ticket_number}</td><td>{item.student_id}</td><td>{item.service?.name ?? item.service_name ?? "Service request"}</td><td>{prettyDate(item.created_at)}<small className="table-sub">{timeLabel(item.created_at)}</small></td><td><StatusPill status={item.status} /></td><td><div className="row-actions"><button className={`action-button${item.status === "done" ? " is-done" : ""}`} onClick={() => void updateStatus(item)} disabled={workingId === item.id}>{item.status === "pending" ? <><Check size={14} /> Mark done</> : <><ArrowDown size={14} /> Reopen</>}</button>{item.status === "done" && <button className="delete-button" title="Remove ticket" aria-label={`Remove ${item.ticket_number}`} onClick={() => setTicketToDelete(item)} disabled={workingId === item.id}><Trash2 size={16} /></button>}</div></td></tr>)}</tbody></table></div>
        ) : <EmptyState title="No tickets found" text={query ? "Try a different search term." : "There are no requests in this view yet."} />}
      </section>
      {ticketToDelete && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && workingId !== ticketToDelete.id) setTicketToDelete(null); }}>
          <section className="service-modal ticket-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="ticket-delete-title" aria-describedby="ticket-delete-description" onKeyDown={(event) => { if (event.key === "Escape" && workingId !== ticketToDelete.id) setTicketToDelete(null); }}>
            <span className="delete-confirm-icon"><Trash2 size={18} /></span>
            <h2 id="ticket-delete-title">Remove this ticket?</h2>
            <p id="ticket-delete-description">This permanently deletes the ticket from the system. This action cannot be undone.</p>
            <div className="ticket-confirm-number">{ticketToDelete.ticket_number}</div>
            <div className="modal-actions ticket-confirm-actions">
              <button type="button" className="button button-outline" onClick={() => setTicketToDelete(null)} disabled={workingId === ticketToDelete.id} autoFocus>Cancel</button>
              <button type="button" className="button button-danger" onClick={() => void removeTicket()} disabled={workingId === ticketToDelete.id}>
                <Trash2 size={15} /> {workingId === ticketToDelete.id ? "Removing…" : "Remove ticket"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

type ServiceDraft = Pick<Service, "id" | "slug" | "name" | "description" | "instructions" | "position" | "is_active">;
const blankService: ServiceDraft = { id: "", slug: "", name: "", description: "", instructions: "", position: 1, is_active: true };

function ServicesManager({ supabase }: { supabase: ReturnType<typeof getSupabase> }) {
  const [services, setServices] = useState<Service[]>([]);
  const [draft, setDraft] = useState<ServiceDraft | null>(null);
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [saving, setSaving] = useState(false);
  const [deletingServiceId, setDeletingServiceId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.from("services").select("*").order("position").then(({ data, error }) => {
      if (!active) return;
      if (error) setMessage({ kind: "error", text: error.message });
      else setServices((data ?? []) as Service[]);
      setLoading(false);
    });
    return () => { active = false; };
  }, [supabase]);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !draft) return;
    setMessage(null);
    setSaving(true);
    const slug = draft.slug.trim() || draft.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const values = { name: draft.name.trim(), slug, description: draft.description.trim(), instructions: draft.instructions.trim(), position: draft.position, is_active: draft.is_active };
    const result = draft.id
      ? await supabase.from("services").update(values).eq("id", draft.id).select("*").single()
      : await supabase.from("services").insert(values).select("*").single();
    if (result.error) setMessage({ kind: "error", text: `Could not save service: ${result.error.message}` });
    else {
      const savedService = result.data as Service;
      setServices((current) => {
        const updated = draft.id ? current.map((service) => service.id === draft.id ? savedService : service) : [...current, savedService];
        return updated.sort((first, second) => first.position - second.position);
      });
      setDraft(null);
      setMessage({ kind: "success", text: "Service saved." });
    }
    setSaving(false);
  };
  const remove = async () => {
    if (!supabase || !serviceToDelete) return;
    const service = serviceToDelete;
    setDeletingServiceId(service.id);
    const { error } = await supabase.from("services").delete().eq("id", service.id);
    if (error) {
      setMessage({ kind: "error", text: `Could not delete service: ${error.message}` });
      setServiceToDelete(null);
    } else {
      setServices((current) => current.filter((item) => item.id !== service.id));
      setMessage({ kind: "success", text: "Service deleted." });
      setServiceToDelete(null);
    }
    setDeletingServiceId(null);
  };
  const startEdit = (service: Service) => {
    setMessage(null);
    setDraft({ id: service.id, slug: service.slug, name: service.name, description: service.description, instructions: service.instructions, position: service.position, is_active: service.is_active });
  };
  return (
    <div className="admin-page">
      <div className="admin-page-heading"><div><span className="eyebrow eyebrow-dark">SUPPORT CATALOG</span><h1>Services</h1><p>Keep the student support menu clear and up to date.</p></div><button className="button button-primary" onClick={() => { setMessage(null); setDraft({ ...blankService, position: services.length + 1 }); }}><Plus size={16} /> Add a service</button></div>
      {message && !draft && !serviceToDelete && <div className={`service-message ${message.kind}`} role={message.kind === "error" ? "alert" : "status"}><span>{message.text}</span><button className="icon-button" aria-label="Dismiss message" onClick={() => setMessage(null)}><X size={14} /></button></div>}
      {loading ? <div className="loading-state">Loading services…</div> : (
        <div className="service-admin-list">{services.map((service) => <div className={`service-admin-row${!service.is_active ? " inactive" : ""}`} key={service.id}><span className="service-admin-icon">{iconForService(service.slug)}</span><div className="service-admin-info"><div><strong>{service.name}</strong>{service.is_active ? <span className="mini-active">Visible</span> : <span className="mini-inactive">Hidden</span>}</div><p>{service.description}</p><small>{service.instructions ? "Includes student instructions" : "Direct ticket request"}</small></div><div className="service-admin-actions"><button className="icon-button" aria-label={`Edit ${service.name}`} onClick={() => startEdit(service)}><Settings size={17} /></button><button className="icon-button danger-hover" aria-label={`Delete ${service.name}`} onClick={() => setServiceToDelete(service)}><Trash2 size={16} /></button></div></div>)}</div>
      )}
      {draft && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDraft(null); }}><section className="service-modal" role="dialog" aria-modal="true" aria-labelledby="service-modal-title"><button className="panel-close icon-button" aria-label="Close" onClick={() => setDraft(null)} disabled={saving}><X size={18} /></button><span className="eyebrow eyebrow-dark">SERVICE DETAILS</span><h2 id="service-modal-title">{draft.id ? "Edit service" : "Add a service"}</h2><p>These details appear on the student support page.</p>{message && draft && <div className={`service-message ${message.kind}`} role={message.kind === "error" ? "alert" : "status"}><span>{message.text}</span><button className="icon-button" aria-label="Dismiss message" onClick={() => setMessage(null)}><X size={14} /></button></div>}<form onSubmit={save}><label>Service name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required maxLength={80} /></label><label>Short description<textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} required rows={2} maxLength={200} /></label><label>Student instructions <span className="field-note">Optional. Add guidance shown before ticket creation.</span><textarea value={draft.instructions} onChange={(event) => setDraft({ ...draft, instructions: event.target.value })} rows={3} /></label><label className="toggle-line"><input type="checkbox" checked={draft.is_active} onChange={(event) => setDraft({ ...draft, is_active: event.target.checked })} /> Show this service to students</label><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setDraft(null)} disabled={saving}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save service"} <Check size={15} /></button></div></form></section></div>}
      {serviceToDelete && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && deletingServiceId !== serviceToDelete.id) setServiceToDelete(null); }}>
          <section className="service-modal service-delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="service-delete-title" aria-describedby="service-delete-description" onKeyDown={(event) => { if (event.key === "Escape" && deletingServiceId !== serviceToDelete.id) setServiceToDelete(null); }}>
            <span className="delete-confirm-icon"><Trash2 size={18} /></span>
            <h2 id="service-delete-title">Delete this service?</h2>
            <p id="service-delete-description">Students will no longer see this service. Existing tickets will remain in the ticket hub.</p>
            <div className="ticket-confirm-number">{serviceToDelete.name}</div>
            <div className="modal-actions ticket-confirm-actions">
              <button type="button" className="button button-outline" onClick={() => setServiceToDelete(null)} disabled={deletingServiceId === serviceToDelete.id} autoFocus>Cancel</button>
              <button type="button" className="button button-danger" onClick={() => void remove()} disabled={deletingServiceId === serviceToDelete.id}>
                <Trash2 size={15} /> {deletingServiceId === serviceToDelete.id ? "Deleting…" : "Delete service"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function SettingsPage({ supabase }: { supabase: ReturnType<typeof getSupabase> }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const validPassword = password.length >= 8 && /[A-Z]/.test(password) && /\d/.test(password);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    if (!validPassword) {
      setMessage({ ok: false, text: "Use at least 8 characters, including one uppercase letter and one number." });
      return;
    }
    if (password !== confirmPassword) {
      setMessage({ ok: false, text: "The passwords do not match." });
      return;
    }
    if (!supabase) return;
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) setMessage({ ok: false, text: `Could not change password: ${error.message}` });
    else { setPassword(""); setConfirmPassword(""); setMessage({ ok: true, text: "Your password was updated." }); }
  };
  return (
    <div className="admin-page">
      <div className="admin-page-heading"><div><span className="eyebrow eyebrow-dark">YOUR ACCOUNT</span><h1>Settings</h1><p>Manage your ITSD administrator account.</p></div></div>
      <section className="admin-card settings-card"><div className="settings-title"><span className="settings-icon"><LockKeyhole size={19} /></span><div><h2>Change password</h2><p>Choose a strong password that you don&apos;t use elsewhere.</p></div></div>
        {message && <NoticeBanner notice={{ kind: message.ok ? "success" : "error", message: message.text }} onClose={() => setMessage(null)} />}
        <form className="password-form" onSubmit={save}><label htmlFor="new-password">New password<input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><label htmlFor="confirm-password">Confirm new password<input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label><div className="password-rules"><span className={password.length >= 8 ? "passed" : ""}><Check size={13} /> At least 8 characters</span><span className={/[A-Z]/.test(password) ? "passed" : ""}><Check size={13} /> One uppercase letter</span><span className={/\d/.test(password) ? "passed" : ""}><Check size={13} /> One number</span></div><button className="button button-primary" type="submit" disabled={!supabase || saving}>{saving ? "Updating…" : "Update password"} <ArrowRight size={16} /></button></form>
      </section>
      <div className="settings-security"><ShieldCheck size={18} /><div><strong>Admin access is protected</strong><p>Only accounts explicitly added to the ITSD admin allowlist can access this workspace.</p></div></div>
    </div>
  );
}
