import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Split,
  Sparkles,
  IndianRupee,
  BarChart3,
  ShieldCheck,
  Users,
  CheckCircle2,
  Receipt,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ScrollReveal, TypingHeadline, HoverCard } from '../components/MotionPrimitives';

const HERO_VIDEO_PRIMARY = 'https://assets.mixkit.co/videos/47735/47735-720.mp4';
const HERO_VIDEO_FALLBACK = 'https://assets.mixkit.co/videos/9607/9607-720.mp4';
const HERO_POSTER = 'https://assets.mixkit.co/videos/47735/47735-thumb-720-3.jpg';

const FEATURES = [
  {
    icon: Split,
    title: 'Flexible Bill Splitting',
    description:
      'Split any expense equally, by exact rupee amounts, or by percentages — with zero rounding errors using paise-level math.',
  },
  {
    icon: Sparkles,
    title: 'Greedy Debt Simplification',
    description:
      'Automatically compresses messy webs of IOUs into the fewest possible settlement transfers across the whole group.',
  },
  {
    icon: IndianRupee,
    title: 'One-Click UPI Links',
    description:
      'Generate prefilled UPI payment links using each payee’s UPI ID. Clearly indicates manual verification for full transparency.',
  },
  {
    icon: BarChart3,
    title: 'Live Spending Analytics',
    description:
      'Animated Chart.js monthly spending bars and category doughnut charts show exactly where group money goes.',
  },
  {
    icon: Users,
    title: 'Effortless Group Wallets',
    description:
      'Create unlimited groups for trips, flatmates, office lunches, or events. Invite registered users or add members by name.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure by Design',
    description:
      'Backed by real MongoDB persistence, bcrypt password hashing, JWT authentication, and server-side validation.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create a Group Wallet',
    description: 'Set up a group for your trip, apartment, or team and add members in seconds.',
    icon: Users,
  },
  {
    step: '02',
    title: 'Log & Split Expenses',
    description: 'Enter who paid and split equally, by exact amount, or by custom percentage.',
    icon: Receipt,
  },
  {
    step: '03',
    title: 'Simplify & Settle Fast',
    description: 'See minimized transfers, pay via UPI link, and record settlements manually.',
    icon: CheckCircle2,
  },
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="w-full overflow-x-clip">
      {/* FULL-WIDTH VIDEO HERO SECTION */}
      <section className="relative flex min-h-[78vh] w-full items-center overflow-hidden bg-ink">
        <video
          autoPlay
          muted
          loop
          playsInline
          poster={HERO_POSTER}
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        >
          <source src={HERO_VIDEO_PRIMARY} type="video/mp4" />
          <source src={HERO_VIDEO_FALLBACK} type="video/mp4" />
        </video>

        {/* Dark Emerald Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-black/85 via-forest-950/80 to-emerald-950/75" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur-md"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Modern Group Finance &amp; Bill Splitting Platform</span>
          </motion.div>

          <TypingHeadline
            text="Split Smart. Spend Smart. Live Easy."
            className="mt-6 max-w-4xl font-heading text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl"
          />

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="mt-6 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg"
          >
            Track group expenses, settle debts in one click, and never argue about money again.
            Built with real-time net balance tracking, greedy debt simplification, and animated
            analytics.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Link
              to={isAuthenticated ? '/' : '/signup'}
              className="btn-primary px-7 py-3.5 text-base"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Start Free Today'}
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              to={isAuthenticated ? '/groups' : '/login'}
              className="btn-ghost-light px-7 py-3.5 text-base"
            >
              {isAuthenticated ? 'Explore Groups' : 'Sign In'}
            </Link>
          </motion.div>

          {/* Compact Value Strip */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.55 }}
            className="mt-14 grid gap-4 sm:grid-cols-3"
          >
            {[
              { label: 'Split Modes', value: 'Equal • Exact • %' },
              { label: 'Debt Engine', value: 'Greedy Min-Transfer' },
              { label: 'Security', value: 'JWT + Bcrypt + MongoDB' },
            ].map((item) => (
              <div key={item.label} className="card-glass px-5 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-300">
                  {item.label}
                </p>
                <p className="mt-1 font-heading text-lg font-bold text-white">{item.value}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="w-full bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Platform Features
            </span>
            <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Everything you need for stress-free shared spending
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Designed with the clarity of modern fintech platforms — fast, transparent, and built
              for real groups.
            </p>
          </ScrollReveal>

          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }, idx) => (
              <HoverCard
                key={title}
                delay={idx * 0.06}
                className="card-lift flex h-full flex-col p-7"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-ink to-forest-800 text-emerald-300 shadow-sm">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-heading text-lg font-bold text-ink">{title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{description}</p>
              </HoverCard>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="bg-section-tint w-full border-y border-emerald-100/80 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <span className="inline-flex rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              How It Works
            </span>
            <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Three simple steps to zero money confusion
            </h2>
          </ScrollReveal>

          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {STEPS.map(({ step, title, description, icon: Icon }, idx) => (
              <ScrollReveal key={step} delay={idx * 0.1}>
                <div className="card-lift relative h-full overflow-hidden p-7">
                  <span className="absolute right-5 top-4 font-heading text-5xl font-extrabold text-emerald-100">
                    {step}
                  </span>
                  <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="relative z-10 mt-5 font-heading text-xl font-bold text-ink">
                    {title}
                  </h3>
                  <p className="relative z-10 mt-2.5 text-sm leading-relaxed text-slate-600">
                    {description}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="w-full bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="bg-emerald-hero relative overflow-hidden rounded-3xl px-8 py-14 text-center text-white shadow-2xl sm:px-14">
              <div className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
              <div className="pointer-events-none absolute -right-16 bottom-0 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />

              <h2 className="relative z-10 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
                Ready to simplify your group finances?
              </h2>
              <p className="relative z-10 mx-auto mt-4 max-w-xl text-sm leading-relaxed text-emerald-100/90 sm:text-base">
                Create your free SmartExpense wallet in seconds and enjoy effortless bill
                splitting, clean charts, and minimal transfers.
              </p>
              <div className="relative z-10 mt-8 flex flex-wrap justify-center gap-4">
                <Link
                  to={isAuthenticated ? '/' : '/signup'}
                  className="btn-primary px-7 py-3.5 text-base"
                >
                  {isAuthenticated ? 'Open Your Dashboard' : 'Create Free Account'}
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link to="/analytics" className="btn-ghost-light px-7 py-3.5 text-base">
                  View Analytics
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
