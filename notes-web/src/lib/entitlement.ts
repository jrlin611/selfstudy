export type SessionUser = { email: string; name?: string | null; role: string; isPaid: boolean };

export function canAccessAllNotes(user: SessionUser | null | undefined): boolean {
  if (!user) return false;
  return user.role === "admin" || user.role === "ADMIN" || user.isPaid;
}
