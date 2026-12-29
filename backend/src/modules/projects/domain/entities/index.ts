export type ProjectStatusType =
  | 'PLANNING'
  | 'DRAFT'
  | 'PENDING'
  | 'ACTIVE'
  | 'UNDER_CONSTRUCTION'
  | 'READY'
  | 'SOLD_OUT'
  | 'REJECTED'
  | 'INACTIVE'
  | 'ARCHIVED';

export interface DevelopmentProjectEntity {
  id: string;
  code: string;
  developerId: string;
  name: string;
  location: string;
  city: string;
  district: string | null;
  imageUrl: string | null;
  description: string | null;
  status: ProjectStatusType;
  reviewNotes: string | null;
  totalUnits: number;
  availableUnits: number;
  startingPrice: number | null;
  completionDate: string | null;
  isFeatured: boolean;
  propertyCount: number;
  publishedPropertyCount?: number;
  createdAt: string;
  updatedAt: string;
}
