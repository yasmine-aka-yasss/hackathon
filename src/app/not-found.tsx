import { EmptyState } from "@/components/state-cards";

export default function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      description="This page does not exist or the link has expired."
      action={{ href: "/", label: "Back to home" }}
    />
  );
}
