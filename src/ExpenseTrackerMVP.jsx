import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  Plus,
  Trash2,
  Download,
  Upload,
  Sun,
  Moon,
  Wallet,
  TrendingUp,
  Target,
  Zap,
  History,
  Settings,
  Repeat,
  CheckCircle2,
  Sparkles,
  Search,
} from 'lucide-react';

const STORAGE_KEY = 'expense_tracker_503020_v2';

const GROUP_META = {
  essentials: { label: 'Thiết yếu', color: '#3b82f6' },
  lifestyle: { label: 'Cá nhân / Giải trí', color: '#10b981' },
  savings: { label: 'Tiết kiệm / Đầu tư', color: '#8b5cf6' },
};

const DEFAULT_CATEGORIES = [
  { id: 'housing', name: 'Thuê nhà & Điện nước', group: 'essentials', limit: 3500000, keywords: ['nha', 'thue', 'dien', 'nuoc', 'internet', 'wifi'] },
  { id: 'food', name: 'Ăn uống hàng ngày', group: 'essentials', limit: 3500000, keywords: ['an', 'com', 'pho', 'bun', 'mi', 'banh', 'trua', 'toi', 'sang', 'grabfood'] },
  { id: 'transport', name: 'Đi lại & Chi phí cố định', group: 'essentials', limit: 1500000, keywords: ['grab', 'xang', 'xe', 'dt', 'dien thoai', 'di lai'] },
  { id: 'self_dev', name: 'Học tập & Nâng cấp kỹ năng', group: 'lifestyle', limit: 1500000, keywords: ['sach', 'hoc', 'khoa', 'hsk', 'tieng anh', 'wset'] },
  { id: 'entertainment', name: 'Giải trí, Thể thao & Cà phê', group: 'lifestyle', limit: 2100000, keywords: ['cf', 'ca phe', 'matcha', 'tra', 'cau long', 'phim', 'game', 'nhau'] },
  { id: 'shopping', name: 'Mua sắm cá nhân', group: 'lifestyle', limit: 1500000, keywords: ['mua', 'ao', 'quan', 'giay', 'shopee', 'lazada'] },
  { id: 'emergency', name: 'Quỹ khẩn cấp / Tiết kiệm', group: 'savings', limit: 3400000, keywords: ['tiet kiem', 'quy', 'dau tu', 'etf', 'vang', 'gui'] },
];

const DEFAULT_RECURRING = [
  { id: 'rec_1', title: 'Tiền nhà & Điện nước', amount: 3500000, type: 'expense', categoryId: 'housing', day: 5 },
  { id: 'rec_2', title: 'Thu nhóm Google Family', amount: 540000, type: 'income', categoryId: 'emergency', day: 14 },
];

const DEFAULT_GOALS = [
  { id: 'goal_1', name: 'Quỹ khẩn cấp (3 tháng)', target: 25500000, current: 8500000 },
  { id: 'goal_2', name: 'Du lịch / Mua sắm lớn', target: 10000000, current: 2500000 },
];

const PRESETS = [
  { label: '50/30/20', essentials: 50, lifestyle: 30, savings: 20 },
  { label: '50/20/30', essentials: 50, lifestyle: 20, savings: 30 },
  { label: '60/20/20', essentials: 60, lifestyle: 20, savings: 20 },
];

