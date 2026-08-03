import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Tenants } from "./pages/Tenants";
import { Contracts } from "./pages/Contracts";
import { Payments } from "./pages/Payments";
import { RoomDetail } from "./pages/RoomDetail";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="tenants" element={<Tenants />} />
        <Route path="contracts" element={<Contracts />} />
        <Route path="payments" element={<Payments />} />
        <Route path="rooms/:id" element={<RoomDetail />} />
      </Route>
    </Routes>
  );
}

export default App;
