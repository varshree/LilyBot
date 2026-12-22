import { Routes, Route } from "react-router";

import MainLayout from "./Layout";

import Home from "./pages/Home";
import Commands from "./pages/Commands";
import Modules from "./pages/Modules";
import Policies from "./pages/Policy";

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/commands" element={<Commands />} />
        <Route path="/modules" element={<Modules />} />
        <Route path="/policies" element={<Policies />} />
      </Route>
    </Routes>
  );
}
