"use client";

import { BalanzApp } from "@/features/balanz/balanz-app";
import { AuthProvider, useAuth } from "./auth-provider";
import { AuthScreen } from "./auth-screen";

function AccountGate() {
  const { session, loading, recovering, guest } = useAuth();
  if (loading) return <AuthScreen/>;
  if (recovering) return <AuthScreen/>;
  if (session || guest) return <BalanzApp key={session?.user.id || "guest"}/>;
  return <AuthScreen/>;
}

export function AuthBoundary() {
  return <AuthProvider><AccountGate/></AuthProvider>;
}
