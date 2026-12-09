import { AuthBoundary } from "@/features/auth/auth-boundary";

export default function Home() {
  return <AuthBoundary/>;
}
