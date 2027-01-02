import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Users,
  Receipt,
  ArrowRight,
  IndianRupee,
  CheckCircle2,
  Sparkles,
  Video,
  Upload,
  Play,
  ThumbsUp,
  MessageSquare,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate } from '../utils/format';
import { CATEGORY_BADGE_CLASSES } from '../utils/constants';
import {
  ScrollReveal,
  CountUpCurrency,
  TypingHeadline,
} from '../components/MotionPrimitives';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import GroupModal from '../components/GroupModal';
import ExpenseModal from '../components/ExpenseModal';
import UpiPayModal from '../components/UpiPayModal';

const HERO_VIDEO_PRIMARY = 'https://assets.mixkit.co/videos/47735/47735-720.mp4';
const HERO_VIDEO_FALLBACK = 'https://assets.mixkit.co/videos/9607/9607-720.mp4';
const HERO_POSTER = 'https://assets.mixkit.co/videos/47735/47735-thumb-720-3.jpg';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [videos, setVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [videosLoaded, setVideosLoaded] = useState(false);

  const loadVideos = useCallback(async () => {
    setVideosLoading(true);
    try {
      const { data } = await api.get('/videos');
      setVideos(data.videos || []);
      setVideosLoaded(true);
    } catch {
      // Keep Overview unaffected if videos fail to load
    } finally {
      setVideosLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'videos' && !videosLoaded) {
      loadVideos();
    }
  }, [activeTab, videosLoaded, loadVideos]);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [dashRes, grpRes] = await Promise.all([api.get('/dashboard'), api.get('/groups')]);
      setSummary(dashRes.data);
      setGroups(grpRes.data.groups || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = summary?.stats || {
    totalGroupExpenses: 0,
    totalAmountPaid: 0,
    amountOwed: 0,
    amountToReceive: 0,
    netPosition: 0,
    groupCount: 0,
    expenseCount: 0,
  };

  const heroStats = [
    {
      title: 'Total Expenses',
      value: stats.totalGroupExpenses,
      subtitle: `Across ${stats.groupCount} active group${stats.groupCount === 1 ? '' : 's'}`,
      icon: Wallet,
      accent: 'text-emerald-300',
    },
    {
      title: 'You Paid',
      value: stats.totalAmountPaid,
      subtitle: 'Expenses you paid upfront',
      icon: CreditCard,
      accent: 'text-white',
    },
    {
      title: 'You Owe',
      value: stats.amountOwed,
      subtitle: 'Pending share to settle',
      icon: ArrowUpRight,
      accent: 'text-rose-300',
    },
    {
      title: 'To Receive',
      value: stats.amountToReceive,
      subtitle: 'Owed to you by members',
      icon: ArrowDownLeft,
      accent: 'text-emerald-300',
    },
  ];

  return (
    <div className="w-full overflow-x-clip">
      {/* FULL-WIDTH VIDEO HERO SECTION + GLASSMORPHISM STATS */}
      <section className="relative w-full overflow-hidden bg-ink">
        <video
          autoPlay
          muted
          loop
          playsInline
          poster={HERO_POSTER}
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        >
          <source src={HERO_VIDEO_PRIMARY} type="video/mp4" />
          <source src={HERO_VIDEO_FALLBACK} type="video/mp4" />
        </video>

        {/* Dark Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-forest-950/80 to-black/90" />
        <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-14 pt-14 sm:px-6 sm:pb-16 sm:pt-16 lg:px-8">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <motion.span
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-300 backdrop-blur-md"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Welcome back, {user?.name?.split(' ')[0] || 'there'} • Live Group Wallet
              </motion.span>

              <TypingHeadline
                text="Split Smart. Spend Smart. Live Easy."
                className="mt-5 font-heading text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl"
              />

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.25 }}
                className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base"
              >
                Track group expenses, settle debts in one click, and never argue about money again.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.35 }}
                className="mt-7 flex flex-wrap gap-3"
              >
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowGroupModal(true)}
                  className="btn-primary px-6 py-3"
                >
                  <Users className="h-4 w-4" />
                  Create Group
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() =>
                    groups.length === 0 ? setShowGroupModal(true) : setShowExpenseModal(true)
                  }
                  className="btn-ghost-light px-6 py-3"
                >
                  <Plus className="h-4 w-4" />
                  Add Expense
                </motion.button>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.35 }}
              className="card-glass hidden shrink-0 p-5 lg:block"
            >
              <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-300">
                Net Position
              </p>
              <p
                className={`mt-1 font-heading text-3xl font-extrabold ${
                  stats.netPosition >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                <CountUpCurrency
                  value={stats.netPosition}
                  prefix={stats.netPosition > 0 ? '+' : ''}
                />
              </p>
              <p className="mt-1 text-xs text-slate-300">
                {stats.expenseCount} expense{stats.expenseCount === 1 ? '' : 's'} tracked
              </p>
            </motion.div>
          </div>

          {/* 4 Glassmorphism KPI Stat Cards with Count-Up */}
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {heroStats.map(({ title, value, subtitle, icon: Icon, accent }, idx) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.25 + idx * 0.08 }}
                className="card-glass p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      {title}
                    </p>
                    <p className={`mt-2 font-heading text-2xl font-extrabold ${accent}`}>
                      {loading ? '—' : <CountUpCurrency value={value} />}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-emerald-300">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-2.5 text-xs text-slate-300/90">{subtitle}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* MAIN CONTENT BAND */}
      <section className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Dashboard Tabs: Overview | Videos */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition-all duration-200 ${
                activeTab === 'overview'
                  ? 'bg-ink text-white shadow-sm'
                  : 'text-slate-600 hover:text-ink'
              }`}
            >
              <Wallet className="h-4 w-4" />
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('videos')}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition-all duration-200 ${
                activeTab === 'videos'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-ink'
              }`}
            >
              <Video className="h-4 w-4" />
              Videos
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/videos/upload" className="btn-secondary py-2 text-xs">
              <Upload className="h-3.5 w-3.5" />
              Upload Video
            </Link>
            <Link to="/videos" className="btn-emerald py-2 text-xs">
              Open Video Feed
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {activeTab === 'videos' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-heading text-2xl font-extrabold tracking-tight text-ink">
                  Group Videos
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Private videos shared across your groups — only group members can watch.
                </p>
              </div>
              <Link
                to="/videos"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
              >
                See all videos <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {videosLoading ? (
              <LoadingSpinner label="Loading group videos..." />
            ) : videos.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {videos.slice(0, 6).map((v) => (
                  <Link
                    key={v._id}
                    to={`/videos/${v._id}`}
                    className="card-lift group overflow-hidden"
                  >
                    <div className="relative aspect-video bg-ink">
                      {v.videoUrl ? (
                        <video
                          src={`${v.videoUrl}#t=0.5`}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-emerald-300/60">
                          <Video className="h-10 w-10" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/40">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-ink shadow-md transition group-hover:scale-110">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </div>
                      <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        {v.groupName}
                      </span>
                    </div>
                    <div className="p-4">
                      <h3 className="line-clamp-1 font-heading text-sm font-bold text-ink group-hover:text-emerald-700">
                        {v.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {v.uploadedBy?.name} • {formatDate(v.createdAt)}
                      </p>
                      <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="h-3.5 w-3.5" />
                          {v.likeCount || 0}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {v.commentCount || 0}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Video}
                title="No group videos yet"
                description="Upload a trip video or shared clip so your group members can watch, like, and comment."
                action={
                  <Link to="/videos/upload" className="btn-emerald">
                    <Upload className="h-4 w-4" />
                    Upload First Video
                  </Link>
                }
              />
            )}
          </div>
        ) : (
        <>
        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Calculating your wallet balances..." />
        ) : (
          <>
            {/* Quick Groups Strip */}
            {groups.length > 0 && (
              <ScrollReveal>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-2xl font-extrabold tracking-tight text-ink">
                      Your Active Groups
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Jump directly into any shared wallet to split bills or settle up.
                    </p>
                  </div>
                  <Link
                    to="/groups"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
                  >
                    Manage all groups <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {groups.slice(0, 3).map((g) => (
                    <Link
                      key={g._id}
                      to={`/groups/${g._id}`}
                      className="card-lift group flex flex-col justify-between p-6"
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {g.category}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          {g.memberCount} member{g.memberCount === 1 ? '' : 's'}
                        </span>
                      </div>
                      <h3 className="mt-4 font-heading text-lg font-bold text-ink group-hover:text-emerald-700">
                        {g.name}
                      </h3>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-sm">
                        <div>
                          <p className="text-[11px] text-slate-500">Total Spend</p>
                          <p className="font-bold text-ink">{formatCurrency(g.totalSpent)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-slate-500">Your Balance</p>
                          <p
                            className={`font-bold ${
                              g.myBalance > 0.01
                                ? 'text-emerald-600'
                                : g.myBalance < -0.01
                                  ? 'text-rose-600'
                                  : 'text-slate-600'
                            }`}
                          >
                            {g.myBalance > 0.01 ? '+' : ''}
                            {formatCurrency(g.myBalance)}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </ScrollReveal>
            )}

            {/* Recent Transactions + Simplified Settlements */}
            <div className="grid gap-8 lg:grid-cols-3">
              {/* Recent Transactions */}
              <ScrollReveal className="card overflow-hidden lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-emerald-50/60 to-white px-6 py-5">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      Recent Transactions
                    </h2>
                    <p className="text-xs text-slate-500">
                      Latest expenses recorded across all your groups
                    </p>
                  </div>
                  <Link
                    to="/expenses"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {summary?.recentTransactions?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] text-left text-sm">
                      <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-6 py-3.5">Expense</th>
                          <th className="px-4 py-3.5">Group</th>
                          <th className="px-4 py-3.5">Category</th>
                          <th className="px-4 py-3.5">Paid By</th>
                          <th className="px-6 py-3.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {summary.recentTransactions.map((txn) => (
                          <tr key={txn._id} className="transition hover:bg-emerald-50/40">
                            <td className="px-6 py-4">
                              <Link
                                to={`/groups/${txn.groupId}`}
                                className="font-semibold text-ink hover:text-emerald-700"
                              >
                                {txn.title}
                              </Link>
                              <p className="text-xs text-slate-500">
                                {formatDate(txn.date)} • {txn.splitType} ({txn.participantCount})
                              </p>
                            </td>
                            <td className="px-4 py-4 text-slate-600">{txn.groupName}</td>
                            <td className="px-4 py-4">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                  CATEGORY_BADGE_CLASSES[txn.category] ||
                                  CATEGORY_BADGE_CLASSES.Other
                                }`}
                              >
                                {txn.category}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-slate-600">{txn.paidBy?.memberName}</td>
                            <td className="px-6 py-4 text-right font-bold text-ink">
                              {formatCurrency(txn.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8">
                    <EmptyState
                      icon={Receipt}
                      title="No transactions yet"
                      description="Create a group and add your first shared expense to see balances and recent activity."
                      action={
                        <button
                          type="button"
                          onClick={() =>
                            groups.length === 0 ? setShowGroupModal(true) : setShowExpenseModal(true)
                          }
                          className="btn-emerald"
                        >
                          <Plus className="h-4 w-4" />
                          {groups.length === 0 ? 'Create Your First Group' : 'Add First Expense'}
                        </button>
                      }
                    />
                  </div>
                )}
              </ScrollReveal>

              {/* Pending Simplified Settlements */}
              <ScrollReveal delay={0.1} className="card flex flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-emerald-50/60 to-white px-6 py-5">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      Simplified Settlements
                    </h2>
                    <p className="text-xs text-slate-500">Minimum transfers involving you</p>
                  </div>
                  <Link
                    to="/settlements"
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    See all
                  </Link>
                </div>

                <div className="flex-1 p-5">
                  {summary?.pendingSettlements?.length > 0 ? (
                    <div className="space-y-3">
                      {summary.pendingSettlements.map((txn, idx) => (
                        <div
                          key={`${txn.groupId}-${txn.from.memberId}-${txn.to.memberId}-${idx}`}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/40"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                {txn.groupName}
                              </p>
                              <p className="mt-1 text-sm font-bold text-ink">
                                {txn.direction === 'pay'
                                  ? `Pay ${txn.to.name}`
                                  : `${txn.from.name} pays you`}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 font-heading text-sm font-extrabold ${
                                txn.direction === 'pay' ? 'text-rose-600' : 'text-emerald-600'
                              }`}
                            >
                              {formatCurrency(txn.amount)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedTxn(txn)}
                            className={`mt-3 w-full py-2 text-xs ${
                              txn.direction === 'pay' ? 'btn-navy' : 'btn-secondary'
                            }`}
                          >
                            <IndianRupee className="h-3.5 w-3.5" />
                            {txn.direction === 'pay'
                              ? 'UPI Pay / Settle'
                              : 'View / Record Received'}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 px-4 py-10 text-center">
                      <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-600" />
                      <p className="text-sm font-bold text-forest-900">All settled up!</p>
                      <p className="mt-1 text-xs text-slate-600">
                        You have no pending transfers across your groups right now.
                      </p>
                    </div>
                  )}
                </div>
              </ScrollReveal>
            </div>
          </>
        )}
        </>
        )}
      </section>

      {/* Modals */}
      <GroupModal
        isOpen={showGroupModal}
        onClose={() => setShowGroupModal(false)}
        onSaved={loadData}
      />

      <ExpenseModal
        isOpen={showExpenseModal}
        onClose={() => setShowExpenseModal(false)}
        groups={groups}
        onSaved={loadData}
      />

      <UpiPayModal
        isOpen={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
        transaction={selectedTxn}
        groupId={selectedTxn?.groupId}
        groupName={selectedTxn?.groupName}
        onSettled={loadData}
      />
    </div>
  );
}
