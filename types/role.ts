import type { BaseEntity } from '@/types/common';

export type RoleResponse = Readonly<{
  id: string;
  createdBy?: string | null;
  createdDate?: string | null;
  lastModifiedBy?: string | null;
  lastModifiedDate?: string | null;
  name?: string | null;
  alias?: string | null;
  baseModel?: BaseEntity | null;
}>;
