import { useState } from 'react'
import './App.css'

const makeIcon = (glyph: string) => function Icon({ size = 18 }: { size?: number }) {
  return <span style={{ width: size, height: size, display: 'grid', placeItems: 'center', fontSize: size * 0.8, lineHeight: 1 }}>{glyph}</span>
}

const Bell = makeIcon('!')
const Building2 = makeIcon('▦')
const ChevronDown = makeIcon('⌄')
const ChevronLeft = makeIcon('‹')
const CircleDollarSign = makeIcon('$')
const FileText = makeIcon('▤')
const LayoutDashboard = makeIcon('⊞')
const Menu = makeIcon('≡')
const Plus = makeIcon('+')
const Search = makeIcon('⌕')
const Settings = makeIcon('⚙')
const TrendingUp = makeIcon('↗')
const Users = makeIcon('♟')
const Wrench = makeIcon('⌁')
const X = makeIcon('×')

const navItems = [
  ['نظرة عامة', LayoutDashboard, true], ['العقارات', Building2, false],
  ['المستأجرون', Users, false], ['العقود', FileText, false],
  ['الصيانة', Wrench, false], ['الإيرادات', CircleDollarSign, false],
] as const

const properties = [
  ['برج النخيل', 'حي النزهة، الرياض', '24 وحدة', '92%', 'نشط'],
  ['مجمع الياسمين', 'الربوة، جدة', '18 وحدة', '78%', 'نشط'],
  ['فيلا الورد', 'العقيق، الرياض', '6 وحدات', '67%', 'صيانة'],
]

const payments = [
  ['أ.س', 'أحمد السعيد', 'برج النخيل - شقة 204', '18,500 ر.س', 'تم الدفع'],
  ['ن.م', 'نورة محمد', 'مجمع الياسمين - شقة 12', '12,000 ر.س', 'معلق'],
  ['خ.ع', 'خالد العتيبي', 'فيلا الورد - فيلا 3', '32,000 ر.س', 'تم الدفع'],
]

function App() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="app-shell" dir="rtl">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand-row"><span className="brand-mark"><Building2 size={20} /></span><strong>عقاري</strong><button className="icon-button close-menu" onClick={() => setMenuOpen(false)} aria-label="إغلاق"><X size={18} /></button></div>
        <nav className="nav-list">
          {navItems.map(([label, Icon, active]) => <button className={`nav-item ${active ? 'active' : ''}`} key={label}><Icon size={19} /><span>{label}</span>{label === 'الصيانة' && <b>6</b>}</button>)}
        </nav>
        <button className="nav-item sidebar-settings"><Settings size={19} /><span>الإعدادات</span></button>
      </aside>
      {menuOpen && <button className="menu-overlay" onClick={() => setMenuOpen(false)} aria-label="إغلاق القائمة" />}

      <main className="main-content">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setMenuOpen(true)} aria-label="فتح القائمة"><Menu size={21} /></button>
          <label className="search-box"><Search size={18} /><input placeholder="ابحث عن عقار، مستأجر أو عقد..." /><kbd>⌘ K</kbd></label>
          <div className="topbar-actions"><button className="icon-button notification" aria-label="الإشعارات"><Bell size={19} /><i /></button><button className="profile-button"><span className="avatar">س</span><span className="profile-copy"><strong>سارة العبدالله</strong><small>مديرة العقارات</small></span><ChevronDown size={15} /></button></div>
        </header>

        <div className="dashboard">
          <div className="page-heading"><div><p className="eyebrow">لوحة التحكم</p><h1>مرحبًا بعودتك، سارة</h1></div><button className="primary-button"><Plus size={18} />إضافة عقار</button></div>

          <section className="kpi-grid">
            <article className="kpi-card"><div className="kpi-top"><span className="kpi-icon green"><Building2 size={20} /></span><span className="trend positive"><TrendingUp size={13} /> 8.2%</span></div><p>إجمالي العقارات</p><strong>48</strong><small>+4 عقارات هذا العام</small></article>
            <article className="kpi-card"><div className="kpi-top"><span className="kpi-icon blue"><Users size={20} /></span><span className="trend positive"><TrendingUp size={13} /> 4.6%</span></div><p>الوحدات المؤجرة</p><strong>126</strong><small>من أصل 142 وحدة</small></article>
            <article className="kpi-card"><div className="kpi-top"><span className="kpi-icon orange"><CircleDollarSign size={20} /></span><span className="trend positive"><TrendingUp size={13} /> 12.5%</span></div><p>إيرادات الشهر</p><strong>286,400 <em>ر.س</em></strong><small>مقارنة بـ 254,000 ر.س</small></article>
            <article className="kpi-card"><div className="kpi-top"><span className="kpi-icon red"><Wrench size={20} /></span><span className="trend negative">3 عاجلة</span></div><p>طلبات الصيانة</p><strong>18</strong><small>6 جديدة هذا الأسبوع</small></article>
          </section>

          <section className="analytics-grid">
            <article className="panel revenue-panel"><div className="panel-heading"><div><p>الإيرادات الشهرية</p><strong>1,742,800 ر.س</strong></div><button>هذا العام <ChevronDown size={14} /></button></div><div className="chart-wrap"><div className="chart-y"><span>300K</span><span>200K</span><span>100K</span><span>0</span></div><div className="chart">{[38,51,44,62,55,70,64,76,68,83,78,91].map((height, index) => <div className="bar-column" key={index}><div className={index === 11 ? 'bar active' : 'bar'} style={{height: `${height}%`}} />{index % 2 === 0 && <span>{['ينا','فبر','مار','أبر','ماي','يون','يول','أغس','سبت','أكت','نوف','ديس'][index]}</span>}</div>)}</div></div></article>
            <article className="panel occupancy-panel"><div className="panel-heading"><p>نسبة الإشغال</p><button aria-label="المزيد"><ChevronLeft size={17} /></button></div><div className="donut-row"><div className="donut"><div><strong>89%</strong><span>إشغال</span></div></div><div className="legend"><p><i className="green-dot" /> مؤجرة <strong>126</strong></p><p><i className="gray-dot" /> شاغرة <strong>16</strong></p><p><i className="amber-dot" /> صيانة <strong>6</strong></p></div></div></article>
          </section>

          <section className="lower-grid">
            <article className="panel"><div className="panel-heading"><div><p>العقارات</p><span>آخر التحديثات</span></div><button className="text-button">عرض الكل <ChevronLeft size={15} /></button></div><div className="property-list">{properties.map((property) => <div className="property-row" key={property[0]}><div className="property-icon"><Building2 size={19} /></div><div className="property-copy"><strong>{property[0]}</strong><span>{property[1]}</span></div><div className="property-stat"><span>{property[2]}</span><strong>{property[3]}</strong></div><span className={`status ${property[4] === 'نشط' ? 'green' : 'amber'}`}>{property[4]}</span></div>)}</div></article>
            <article className="panel"><div className="panel-heading"><p>آخر المدفوعات</p><button className="text-button">عرض الكل <ChevronLeft size={15} /></button></div><div className="payment-list">{payments.map((payment) => <div className="payment-row" key={payment[1]}><span className="avatar payment-avatar">{payment[0]}</span><div className="payment-copy"><strong>{payment[1]}</strong><span>{payment[2]}</span></div><div className="payment-amount"><strong>{payment[3]}</strong><span className={payment[4] === 'معلق' ? 'pending' : 'paid'}>{payment[4]}</span></div></div>)}</div></article>
          </section>
        </div>
      </main>
    </div>
  )
}

export default App
