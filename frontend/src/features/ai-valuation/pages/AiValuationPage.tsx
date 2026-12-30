import React from 'react';
import {
  ValuationForm,
  ValuationHistoryList,
  ValuationResultCard,
} from '../components';
import { useAiValuation } from '../hooks';
import { AI_VALUATION_DISCLAIMER } from '../types';
import '../styles/aiValuation.css';

export function AiValuationPage(): React.ReactElement {
  const {
    status,
    statusLoading,
    statusError,
    submitting,
    submitError,
    result,
    history,
    historyLoading,
    historyError,
    submitValuation,
    loadHistory,
    clearResult,
  } = useAiValuation();

  return (
    <main className="val-page">
      <header className="val-header">
        <div>
          <h1 className="val-title">التقييم العقاري بالذكاء الاصطناعي</h1>
          <p className="val-subtitle">
            احصل على تقدير استرشادي لقيمة العقار بناءً على خصائصه وموقعه ومقارنته
            بالسوق عند توفر مزوّد التقييم.
          </p>
        </div>

        {!statusLoading && status && (
          <span
            className={`val-status-pill ${
              status.configured
                ? 'val-status-pill--connected'
                : 'val-status-pill--unconfigured'
            }`}
          >
            {status.configured
              ? 'مزوّد التقييم متصل'
              : 'مزوّد التقييم غير مهيأ بعد'}
          </span>
        )}
      </header>

      <div className="val-disclaimer" role="note" aria-label="تنبيه هام">
        <span>⚠</span>
        <span>{status?.disclaimer || AI_VALUATION_DISCLAIMER}</span>
      </div>

      {statusError && (
        <div className="val-alert val-alert--error" role="alert">
          تعذر التحقق من حالة خدمة التقييم: {statusError}
        </div>
      )}

      <div className="val-grid">
        <ValuationForm
          submitting={submitting}
          onSubmit={submitValuation}
          onResetResult={clearResult}
        />
        <ValuationResultCard
          result={result}
          submitting={submitting}
          submitError={submitError}
        />
      </div>

      <ValuationHistoryList
        history={history}
        loading={historyLoading}
        error={historyError}
        onPageChange={(page) => void loadHistory(page)}
        onRefresh={() => void loadHistory(history?.page ?? 1)}
      />
    </main>
  );
}
