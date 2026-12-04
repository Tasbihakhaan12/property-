import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import PropertyDetails from './pages/PropertyDetails';
import { Login, Register } from './pages/Auth';
import { AccessDenied, NotFound } from './pages/Misc';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import AdminListings from './pages/AdminListings';
import MyProperties from './pages/MyProperties';
import PropertyForm from './pages/PropertyForm';
import Requests from './pages/Requests';
import Profile from './pages/Profile';

const P = ({ roles, children }) => <ProtectedRoute roles={roles}>{children}</ProtectedRoute>;

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/property/:id" element={<PropertyDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/denied" element={<AccessDenied />} />
          <Route path="/dashboard" element={<P><Dashboard /></P>} />
          <Route path="/profile" element={<P><Profile /></P>} />
          <Route path="/requests" element={<P><Requests /></P>} />
          <Route path="/admin/users" element={<P roles={['admin']}><Users /></P>} />
          <Route path="/admin/listings" element={<P roles={['admin']}><AdminListings /></P>} />
          <Route path="/my-properties" element={<P roles={['owner', 'agent']}><MyProperties /></P>} />
          <Route path="/properties/new" element={<P roles={['owner']}><PropertyForm /></P>} />
          <Route path="/properties/:id/edit" element={<P roles={['owner']}><PropertyForm /></P>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
