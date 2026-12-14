"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthService, DemoRole } from "@/services/auth";

export function dashboardRoute(role: DemoRole): string {
  return role === "STUDENT" ? "/student" : role === "HOD_ACADEMIC" ? "/faculty" : role === "TECHNICIAN" ? "/worker" : "/admin";
}

/** True once the session's role matches; otherwise redirects to login or the role's own dashboard. */
export function useRoleGuard(role: DemoRole): boolean {
  const router = useRouter();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const s = AuthService.getSession();
    if (!s) router.replace("/");
    else if (s.user.role !== role) router.replace(dashboardRoute(s.user.role));
    else setOk(true);
  }, [router, role]);
  return ok;
}
