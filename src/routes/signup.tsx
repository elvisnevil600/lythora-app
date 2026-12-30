import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "../components/auth-page";

export const Route = createFileRoute("/signup")({
  component: () => <AuthPage mode="signup" />,
});
