// src/pages/NotificationsPage.jsx
import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  Bell, ShoppingBag, Home, User, ChevronRight, 
  Search, LayoutDashboard, MessageSquare, ClipboardList, 
  BarChart3, Settings, Menu, X
} from "lucide-react";
import UserTools from '../components/UserTools';
import api from "../axiosConfig";
import toast from 'react-hot-toast';

export default function NotificationsPage({ session }) {
  const [buyerOrders, setBuyerOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const sidebarItems = [
    { icon: <LayoutDashboard size={20} strokeWidth={2} />, path: '/dashboard', label: 'Dashboard' },
    { icon: <MessageSquare size={20} strokeWidth={2} />, path: '/dashboard/messages', label: 'Messages' },
    { icon: <ClipboardList size={20} strokeWidth={2} />, path: '/dashboard/orders', label: 'Orders' },
    { icon: <BarChart3 size={20} strokeWidth={2} />, path: '/dashboard/analytics', label: 'Analytics' },
    { icon: <Settings size={20} strokeWidth={2} />, path: '/dashboard/settings', label: 'Settings' },
  ];

  // ==========================================
  // 1. PATA USER ID
  // ==========================================
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('access_token');
        if (!token) {
          navigate('/dashboard/login');
          return;
        }
        const res = await api.get('/profile/');
        setCurrentUserId(res.data.id);
      } catch (error) {
        console.error("Error fetching profile:", error);
        toast.error("Failed to fetch user data.");
      }
    };
    fetchProfile();
  }, [navigate]);

  // ==========================================
  // 2. PATA ORDERS (BUYER PEKEE)
  // ==========================================
  useEffect(() => {
    const fetchOrders = async () => {
      if (!currentUserId) return;
      setLoading(true);

      try {
        const ordersRes = await api.get('/orders/', {
          params: { customer: currentUserId, ordering: '-created_at' }
        });
        const ordersData = ordersRes.data.results || ordersRes.data || [];

        const ordersWithDetails = [];
        for (const order of ordersData) {
          const itemsRes = await api.get('/order-items/', {
            params: { order: order.id }
          });
          let store = null;
          try {
            const storeRes = await api.get(`/stores/${order.store_id}/`);
            store = storeRes.data;
          } catch (err) {
            console.error("Store fetch error:", err);
          }

          ordersWithDetails.push({
            ...order,
            order_items: itemsRes.data.results || itemsRes.data || [],
            store_name: store?.store_name || 'Unknown Store'
          });
        }

        setBuyerOrders(ordersWithDetails);
      } catch (error) {
        console.error("Error fetching orders:", error.response?.data || error.message);
        toast.error("Failed to fetch your orders.");
      } finally {
        setLoading(false);
      }
    };

    if (currentUserId) fetchOrders();
  }, [currentUserId]);

  const getStatusLabel = (status) => {
    const labels = {
      pending: 'Pending',
      received: 'Received',
      delivered: 'Delivered',
      cancelled: 'Cancelled'
    };
    return labels[status] || labels.pending;
  };

  const filteredOrders = buyerOrders.filter(order => {
    const query = searchQuery.toLowerCase();
    return (
      order.order_number?.toLowerCase().includes(query) ||
      order.store_name?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="flex flex-col h-screen bg-gray-50 dark:bg-[#0f172a] font-sans relative overflow-hidden">

      {/* HEADER */}
      <header className="sticky top-0 z-[100] flex justify-between items-center px-3 md:px-6 py-2.5 border-b border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]">
        <div className="flex items-center gap-2.5 md:gap-4 flex-1">
          
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="md:hidden bg-transparent border-none cursor-pointer p-1 flex items-center justify-center text-gray-800 dark:text-white hover:text-[#ff6a00] transition-colors"
          >
            <Menu size={24} />
          </button>

          <Link
            to="/dashboard"
            className="text-base md:text-xl font-extrabold text-[#ff6a00] dark:text-[#ff8533] no-underline"
          >
            Skyfall
          </Link>
          
          {!isMobile && (
            <div className="flex items-center bg-gray-100 dark:bg-[#0f172a] px-3 py-1.5 rounded-lg ml-2.5">
              <Search size={16} className="text-gray-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Search notifications..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-none bg-transparent outline-none ml-2 text-sm w-[200px] text-gray-800 dark:text-slate-200 placeholder:text-gray-400 dark:placeholder:text-slate-500"
              />
            </div>
          )}
        </div>

        {isMobile && (
          <div className="flex-1 flex items-center bg-gray-100 dark:bg-slate-700 px-3 py-1.5 rounded-lg ml-2 md:ml-4 max-w-sm">
            <Search size={16} className="text-gray-400 dark:text-slate-500 shrink-0" />
            <input 
              type="text" 
              placeholder="Search..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="border-none bg-transparent outline-none ml-2 text-sm text-gray-800 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 w-full" 
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            )}
          </div>
        )}

        {!isMobile && (
          <div className="flex items-center gap-4">
            <Bell size={20} className="cursor-pointer text-[#ff6a00]" />
            <UserTools session={session} />
          </div>
        )}
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR (Desktop) */}
        {!isMobile && (
          <aside
            onMouseEnter={() => setIsExpanded(true)}
            onMouseLeave={() => setIsExpanded(false)}
            className={`flex flex-col pt-5 bg-white dark:bg-[#1e293b] border-r border-gray-200 dark:border-slate-700 overflow-hidden whitespace-nowrap transition-[width] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
              isExpanded ? 'w-60' : 'w-[70px]'
            }`}
          >
            {sidebarItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center no-underline px-6 py-3 mx-2 my-1 rounded-lg transition-colors ${
                    isActive
                      ? 'text-[#ff6a00] dark:text-[#ff8533] bg-orange-50 dark:bg-[#2d2419]'
                      : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700/50 hover:text-gray-800 dark:hover:text-slate-200'
                  }`}
                >
                  <div className="min-w-[22px] flex justify-center">
                    {item.icon}
                  </div>
                  <span
                    className={`ml-[15px] text-sm font-semibold transition-opacity duration-200 ${
                      isExpanded ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </aside>
        )}

        {/* SIDEBAR (Mobile) */}
        {isMobile && (
          <aside 
            className={`fixed top-[57px] bottom-0 left-0 bg-white dark:bg-[#1e293b] border-r border-gray-200 dark:border-slate-700 z-[50] transition-transform duration-300 ease-in-out overflow-y-auto w-64
              ${isExpanded ? 'translate-x-0' : '-translate-x-full'}
            `}
          >
            <div className="flex flex-col pt-5 h-full">
              {sidebarItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsExpanded(false)}
                    className={`flex items-center px-6 py-3 mx-2 my-1 rounded-lg no-underline transition-colors ${
                      isActive
                        ? 'text-[#ff6a00] bg-orange-50 dark:bg-[#2d2d44] font-semibold'
                        : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    <div className="min-w-[22px] flex justify-center">{item.icon}</div>
                    <span className="ml-[15px] text-sm">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </aside>
        )}

        {/* OVERLAY (Mobile) */}
        {isMobile && isExpanded && (
          <div 
            className="fixed inset-0 top-[57px] bg-black/50 z-[40]"
            onClick={() => setIsExpanded(false)}
          />
        )}

        {/* MAIN CONTENT */}
        <main className="flex-1 p-4 md:p-6 pb-[90px] md:pb-6 overflow-y-auto bg-gray-50 dark:bg-[#0f172a]">
          <div className="max-w-[900px] mx-auto">

            <h2 className="text-xl md:text-2xl font-extrabold mb-5 md:mb-6 text-gray-800 dark:text-slate-100">
              Order Notifications
            </h2>

            {/* BUYER ORDERS LIST */}
            <div>
              {loading ? (
                // 🔥 SKELETON LOADING (BADALA YA SPINNER)
                <div className="flex flex-col gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-white dark:bg-[#1e293b] rounded-xl p-4 border border-gray-200 dark:border-slate-700 animate-pulse">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-slate-700" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-3/4" />
                          <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-1/2" />
                          <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-1/4" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="text-center py-15 bg-white dark:bg-[#1e293b] rounded-2xl">
                  <Bell size={64} className="text-gray-200 dark:text-slate-600 mx-auto" />
                  <p className="mt-4 text-gray-400 dark:text-slate-500 text-sm">
                    {searchQuery ? "No orders match your search." : "You haven't placed any orders yet."}
                  </p>
                </div>
              ) : (
                filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => navigate(`/dashboard/orders/${order.id}`)}
                    className="flex flex-col md:flex-row md:justify-between md:items-center flex-wrap gap-3 md:gap-0 p-3 md:p-4 bg-white dark:bg-[#1e293b] rounded-xl mb-3 cursor-pointer shadow-[0_2px_8px_rgba(0,0,0,0.05)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.3)] transition-transform duration-200 border-l-4 border-l-[#ff6a00] dark:border-l-[#ff8533] hover:translate-x-1"
                  >
                    <div className="flex items-center gap-3 md:gap-4 flex-1">
                      <div className="p-2 md:p-2.5 rounded-full bg-orange-50 dark:bg-[#7c2d12] flex-shrink-0">
                        <Bell size={isMobile ? 18 : 22} className="text-[#ff6a00] dark:text-[#ff8533]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="m-0 text-sm md:text-base font-bold text-gray-800 dark:text-slate-100">
                          Order #{order.order_number?.slice(0, 12)}
                        </h4>
                        <p className="my-1 text-xs md:text-sm text-gray-600 dark:text-slate-300">
                          Store: <strong className="text-gray-800 dark:text-slate-200">{order.store_name}</strong>
                        </p>
                        <p className="my-0.5 text-[10px] md:text-xs text-gray-500 dark:text-slate-400">
                          🚚 {order.shipping_method || 'Shipping'} | 📅 {new Date(order.created_at).toLocaleDateString()}
                        </p>
                        <p className="mt-1 mb-0 text-[13px] md:text-[15px] font-bold text-[#ff6a00] dark:text-[#ff8533]">
                          TZS {order.grand_total?.toLocaleString() || 0}
                        </p>
                      </div>
                    </div>
                    <div className="flex md:flex-col items-center md:items-end gap-2 md:gap-0 md:text-right">
                      <span className={`text-[10px] md:text-[11px] px-2.5 md:px-3 py-1 md:py-1 rounded-full font-bold uppercase inline-block ${
                        order.status === 'delivered' ? 'bg-green-50 text-green-700' : 
                        order.status === 'cancelled' ? 'bg-red-50 text-red-700' : 
                        'bg-orange-50 text-orange-700'
                      }`}>
                        {getStatusLabel(order.status)}
                      </span>
                      {!isMobile && (
                        <ChevronRight size={20} className="text-gray-400 dark:text-slate-500 mt-2" />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}