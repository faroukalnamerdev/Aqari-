/**
 * Feature: ai-valuation — hooks/
 */
import { useCallback, useEffect, useState } from 'react';
import {
  fetchValuationHistory,
  fetchValuationStatus,
  requestPropertyValuation,
} from '../services';
import type {
  ValuationEstimateResponse,
  ValuationFormErrors,
  ValuationFormValues,
  ValuationHistoryResponse,
  ValuationStatusResponse,
} from '../types';
import {
  buildValuationPayload,
  computePriceRangePercentages,
  validateValuationForm,
} from '../utils';

export {
  buildValuationPayload,
  computePriceRangePercentages,
  validateValuationForm,
};

export function useAiValuation() {
  const [status, setStatus] = useState<ValuationStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<ValuationEstimateResponse | null>(null);

  const [history, setHistory] = useState<ValuationHistoryResponse | null>(null);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyPage, setHistoryPage] = useState<number>(1);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const data = await fetchValuationStatus();
      setStatus(data);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : 'تعذر التحقق من حالة خدمة التقييم حالياً.',
      );
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (page = 1) => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const data = await fetchValuationHistory(page, 10);
      setHistory(data);
      setHistoryPage(page);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : 'تعذر تحميل سجل التقييمات.',
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    void loadHistory(1);
  }, [loadStatus, loadHistory]);

  const submitValuation = useCallback(
    async (values: ValuationFormValues): Promise<ValuationFormErrors | null> => {
      const errors = validateValuationForm(values);
      if (Object.keys(errors).length > 0) {
        return errors;
      }

      setSubmitting(true);
      setSubmitError(null);
      try {
        const response = await requestPropertyValuation(
          buildValuationPayload(values),
        );
        setResult(response);
        if (response.persisted) {
          void loadHistory(1);
        }
        return null;
      } catch (err) {
        setSubmitError(
          err instanceof Error
            ? err.message
            : 'حدث خطأ أثناء إرسال طلب التقييم.',
        );
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [loadHistory],
  );

  return {
    status,
    statusLoading,
    statusError,
    submitting,
    submitError,
    result,
    history,
    historyLoading,
    historyError,
    historyPage,
    submitValuation,
    loadHistory,
    loadStatus,
    clearResult: () => setResult(null),
  };
}
