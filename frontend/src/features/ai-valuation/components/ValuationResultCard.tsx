import React from 'react';
import { computePriceRangePercentages } from '../hooks';
import {
  AI_VALUATION_DISCLAIMER,
  type ValuationEstimateResponse,
} from '../types';

export interface ValuationResultCardProps {
  result: ValuationEstimateResponse | null;
  submitting: boolean;
  submitError: string | null;
}

function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString('ar-EG')} ${currency}`;
  }
}

function getImpactLabel(impact: 'positive' | 'negative' | 'neutral'): string {
  if (impact === 'positive') return 'تأثير إيجابي';
  if (impact === 'negative') return 'تأثير سلبي';
  return 'محايد';
}

function getConfidenceText(label: string | null): string {
  if (label === 'high') return 'ثقة عالية';
  if (label === 'medium') return 'ثقة متوسطة';
  if (label === 'low') return 'ثقة منخفضة';
  return 'غير محدد';
}

export function ValuationResultCard({
  result,
  submitting,
  submitError,
}: ValuationResultCardProps): React.ReactElement {
  return (
    <div className="val-card" aria-live="polite">
      <h2 className="val-card-title">نتيجة التقييم التقديري</h2>

      {submitError && (
        <div className="val-alert val-alert--error" role="alert">
          {submitError}
        </div>
      )}

      {submitting && (
        <div className="val-empty">جاري معالجة طلب التقييم...</div>
      )}

      {!submitting && !result && !submitError && (
        <div className="val-empty">
          أدخل بيانات العقار في النموذج ثم اضغط على «احصل على التقييم التقديري»
          لعرض النتيجة والعوامل المؤثرة ومقارنة السوق.
        </div>
      )}

      {!submitting && result && (
        <>
          <div className="val-alert val-alert--warning" role="note">
            {result.disclaimer || AI_VALUATION_DISCLAIMER}
          </div>

          {result.providerStatus === 'UNCONFIGURED' ? (
            <div>
              <h3 className="val-section-title">
                محرك التقييم الذكي غير مهيأ حالياً
              </h3>
              <p className="val-subtitle">
                {result.missingIntegration?.reason ??
                  'لا يوجد نموذج ذكاء اصطناعي أو خدمة تقييم خارجية متصلة حالياً. لا يتم اختلاق أي أسعار أو بيانات سوقية وهمية.'}
              </p>

              {result.missingIntegration && (
                <ul className="val-integration-list">
                  <li>
                    <strong>المتغيرات المطلوبة:</strong>{' '}
                    <code>{result.missingIntegration.requiredEnvVars.join(', ')}</code>
                  </li>
                  <li>
                    <strong>نقطة النهاية المتوقعة:</strong>{' '}
                    <code>{result.missingIntegration.expectedEndpoint}</code>
                  </li>
                  <li>
                    <strong>الحقول المتوقعة في الاستجابة:</strong>{' '}
                    {result.missingIntegration.expectedResponseFields.join('، ')}
                  </li>
                </ul>
              )}

              {result.persisted && (
                <p className="val-subtitle" style={{ marginTop: '0.85rem' }}>
                  تم حفظ طلب التقييم في سجلك بنجاح بانتظار ربط مزوّد التقييم.
                </p>
              )}
            </div>
          ) : (
            <>
              {result.estimatedPrice !== null && (
                <div className="val-price-hero">
                  <div className="val-price-label">القيمة التقديرية</div>
                  <div className="val-price-value">
                    {formatMoney(result.estimatedPrice, result.currency)}
                  </div>

                  {result.minEstimatedPrice !== null &&
                    result.maxEstimatedPrice !== null && (
                      <div className="val-range">
                        <div className="val-range-track">
                          <div
                            className="val-range-marker"
                            style={{
                              left: `${
                                computePriceRangePercentages(
                                  result.estimatedPrice,
                                  result.minEstimatedPrice,
                                  result.maxEstimatedPrice,
                                ).markerPercent
                              }%`,
                            }}
                            title="التقدير المتوسط"
                          />
                        </div>
                        <div className="val-range-labels">
                          <span>
                            الأدنى:{' '}
                            {formatMoney(result.minEstimatedPrice, result.currency)}
                          </span>
                          <span>
                            الأعلى:{' '}
                            {formatMoney(result.maxEstimatedPrice, result.currency)}
                          </span>
                        </div>
                      </div>
                    )}
                </div>
              )}

              {result.confidenceScore !== null && (
                <div className="val-section-block">
                  <div className="val-bar-meta">
                    <span className="val-section-title" style={{ margin: 0 }}>
                      مؤشر الثقة
                    </span>
                    <span>
                      {result.confidenceScore}% ({getConfidenceText(result.confidenceLabel)})
                    </span>
                  </div>
                  <div
                    className="val-confidence-track"
                    role="progressbar"
                    aria-valuenow={result.confidenceScore}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="val-confidence-fill"
                      style={{ width: `${Math.min(100, Math.max(0, result.confidenceScore))}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="val-section-block">
                <h3 className="val-section-title">العوامل المؤثرة في التقدير</h3>
                {result.factors.length === 0 ? (
                  <p className="val-subtitle">
                    لم يقم مزوّد التقييم بإرجاع تفاصيل العوامل المؤثرة لهذا الطلب.
                  </p>
                ) : (
                  <ul className="val-factor-list">
                    {result.factors.map((factor, index) => (
                      <li
                        key={`${factor.name}-${index}`}
                        className="val-factor-item"
                      >
                        <div>
                          <strong>{factor.name}</strong>
                          {factor.description && (
                            <div className="val-subtitle" style={{ fontSize: '0.78rem' }}>
                              {factor.description}
                            </div>
                          )}
                        </div>
                        <span className={`val-badge val-badge--${factor.impact}`}>
                          {getImpactLabel(factor.impact)}
                          {factor.weight !== undefined ? ` (${factor.weight}%)` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="val-section-block">
                <h3 className="val-section-title">مقارنة السوق</h3>
                {result.marketComparison.length === 0 ? (
                  <p className="val-subtitle">
                    لا توجد بيانات مقارنة سوقية متاحة لهذا التقييم حالياً.
                  </p>
                ) : (
                  (() => {
                    const chartItems = [
                      ...(result.estimatedPrice !== null
                        ? [
                            {
                              label: 'تقييم العقار الحالي',
                              price: result.estimatedPrice,
                              currency: result.currency,
                              isSubject: true,
                            },
                          ]
                        : []),
                      ...result.marketComparison.map((item) => ({
                        label: item.label,
                        price: item.price,
                        currency: item.currency,
                        isSubject: false,
                      })),
                    ];
                    const maxVal = Math.max(
                      ...chartItems.map((item) => item.price),
                      1,
                    );
                    return (
                      <div className="val-bar-chart" aria-label="رسم مقارنة السوق">
                        {chartItems.map((item, idx) => (
                          <div key={`${item.label}-${idx}`} className="val-bar-row">
                            <div className="val-bar-meta">
                              <span>{item.label}</span>
                              <strong>
                                {formatMoney(item.price, item.currency)}
                              </strong>
                            </div>
                            <div className="val-bar-track">
                              <div
                                className={`val-bar-fill ${
                                  item.isSubject ? 'val-bar-fill--subject' : ''
                                }`}
                                style={{
                                  width: `${Math.max(4, (item.price / maxVal) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()
                )}
              </div>

              {(result.providerName || result.modelVersion) && (
                <div className="val-section-block">
                  <p className="val-subtitle" style={{ fontSize: '0.78rem' }}>
                    المزوّد: {result.providerName ?? 'غير محدد'}
                    {result.modelVersion ? ` • الإصدار: ${result.modelVersion}` : ''}
                  </p>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
