import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { GoogleOAuthProvider } from '@react-oauth/google';
import { CartProvider } from "./context/CartContext"; 
import { Toaster, toast } from 'react-hot-toast';
import { LanguageProvider } from './context/LanguageContext.jsx'; 
import SupplierMessages from './pages/SupplierMessages'; 
import SupplierNotifications from './pages/SupplierNotifications'; 
import SupplierOrders from './pages/SupplierOrders';
import ForgotPassword from './pages/ForgotPassword';
import AdApprovals from './pages/AdApprovals'; // 🔥 Ingiza
import RegisterWinga from './pages/RegisterWinga';
import WingaDashboard from './pages/WingaDashboard';
import MyCoupons from './pages/MyCoupons';
import Favorites from './pages/Favorites';








// Import Pages
import Home from "./pages/Home"; 
import Login from "./pages/Login"; 
import Register from "./pages/Register";
import CreateStore from "./pages/CreateStore";
import Dashboard from "./pages/Dashboard";
import ProductManagement from "./pages/ProductManagement";
import Analytics from "./pages/Analytics";
import PhysicalDashboard from "./pages/PhysicalDashboard";
import ProductDetails from "./pages/ProductDetails"; 
import CartPage from "./pages/CartPage"; 
import CheckoutPage from "./pages/CheckoutPage"; 
import MyOrders from "./pages/MyOrders";
import AccountSettings from "./pages/AccountSettings";
import AdvertisePage from "./pages/AdvertisePage";
import UpdateProductPage from "./pages/UpdateProductPage";
import Messages from "./pages/Messages";
import NotificationsPage from "./pages/NotificationsPage";
import SkyfallBusiness from "./pages/SkyfallBusinessPage";
import CategoryProducts from "./pages/CategoryProducts";
import ProductsAll from "./pages/ProductsAll";
import HowToBuy from './pages/HowToBuy';
import SearchResults from "./pages/SearchResults";
import Dispute from './pages/Dispute';
import ReportAbuse from './pages/ReportAbuse';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import ContactSupport from './pages/ContactSupport';
import HelpCenter from './pages/HelpCenter';
import ShippingInfo from './pages/ShippingInfo';
import RefundPolicy from './pages/RefundPolicy';
import ContactUs from './pages/ContactUs';
import Tutorials from './pages/Tutorials';
import WholesaleBenefits from './pages/WholesaleBenefits';
import Blogs from './pages/Blogs';
import PaymentProtection from './pages/PaymentProtection';
import Logistics from './pages/Logistics';
import Quotes from './pages/Quotes';
import Verification from './pages/Verification';
import AdRequest from './pages/AdRequest';
import StorePage from "./pages/StorePage";
import AllStores from './pages/AllStores';
import SupplierAccountSettings from './pages/SupplierAccountSettings'; 
import SellerDashboard from './pages/SellerDashboard'; 
import VerifySellerOTP from './pages/VerifySellerOTP';
import StorePending from './pages/StorePending';
import AdminStores from './pages/AdminStores';
import AdminOrders from './pages/AdminOrders';
import api from './axiosConfig'; 
import PricingPage from './pages/PricingPage';
import Agents from './pages/Agents';
import AgentProfile from './pages/AgentProfile';




// 🔥 WEKA HII HAPA
const ProtectedAdminRoute = ({ children }) => {
  const token = localStorage.getItem("access_token");
  if (!token) {
    return <Navigate to="/dashboard/login" replace />;
  }
  return children;
};



