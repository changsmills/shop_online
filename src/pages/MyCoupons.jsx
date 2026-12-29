// src/pages/MyCoupons.jsx
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Ticket, Gift, CheckCircle, Clock, XCircle,
  Copy, ShoppingBag, Sparkles, TrendingDown
} from 'lucide-react';
import api from '../axiosConfig';
import toast, { Toaster } from 'react-hot-toast';

// 🔥 Fetch coupons za mtumiaji
const fetchMyCoupons = async () => {
  const token = localStorage.getItem('access_token');
  if (!token) return [];
  const res = await api.get('/coupons/my/', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.results || res.data || [];
};

// 🔥 Claim gift coupon (backend endpoint)
const claimGiftCoupon = async () => {
  const token = localStorage.getItem('access_token');
  const res = await api.post(
    '/coupons/claim-gift/',
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
};

export default function MyCoupons() {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('active'); // active | used | expired
  const [isClaiming, setIsClaiming] = useState(false);

  const isAuthenticated = !!localStorage.getItem('access_token');

  const { data: coupons = [], isLoading, isError } = useQuery({
    queryKey: ['myCoupons'],
    queryFn: fetchMyCoupons,
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 2,
  });

  // 🔥 Tracking: tenganisha kwa status
  const { activeCoupons, usedCoupons, expiredCoupons } = useMemo(() => {
    const now = new Date();
    const active = [];
    const used = [];
    const expired = [];

    coupons.forEach((c) => {
      if (c.is_used || c.status === 'used') {
        used.push(c);
      } else if (c.expires_at && new Date(c.expires_at) < now) {
        expired.push(c);
      } else {
        active.push(c);
      }
    });

    return { activeCoupons: active, usedCoupons: used, expiredCoupons: expired };
  }, [coupons]);

  // 🔥 Claim gift
  const handleClaimGift = async () => {
    if (!isAuthenticated) {
      toast('Tafadhali ingia kwanza.', { icon: '🔐' });
      navigate('/dashboard/login');
      return;
    }
    setIsClaiming(true);
    try {
      const gift = await claimGiftCoupon();
      toast.success(`🎁 Umepata gift coupon: ${gift.code || 'Punguzo la karibu!'}`);
      queryClient.invalidateQueries({ queryKey: ['myCoupons'] });
    } catch (err) {
      toast.error(
        'Imeshindwa kupata gift: ' + (err.response?.data?.detail || err.message)
      );
    } finally {
      setIsClaiming(false);
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success('Code imenakiliwa!');
  };

  const currentList =
    activeTab === 'active'
      ? activeCoupons
      : activeTab === 'used'
      ? usedCoupons
      : expiredCoupons;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-gray-50 dark:bg-black">
        <Ticket size={48} className="text-gray-300 mb-3" />
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
          Ingia ili kuona Kuponi Zako
        </h2>
        <button
          onClick={() => navigate('/dashboard/login')}
          className="mt-4 px-5 py-2 bg-[#f97316] text-white rounded-xl font-bold text-sm"
        >
          Ingia Sasa
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-black p-4">
        <div className="max-w-2xl mx-auto space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-24 bg-white dark:bg-[#111] rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center p-6">
        <div>
          <p className="text-4xl mb-2">⚠️</p>
          <p className="text-sm text-gray-500">Imeshindwa kupata kuponi. Jaribu tena.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f8f8] dark:bg-black pb-20 font-sans">
      <Toaster position="top-center" />

      {/* HEADER */}
      <div className="sticky top-0 z-40 bg-white dark:bg-[#0a0a0a] border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-white"
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-base font-extrabold text-gray-900 dark:text-white m-0">
          {i18n.language === 'sw' ? 'Kuponi Zangu' : 'My Coupons'}
        </h1>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">

        {/* 🔥 GIFT CARD */}
        <div className="bg-gradient-to-br from-[#f97316] to-[#ff8c33] rounded-2xl p-4 text-white shadow-md">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                <Gift size={24} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold m-0">
                  {i18n.language === 'sw' ? 'Pata Gift Coupon' : 'Claim Gift Coupon'}
                </h2>
                <p className="text-xs opacity-90 m-0 mt-0.5">
                  {i18n.language === 'sw'
                    ? 'Bonyeza kupata punguzo la karibu!'
                    : 'Tap to claim a discount reward!'}
                </p>
              </div>
            </div>
            <button
              onClick={handleClaimGift}
              disabled={isClaiming}
              className="px-4 py-2 bg-white text-[#f97316] text-xs font-bold rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50 flex items-center gap-1"
            >
              <Sparkles size={14} /> {isClaiming ? '...' : (i18n.language === 'sw' ? 'Pata' : 'Claim')}
            </button>
          </div>
        </div>

        {/* 🔥 TABS */}
        <div className="flex gap-1.5 bg-white dark:bg-[#111] p-1.5 rounded-xl border border-gray-200 dark:border-gray-800">
          {[
            { id: 'active', label: i18n.language === 'sw' ? 'Zinazotumika' : 'Active', count: activeCoupons.length, icon: <CheckCircle size={14} /> },
            { id: 'used', label: i18n.language === 'sw' ? 'Zilizotumika' : 'Used', count: usedCoupons.length, icon: <TrendingDown size={14} /> },
            { id: 'expired', label: i18n.language === 'sw' ? 'Zilizopitwa' : 'Expired', count: expiredCoupons.length, icon: <XCircle size={14} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-[#f97316] text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              {tab.icon} {tab.label}
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-800'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* 🔥 ORODHA YA COUPONS */}
        {currentList.length === 0 ? (
          <div className="bg-white dark:bg-[#111] rounded-2xl p-8 text-center border border-gray-200 dark:border-gray-800">
            <Ticket size={40} className="text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">
              {i18n.language === 'sw' ? 'Hakuna kuponi kwenye kundi hili.' : 'No coupons in this tab.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {currentList.map((coupon) => {
              const isUsed = coupon.is_used || coupon.status === 'used';
              const isExpired = coupon.expires_at && new Date(coupon.expires_at) < new Date();

              return (
                <div
                  key={coupon.id}
                  className={`bg-white dark:bg-[#111] rounded-2xl border p-4 relative overflow-hidden ${
                    isUsed
                      ? 'border-gray-200 dark:border-gray-800 opacity-80'
                      : isExpired
                      ? 'border-red-200 dark:border-red-900/40'
                      : 'border-[#f97316]/30 dark:border-[#f97316]/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Ticket size={16} className="text-[#f97316] shrink-0" />
                        <h4 className="text-sm font-extrabold text-gray-900 dark:text-white m-0 truncate">
                          {coupon.title || coupon.description || 'Coupon'}
                        </h4>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 m-0">
                        {coupon.description}
                      </p>

                      {/* Code */}
                      {coupon.code && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-xs font-mono font-bold bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-2 py-1 rounded-lg border border-orange-200 dark:border-orange-800">
                            {coupon.code}
                          </span>
                          {!isUsed && !isExpired && (
                            <button
                              onClick={() => handleCopyCode(coupon.code)}
                              className="p-1.5 rounded-lg bg-gray-100 dark:bg-[#1f2937] text-gray-600 dark:text-gray-300 hover:bg-[#f97316] hover:text-white transition-colors"
                              title="Copy code"
                            >
                              <Copy size={12} />
                            </button>
                          )}
                        </div>
                      )}

                      {/* Tracking: tarehe za matumizi */}
                      <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                        {coupon.discount_type && (
                          <span className="flex items-center gap-1">
                            <TrendingDown size={10} />
                            {coupon.discount_type === 'percentage'
                              ? `${coupon.discount_value}%`
                              : `TZS ${Number(coupon.discount_value || 0).toLocaleString()}`}
                          </span>
                        )}
                        {coupon.min_order_amount && (
                          <span className="flex items-center gap-1">
                            <ShoppingBag size={10} /> Min: TZS {Number(coupon.min_order_amount).toLocaleString()}
                          </span>
                        )}
                        {coupon.expires_at && (
                          <span className={`flex items-center gap-1 ${isExpired ? 'text-red-500' : ''}`}>
                            <Clock size={10} /> {isExpired ? 'Expired' : 'Expires'}: {new Date(coupon.expires_at).toLocaleDateString()}
                          </span>
                        )}
                        {isUsed && coupon.used_at && (
                          <span className="flex items-center gap-1 text-green-600">
                            <CheckCircle size={10} /> Used: {new Date(coupon.used_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Badge ya hali */}
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isUsed
                          ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                          : isExpired
                          ? 'bg-red-100 text-red-700'
                          : 'bg-green-100 text-green-700'
                      }`}
                    >
                      {isUsed ? 'USED' : isExpired ? 'EXPIRED' : 'ACTIVE'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}