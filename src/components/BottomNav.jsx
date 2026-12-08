import React from "react";
import { Home, LayoutGrid, ShoppingCart, MessageSquare, User } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import SignInBanner from "./SignInBanner";
import api from "../axiosConfig"; // 🔥 Ongeza hii kwa ajili ya API

const BottomNav = ({ activeMenu, onOpenCategories, session }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [cartCount, setCartCount] = React.useState(0);
  const [unreadMsgCount, setUnreadMsgCount] = React.useState(0); // 🔥 State mpya

  // 🔥 Cart Count Logic
  React.useEffect(() => {
    const updateCartCount = () => {
      try {
        const cart = JSON.parse(localStorage.getItem('alibaba_cart') || '[]');
        const total = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
        setCartCount(total);
      } catch (e) {
        setCartCount(0);
      }
    };

    updateCartCount();
    window.addEventListener('cartUpdated', updateCartCount);
    window.addEventListener('storage', updateCartCount);

    return () => {
      window.removeEventListener('cartUpdated', updateCartCount);
      window.removeEventListener('storage', updateCartCount);
    };
  }, []);

  // 🔥 Unread Messages Logic
  React.useEffect(() => {

  const fetchUnreadMessages = async () => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    const res = await api.get('/messages/', {
      params: { is_read: false },
      headers: { Authorization: `Bearer ${token}` }
    });
    
    // 🔥 Pata data sahihi (results au data)
    const messages = res.data?.results || res.data || [];
    
    // 🔥 Pata ID yako
    const profileRes = await api.get('/profile/', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const myId = profileRes.data.id;
    
    // 🔥 Chuja messages ambazo wewe siye sender
    const unread = messages.filter(msg => msg.sender_id !== myId);
    
    setUnreadMsgCount(unread.length);
  } catch (err) {
    console.error("Error fetching unread messages:", err);
    setUnreadMsgCount(0);
  }
};

    fetchUnreadMessages();
    
    // Refetch kila baada ya sekunde 15 (kama unataka)
    const interval = setInterval(fetchUnreadMessages, 15000);
    return () => clearInterval(interval);
  }, []);

  const isActive = (path) => location.pathname === path;

  const navItemClass = (active) =>
    `flex flex-col items-center justify-center flex-1 gap-0.5 py-0 cursor-pointer transition-all duration-200 [-webkit-tap-highlight-color:transparent] ${
      active 
        ? "text-[#ff6a00] dark:text-[#ff8c33]"
        : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
    }`;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[1000] flex flex-col md:hidden">
      
      <SignInBanner />

      <nav
        className="h-[60px] w-full bg-white dark:bg-[#0a0a0a] flex justify-around items-center
                   border-t-[0.5px] border-gray-200 dark:border-gray-800 shadow-[0_-1px_8px_rgba(0,0,0,0.03)]
                   pt-1 pb-[env(safe-area-inset-bottom)]
                   antialiased [text-rendering:optimizeLegibility] transition-colors duration-300"
      >
        {/* 1. HOME */}
        <div
          className={navItemClass(isActive("/dashboard") && activeMenu !== "categories")}
          onClick={() => {
            navigate("/dashboard");
            if (activeMenu === "categories") window.location.reload();
          }}
        >
          <Home size={20} strokeWidth={2.5} className="w-5 h-5 shrink-0" />
          <span className="text-[10px] font-medium tracking-[0.02em] leading-[1.2]">Home</span>
        </div>

        {/* 2. CATEGORIES */}
        <div
          className={navItemClass(activeMenu === "categories")}
          onClick={() => {
            if (onOpenCategories) onOpenCategories();
          }}
        >
          <LayoutGrid size={20} strokeWidth={2.5} className="w-5 h-5 shrink-0" />
          <span className="text-[10px] font-medium tracking-[0.02em] leading-[1.2]">Categories</span>
        </div>

        {/* 3. MESSENGER (Sasa ina unread count) */}
        <div
          className={navItemClass(isActive("/dashboard/messages"))}
          onClick={() => navigate("/dashboard/messages")}
        >
          <div className="relative flex items-center justify-center">
            <MessageSquare size={20} strokeWidth={2.5} className="w-5 h-5 shrink-0" />
            {unreadMsgCount > 0 && (
              <span
                className="absolute -top-1.5 -right-2 bg-[#ff4d4f] text-white
                           text-[9px] font-bold px-1 py-px rounded-full min-w-3.5 h-3.5
                           flex items-center justify-center border-[1.5px] border-white dark:border-[#0a0a0a] leading-none"
              >
                {unreadMsgCount > 99 ? "99+" : unreadMsgCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium tracking-[0.02em] leading-[1.2]">Messenger</span>
        </div>

        {/* 4. CART */}
        <div
          className={navItemClass(isActive("/cart"))}
          onClick={() => navigate("/cart")}
        >
          <div className="relative flex items-center justify-center">
            <ShoppingCart size={20} strokeWidth={2.5} className="w-5 h-5 shrink-0" />
            {cartCount > 0 && (
              <span
                className="absolute -top-1.5 -right-2 bg-[#ff4d4f] text-white
                           text-[9px] font-bold px-1 py-px rounded-full min-w-3.5 h-3.5
                           flex items-center justify-center border-[1.5px] border-white dark:border-[#0a0a0a] leading-none"
              >
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium tracking-[0.02em] leading-[1.2]">Cart</span>
        </div>

        {/* 5. ACCOUNT */}
        <div
          className={navItemClass(isActive("/dashboard/settings"))}
          onClick={() => navigate("/dashboard/settings")}
        >
          <User size={20} strokeWidth={2.5} className="w-5 h-5 shrink-0" />
          <span className="text-[10px] font-medium tracking-[0.02em] leading-[1.2]">Account</span>
        </div>
      </nav>
    </div>
  );
};

export default BottomNav;