// ========== COMPONENT MPYA YA KUDHIBITI BOTTOM NAV ==========
function AppContent({ session }) {
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const [isOnline, setIsOnline] = useState(navigator.onLine); 


    // 🔥 WEKA HII HAPA: Tracker ya Wageni
  useEffect(() => {
    // 1. Usirekodi kama ni kurasa za admin/dashboard (hiari, lakini ni vizuri)
    if (location.pathname.includes('/dashboard') || location.pathname.includes('/admin')) {
      return; 
    }

    // 2. Tuma taarifa kwa Backend (Django)
    api.post('/track-visit/', { 
      path: location.pathname,
      // Kama una search query kwenye URL (mfano: /search?q=skyfall)
      query: new URLSearchParams(location.search).get('q') || '' 
    }).catch(err => {
      console.log("Tracking imeshindwa (Backend haipo?)", err);
    });
    
  }, [location.pathname]); // Inafanya kazi kila ukurasa unapobadilika
  // 🔥 MWISHO WA TRACKER

  
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

 // 🔥 HAPA NDIO MABADILIKO MAKUU: TUNAONDOA window.location.reload()
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      
      // Badala ya ku-reload ukurasa, tunatoa ujumbe tu (Toast)
      // Components zako (Dashboard, NewArrivals, n.k.) zina useEffect zao za 'online' 
      // ambazo zitafetch data mpya kimyakimya.
      toast.success("Back online", {
        id: 'online-toast', // ID hii inazuia toast kujirudia mara nyingi
        duration: 3000,
      });
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.error("you are offline.", {
        id: 'offline-toast',
        duration: 5000,
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // ORODHA YA KURASA ZINAZOONESHA BOTTOM NAV (DASHBOARD PEKEE)
  const showBottomNavPaths = [
    "/dashboard",
    "/dashboard/analytics",
    "/dashboard/virtual",
    "/dashboard/physical/",
    "/dashboard/products",
    "/dashboard/messages",
    "/dashboard/notifications",
    "/dashboard/settings",
    "/dashboard/orders",
    "/categories",
    "/messages",
    "/profile"
  ];



  // --- ISHIA HAPA ---
  
  // Angalia kama current path inafaa kuonesha BottomNav
  const shouldShowBottomNav = () => {
    const currentPath = location.pathname;
    
    if (currentPath.startsWith("/product/")) return false;
    if (currentPath === "/products") return false;
    if (currentPath.startsWith("/products")) return false;
    if (currentPath === "/cart") return false;
    if (currentPath === "/checkout") return false;
    if (currentPath.startsWith("/category/")) return false;
    if (currentPath === "/search") return false;
    if (currentPath === "/how-to-buy") return false;
    if (currentPath === "/about-skyfall") return false;
    if (currentPath === "/advertise") return false;
    if (currentPath === "/payments") return false;
    
    return showBottomNavPaths.some(path => {
      if (path.endsWith("/")) {
        return currentPath.startsWith(path);
      }
      return currentPath === path;
    });
  };

  return (
    
    <div className="app-main-layout">


      <Routes>
        {/* ROUTES ZA KAWAIDA */}
        <Route path="/dashboard" element={<Dashboard session={session} />} />
        <Route path="/home" element={<Home session={session} />} />
        <Route path="/product/:id" element={<ProductDetails session={session} />} />
        
        {/* ROUTES ZA MANUNUZI */}
        <Route path="/cart" element={<CartPage session={session} />} />
        <Route path="/checkout" element={<CheckoutPage session={session} />} />
        <Route path="/products" element={<ProductsAll session={session} />} />

        <Route path="/verify-seller-otp" element={<VerifySellerOTP />} />
        <Route path="/how-to-buy" element={<HowToBuy />} />
        <Route path="/about-skyfall" element={<SkyfallBusiness session={session} />} />
        <Route path="/search" element={<SearchResults session={session} />} />

        <Route path="/admin/ads" element={<AdApprovals />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/dashboard/orders" element={session ? <MyOrders session={session} /> : <Navigate to="/dashboard/login" />} />
        <Route path="/dashboard/orders/:id" element={session ? <MyOrders session={session} /> : <Navigate to="/dashboard/login" />} />
        <Route path="/update/:productId" element={session ? <UpdateProductPage /> : <Navigate to="/dashboard/login" />} />
        <Route path="/dispute" element={<Dispute />} />
        <Route path="/report-abuse" element={<ReportAbuse />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/contact-support" element={<ContactSupport />} />
        <Route path="/help-center" element={<HelpCenter />} />
        <Route path="/shipping-info" element={<ShippingInfo />} />
        <Route path="/refund-policy" element={<RefundPolicy />} />
        <Route path="/contact-us" element={<ContactUs />} />
        <Route path="/tutorials" element={<Tutorials />} />
        <Route path="/wholesale-benefits" element={<WholesaleBenefits />} />
        <Route path="/blogs" element={<Blogs />} />
        <Route path="/payment-protection" element={<PaymentProtection />} />
        <Route path="/logistics" element={<Logistics />} />
        <Route path="/quotes" element={<Quotes />} />
        <Route path="/verification" element={<Verification />} />
        <Route path="/ad-request" element={<AdRequest />} />
        <Route path="/store/:storeId" element={<StorePage session={session} />} />
        <Route path="/dashboard/supplier-messages" element={<SupplierMessages session={session} />} />

        <Route path="/dashboard/seller" element={<SellerDashboard />} />
        <Route path="/dashboard/supplier-notifications" element={<SupplierNotifications session={session} />} />
        
        <Route path="/advertise" element={session ? <AdvertisePage session={session} /> : <Navigate to="/dashboard/login" />} />
        <Route path="/dashboard/settings" element={<AccountSettings session={session} />} />
        <Route path="/dashboard/messages" element={session ? <Messages session={session} /> : <Navigate to="/dashboard/login" />} />
        <Route path="/dashboard/notifications" element={<NotificationsPage session={session} />} />

        {/* AUTHENTICATION */}
        <Route path="/dashboard/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route path="/dashboard/register" element={<Register />} />
        <Route path="/dashboard/coupons" element={<MyCoupons />} />
        <Route path="/dashboard/favorites" element={<Favorites />} />


        
        <Route path="/dashboard/supplier-settings" element={<SupplierAccountSettings session={session} />} />

        <Route path="/stores/:storeId" element={<AllStores session={session} />} />
         <Route path="/stores" element={<AllStores session={session} />} />
        <Route path="/dashboard/sellerboard/:id?" element={<PhysicalDashboard session={session} />} />

        {/* DASHBOARD SUB-PAGES */}
        <Route path="/dashboard/analytics" element={<Analytics session={session} />} />
        <Route path="/dashboard/products" element={<ProductManagement session={session} />} />
        <Route path="/create-store" element={<CreateStore session={session} />} />
        <Route path="/dashboard/supplier-orders" element={<SupplierOrders session={session} />} />

      

        <Route path="/category/:leafId" element={<CategoryProducts session={session} />} />
        <Route path="/store-pending/:storeId" element={<StorePending />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
        <Route path="/agents" element={<Agents />} />
        <Route path="/agent/:id" element={<AgentProfile />} />
        <Route path="/register-winga" element={<RegisterWinga />} />
        <Route path="/dashboard/agent" element={<WingaDashboard />} />



<Route 
  path="/admin/stores" 
  element={
    <ProtectedAdminRoute>
      <AdminStores />
    </ProtectedAdminRoute>
  } 
/>
          {/* Default Redirects */}
        <Route path="/" element={<Navigate replace to="/dashboard" />} />
        <Route path="*" element={<Navigate to="/dashboard" />} />

      </Routes>

      {/* BOTTOM NAV - INAONEKANA KWA MASHARTI TU */}
      {/* {shouldShowBottomNav() && <BottomNav />} */}
     
    </div>
  );
}

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

useEffect(() => {
  const checkAuth = () => {
    const token = localStorage.getItem("access_token");
    if (token) {
      setSession({ user: { email: "Mfanyabiashara@skyfall.com", id: "authenticated" } });
    } else {
      setSession(null);
    }
    setLoading(false);
  };

  checkAuth();

  // 🔥 ONGEZA HII: sikiliza event ya authChanged
  window.addEventListener('authChanged', checkAuth);

  const handleStorageChange = (e) => {
    if (e.key === 'access_token') {
      checkAuth();
    }
  };
  window.addEventListener('storage', handleStorageChange);
  
  return () => {
    window.removeEventListener('authChanged', checkAuth);  // 🔥 ONGEZA
    window.removeEventListener('storage', handleStorageChange);
  };
}, []);

    if (loading) return (
    <div className="flex flex-col items-center justify-center h-screen space-y-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      <p className="text-gray-500 font-medium">please wait...</p>
    </div>
  );

   return (
    <GoogleOAuthProvider clientId="897025267638-ef196t913o7kt77dbgld9d7tmv01ftbp.apps.googleusercontent.com">
      <LanguageProvider>
        <CartProvider>
          <Toaster 
            position="top-right" 
            reverseOrder={false} 
            gutter={8}
            toastOptions={{
              style: {
                zIndex: 9999,
                borderRadius: '8px',
                background: '#333',
                color: '#fff',
              },
              duration: 2000, 
              success: { duration: 2000 },
              error: { duration: 3000 },
            }}
          />
          <BrowserRouter>
            <AppContent session={session} />
          </BrowserRouter>
        </CartProvider>
      </LanguageProvider>
    </GoogleOAuthProvider>
  );
}

export default App;