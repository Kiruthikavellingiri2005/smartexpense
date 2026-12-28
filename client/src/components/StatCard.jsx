export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'blue' }) {
  const toneStyles = {
    navy: {
      card: 'bg-gradient-to-br from-navy-900 via-navy-800 to-brandBlue-700 text-white border-navy-800',
      iconWrap: 'bg-white/15 text-emerald-300',
      title: 'text-blue-100',
      sub: 'text-blue-200/90',
    },
    blue: {
      card: 'bg-white text-navy-900 border-blue-100 hover:border-blue-200',
      iconWrap: 'bg-blue-50 text-brandBlue-600',
      title: 'text-slate-500',
      sub: 'text-slate-500',
    },
    emerald: {
      card: 'bg-gradient-to-br from-white to-emerald-50/60 text-navy-900 border-emerald-100 hover:border-emerald-200',
      iconWrap: 'bg-emerald-100 text-emerald-700',
      title: 'text-slate-500',
      sub: 'text-emerald-700',
    },
    rose: {
      card: 'bg-gradient-to-br from-white to-rose-50/50 text-navy-900 border-rose-100 hover:border-rose-200',
      iconWrap: 'bg-rose-100 text-rose-600',
      title: 'text-slate-500',
      sub: 'text-rose-600',
    },
  };

  const s = toneStyles[tone] || toneStyles.blue;

  return (
    <div className={`rounded-2xl border p-5 shadow-card transition hover:shadow-cardHover ${s.card}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-xs font-semibold uppercase tracking-wider ${s.title}`}>{title}</p>
          <p className="mt-2.5 text-2xl font-extrabold tracking-tight">{value}</p>
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.iconWrap}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {subtitle && <p className={`mt-3 text-xs font-medium ${s.sub}`}>{subtitle}</p>}
    </div>
  );
}
