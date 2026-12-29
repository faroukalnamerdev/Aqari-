import React from 'react';
import { BuildingIcon, CheckCircleIcon, LayersIcon, MessageIcon } from '@shared/components';
import type { DeveloperDashboardStats } from '../types';

interface DeveloperStatsGridProps {
  stats: DeveloperDashboardStats | null;
}

export function DeveloperStatsGrid({ stats }: DeveloperStatsGridProps): React.ReactElement {
  return (
    <section className="aq-kpi-grid" aria-label="إحصائيات المطور العقاري">
      <article className="aq-kpi-card">
        <div className="aq-kpi-top">
          <span className="aq-kpi-label">إجمالي المشاريع</span>
          <span className="aq-kpi-icon navy">
            <BuildingIcon size={18} />
          </span>
        </div>
        <div className="aq-kpi-bottom">
          <span className="aq-kpi-value">{stats?.totalProjects ?? 0}</span>
          <span className="aq-kpi-sub">
            {stats?.underConstructionProjects ?? 0} قيد الإنشاء
          </span>
        </div>
      </article>

      <article className="aq-kpi-card">
        <div className="aq-kpi-top">
          <span className="aq-kpi-label">إجمالي الوحدات والعقارات</span>
          <span className="aq-kpi-icon navy">
            <LayersIcon size={18} />
          </span>
        </div>
        <div className="aq-kpi-bottom">
          <span className="aq-kpi-value">{stats?.totalProperties ?? 0}</span>
          <span className="aq-kpi-sub">
            {stats?.availableUnits ?? 0} وحدة متاحة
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
          <span className="aq-kpi-value">{stats?.publishedProperties ?? 0}</span>
          <span className="aq-kpi-sub teal">
            {stats ? `${stats.publishedRate}% منشور` : '0% منشور'}
          </span>
        </div>
      </article>

      <article className="aq-kpi-card">
        <div className="aq-kpi-top">
          <span className="aq-kpi-label">الاستفسارات الواردة</span>
          <span className="aq-kpi-icon amber">
            <MessageIcon size={18} />
          </span>
        </div>
        <div className="aq-kpi-bottom">
          <span className="aq-kpi-value">{stats?.totalInquiries ?? 0}</span>
          <span className="aq-kpi-sub teal">
            +{stats?.todayInquiries ?? 0} اليوم
          </span>
        </div>
      </article>
    </section>
  );
}
