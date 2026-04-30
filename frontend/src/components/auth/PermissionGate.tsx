import React from 'react';
import { useAuth } from '../../hooks/useAuth';

interface PermissionGateProps {
  children: React.ReactNode;
  permission?: string;
  anyPermission?: string[];
  fallback?: React.ReactNode;
}

export default function PermissionGate({ 
  children, 
  permission, 
  anyPermission, 
  fallback = null 
}: PermissionGateProps) {
  const { hasPermission, hasAnyPermission } = useAuth();

  if (permission && !hasPermission(permission)) {
    return <>{fallback}</>;
  }

  if (anyPermission && !hasAnyPermission(anyPermission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
