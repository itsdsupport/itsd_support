import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import developerPortrait from "../../NMD.png";
import { ArrowLeft, ClipboardCheck, HeartHandshake } from "lucide-react";

export const metadata: Metadata = {
  title: "About | ITSD Student Technology Support",
  description: "Learn about the ITSD student support ticketing system and its developer."
};

export default function AboutPage() {
  return (
    <main className="about-page">
      <header className="topbar about-topbar">
        <Link className="brand-lockup" href="/" aria-label="IT Service Desk home">
          <Image src="/swu-logo.png" alt="Southwestern University PHINMA" width={48} height={48} priority />
          <span><strong>IT SERVICE DESK</strong><small>SOUTHWESTERN UNIVERSITY PHINMA</small></span>
        </Link>
        <Link className="about-home-link" href="/"><ArrowLeft size={15} /> Back to student support</Link>
      </header>

      <section className="about-hero">
        <div className="page-width">
          <span className="eyebrow"><span className="eyebrow-line" /> ABOUT THE SYSTEM</span>
          <h1>Technology support,<br /><em>made more accessible.</em></h1>
          <p>Learn why the ITSD ticketing system was created and who developed it.</p>
        </div>
      </section>

      <section className="about-content page-width" aria-label="About the ITSD system">
        <article className="about-purpose-card">
          <span className="about-icon"><HeartHandshake size={22} /></span>
          <span className="eyebrow eyebrow-dark">THE PURPOSE</span>
          <h2>Help students get the support they need.</h2>
          <p>
            The ITSD Student Support Ticketing System gives Southwestern University PHINMA students
            a simple way to request help with university email, SIS, ReID, and Alumni ID services.
            It guides students through available self-service steps, collects the Student ID needed
            for each request, and provides a ticket number to keep for reference.
          </p>
          <div className="about-purpose-note">
            <ClipboardCheck size={18} />
            <span>ITSD administrators can organize incoming requests and track each ticket from pending to done.</span>
          </div>
        </article>

        <aside className="about-developer-card" aria-labelledby="about-developer-name">
          <Image className="developer-photo" src={developerPortrait} alt="Neil Molina Delante, system developer" priority />
          <span className="eyebrow eyebrow-dark">SYSTEM DEVELOPER</span>
          <h2 id="about-developer-name">Neil Molina Delante</h2>
          <div className="developer-credential">
            <span>Developer credential</span>
            <strong>System Developer</strong>
          </div>
        </aside>
      </section>

      <footer className="site-footer page-width">
        <Link className="brand-lockup compact" href="/" aria-label="Return to IT Service Desk home">
          <Image src="/swu-logo.png" alt="" width={48} height={48} />
          <span><strong>IT SERVICE DESK</strong><small>SOUTHWESTERN UNIVERSITY PHINMA</small></span>
        </Link>
        <span>Here for every step of your student journey.</span>
        <span className="footer-copy">© {new Date().getFullYear()} Southwestern University PHINMA</span>
      </footer>
    </main>
  );
}
