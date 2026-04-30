import { useMemo } from 'react';

interface Permission { name: string; }
interface Role { name: string; permissions?: Permission[]; }
interface AuthUser { id: string; name: string; email: string; role?: Role; }

export function useAuth() {
  const user = useMemo(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) return null;
    try {
      return JSON.parse(userStr) as AuthUser;
    } catch (e) {
      return null;
    }
  }, []);

  const hasPermission = (permissionName: string) => {
    if (!user || !user.role) return false;
    // Admin has all permissions
    if (user.role.name === "Administrator") return true;
    
    return user.role.permissions?.some(p => p.name === permissionName) || false;
  };

  const hasAnyPermission = (permissionNames: string[]) => {
    return permissionNames.some(p => hasPermission(p));
  };

  return {
    user,
    hasPermission,
    hasAnyPermission,
    isAuthenticated: !!user,
    isAdmin: user?.role?.name === "Administrator",
  };
}
