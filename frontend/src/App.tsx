import { Navigate, Route, Routes } from "react-router-dom";
import { Show } from "@clerk/react";
import ClerkAuthProvider from "@/components/auth/ClerkAuthProvider";
import Layout from "@/components/Layout";
import Landing from "@/pages/Landing";
import Challenges from "@/pages/Challenges";
import ChallengeRoom from "@/pages/ChallengeRoom";
import Community from "@/pages/Community";
import Atelier from "@/pages/Atelier";
import Admin from "@/pages/Admin";
import CertificatePage from "@/pages/CertificatePage";
import AuthPage from "@/pages/AuthPage";
import MapPage from "@/pages/MapPage";
import "@/i18n";

function Protected({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out">
        <Navigate to="/sign-in" replace />
      </Show>
    </>
  );
}

export default function App() {
  return (
    <ClerkAuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/challenges" element={<Challenges />} />
          <Route path="/challenges/:id" element={<ChallengeRoom />} />
          <Route path="/community" element={<Community />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/certificate/:id" element={<CertificatePage />} />
          <Route path="/atelier" element={<Protected><Atelier /></Protected>} />
          <Route path="/admin" element={<Protected><Admin /></Protected>} />
          <Route path="/sign-in/*" element={<AuthPage mode="sign-in" />} />
          <Route path="/sign-up/*" element={<AuthPage mode="sign-up" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ClerkAuthProvider>
  );
}
