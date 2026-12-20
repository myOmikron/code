import { Navigate, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/admin/")({
    component: () => <Navigate to={"/admin/items"} />,
});
