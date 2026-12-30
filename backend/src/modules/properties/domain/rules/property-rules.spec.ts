import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ListingPurpose, PropertyStatus, PropertyType, Role } from '@prisma/client';
import {
  assertCanManageProperty,
  assertReadyForSubmission,
  resolvePropertyStatusTransition,
} from './property-rules';

describe('property-rules', () => {
  describe('assertCanManageProperty', () => {
    it('allows ADMIN to manage any property', () => {
      expect(() =>
        assertCanManageProperty({ ownerId: 'owner-1' }, { id: 'admin-1', role: Role.ADMIN }),
      ).not.toThrow();
    });

    it('allows the owner with OWNER/BROKER/DEVELOPER role to manage own property', () => {
      for (const role of [Role.OWNER, Role.BROKER, Role.DEVELOPER]) {
        expect(() =>
          assertCanManageProperty({ ownerId: 'u-1' }, { id: 'u-1', role }),
        ).not.toThrow();
      }
    });

    it('blocks a different owner from editing another user property', () => {
      expect(() =>
        assertCanManageProperty({ ownerId: 'owner-1' }, { id: 'owner-2', role: Role.OWNER }),
      ).toThrow(ForbiddenException);
    });

    it('blocks BUYER role even if ownerId matches', () => {
      expect(() =>
        assertCanManageProperty({ ownerId: 'buyer-1' }, { id: 'buyer-1', role: Role.BUYER }),
      ).toThrow(ForbiddenException);
    });
  });

  describe('assertReadyForSubmission', () => {
    it('passes when all required fields are present and valid', () => {
      expect(() =>
        assertReadyForSubmission({
          title: 'Modern Villa',
          description: 'Spacious family villa in Riyadh with garden.',
          propertyType: PropertyType.VILLA,
          purpose: ListingPurpose.SALE,
          price: 2500000,
          city: 'Riyadh',
          areaSqm: 420,
        }),
      ).not.toThrow();
    });

    it('rejects incomplete draft before submission', () => {
      expect(() =>
        assertReadyForSubmission({
          title: 'Hi',
          description: 'Too short',
          propertyType: PropertyType.APARTMENT,
          purpose: ListingPurpose.RENT,
          price: 0,
          city: '',
          areaSqm: null,
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('resolvePropertyStatusTransition', () => {
    it('allows owner to submit DRAFT or REJECTED for PENDING review', () => {
      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', ownerId: 'o1', status: PropertyStatus.DRAFT, moderatedAt: null },
          PropertyStatus.PENDING,
          Role.OWNER,
        ),
      ).toBe(PropertyStatus.PENDING);

      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', ownerId: 'o1', status: PropertyStatus.REJECTED, moderatedAt: new Date() },
          PropertyStatus.PENDING,
          Role.OWNER,
        ),
      ).toBe(PropertyStatus.PENDING);
    });

    it('blocks non-admin from directly publishing a DRAFT listing', () => {
      expect(() =>
        resolvePropertyStatusTransition(
          { id: 'p1', ownerId: 'o1', status: PropertyStatus.DRAFT, moderatedAt: null },
          PropertyStatus.PUBLISHED,
          Role.OWNER,
        ),
      ).toThrow(ForbiddenException);
    });

    it('allows owner to deactivate PUBLISHED listing to INACTIVE', () => {
      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', ownerId: 'o1', status: PropertyStatus.PUBLISHED, moderatedAt: new Date() },
          PropertyStatus.INACTIVE,
          Role.OWNER,
        ),
      ).toBe(PropertyStatus.INACTIVE);
    });

    it('restores previously moderated INACTIVE listing to PUBLISHED when reactivated', () => {
      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', ownerId: 'o1', status: PropertyStatus.INACTIVE, moderatedAt: new Date() },
          PropertyStatus.PUBLISHED,
          Role.OWNER,
        ),
      ).toBe(PropertyStatus.PUBLISHED);
    });

    it('sends never-moderated INACTIVE listing to PENDING when reactivated', () => {
      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', ownerId: 'o1', status: PropertyStatus.INACTIVE, moderatedAt: null },
          PropertyStatus.PUBLISHED,
          Role.OWNER,
        ),
      ).toBe(PropertyStatus.PENDING);
    });

    it('allows ADMIN to set any status directly', () => {
      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', ownerId: 'o1', status: PropertyStatus.DRAFT, moderatedAt: null },
          PropertyStatus.PUBLISHED,
          Role.ADMIN,
        ),
      ).toBe(PropertyStatus.PUBLISHED);
    });
  });
});
