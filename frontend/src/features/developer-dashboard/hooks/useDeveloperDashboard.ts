import { useCallback, useEffect, useState } from 'react';
import type { InquiryStatus, ProjectStatus } from '@shared/types';
import {
  addPropertyToProject,
  createProject,
  deleteProject,
  fetchDeveloperDashboard,
  fetchDeveloperInquiries,
  fetchDeveloperProfile,
  fetchManagedProjectProperties,
  fetchMyProjects,
  fetchProjectInquiries,
  removePropertyFromProject,
  updateDeveloperInquiryStatus,
  updateDeveloperProfile,
  updateProject,
  updateProjectStatus,
} from '../services';
import type {
  AddProjectPropertyPayload,
  DeveloperDashboardStats,
  DeveloperInquiry,
  DeveloperProfile,
  DevelopmentProject,
  ProjectProperty,
  SaveProjectPayload,
  UpdateDeveloperProfilePayload,
} from '../types';

export function useDeveloperDashboard() {
  const [profile, setProfile] = useState<DeveloperProfile | null>(null);
  const [stats, setStats] = useState<DeveloperDashboardStats | null>(null);
  const [projects, setProjects] = useState<DevelopmentProject[]>([]);
  const [projectsTotal, setProjectsTotal] = useState(0);
  const [inquiries, setInquiries] = useState<DeveloperInquiry[]>([]);
  const [inquiriesTotal, setInquiriesTotal] = useState(0);

  const [projectSearch, setProjectSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('ALL');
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
        fetchDeveloperProfile(),
        fetchDeveloperDashboard(),
      ]);
      setProfile(profileRes);
      setStats(statsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات لوحة المطور');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProjects = useCallback(async () => {
    try {
      const res = await fetchMyProjects({
        search: projectSearch,
        status: projectFilter,
        limit: 50,
      });
      setProjects(res.items);
      setProjectsTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل قائمة المشاريع');
    }
  }, [projectSearch, projectFilter]);

  const loadInquiries = useCallback(async () => {
    try {
      const res = await fetchDeveloperInquiries({
        search: inquirySearch,
        status: inquiryFilter,
        limit: 50,
      });
      setInquiries(res.items);
      setInquiriesTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل استفسارات المشترين');
    }
  }, [inquirySearch, inquiryFilter]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadOverview(), loadProjects(), loadInquiries()]);
  }, [loadOverview, loadProjects, loadInquiries]);

  const handleSaveProfile = useCallback(async (payload: UpdateDeveloperProfilePayload) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updateDeveloperProfile(payload);
      setProfile(updated);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحديث ملف المطور';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const handleCreateProject = useCallback(
    async (payload: SaveProjectPayload) => {
      setSaving(true);
      setError(null);
      try {
        const created = await createProject(payload);
        await Promise.all([loadProjects(), loadOverview()]);
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'تعذر إنشاء المشروع';
        setError(msg);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [loadOverview, loadProjects],
  );

  const handleUpdateProject = useCallback(
    async (projectId: string, payload: Partial<SaveProjectPayload>) => {
      setSaving(true);
      setError(null);
      try {
        const updated = await updateProject(projectId, payload);
        await Promise.all([loadProjects(), loadOverview()]);
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'تعذر تحديث المشروع';
        setError(msg);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [loadOverview, loadProjects],
  );

  const handleChangeProjectStatus = useCallback(
    async (projectId: string, status: ProjectStatus) => {
      setSaving(true);
      setError(null);
      try {
        await updateProjectStatus(projectId, status);
        await Promise.all([loadProjects(), loadOverview()]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر تغيير حالة المشروع');
      } finally {
        setSaving(false);
      }
    },
    [loadOverview, loadProjects],
  );

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      setSaving(true);
      setError(null);
      try {
        await deleteProject(projectId);
        await Promise.all([loadProjects(), loadOverview()]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر حذف المشروع');
      } finally {
        setSaving(false);
      }
    },
    [loadOverview, loadProjects],
  );

  const handleLoadProjectDetails = useCallback(
    async (
      projectId: string,
    ): Promise<{ properties: ProjectProperty[]; inquiries: DeveloperInquiry[] }> => {
      const [propsRes, inqRes] = await Promise.all([
        fetchManagedProjectProperties(projectId),
        fetchProjectInquiries(projectId),
      ]);
      return { properties: propsRes, inquiries: inqRes };
    },
    [],
  );

  const handleAddProjectProperty = useCallback(
    async (projectId: string, payload: AddProjectPropertyPayload) => {
      setSaving(true);
      setError(null);
      try {
        const created = await addPropertyToProject(projectId, payload);
        await Promise.all([loadProjects(), loadOverview()]);
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'تعذر إضافة الوحدة للمشروع';
        setError(msg);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [loadOverview, loadProjects],
  );

  const handleRemoveProjectProperty = useCallback(
    async (projectId: string, propertyId: string) => {
      setSaving(true);
      setError(null);
      try {
        await removePropertyFromProject(projectId, propertyId);
        await Promise.all([loadProjects(), loadOverview()]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر إزالة الوحدة من المشروع');
      } finally {
        setSaving(false);
      }
    },
    [loadOverview, loadProjects],
  );

  const handleUpdateInquiryStatus = useCallback(
    async (inquiryId: string, status: InquiryStatus) => {
      setSaving(true);
      setError(null);
      try {
        await updateDeveloperInquiryStatus(inquiryId, status);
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
    projects,
    projectsTotal,
    inquiries,
    inquiriesTotal,
    projectSearch,
    setProjectSearch,
    projectFilter,
    setProjectFilter,
    inquirySearch,
    setInquirySearch,
    inquiryFilter,
    setInquiryFilter,
    loading,
    saving,
    error,
    refreshAll,
    handleSaveProfile,
    handleCreateProject,
    handleUpdateProject,
    handleChangeProjectStatus,
    handleDeleteProject,
    handleLoadProjectDetails,
    handleAddProjectProperty,
    handleRemoveProjectProperty,
    handleUpdateInquiryStatus,
  };
}
