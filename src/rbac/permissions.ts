// Mirrors ai/src/rbac/permissions.ts — keep in sync.

export type UserRole = 'USER' | 'MODERATOR' | 'ADMIN' | 'SUPERADMIN';

export enum Permission {
  // Chat & conversations
  CHAT_CREATE = 'chat.create',
  CHAT_READ = 'chat.read',
  CHAT_DELETE_OWN = 'chat.delete_own',

  // Personas, memories, journal
  PERSONA_MANAGE = 'persona.manage',
  MEMORY_MANAGE = 'memory.manage',
  JOURNAL_MANAGE = 'journal.manage',

  // Community
  COMMUNITY_POST = 'community.post',
  COMMUNITY_COMMENT = 'community.comment',
  COMMUNITY_MODERATE = 'community.moderate',

  // Settings
  SETTINGS_VIEW = 'settings.view',
  SETTINGS_EDIT = 'settings.edit',

  // Admin – moderator tier
  ADMIN_VIEW_DASHBOARD = 'admin.view_dashboard',
  ADMIN_VIEW_BUGS = 'admin.view_bugs',
  ADMIN_MANAGE_BUGS = 'admin.manage_bugs',
  ADMIN_VIEW_FEEDBACK = 'admin.view_feedback',
  ADMIN_VIEW_SIGNALS = 'admin.view_signals',

  // Admin – admin tier
  ADMIN_VIEW_USERS = 'admin.view_users',
  ADMIN_MANAGE_USERS = 'admin.manage_users',

  // Platform – superadmin only
  PLATFORM_MANAGE_ADMINS = 'platform.manage_admins',
  PLATFORM_FULL_ACCESS = 'platform.full_access',
}

const USER_PERMS: Permission[] = [
  Permission.CHAT_CREATE,
  Permission.CHAT_READ,
  Permission.CHAT_DELETE_OWN,
  Permission.PERSONA_MANAGE,
  Permission.MEMORY_MANAGE,
  Permission.JOURNAL_MANAGE,
  Permission.COMMUNITY_POST,
  Permission.COMMUNITY_COMMENT,
  Permission.SETTINGS_VIEW,
  Permission.SETTINGS_EDIT,
];

const MODERATOR_PERMS: Permission[] = [
  ...USER_PERMS,
  Permission.COMMUNITY_MODERATE,
  Permission.ADMIN_VIEW_DASHBOARD,
  Permission.ADMIN_VIEW_BUGS,
  Permission.ADMIN_MANAGE_BUGS,
  Permission.ADMIN_VIEW_FEEDBACK,
  Permission.ADMIN_VIEW_SIGNALS,
];

const ADMIN_PERMS: Permission[] = [
  ...MODERATOR_PERMS,
  Permission.ADMIN_VIEW_USERS,
  Permission.ADMIN_MANAGE_USERS,
];

const SUPERADMIN_PERMS: Permission[] = [
  ...ADMIN_PERMS,
  Permission.PLATFORM_MANAGE_ADMINS,
  Permission.PLATFORM_FULL_ACCESS,
];

export const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  USER: new Set(USER_PERMS),
  MODERATOR: new Set(MODERATOR_PERMS),
  ADMIN: new Set(ADMIN_PERMS),
  SUPERADMIN: new Set(SUPERADMIN_PERMS),
};

export const ROLE_RANK: Record<UserRole, number> = {
  USER: 0,
  MODERATOR: 1,
  ADMIN: 2,
  SUPERADMIN: 3,
};

export function isAtLeastRole(userRole: UserRole, minRole: UserRole): boolean {
  return (ROLE_RANK[userRole] ?? 0) >= (ROLE_RANK[minRole] ?? 0);
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}
