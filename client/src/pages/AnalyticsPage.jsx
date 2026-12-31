import { useState, useEffect, useCallback } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { BarChart3, PieChart, TrendingUp, Tag, Layers } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { formatCurrency } from '../utils/format';
import { CATEGORY_COLORS } from '../utils/constants';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

export default function AnalyticsPage() {
  const [groups, setGroups] = useState([]);
  const [groupFilter, setGroupFilter] = useState('all');
  const [months, setMonths] = useState(6);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setError('');
    try {
      const [grpRes, anaRes] = await Promise.all([
        api.get('/groups'),
        api.get('/analytics', { params: { groupId: groupFilter, months } }),
      ]);
      setGroups(grpRes.data.groups || []);
      setAnalytics(anaRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [groupFilter, months]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <LoadingSpinner label="Preparing spending charts..." />;

  const summary = analytics?.summary || {
    totalSpend: 0,
    expenseCount: 0,
    avgMonthlySpend: 0,
    topCategory: 'None',
    topCategoryAmount: 0,
  };

  const monthlyData = analytics?.monthlyBreakdown || [];
  const categoryData = analytics?.categoryBreakdown || [];
  const groupData = analytics?.groupBreakdown || [];

  const barChartData = {
    labels: monthlyData.map((m) => m.month),
    datasets: [
      {
        label: 'Monthly Spending (₹)',
        data: monthlyData.map((m) => m.total),
        backgroundColor: '#064E3B',
        hoverBackgroundColor: '#10B981',
        borderRadius: 10,
        maxBarThickness: 44,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 1100,
      easing: 'easeOutQuart',
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0A0F0D',
        padding: 12,
        cornerRadius: 10,
        callbacks: {
          label: (ctx) => ` ${formatCurrency(ctx.parsed.y)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#475569', font: { size: 12, weight: '600' } },
      },
      y: {
        beginAtZero: true,
        grid: { color: '#E2EEE8' },
        ticks: {
          color: '#64748B',
          callback: (val) => `₹${val}`,
        },
      },
    },
  };

  const doughnutChartData = {
    labels: categoryData.map((c) => c.category),
    datasets: [
      {
        data: categoryData.map((c) => c.total),
        backgroundColor: categoryData.map((c) => CATEGORY_COLORS[c.category] || '#64748B'),
        borderColor: '#FFFFFF',
        borderWidth: 3,
        hoverOffset: 8,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '64%',
    animation: {
      animateRotate: true,
      animateScale: true,
      duration: 1200,
      easing: 'easeOutQuart',
    },
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          padding: 16,
          color: '#334155',
          font: { size: 12, weight: '600' },
        },
      },
      tooltip: {
        backgroundColor: '#0A0F0D',
        padding: 12,
        cornerRadius: 10,
        callbacks: {
          label: (ctx) => {
            const item = categoryData[ctx.dataIndex];
            return ` ${item.category}: ${formatCurrency(item.total)} (${item.percentage}%)`;
          },
        },
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Spending Analytics</h2>
          <p className="text-sm text-slate-500">
            Visual monthly and category breakdowns powered by Chart.js
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <select
            className="input-field w-auto min-w-[160px]"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
          >
            <option value="all">All Groups</option>
            {groups.map((g) => (
              <option key={g._id} value={g._id}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            className="input-field w-auto"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
          >
            <option value={3}>Last 3 Months</option>
            <option value={6}>Last 6 Months</option>
            <option value={12}>Last 12 Months</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Spending"
          value={formatCurrency(summary.totalSpend)}
          subtitle={`${summary.expenseCount} recorded expenses`}
          icon={BarChart3}
          tone="navy"
        />
        <StatCard
          title="Avg Monthly Spend"
          value={formatCurrency(summary.avgMonthlySpend)}
          subtitle="Across active months"
          icon={TrendingUp}
          tone="blue"
        />
        <StatCard
          title="Top Category"
          value={summary.topCategory}
          subtitle={formatCurrency(summary.topCategoryAmount)}
          icon={Tag}
          tone="emerald"
        />
        <StatCard
          title="Active Categories"
          value={String(categoryData.length)}
          subtitle={`Across ${groupData.length} group${groupData.length === 1 ? '' : 's'}`}
          icon={Layers}
          tone="blue"
        />
      </div>

      {summary.expenseCount > 0 ? (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Monthly Bar Chart */}
          <div className="card p-5 lg:col-span-3">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-navy-900">Monthly Spending Breakdown</h3>
                <p className="text-xs text-slate-500">Total expense volume per month</p>
              </div>
              <BarChart3 className="h-5 w-5 text-brandBlue-600" />
            </div>
            <div className="h-72">
              <Bar data={barChartData} options={barOptions} />
            </div>
          </div>

          {/* Category Doughnut Chart */}
          <div className="card p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-navy-900">Category-wise Expenses</h3>
                <p className="text-xs text-slate-500">Share of total group spending</p>
              </div>
              <PieChart className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="h-72">
              <Doughnut data={doughnutChartData} options={doughnutOptions} />
            </div>
          </div>

          {/* Category Breakdown Table */}
          <div className="card p-5 lg:col-span-5">
            <h3 className="text-base font-bold text-navy-900">Category Summary</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {categoryData.map((c) => (
                <div
                  key={c.category}
                  className="rounded-xl border border-slate-200/80 bg-gradient-to-br from-blue-50/40 to-white p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-xs font-bold text-navy-900">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[c.category] || '#64748B' }}
                      />
                      {c.category}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{c.percentage}%</span>
                  </div>
                  <p className="mt-2 text-lg font-extrabold text-navy-900">
                    {formatCurrency(c.total)}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(c.percentage, 100)}%`,
                        backgroundColor: CATEGORY_COLORS[c.category] || '#1D4ED8',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={BarChart3}
          title="No analytics data yet"
          description="Add expenses in your groups to visualize monthly spending trends and category breakdowns."
        />
      )}
    </div>
  );
}
