import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ProjectStatus, PropertyType } from '@prisma/client';
import { ProjectsService } from './projects.service';
import { ProjectsRepository } from '../infrastructure/repositories';
import { DevelopersService } from '../../developers/application/developers.service';

describe('ProjectsService', () => {
  const devUser = { id: 'user-dev-1', email: 'dev@aqari.local', role: 'DEVELOPER' };
  const otherDevUser = { id: 'user-dev-2', email: 'dev2@aqari.local', role: 'DEVELOPER' };

  const baseProject = {
    id: 'proj-1',
    code: 'DEV-9812',
    developerId: 'dev-1',
    name: 'ضاحية النرجس السكنية',
    location: 'شمال الرياض',
    city: 'الرياض',
    district: 'حي النرجس',
    imageUrl: null,
    description: 'Townhouse project',
    status: ProjectStatus.DRAFT,
    reviewNotes: null,
    totalUnits: 40,
    availableUnits: 24,
    startingPrice: 1750000,
    completionDate: null,
    isFeatured: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    developer: {
      id: 'dev-1',
      userId: 'user-dev-1',
      companyName: 'Najd',
      user: { id: 'user-dev-1', fullName: 'خالد', email: 'dev@aqari.local' },
    },
    _count: { properties: 5, inquiries: 12 },
  };

  let repo: jest.Mocked<ProjectsRepository>;
  let developersService: jest.Mocked<DevelopersService>;
  let service: ProjectsService;

  beforeEach(() => {
    repo = {
      findById: jest.fn(),
      listPublic: jest.fn(),
      listByDeveloper: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      listProjectProperties: jest.fn(),
      findPropertyById: jest.fn(),
      createPropertyInProject: jest.fn(),
      linkExistingProperty: jest.fn(),
      updateProjectProperty: jest.fn(),
      unlinkPropertyFromProject: jest.fn(),
      listProjectInquiries: jest.fn(),
    } as unknown as jest.Mocked<ProjectsRepository>;

    developersService = {
      ensureMyDeveloperProfile: jest.fn().mockResolvedValue({ id: 'dev-1', userId: 'user-dev-1' }),
    } as unknown as jest.Mocked<DevelopersService>;

    service = new ProjectsService(repo, developersService);
  });

  it('rejects creating project when availableUnits > totalUnits', async () => {
    await expect(
      service.createProject(devUser, {
        name: 'مشروع اختبار',
        location: 'الرياض',
        city: 'الرياض',
        totalUnits: 10,
        availableUnits: 15,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('forces non-admin project creation into DRAFT unless PLANNING/PENDING', async () => {
    repo.create.mockResolvedValue({ ...baseProject } as never);
    await service.createProject(devUser, {
      name: 'أبراج الملقا للأعمال',
      location: 'حي الملقا، الرياض',
      city: 'الرياض',
      status: ProjectStatus.ACTIVE,
      totalUnits: 18,
      availableUnits: 18,
    });
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: ProjectStatus.DRAFT, isFeatured: false }),
    );
  });

  it('blocks other developers from updating or deleting a project', async () => {
    repo.findById.mockResolvedValue(baseProject as never);
    await expect(
      service.updateProject('proj-1', otherDevUser, { name: 'Stolen' }),
    ).rejects.toThrow(ForbiddenException);
    await expect(service.deleteProject('proj-1', otherDevUser)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('hides draft projects from unauthenticated public GET', async () => {
    repo.findById.mockResolvedValue(baseProject as never);
    await expect(service.getProjectById('proj-1')).rejects.toThrow(NotFoundException);
  });

  it('validates ownership when linking an existing property to a project', async () => {
    repo.findById.mockResolvedValue(baseProject as never);
    repo.findPropertyById.mockResolvedValue({
      id: 'prop-99',
      ownerId: 'someone-else',
      projectId: null,
    } as never);

    await expect(
      service.addPropertyToProject('proj-1', devUser, { existingPropertyId: 'prop-99' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('creates a new property inside an owned project', async () => {
    repo.findById.mockResolvedValue(baseProject as never);
    repo.createPropertyInProject.mockResolvedValue({
      id: 'prop-new',
      projectId: 'proj-1',
      price: 1750000,
      _count: { inquiries: 0 },
    } as never);

    const created = await service.addPropertyToProject('proj-1', devUser, {
      title: 'تاون هاوس نموذج A',
      type: PropertyType.TOWNHOUSE,
      price: 1750000,
      totalUnits: 10,
      availableUnits: 8,
    });
    expect(created.price).toBe(1750000);
    expect(repo.createPropertyInProject).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: 'proj-1', ownerId: 'user-dev-1' }),
    );
  });
});