function formatVND(num) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(num || 0);
}

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getTodayStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function parseSmartInput(text, categories) {
  const raw = text.trim();
  if (!raw) return null;

  const amountRegex = /(\d+(?:[.,]\d+)?)\s*(k|nghìn|nghin|ngàn|ngan|tr|triệu|trieu|m)?/i;
  const match = raw.match(amountRegex);
  if (!match) return null;

  let value = parseFloat(match[1].replace(',', '.'));
  const unit = (match[2] || '').toLowerCase();
  if (unit === 'k' || unit.startsWith('ngh') || unit.startsWith('ngà') || unit.startsWith('nga')) {
    value *= 1000;
  } else if (unit === 'tr' || unit.startsWith('tri') || unit === 'm') {
    value *= 1000000;
  }
  value = Math.round(value);
  if (!value || value <= 0) return null;

  const note = raw.replace(match[0], '').trim() || 'Giao dịch nhanh';
  const lower = raw.toLowerCase();

  const isIncome = /(luong|lương|thu|thuong|thưởng|hoan|hoàn|ban|bán)/.test(lower);

  let matchedCat = categories[0]?.id || 'food';
  for (const cat of categories) {
    if (cat.keywords && cat.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      matchedCat = cat.id;
      break;
    }
    if (lower.includes(cat.name.toLowerCase())) {
      matchedCat = cat.id;
      break;
    }
  }

  return {
    amount: value,
    type: isIncome ? 'income' : 'expense',
    categoryId: matchedCat,
    note,
    date: getTodayStr(),
  };
}

