const StatCard = ({ title, value, subtitle, icon: Icon, trend, accent = 'blue' }) => {
  const accentClasses = {
    blue: 'from-blue-500 to-indigo-600 shadow-blue-500/20',
    purple: 'from-purple-500 to-indigo-600 shadow-purple-500/20',
    emerald: 'from-emerald-500 to-teal-600 shadow-emerald-500/20',
    rose: 'from-rose-500 to-pink-600 shadow-rose-500/20',
    amber: 'from-amber-500 to-orange-600 shadow-amber-500/20',
    cyan: 'from-cyan-500 to-blue-600 shadow-cyan-500/20',
  };

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ${
              accentClasses[accent] || accentClasses.blue
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:text-slate-300">
          {trend}
        </div>
      )}
    </div>
  );
};

export default StatCard;
