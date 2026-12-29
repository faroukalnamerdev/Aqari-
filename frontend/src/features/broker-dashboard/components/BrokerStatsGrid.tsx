import React from 'react';
import { BuildingIcon, CheckCircleIcon, ClockIcon, HourglassIcon } from '@shared/components';
import type { BrokerDashboardStats } from '../types';

interface BrokerStatsGridProps {
  stats: BrokerDashboardStats | null;
}

export function BrokerStatsGrid({ stats }: BrokerStatsGridProps): React.ReactElement {
  return (
    <section className="aq-kpi-grid" aria-label="مؤشرات أداء الوسيط">
      <article className="aq-kpi-card">
        <div className="aq-kpi-top">
          <span className="aq-kpi-label">العقارات المُدارة</span>
          <span className="aq-kpi-icon navy">
            <BuildingIcon size={18} />
          </span>
        </div>
        <div className="aq-kpi-bottom">
          <span className="aq-kpi-value">{stats?.managedProperties ?? 0}</span>
          <span className="aq-kpi-sub teal">
            {stats?.activeClients ?? 0} عميل نشط
          </span>
        </div>
      </article>

      <article className="aq-kpi-card">
        <div className="aq-kpi-top">
          <span className="aq-kpi-label">العقارات المنشورة</span>
          <span className="aq-kpi-icon teal">
            <CheckCircleIcon size={18} />
          </span>
        </div>
        <div className="aq-kpi-bottom">
          <span className="aq-kpi-value">{stats?.publishedListings ?? 0}</span>
          <span className="aq-kpi-sub">
            {stats ? `${stats.publishedRate}% نشط` : '0% نشط'}
          </span>
        </div>
      </article>

      <article className="aq-kpi-card">
        <div className="aq-kpi-top">
          <span className="aq-kpi-label">قيد المراجعة</span>
          <span className="aq-kpi-icon amber">
            <HourglassIcon size={18} />
          </span>
        </div>
        <div className="aq-kpi-bottom">
          <span className="aq-kpi-value">{stats?.pendingReview ?? 0}</span>
          <span className="aq-kpi-sub">بانتظار التحقق</span>
        </div>
      </article>

      <article className="aq-kpi-card">
        <div className="aq-kpi-top">
          <span className="aq-kpi-label">إجمالي الاستفسارات</span>
          <span className="aq-kpi-icon navy">
            <ClockIcon size={18} />
          </span>
        </div>
        <div className="aq-kpi-bottom">
          <span className="aq-kpi-value">{stats?.totalInquiries ?? 0}</span>
          <span className="aq-kpi-sub teal">
            {stats?.activeInquiries ?? 0} بانتظار الرد
          </span>
        </div>
      </article>
    </section>
  );
}