export default function ExpenseTrackerMVP() {
  const fileInputRef = useRef(null);

  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());

  const [income, setIncome] = useState(17000000);
  const [ratios, setRatios] = useState({ essentials: 50, lifestyle: 30, savings: 20 });
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [transactions, setTransactions] = useState([
    { id: 't1', date: getTodayStr(), type: 'expense', categoryId: 'food', amount: 45000, note: 'Cơm trưa' },
    { id: 't2', date: getTodayStr(), type: 'expense', categoryId: 'entertainment', amount: 35000, note: 'Matcha latte' },
    { id: 't3', date: getTodayStr(), type: 'expense', categoryId: 'transport', amount: 28000, note: 'Grab' },
  ]);
  const [recurring, setRecurring] = useState(DEFAULT_RECURRING);
  const [goals, setGoals] = useState(DEFAULT_GOALS);

  // Quick Log states
  const [smartText, setSmartText] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualNote, setManualNote] = useState('');
  const [manualType, setManualType] = useState('expense');
  const [manualCat, setManualCat] = useState('food');
  const [manualDate, setManualDate] = useState(getTodayStr());

  // Category creation
  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState('essentials');
  const [newCatLimit, setNewCatLimit] = useState('1000000');

  // Search / Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGroup, setFilterGroup] = useState('all');

  // Recurring & Goal forms
  const [newRecTitle, setNewRecTitle] = useState('');
  const [newRecAmount, setNewRecAmount] = useState('');
  const [newRecType, setNewRecType] = useState('expense');
  const [newRecCat, setNewRecCat] = useState('housing');

  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');

  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.income !== undefined) setIncome(parsed.income);
        if (parsed.ratios) setRatios(parsed.ratios);
        if (parsed.categories) setCategories(parsed.categories);
        if (parsed.transactions) setTransactions(parsed.transactions);
        if (parsed.recurring) setRecurring(parsed.recurring);
        if (parsed.goals) setGoals(parsed.goals);
        if (typeof parsed.darkMode === 'boolean') setDarkMode(parsed.darkMode);
      }
    } catch (e) {
      console.error('Failed to load saved state', e);
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ income, ratios, categories, transactions, recurring, goals, darkMode })
      );
    } catch (e) {
      console.error('Failed to save state', e);
    }
  }, [income, ratios, categories, transactions, recurring, goals, darkMode]);

  const monthTransactions = useMemo(() => {
    return transactions.filter((t) => (t.date || '').startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => (map[c.id] = c));
    return map;
  }, [categories]);

  const totals = useMemo(() => {
    let extraIncome = 0;
    let totalExpense = 0;
    const byGroup = { essentials: 0, lifestyle: 0, savings: 0 };
    const byCategory = {};

    monthTransactions.forEach((t) => {
      if (t.type === 'income') {
        extraIncome += Number(t.amount) || 0;
      } else {
        const amt = Number(t.amount) || 0;
        totalExpense += amt;
        const cat = categoryMap[t.categoryId];
        const grp = cat?.group || 'essentials';
        byGroup[grp] = (byGroup[grp] || 0) + amt;
        byCategory[t.categoryId] = (byCategory[t.categoryId] || 0) + amt;
      }
    });

    const totalIncome = (Number(income) || 0) + extraIncome;
    const balance = totalIncome - totalExpense;
    return { extraIncome, totalIncome, totalExpense, balance, byGroup, byCategory };
  }, [monthTransactions, income, categoryMap]);

  const targets = useMemo(() => {
    return {
      essentials: Math.round((income * ratios.essentials) / 100),
      lifestyle: Math.round((income * ratios.lifestyle) / 100),
      savings: Math.round((income * ratios.savings) / 100),
    };
  }, [income, ratios]);

  const barData = [
    { name: 'Thiết yếu', 'Mục tiêu': targets.essentials, 'Thực chi': totals.byGroup.essentials },
    { name: 'Cá nhân', 'Mục tiêu': targets.lifestyle, 'Thực chi': totals.byGroup.lifestyle },
    { name: 'Tiết kiệm', 'Mục tiêu': targets.savings, 'Thực chi': totals.byGroup.savings },
  ];

  const pieData = useMemo(() => {
    return categories
      .map((c) => ({ name: c.name, value: totals.byCategory[c.id] || 0, color: GROUP_META[c.group]?.color || '#64748b' }))
      .filter((d) => d.value > 0);
  }, [categories, totals.byCategory]);

  const areaData = useMemo(() => {
    const map = {};
    monthTransactions.forEach((t) => {
      if (t.type !== 'expense') return;
      const day = t.date.slice(8, 10);
      map[day] = (map[day] || 0) + Number(t.amount);
    });
    return Object.keys(map)
      .sort()
      .map((day) => ({ day: `Ngày ${day}`, amount: map[day] }));
  }, [monthTransactions]);

  const handleSmartSubmit = (e) => {
    e.preventDefault();
    const parsed = parseSmartInput(smartText, categories);
    if (!parsed) {
      showToast('Chưa nhận diện được số tiền. Ví dụ: "cf 35k" hoặc "an trua 45k"');
      return;
    }
    setTransactions((prev) => [{ id: `t_${Date.now()}`, ...parsed }, ...prev]);
    setSmartText('');
    showToast(`Đã lưu: ${parsed.note} (${formatVND(parsed.amount)})`);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const amt = Number(manualAmount);
    if (!amt || amt <= 0) return;
    setTransactions((prev) => [
      {
        id: `t_${Date.now()}`,
        date: manualDate,
        type: manualType,
        categoryId: manualCat,
        amount: amt,
        note: manualNote.trim() || (manualType === 'income' ? 'Thu nhập' : categoryMap[manualCat]?.name || 'Chi tiêu'),
      },
      ...prev,
    ]);
    setManualAmount('');
    setManualNote('');
    showToast('Đã thêm giao dịch!');
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const id = `cat_${Date.now()}`;
    setCategories((prev) => [
      ...prev,
      { id, name: newCatName.trim(), group: newCatGroup, limit: Number(newCatLimit) || 0, keywords: [newCatName.trim().toLowerCase()] },
    ]);
    setManualCat(id);
    setNewCatName('');
    showToast(`Đã thêm danh mục "${newCatName.trim()}"`);
  };

  const handleDeleteTx = (id) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const applyRecurringToMonth = () => {
    const newItems = recurring.map((r) => ({
      id: `rec_tx_${r.id}_${selectedMonth}_${Date.now()}`,
      date: `${selectedMonth}-${String(Math.min(Math.max(r.day || 1, 1), 28)).padStart(2, '0')}`,
      type: r.type,
      categoryId: r.categoryId,
      amount: r.amount,
      note: `[Định kỳ] ${r.title}`,
    }));
    setTransactions((prev) => [...newItems, ...prev]);
    showToast(`Đã áp dụng ${newItems.length} giao dịch định kỳ cho ${selectedMonth}`);
  };

  const handleAddGoal = (e) => {
    e.preventDefault();
    if (!newGoalName.trim() || !Number(newGoalTarget)) return;
    setGoals((prev) => [...prev, { id: `goal_${Date.now()}`, name: newGoalName.trim(), target: Number(newGoalTarget), current: 0 }]);
    setNewGoalName('');
    setNewGoalTarget('');
    showToast('Đã tạo mục tiêu tiết kiệm mới');
  };

  const contributeGoal = (id, amount) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, current: g.current + amount } : g)));
    showToast(`Đã góp +${formatVND(amount)} vào mục tiêu`);
  };

  const exportCSV = () => {
    const header = ['Ngày', 'Loại', 'Danh mục', 'Nhóm', 'Số tiền (VNĐ)', 'Ghi chú'];
    const rows = transactions.map((t) => {
      const cat = categoryMap[t.categoryId];
      return [
        t.date,
        t.type === 'income' ? 'Thu' : 'Chi',
        `"${(cat?.name || '').replace(/"/g, '""')}"`,
        `"${(GROUP_META[cat?.group]?.label || '').replace(/"/g, '""')}"`,
        t.amount,
        `"${(t.note || '').replace(/"/g, '""')}"`,
      ].join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chi-tieu-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJSON = () => {
    const data = JSON.stringify({ income, ratios, categories, transactions, recurring, goals }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-chi-tieu-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.income !== undefined) setIncome(parsed.income);
        if (parsed.ratios) setRatios(parsed.ratios);
        if (parsed.categories) setCategories(parsed.categories);
        if (parsed.transactions) setTransactions(parsed.transactions);
        if (parsed.recurring) setRecurring(parsed.recurring);
        if (parsed.goals) setGoals(parsed.goals);
        showToast('Đã khôi phục dữ liệu thành công!');
      } catch {
        showToast('File JSON không hợp lệ.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filteredTx = useMemo(() => {
    return monthTransactions.filter((t) => {
      const cat = categoryMap[t.categoryId];
      const matchGroup = filterGroup === 'all' || cat?.group === filterGroup;
      const q = searchQuery.toLowerCase().trim();
      const matchQuery = !q || (t.note || '').toLowerCase().includes(q) || (cat?.name || '').toLowerCase().includes(q);
      return matchGroup && matchQuery;
    });
  }, [monthTransactions, filterGroup, searchQuery, categoryMap]);

  const cardClass = darkMode
    ? 'bg-slate-900/70 border border-slate-800 backdrop-blur-md text-slate-100'
    : 'bg-white border border-slate-200 shadow-sm text-slate-900';

  const inputClass = darkMode
    ? 'bg-slate-800/80 border border-slate-700 text-slate-100 placeholder-slate-400 focus:border-blue-500'
    : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-500';

  return (
    <div className={darkMode ? 'dark min-h-screen bg-slate-950 text-slate-100' : 'min-h-screen bg-slate-50 text-slate-900'}>
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Toast */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 text-white shadow-lg text-sm font-medium">
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </div>
        )}

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Quản Lý Chi Tiêu 50/30/20</h1>
              <p className={darkMode ? 'text-sm text-slate-400' : 'text-sm text-slate-500'}>
                Theo dõi dòng tiền linh hoạt • Tự động lưu trình duyệt
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className={`px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
            />
            <button
              onClick={exportCSV}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition ${cardClass} hover:opacity-80`}
            >
              <Download className="w-4 h-4" /> CSV
            </button>
            <button
              onClick={exportJSON}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition ${cardClass} hover:opacity-80`}
            >
              <Download className="w-4 h-4" /> JSON
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition ${cardClass} hover:opacity-80`}
            >
              <Upload className="w-4 h-4" /> Khôi phục
            </button>
            <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={importJSON} />
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-xl transition ${cardClass} hover:opacity-80`}
              title="Đổi giao diện Sáng / Tối"
            >
              {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-700" />}
            </button>
          </div>
        </header>

        {/* Income & Ratios Control */}
        <section className={`rounded-2xl p-5 ${cardClass}`}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider opacity-70">Thu nhập cơ bản / tháng (VNĐ)</label>
              <input
                type="number"
                step="100000"
                value={income}
                onChange={(e) => setIncome(Math.max(0, Number(e.target.value)))}
                className={`mt-1.5 w-full px-4 py-2.5 rounded-xl text-lg font-bold outline-none ${inputClass}`}
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider opacity-70">Chọn nhanh quy tắc</label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {PRESETS.map((p) => {
                  const active =
                    ratios.essentials === p.essentials && ratios.lifestyle === p.lifestyle && ratios.savings === p.savings;
                  return (
                    <button
                      key={p.label}
                      onClick={() => setRatios({ essentials: p.essentials, lifestyle: p.lifestyle, savings: p.savings })}
                      className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                        active
                          ? 'bg-blue-600 text-white shadow'
                          : darkMode
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              {Object.keys(GROUP_META).map((k) => (
                <div key={k} className={`p-2 rounded-xl ${darkMode ? 'bg-slate-800/60' : 'bg-slate-100'}`}>
                  <div className="text-xs opacity-70">{GROUP_META[k].label.split(' ')[0]}</div>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={ratios[k]}
                    onChange={(e) => setRatios((prev) => ({ ...prev, [k]: Number(e.target.value) || 0 }))}
                    className="w-full text-center font-bold bg-transparent outline-none text-base mt-0.5"
                  />
                  <div className="text-[11px] opacity-60">%</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Smart Quick Log */}
        <section className={`rounded-2xl p-4 ${cardClass}`}>
          <form onSubmit={handleSmartSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Sparkles className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={smartText}
                onChange={(e) => setSmartText(e.target.value)}
                placeholder='Smart Quick Log: gõ kiểu "cf 35k", "an trua 45k", "grab 28k", "luong phu 2tr" rồi nhấn Enter...'
                className={`w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none ${inputClass}`}
              />
            </div>
            <button
              type="submit"
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-sm hover:opacity-90 transition flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4" /> Ghi nhanh
            </button>
          </form>
        </section>

        {/* Summary KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className={`rounded-2xl p-5 ${cardClass}`}>
            <div className="text-xs opacity-70 font-medium">Tổng thu nhập tháng</div>
            <div className="text-2xl font-bold mt-1 text-emerald-500">{formatVND(totals.totalIncome)}</div>
            <div className="text-xs opacity-60 mt-1">Thu thêm: +{formatVND(totals.extraIncome)}</div>
          </div>
          <div className={`rounded-2xl p-5 ${cardClass}`}>
            <div className="text-xs opacity-70 font-medium">Tổng đã chi</div>
            <div className="text-2xl font-bold mt-1 text-rose-500">{formatVND(totals.totalExpense)}</div>
            <div className="text-xs opacity-60 mt-1">{monthTransactions.length} giao dịch</div>
          </div>
          <div className={`rounded-2xl p-5 ${cardClass}`}>
            <div className="text-xs opacity-70 font-medium">Số dư còn lại</div>
            <div className={`text-2xl font-bold mt-1 ${totals.balance >= 0 ? 'text-blue-500' : 'text-rose-500'}`}>
              {formatVND(totals.balance)}
            </div>
            <div className="text-xs opacity-60 mt-1">
              Tỷ lệ tiết kiệm thực tế: {totals.totalIncome > 0 ? Math.round((totals.balance / totals.totalIncome) * 100) : 0}%
            </div>
          </div>
          <div className={`rounded-2xl p-5 ${cardClass}`}>
            <div className="text-xs opacity-70 font-medium">Mục tiêu tiết kiệm ({ratios.savings}%)</div>
            <div className="text-2xl font-bold mt-1 text-purple-500">{formatVND(targets.savings)}</div>
            <div className="text-xs opacity-60 mt-1">Đã trích vào quỹ: {formatVND(totals.byGroup.savings)}</div>
          </div>
        </section>

        {/* Navigation Tabs */}
        <nav className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: 'dashboard', label: 'Tổng quan & Biểu đồ', icon: TrendingUp },
            { id: 'categories', label: 'Danh mục & Hạn mức', icon: Settings },
            { id: 'automation', label: 'Tự động hóa & Mục tiêu', icon: Repeat },
            { id: 'history', label: 'Lịch sử giao dịch', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition ${
                  active
                    ? 'bg-blue-600 text-white shadow'
                    : darkMode
                    ? 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Bar Chart */}
              <div className={`rounded-2xl p-5 ${cardClass}`}>
                <h2 className="font-bold mb-4">So sánh Mục tiêu vs Thực chi (VNĐ)</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} />
                      <XAxis dataKey="name" stroke={darkMode ? '#94a3b8' : '#475569'} />
                      <YAxis stroke={darkMode ? '#94a3b8' : '#475569'} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}tr`} />
                      <Tooltip
                        formatter={(val) => formatVND(val)}
                        contentStyle={{ backgroundColor: darkMode ? '#0f172a' : '#fff', borderRadius: 12, border: '1px solid #334155' }}
                      />
                      <Legend />
                      <Bar dataKey="Mục tiêu" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Thực chi" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Chart */}
              <div className={`rounded-2xl p-5 ${cardClass}`}>
                <h2 className="font-bold mb-4">Cơ cấu chi tiêu theo danh mục</h2>
                <div className="h-72">
                  {pieData.length === 0 ? (
                    <div className="h-full flex items-center justify-center opacity-60 text-sm">Chưa có giao dịch chi tiêu tháng này.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={95} paddingAngle={3}>
                          {pieData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => formatVND(val)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            {/* Area Chart + Manual Entry */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className={`lg:col-span-2 rounded-2xl p-5 ${cardClass}`}>
                <h2 className="font-bold mb-4">Xu hướng chi tiêu theo ngày</h2>
                <div className="h-64">
                  {areaData.length === 0 ? (
                    <div className="h-full flex items-center justify-center opacity-60 text-sm">Thêm giao dịch để xem biểu đồ xu hướng.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={areaData}>
                        <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} />
                        <XAxis dataKey="day" stroke={darkMode ? '#94a3b8' : '#475569'} />
                        <YAxis stroke={darkMode ? '#94a3b8' : '#475569'} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                        <Tooltip formatter={(val) => formatVND(val)} />
                        <Area type="monotone" dataKey="amount" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.25} />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className={`rounded-2xl p-5 ${cardClass}`}>
                <h2 className="font-bold mb-3">Nhập giao dịch chi tiết</h2>
                <form onSubmit={handleManualSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setManualType('expense')}
                      className={`py-2 rounded-xl text-sm font-semibold ${
                        manualType === 'expense' ? 'bg-rose-600 text-white' : darkMode ? 'bg-slate-800' : 'bg-slate-100'
                      }`}
                    >
                      Chi tiêu
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualType('income')}
                      className={`py-2 rounded-xl text-sm font-semibold ${
                        manualType === 'income' ? 'bg-emerald-600 text-white' : darkMode ? 'bg-slate-800' : 'bg-slate-100'
                      }`}
                    >
                      Thu nhập
                    </button>
                  </div>
                  <input
                    type="number"
                    placeholder="Số tiền (VNĐ)"
                    value={manualAmount}
                    onChange={(e) => setManualAmount(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                    required
                  />
                  <select
                    value={manualCat}
                    onChange={(e) => setManualCat(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({GROUP_META[c.group]?.label})
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                  />
                  <input
                    type="text"
                    placeholder="Ghi chú (ví dụ: Trà sữa, Mua sách...)"
                    value={manualNote}
                    onChange={(e) => setManualNote(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Thêm giao dịch
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div className={`rounded-2xl p-5 ${cardClass}`}>
              <h2 className="font-bold mb-3">Thêm danh mục mới</h2>
              <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Tên danh mục (VD: Đổ xăng, Cafe...)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className={`px-3 py-2.5 rounded-xl text-sm outline-none ${inputClass}`}
                  required
                />
                <select
                  value={newCatGroup}
                  onChange={(e) => setNewCatGroup(e.target.value)}
                  className={`px-3 py-2.5 rounded-xl text-sm outline-none ${inputClass}`}
                >
                  <option value="essentials">Thiết yếu</option>
                  <option value="lifestyle">Cá nhân / Giải trí</option>
                  <option value="savings">Tiết kiệm / Đầu tư</option>
                </select>
                <input
                  type="number"
                  placeholder="Hạn mức / tháng"
                  value={newCatLimit}
                  onChange={(e) => setNewCatLimit(e.target.value)}
                  className={`px-3 py-2.5 rounded-xl text-sm outline-none ${inputClass}`}
                />
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm">
                  + Thêm danh mục
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => {
                const spent = totals.byCategory[cat.id] || 0;
                const pct = cat.limit > 0 ? Math.min(100, Math.round((spent / cat.limit) * 100)) : 0;
                return (
                  <div key={cat.id} className={`rounded-2xl p-4 ${cardClass} space-y-2`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-full mr-2"
                          style={{ backgroundColor: GROUP_META[cat.group]?.color }}
                        />
                        <span className="font-semibold">{cat.name}</span>
                        <div className="text-xs opacity-60 ml-4">{GROUP_META[cat.group]?.label}</div>
                      </div>
                      <button
                        onClick={() => setCategories((prev) => prev.filter((c) => c.id !== cat.id))}
                        className="opacity-50 hover:opacity-100 hover:text-rose-500"
                        title="Xóa danh mục"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>Đã chi: {formatVND(spent)}</span>
                      <span>Trần: {formatVND(cat.limit)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-700/30 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: pct >= 90 ? '#ef4444' : GROUP_META[cat.group]?.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: AUTOMATION & GOALS */}
        {activeTab === 'automation' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className={`rounded-2xl p-5 space-y-4 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-bold flex items-center gap-2">
                  <Repeat className="w-5 h-5 text-blue-500" /> Giao dịch định kỳ
                </h2>
                <button
                  onClick={applyRecurringToMonth}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                >
                  Áp dụng cho {selectedMonth}
                </button>
              </div>

              <div className="space-y-2">
                {recurring.map((r) => (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between p-3 rounded-xl ${darkMode ? 'bg-slate-800/60' : 'bg-slate-100'}`}
                  >
                    <div>
                      <div className="font-semibold text-sm">{r.title}</div>
                      <div className="text-xs opacity-60">Ngày {r.day} hàng tháng</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`font-bold text-sm ${r.type === 'income' ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {r.type === 'income' ? '+' : '-'}{formatVND(r.amount)}
                      </span>
                      <button
                        onClick={() => setRecurring((prev) => prev.filter((item) => item.id !== r.id))}
                        className="opacity-50 hover:opacity-100 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newRecTitle.trim() || !Number(newRecAmount)) return;
                  setRecurring((prev) => [
                    ...prev,
                    { id: `rec_${Date.now()}`, title: newRecTitle.trim(), amount: Number(newRecAmount), type: newRecType, categoryId: newRecCat, day: 1 },
                  ]);
                  setNewRecTitle('');
                  setNewRecAmount('');
                }}
                className="grid grid-cols-2 gap-2 pt-2"
              >
                <input
                  type="text"
                  placeholder="Tên khoản định kỳ"
                  value={newRecTitle}
                  onChange={(e) => setNewRecTitle(e.target.value)}
                  className={`px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                  required
                />
                <input
                  type="number"
                  placeholder="Số tiền"
                  value={newRecAmount}
                  onChange={(e) => setNewRecAmount(e.target.value)}
                  className={`px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                  required
                />
                <select
                  value={newRecType}
                  onChange={(e) => setNewRecType(e.target.value)}
                  className={`px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                >
                  <option value="expense">Chi cố định</option>
                  <option value="income">Thu cố định</option>
                </select>
                <button type="submit" className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
                  + Thêm định kỳ
                </button>
              </form>
            </div>

            <div className={`rounded-2xl p-5 space-y-4 ${cardClass}`}>
              <h2 className="font-bold flex items-center gap-2">
                <Target className="w-5 h-5 text-purple-500" /> Mục tiêu tiết kiệm
              </h2>
              <div className="space-y-3">
                {goals.map((g) => {
                  const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
                  return (
                    <div key={g.id} className={`p-3.5 rounded-xl space-y-2 ${darkMode ? 'bg-slate-800/60' : 'bg-slate-100'}`}>
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-sm">{g.name}</span>
                        <span className="text-xs font-bold text-purple-500">{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-700/30 overflow-hidden">
                        <div className="h-full bg-purple-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span>
                          {formatVND(g.current)} / {formatVND(g.target)}
                        </span>
                        <button
                          onClick={() => contributeGoal(g.id, 500000)}
                          className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-semibold"
                        >
                          +500k
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddGoal} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Tên mục tiêu"
                  value={newGoalName}
                  onChange={(e) => setNewGoalName(e.target.value)}
                  className={`px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                  required
                />
                <input
                  type="number"
                  placeholder="Số tiền mục tiêu"
                  value={newGoalTarget}
                  onChange={(e) => setNewGoalTarget(e.target.value)}
                  className={`px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                  required
                />
                <button type="submit" className="px-3 py-2 rounded-xl bg-purple-600 text-white text-sm font-semibold">
                  + Thêm mục tiêu
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 4: HISTORY */}
        {activeTab === 'history' && (
          <div className={`rounded-2xl p-5 space-y-4 ${cardClass}`}>
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm kiếm ghi chú hoặc danh mục..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-9 pr-4 py-2 rounded-xl text-sm outline-none ${inputClass}`}
                />
              </div>
              <select
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value)}
                className={`px-3 py-2 rounded-xl text-sm outline-none ${inputClass}`}
              >
                <option value="all">Tất cả nhóm</option>
                <option value="essentials">Thiết yếu</option>
                <option value="lifestyle">Cá nhân / Giải trí</option>
                <option value="savings">Tiết kiệm / Đầu tư</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className={`text-xs uppercase ${darkMode ? 'text-slate-400 border-b border-slate-800' : 'text-slate-500 border-b border-slate-200'}`}>
                  <tr>
                    <th className="py-3 px-2">Ngày</th>
                    <th className="py-3 px-2">Ghi chú</th>
                    <th className="py-3 px-2">Danh mục</th>
                    <th className="py-3 px-2 text-right">Số tiền</th>
                    <th className="py-3 px-2 text-right">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/30">
                  {filteredTx.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center opacity-60">
                        Không có giao dịch nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredTx.map((t) => (
                      <tr key={t.id} className={darkMode ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}>
                        <td className="py-3 px-2 whitespace-nowrap opacity-80">{t.date}</td>
                        <td className="py-3 px-2 font-medium">{t.note}</td>
                        <td className="py-3 px-2 opacity-80">{categoryMap[t.categoryId]?.name || 'Khác'}</td>
                        <td className={`py-3 px-2 text-right font-bold whitespace-nowrap ${t.type === 'income' ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {t.type === 'income' ? '+' : '-'}{formatVND(t.amount)}
                        </td>
                        <td className="py-3 px-2 text-right">
                          <button onClick={() => handleDeleteTx(t.id)} className="opacity-50 hover:opacity-100 hover:text-rose-500">
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
