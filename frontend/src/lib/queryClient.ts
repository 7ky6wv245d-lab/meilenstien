import { QueryClient } from "@tanstack/react-query";

// Shared query client (cleared by Clerk sign-out flow in Layout).
export const queryClient = new QueryClient();
