import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { PropertyPurpose, PropertyStatus, PropertyType, Role } from '@prisma/client';
import {
  assertCanManageProperty,
  assertReadyForSubmission,
  resolvePropertyStatusTransition,
} from './property-rules';

describe('property-rules', () => {
  describe('assertCanManageProperty', () => {
    it('allows ADMIN to manage any property', () => {
      expect(() =>
        assertCanManageProperty({ owner_id: 'owner-1' }, { id: 'admin-1', role: Role.ADMIN }),
      ).not.toThrow();
    });

    it('allows the owner with OWNER/BROKER/DEVELOPER role to manage own property', () => {
      for (const role of [Role.OWNER, Role.BROKER, Role.DEVELOPER]) {
        expect(() =>
          assertCanManageProperty({ owner_id: 'u-1' }, { id: 'u-1', role }),
        ).not.toThrow();
      }
    });

    it('blocks a different owner from editing another user property', () => {
      expect(() =>
        assertCanManageProperty({ owner_id: 'owner-1' }, { id: 'owner-2', role: Role.OWNER }),
      ).toThrow(ForbiddenException);
    });

    it('blocks BUYER_TENANT role even if owner_id matches', () => {
      expect(() =>
        assertCanManageProperty(
          { owner_id: 'buyer-1' },
          { id: 'buyer-1', role: Role.BUYER_TENANT },
        ),
      ).toThrow(ForbiddenException);
    });
  });

  describe('assertReadyForSubmission', () => {
    it('passes when all required fields are present and valid', () => {
      expect(() =>
        assertReadyForSubmission({
          title: 'Modern Villa',
          description: 'Spacious family villa in Riyadh with garden.',
          property_type: PropertyType.VILLA,
          purpose: PropertyPurpose.SALE,
          price: 2500000,
          location_city: 'Riyadh',
          area_sqm: 420,
        }),
      ).not.toThrow();
    });

    it('rejects incomplete listing before submission', () => {
      expect(() =>
        assertReadyForSubmission({
          title: 'Hi',
          description: 'Too short',
          property_type: PropertyType.APARTMENT,
          purpose: PropertyPurpose.RENT,
          price: 0,
          location_city: '',
          area_sqm: null,
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('resolvePropertyStatusTransition', () => {
    it('allows owner to submit INACTIVE or REJECTED for PENDING review', () => {
      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', owner_id: 'o1', status: PropertyStatus.INACTIVE },
          PropertyStatus.PENDING,
          Role.OWNER,
        ),
      ).toBe(PropertyStatus.PENDING);

      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', owner_id: 'o1', status: PropertyStatus.REJECTED },
          PropertyStatus.PENDING,
          Role.OWNER,
        ),
      ).toBe(PropertyStatus.PENDING);
    });

    it('blocks non-admin from directly publishing a PENDING listing', () => {
      expect(() =>
        resolvePropertyStatusTransition(
          { id: 'p1', owner_id: 'o1', status: PropertyStatus.PENDING },
          PropertyStatus.PUBLISHED,
          Role.OWNER,
        ),
      ).toThrow(ForbiddenException);
    });

    it('allows owner to deactivate PUBLISHED listing to INACTIVE', () => {
      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', owner_id: 'o1', status: PropertyStatus.PUBLISHED },
          PropertyStatus.INACTIVE,
          Role.OWNER,
        ),
      ).toBe(PropertyStatus.INACTIVE);
    });

    it('routes non-admin reactivation of INACTIVE listing through PENDING review', () => {
      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', owner_id: 'o1', status: PropertyStatus.INACTIVE },
          PropertyStatus.PUBLISHED,
          Role.OWNER,
        ),
      ).toBe(PropertyStatus.PENDING);
    });

    it('allows ADMIN to set any status directly', () => {
      expect(
        resolvePropertyStatusTransition(
          { id: 'p1', owner_id: 'o1', status: PropertyStatus.PENDING },
          PropertyStatus.PUBLISHED,
          Role.ADMIN,
        ),
      ).toBe(PropertyStatus.PUBLISHED);
    });
  });
});
