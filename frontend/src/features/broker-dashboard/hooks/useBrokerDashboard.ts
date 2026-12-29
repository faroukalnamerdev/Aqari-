import { useCallback, useEffect, useState } from 'react';
import type { InquiryStatus, PropertyStatus } from '@shared/types';
import {
  createBrokerProperty,
  fetchBrokerDashboard,
  fetchBrokerInquiries,
  fetchBrokerProfile,
  fetchBrokerProperties,
  fetchBrokerPropertyDetail,
  updateBrokerInquiryStatus,
  updateBrokerProfile,
  updateBrokerProperty,
} from '../services';
import type {
  BrokerDashboardStats,
  BrokerInquiry,
  BrokerProfile,
  BrokerProperty,
  BrokerPropertyDetail,
  SaveBrokerPropertyPayload,
  UpdateBrokerProfilePayload,
} from '../types';

export function useBrokerDashboard() {
  const [profile, setProfile] = useState<BrokerProfile | null>(null);
  const [stats, setStats] = useState<BrokerDashboardStats | null>(null);
  const [properties, setProperties] = useState<BrokerProperty[]>([]);
  const [propertiesTotal, setPropertiesTotal] = useState(0);
  const [inquiries, setInquiries] = useState<BrokerInquiry[]>([]);
  const [inquiriesTotal, setInquiriesTotal] = useState(0);

  const [propertySearch, setPropertySearch] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('ALL');
  const [inquirySearch, setInquirySearch] = useState('');
  const [inquiryFilter, setInquiryFilter] = useState('ALL');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, statsRes] = await Promise.all([
        fetchBrokerProfile(),
        fetchBrokerDashboard(),
      ]);
      setProfile(profileRes);
      setStats(statsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات لوحة الوسيط');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProperties = useCallback(async () => {
    try {
      const res = await fetchBrokerProperties({
        search: propertySearch,
        status: propertyFilter,
        limit: 50,
      });
      setProperties(res.items);
      setPropertiesTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل العقارات المُدارة');
    }
  }, [propertySearch, propertyFilter]);

  const loadInquiries = useCallback(async () => {
    try {
      const res = await fetchBrokerInquiries({
        search: inquirySearch,
        status: inquiryFilter,
        limit: 50,
      });
      setInquiries(res.items);
      setInquiriesTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل استفسارات العملاء');
    }
  }, [inquirySearch, inquiryFilter]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadOverview(), loadProperties(), loadInquiries()]);
  }, [loadOverview, loadProperties, loadInquiries]);

  const handleSaveProfile = useCallback(async (payload: UpdateBrokerProfilePayload) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updateBrokerProfile(payload);
      setProfile(updated);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر حفظ تعديلات ملف الوسيط';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const handleCreateProperty = useCallback(
    async (payload: SaveBrokerPropertyPayload) => {
      setSaving(true);
      setError(null);
      try {
        const created = await createBrokerProperty(payload);
        await Promise.all([loadProperties(), loadOverview()]);
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'تعذر إضافة العقار';
        setError(msg);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [loadOverview, loadProperties],
  );

  const handleUpdateProperty = useCallback(
    async (
      propertyId: string,
      payload: Partial<SaveBrokerPropertyPayload> & { status?: PropertyStatus },
    ) => {
      setSaving(true);
      setError(null);
      try {
        const updated = await updateBrokerProperty(propertyId, payload);
        await Promise.all([loadProperties(), loadOverview()]);
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'تعذر تحديث العقار';
        setError(msg);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [loadOverview, loadProperties],
  );

  const handleFetchPropertyDetail = useCallback(
    async (propertyId: string): Promise<BrokerPropertyDetail> => {
      return fetchBrokerPropertyDetail(propertyId);
    },
    [],
  );

  const handleUpdateInquiryStatus = useCallback(
    async (inquiryId: string, status: InquiryStatus) => {
      setSaving(true);
      setError(null);
      try {
        await updateBrokerInquiryStatus(inquiryId, status);
        await Promise.all([loadInquiries(), loadOverview()]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر تحديث حالة الاستفسار');
      } finally {
        setSaving(false);
      }
    },
    [loadInquiries, loadOverview],
  );

  return {
    profile,
    stats,
    properties,
    propertiesTotal,
    inquiries,
    inquiriesTotal,
    propertySearch,
    setPropertySearch,
    propertyFilter,
    setPropertyFilter,
    inquirySearch,
    setInquirySearch,
    inquiryFilter,
    setInquiryFilter,
    loading,
    saving,
    error,
    setError,
    refreshAll,
    handleSaveProfile,
    handleCreateProperty,
    handleUpdateProperty,
    handleFetchPropertyDetail,
    handleUpdateInquiryStatus,
  };
}
