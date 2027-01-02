import { Link } from 'react-router-dom';
import {
  Wallet,
  Github,
  Linkedin,
  Twitter,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
} from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-emerald-900/20 bg-ink text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: About SmartExpense */}
          <div className="space-y-4">
            <Link to="/home" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-ink shadow-md">
                <Wallet className="h-5 w-5" />
              </div>
              <span className="font-heading text-xl font-extrabold tracking-tight text-white">
                Smart<span className="text-emerald-400">Expense</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              A modern group expense splitter and shared wallet built to keep trips, roommates, and
              teams crystal clear on every rupee — with greedy debt simplification and instant UPI
              links.
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { to: '/home', label: 'Home' },
                { to: '/', label: 'Dashboard' },
                { to: '/groups', label: 'Groups' },
                { to: '/expenses', label: 'Expenses' },
                { to: '/videos', label: 'Videos' },
                { to: '/settlements', label: 'Settlements & UPI' },
                { to: '/analytics', label: 'Analytics' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-slate-400 transition hover:translate-x-0.5 hover:text-emerald-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Contact Us */}
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Contact Us
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-200">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <a
                  href="tel:+916382640162"
                  className="font-medium text-white transition hover:text-emerald-400"
                >
                  +91 6382640162
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <a
                  href="mailto:kiruthikakiruthika59803@gmail.com"
                  className="break-all font-medium text-white transition hover:text-emerald-400"
                >
                  kiruthikakiruthika59803@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Coimbatore, Tamil Nadu, India</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Social */}
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Connect
            </h3>
            <p className="mt-4 text-sm text-slate-400">
              Follow SmartExpense updates, releases, and finance tips.
            </p>
            <div className="mt-4 flex items-center gap-2.5">
              {[
                {
                  href: 'https://github.com/Kiruthikavellingiri2005/smartexpense',
                  label: 'GitHub',
                  icon: Github,
                },
                { href: 'https://www.linkedin.com', label: 'LinkedIn', icon: Linkedin },
                { href: 'https://x.com', label: 'Twitter', icon: Twitter },
                { href: 'mailto:kiruthikakiruthika59803@gmail.com', label: 'Email', icon: Mail },
              ].map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel={href.startsWith('http') ? 'noreferrer' : undefined}
                  aria-label={label}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/50 hover:bg-emerald-500/20 hover:text-emerald-300"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Disclaimer Bar */}
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 md:flex-row md:items-center">
          <p className="font-medium text-slate-300">
            &copy; 2026 SmartExpense. Made by Kiruthika. All Rights Reserved.
          </p>
          <p className="inline-flex items-center gap-1.5 text-amber-300/90">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>
              UPI links launch your app only — automatic payment verification is not implemented.
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
