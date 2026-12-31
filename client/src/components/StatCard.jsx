export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'emerald' }) {
  const toneStyles = {
    navy: {
      card: 'bg-gradient-to-br from-ink via-forest-900 to-forest-800 text-white border-forest-800',
      iconWrap: 'bg-white/10 text-emerald-300',
      title: 'text-emerald-200/80',
      sub: 'text-slate-300',
    },
    blue: {
      card: 'bg-white text-ink border-slate-200/90 hover:border-emerald-200',
      iconWrap: 'bg-forest-900 text-emerald-300',
      title: 'text-slate-500',
      sub: 'text-slate-500',
    },
    emerald: {
      card: 'bg-gradient-to-br from-white to-emerald-50/70 text-ink border-emerald-100 hover:border-emerald-300',
      iconWrap: 'bg-emerald-100 text-emerald-700',
      title: 'text-slate-500',
      sub: 'text-emerald-700',
    },
    rose: {
      card: 'bg-gradient-to-br from-white to-rose-50/60 text-ink border-rose-100 hover:border-rose-200',
      iconWrap: 'bg-rose-100 text-rose-600',
      title: 'text-slate-500',
      sub: 'text-rose-600',
    },
  };

  const s = toneStyles[tone] || toneStyles.emerald;

  return (
    <div
      className={`rounded-2xl border p-5 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-cardHover ${s.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-xs font-semibold uppercase tracking-wider ${s.title}`}>{title}</p>
          <p className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight">{value}</p>
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.iconWrap}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {subtitle && <p className={`mt-3 text-xs font-medium ${s.sub}`}>{subtitle}</p>}
    </div>
  );
}
