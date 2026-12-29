import React from 'react';
import { InfoIcon, SparklesIcon, TrendingUpIcon } from '@shared/components';
import type { DemandInsightItem } from '../types';

interface AiDemandInsightsCardProps {
  insights: DemandInsightItem[];
  disclaimer?: string;
}

export function AiDemandInsightsCard({
  insights,
  disclaimer,
}: AiDemandInsightsCardProps): React.ReactElement {
  return (
    <section className="aq-card aq-ai-panel" aria-label="رؤى الطلب السوقي بالذكاء الاصطناعي">
      <div className="aq-section-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            className="aq-kpi-icon teal"
            style={{ background: 'var(--aq-teal)', color: '#fff' }}
          >
            <SparklesIcon size={18} />
          </span>
          <div>
            <h3>رؤى الطلب السوقي (AI)</h3>
            <p>تحليل تفاعل المشترين حسب المشاريع</p>
          </div>
        </div>
        <span className="aq-badge ai">
          <InfoIcon size={12} />
          تقدير استرشادي فقط
        </span>
      </div>

      {insights.length === 0 ? (
        <div className="aq-empty" style={{ padding: '18px 10px' }}>
          أضف مشاريعك لتظهر مؤشرات الطلب المسجلة عليها.
        </div>
      ) : (
        <div className="aq-inquiry-list">
          {insights.map((item) => (
            <div key={item.id} className="aq-ai-item">
              <div>
                <span className="aq-row-title">{item.title}</span>
                <span className="aq-row-sub">{item.subtitle}</span>
              </div>
              <span className="aq-badge ai">
                <TrendingUpIcon size={13} />
                {item.demandGrowthLabel}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="aq-banner teal" style={{ marginTop: 14, fontSize: 12 }}>
        <span>
          {disclaimer ||
            'تنبيه: هذه الأرقام والمؤشرات هي تقديرات استرشادية مبنية على بيانات المنصة والذكاء الاصطناعي فقط، ولا تمثل توقعاً مضموناً للمبيعات أو التزاماً مالياً.'}
        </span>
      </div>
    </section>
  );
}
