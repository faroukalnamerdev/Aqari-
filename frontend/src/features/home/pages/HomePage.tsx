import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  BuildingIcon,
  CheckCircleIcon,
  HomeIcon,
  LandIcon,
  ListIcon,
  MapIcon,
  PublicFooter,
  PublicNavbar,
  SearchIcon,
  SparklesIcon,
} from '@shared/components';
import { formatMoney } from '@shared/services/apiClient';
import '@shared/styles/publicTokens.css';
import type { PlatformSummary, PropertyCategory, PublicProperty } from '@shared/types';
import { PropertyCard, PropertyDetailModal } from '@features/search';
import {
  fetchFeaturedProperties,
  fetchPlatformSummary,
  fetchPropertyCategories,
  searchPublicProperties,
} from '@features/search/services';

function categoryIcon(type: string) {
  switch (type) {
    case 'LAND':
      return <LandIcon size={20} />;
    case 'OFFICE':
    case 'COMMERCIAL':
      return <BriefcaseIcon size={20} />;
    case 'VILLA':
    case 'DUPLEX':
    case 'TOWNHOUSE':
      return <HomeIcon size={20} />;
    default:
      return <BuildingIcon size={20} />;
  }
}

export function HomePage(): React.ReactElement {
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [type, setType] = useState('');
  const [purpose, setPurpose] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [bedrooms, setBedrooms] = useState('');

  const [featured, setFeatured] = useState<PublicProperty[]>([]);
  const [latest, setLatest] = useState<PublicProperty[]>([]);
  const [categories, setCategories] = useState<PropertyCategory[]>([]);
  const [summary, setSummary] = useState<PlatformSummary | null>(null);
  const [latestView, setLatestView] = useState<'list' | 'map'>('list');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<PublicProperty | null>(null);

  const loadHomepage = async () => {
    setLoading(true);
    setError(null);
    try {
      const [featRes, latestRes, catRes, sumRes] = await Promise.all([
        fetchFeaturedProperties(4),
        searchPublicProperties({ sort: 'newest', page: 1, limit: 6 }),
        fetchPropertyCategories(),
        fetchPlatformSummary(),
      ]);
      setFeatured(featRes);
      setLatest(latestRes.items);
      setCategories(catRes);
      setSummary(sumRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات الصفحة الرئيسية');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHomepage();
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city.trim()) params.set('city', city.trim());
    if (type) params.set('type', type);
    if (purpose) params.set('purpose', purpose);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (bedrooms) params.set('bedrooms', bedrooms);
    navigate(`/search${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const spotlight = featured[0] ?? latest[0] ?? null;

  return (
    <div dir="rtl">
      <PublicNavbar />

      <section className="aq-hero">
        <div className="aq-pub-container aq-hero-grid">
          <div>
            <span className="aq-badge gold">
              <CheckCircleIcon size={13} />
              عقارات منشورة ونشطة وموثقة
            </span>
            <h1>
              اكتشف عقارك المثالي
              <br />
              ببحث ذكي ودقيق
            </h1>
            <p className="aq-hero-sub">
              ابحث في الفلل والشقق والأراضي النشطة والمنشورة حسب المدينة والحي والسعر والمساحة، وتواصل مباشرة عبر الاستفسارات والرسائل.
            </p>

            <form className="aq-search-box-card" onSubmit={handleHeroSearch}>
              <div className="aq-search-main-row">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث عن عقار يناسب احتياجاتك..."
                />
                <button type="submit" className="aq-btn aq-btn-primary">
                  <SearchIcon size={16} />
                  ابحث الآن
                </button>
              </div>

              <div className="aq-search-filters-row">
                <div className="aq-mini-field">
                  <label htmlFor="h-city">المدينة</label>
                  <input
                    id="h-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="جميع المدن"
                  />
                </div>
                <div className="aq-mini-field">
                  <label htmlFor="h-type">نوع العقار</label>
                  <select id="h-type" value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="">الكل</option>
                    <option value="VILLA">فيلا</option>
                    <option value="APARTMENT">شقة</option>
                    <option value="DUPLEX">دوبلكس</option>
                    <option value="LAND">أرض</option>
                    <option value="OFFICE">مكتب</option>
                  </select>
                </div>
                <div className="aq-mini-field">
                  <label htmlFor="h-purpose">الغرض</label>
                  <select
                    id="h-purpose"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                  >
                    <option value="">للبيع أو للإيجار</option>
                    <option value="SALE">للبيع</option>
                    <option value="RENT">للإيجار</option>
                  </select>
                </div>
                <div className="aq-mini-field">
                  <label htmlFor="h-min">أقل سعر (ر.س)</label>
                  <input
                    id="h-min"
                    type="number"
                    min={0}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="من"
                  />
                </div>
                <div className="aq-mini-field">
                  <label htmlFor="h-max">أعلى سعر / الغرف</label>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <input
                      id="h-max"
                      type="number"
                      min={0}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder="إلى"
                      style={{ width: '58%' }}
                    />
                    <select
                      aria-label="عدد الغرف"
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                      style={{ width: '42%' }}
                    >
                      <option value="">غرف</option>
                      <option value="2">2+</option>
                      <option value="3">3+</option>
                      <option value="4">4+</option>
                      <option value="5">5+</option>
                    </select>
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="aq-quick-chip"
                    onClick={() => navigate('/search?city=الرياض&type=VILLA&bedrooms=4')}
                  >
                    فيلا في الرياض 4+ غرف
                  </button>
                  <button
                    type="button"
                    className="aq-quick-chip"
                    onClick={() => navigate('/search?city=جدة&type=APARTMENT')}
                  >
                    شقق في جدة
                  </button>
                </div>
                <span style={{ color: 'var(--aq-teal)', fontWeight: 600 }}>
                  ● عرض العقارات المنشورة والنشطة فقط
                </span>
              </div>
            </form>
          </div>

          <div className="aq-hero-visual">
            {spotlight?.imageUrl ? (
              <img src={spotlight.imageUrl} alt={spotlight.title} />
            ) : (
              <BuildingIcon
                size={96}
                className="aq-hero-fallback-icon"
              />
            )}
            {spotlight && (
              <div className="aq-hero-spotlight">
                <div>
                  <span style={{ fontSize: 11.5, color: 'var(--aq-text-muted)' }}>
                    عقار مميز منشور
                  </span>
                  <strong style={{ display: 'block', fontSize: 14.5 }}>{spotlight.title}</strong>
                  <span style={{ fontSize: 12, color: 'var(--aq-text-muted)' }}>
                    {spotlight.city}
                    {spotlight.district ? `، ${spotlight.district}` : ''}
                  </span>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <strong style={{ fontSize: 16, color: 'var(--aq-navy)' }}>
                    {formatMoney(spotlight.price, spotlight.currency)}
                  </strong>
                  <button
                    type="button"
                    className="aq-btn aq-btn-outline aq-btn-sm"
                    style={{ marginTop: 6 }}
                    onClick={() => setSelectedProperty(spotlight)}
                  >
                    التفاصيل
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="aq-pub-container">
        {error && (
          <div className="aq-banner error" role="alert" style={{ marginTop: 20 }}>
            <span>{error}</span>
            <button type="button" className="aq-btn aq-btn-outline aq-btn-sm" onClick={() => void loadHomepage()}>
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* Platform Statistics driven by real DB counts */}
        <section className="aq-stats-grid" aria-label="إحصائيات المنصة">
          <article className="aq-stat-card">
            <strong>{summary?.publishedCount ?? 0}</strong>
            <span>عقار نشط ومنشور</span>
          </article>
          <article className="aq-stat-card">
            <strong>{summary?.citiesCount ?? 0}</strong>
            <span>مدن متاحة حالياً</span>
          </article>
          <article className="aq-stat-card">
            <strong>{summary?.activeBrokersCount ?? 0}</strong>
            <span>وسيط عقاري مسجل</span>
          </article>
          <article className="aq-stat-card">
            <strong>{summary?.totalInquiriesCount ?? 0}</strong>
            <span>استفسار مسجل عبر المنصة</span>
          </article>
        </section>

        {/* Featured Properties */}
        <section className="aq-sec">
          <div className="aq-sec-head">
            <div>
              <h2>العقارات المميزة</h2>
              <p>عقارات منشورة ومختارة للعرض في الواجهة الرئيسية</p>
            </div>
            <Link
              to="/search"
              className="aq-btn aq-btn-outline aq-btn-sm"
            >
              استعراض جميع العقارات
              <ArrowLeftIcon size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="aq-card aq-empty">جاري تحميل العقارات المميزة...</div>
          ) : featured.length === 0 ? (
            <div className="aq-card aq-empty">لا توجد عقارات مميزة منشورة حالياً.</div>
          ) : (
            <div className="aq-prop-grid-2">
              {featured.slice(0, 2).map((prop) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  tall
                  onSelect={setSelectedProperty}
                />
              ))}
            </div>
          )}
        </section>

        {/* Latest Properties */}
        <section className="aq-sec">
          <div className="aq-sec-head">
            <div>
              <h2>
                أحدث العقارات{' '}
                <span className="aq-badge closed">{latest.length}</span>
              </h2>
              <p>تُعرض العقارات المنشورة والنشطة فقط في نتائج البحث العامة</p>
            </div>

            <div className="aq-toggle-group">
              <button
                type="button"
                className={`aq-toggle-btn ${latestView === 'list' ? 'active' : ''}`}
                onClick={() => setLatestView('list')}
              >
                <ListIcon size={14} />
                عرض القائمة
              </button>
              <button
                type="button"
                className={`aq-toggle-btn ${latestView === 'map' ? 'active' : ''}`}
                onClick={() => setLatestView('map')}
              >
                <MapIcon size={14} />
                عرض الخريطة
              </button>
            </div>
          </div>

          {latestView === 'map' ? (
            <div className="aq-card aq-empty">
              عرض الخريطة التفاعلية غير مربوط حالياً بواجهة خرائط خارجية. استخدم عرض القائمة أو صفحة البحث.
            </div>
          ) : loading ? (
            <div className="aq-card aq-empty">جاري تحميل أحدث العقارات...</div>
          ) : latest.length === 0 ? (
            <div className="aq-card aq-empty">لا توجد عقارات منشورة حالياً.</div>
          ) : (
            <div className="aq-prop-grid-3">
              {latest.map((prop) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  onSelect={setSelectedProperty}
                />
              ))}
            </div>
          )}
        </section>

        {/* Categories */}
        <section className="aq-sec">
          <div className="aq-sec-head">
            <div>
              <h2>فئات العقارات</h2>
              <p>تصفح العقارات النشطة حسب التصنيف المعماري والاستثماري</p>
            </div>
          </div>

          <div className="aq-cat-grid">
            {categories.map((cat) => (
              <Link
                key={cat.type}
                to={`/search?type=${cat.type}`}
                className="aq-cat-card"
              >
                <span className="aq-cat-icon">{categoryIcon(cat.type)}</span>
                <strong>{cat.labelAr}</strong>
                <span>{cat.count} عقار</span>
              </Link>
            ))}
          </div>
        </section>

        {/* CTA Banner */}
        <section className="aq-cta-banner">
          <div>
            <span style={{ fontSize: 12, color: '#99f6e4', fontWeight: 600 }}>
              خدمة الاستفسار والتقييم
            </span>
            <h3>هل تبحث عن تفاصيل أو ترغب في معاينة عقار؟</h3>
            <p>
              تواصل مباشرة مع المالك أو الوسيط عبر نظام الاستفسارات والرسائل الموثق داخل المنصة.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/search" className="aq-btn aq-btn-light">
              <SparklesIcon size={15} />
              ابدأ البحث الآن
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />

      <PropertyDetailModal
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
      />
    </div>
  );
}
