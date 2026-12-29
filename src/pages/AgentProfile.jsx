// src/pages/AgentProfile.jsx
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, MapPin, Star, ShieldCheck, Share2, MessageCircle,
  Users, Store, ThumbsUp, Award, CheckCircle, Clock, TrendingUp, Send,
  ShoppingBag, ExternalLink
} from 'lucide-react';
import api from '../axiosConfig';
import toast, { Toaster } from 'react-hot-toast';

// 🔥 Fetch winga mmoja
const fetchAgent = async (id) => {
  const response = await api.get(`/agents/${id}/`);
  return response.data;
};

// 🔥 Tuma review/rating
const submitReview = async ({ agentId, rating, comment }) => {
  const response = await api.post(`/agents/${agentId}/reviews/`, {
    rating,
    comment,
  });
  return response.data;
};

export default function AgentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);

  const isAuthenticated = !!localStorage.getItem('access_token');

  const { data: agent, isLoading, isError } = useQuery({
    queryKey: ['agent', id],
    queryFn: () => fetchAgent(id),
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
  });

  // 🔥 Pata bidhaa za maduka ya Winga huyu
  const { data: storeProducts = [], isLoading: loadingProducts } = useQuery({
    queryKey: ['agentStoreProducts', id],
    queryFn: async () => {
      const stores = agent?.approved_stores || [];
      if (stores.length === 0) return [];

      const promises = stores.map((store) =>
        api
          .get('/products/', { params: { store_id: store.id } })
          .then((res) => {
            const list = res.data.results || res.data || [];
            return list.map((p) => ({ ...p, _store: store }));
          })
          .catch(() => [])
      );
      const results = await Promise.all(promises);
      return results.flat();
    },
    enabled: !!agent && (agent.approved_stores?.length > 0),
    staleTime: 1000 * 60 * 5,
  });

  const mutation = useMutation({
    mutationFn: submitReview,
    onSuccess: () => {
      toast.success('Maoni yako yametumwa! Asante.', { duration: 3000 });
      setRating(0);
      setComment('');
      setShowReviewForm(false);
      queryClient.invalidateQueries({ queryKey: ['agent', id] });
    },
    onError: (err) => {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.non_field_errors?.[0] ||
        'Imeshindwa kutuma maoni. Jaribu tena.';
      toast.error(msg, { duration: 4000 });
    },
  });

  const handleSubmitReview = (e) => {
    e.preventDefault();
    if (mutation.isPending) return;
    if (rating === 0) {
      toast.error('Tafadhali chagua nyota kwanza.', { duration: 3000 });
      return;
    }
    mutation.mutate({ agentId: id, rating, comment });
  };

  const handleWriteReviewClick = () => {
    if (!isAuthenticated) {
      toast('Tafadhali ingia kwanza ili kuandika maoni.', { icon: '🔐', duration: 3000 });
      navigate('/dashboard/login', { state: { from: `/agent/${id}` } });
      return;
    }
    setShowReviewForm(prev => !prev);
  };

  // 🔥 Loading
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8f8f8] dark:bg-black pb-20 font-sans">
        <div className="sticky top-0 z-40 bg-white dark:bg-[#0a0a0a] border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-800 animate-pulse"></div>
          <div className="h-5 w-32 bg-gray-200 dark:bg-gray-800 rounded animate-pulse"></div>
        </div>
        <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
          <div className="bg-white dark:bg-[#111] rounded-2xl p-5 border border-gray-200 dark:border-gray-800 animate-pulse">
            <div className="flex gap-4">
              <div className="w-20 h-20 rounded-full bg-gray-200 dark:bg-gray-800"></div>
              <div className="flex-1 space-y-2">
                <div className="h-5 w-32 bg-gray-200 dark:bg-gray-800 rounded"></div>
                <div className="h-3 w-24 bg-gray-200 dark:bg-gray-800 rounded"></div>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2 mt-4">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-14 bg-gray-200 dark:bg-gray-800 rounded-xl"></div>)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !agent) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-white dark:bg-black">
        <p className="text-4xl mb-2">🙁</p>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Winga Hakupatikana</h2>
        <p className="text-sm text-gray-500 mt-1">Winga huyu hayupo kwenye mfumo.</p>
        <button
          onClick={() => navigate('/agents')}
          className="mt-4 px-5 py-2 bg-[#f97316] text-white rounded-xl font-bold text-sm"
        >
          Tafuta Mawinga Wengine
        </button>
      </div>
    );
  }

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: `${agent.name} - Skyfall Winga`,
      text: `Angalia Winga huyu kwenye Skyfall: ${agent.name} (${agent.specialization})`,
      url: shareUrl,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await navigator.clipboard.writeText(shareUrl); alert('Link imenakiliwa!'); }
    } catch (err) { console.log('Share cancelled'); }
  };

  const handleMessage = () => {
    if (!isAuthenticated) {
      toast('Tafadhali ingia kwanza ili kuwasiliana na winga.', { icon: '🔐', duration: 3000 });
      navigate('/dashboard/login', { state: { from: `/agent/${id}` } });
      return;
    }
    const partnerId = agent.profile_id || agent.user_id;
    if (!partnerId) {
      alert('Winga huyu hana profile ID. Haiwezekani kuanza mazungumzo.');
      return;
    }
    navigate('/dashboard/messages', {
      state: {
        sellerId: partnerId,
        sellerName: agent.name,
        productContext: agent.specialization ? `Winga: ${agent.specialization}` : undefined,
      },
    });
  };

  // 🔥 Fungua Store Page au Dashboard ya Store
  const handleOpenStore = (store) => {
    const storeId = store.id || store;
    if (!storeId) return;
    // Kama ni mmiliki wa duka (kama unaweza ku-check), nenda dashboard; vinginevyo store page
    // Kwa sasa, tunampeleka kwenye Store Page ya umma
    navigate(`/store/${storeId}`);
  };

  return (
    <div className="min-h-screen bg-[#f8f8f8] dark:bg-black pb-20 font-sans">
      <Toaster position="top-center" reverseOrder={false} />

      {/* HEADER */}
      <div className="sticky top-0 z-40 bg-white dark:bg-[#0a0a0a] border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-white"
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-base font-extrabold text-gray-900 dark:text-white m-0">
          {i18n.language === 'sw' ? 'Taarifa za Winga' : 'Winga Profile'}
        </h1>
      </div>

      {/* PROFILE CARD */}
      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">

        {/* KADI KUU */}
        <div className="bg-white dark:bg-[#111] rounded-2xl p-5 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="relative w-20 h-20 rounded-full overflow-hidden bg-gray-100 ring-2 ring-[#f97316] shrink-0">
              <img
                src={agent.profile_image || `https://ui-avatars.com/api/?name=${encodeURIComponent(agent.name || 'Winga')}&background=f97316&color=fff`}
                alt={agent.name}
                className="w-full h-full object-cover"
              />
              {agent.is_verified && (
                <span className="absolute bottom-1 right-1 bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center border-2 border-white dark:border-black">
                  <ShieldCheck size={14} />
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-extrabold text-gray-900 dark:text-white m-0 truncate">
                {agent.name}
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-300 m-0 flex items-center gap-1 mt-1">
                <MapPin size={12} /> {agent.location}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-1 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full">
                  <ShieldCheck size={11} /> {i18n.language === 'sw' ? 'Winga Aliyethibitishwa' : 'Verified Winga'}
                </span>
                <span className="text-[10px] text-orange-700 dark:text-orange-300 font-semibold flex items-center gap-1 bg-orange-50 dark:bg-orange-900/30 px-2 py-0.5 rounded-full">
                  <Award size={11} /> {agent.specialization}
                </span>
              </div>
            </div>
            <button
              onClick={handleShare}
              className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#1f2937] flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-[#f97316] hover:text-white transition-colors shrink-0"
              title="Share"
            >
              <Share2 size={16} />
            </button>
          </div>

          {/* TAKWIMU */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-2.5 text-center border border-yellow-100 dark:border-yellow-900/40">
              <p className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center justify-center gap-0.5">
                <Star size={10} fill="currentColor" className="text-yellow-500" /> Rating
              </p>
              <p className="text-sm font-extrabold text-yellow-700 dark:text-yellow-400 mt-0.5">{agent.rating}</p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-2.5 text-center border border-blue-100 dark:border-blue-900/40">
              <p className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center justify-center gap-0.5">
                <TrendingUp size={10} className="text-blue-500" /> Deals
              </p>
              <p className="text-sm font-extrabold text-blue-700 dark:text-blue-400 mt-0.5">{agent.deals_closed}+</p>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-2.5 text-center border border-green-100 dark:border-green-900/40">
              <p className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center justify-center gap-0.5">
                <Users size={10} className="text-green-600" /> Wateja
              </p>
              <p className="text-sm font-extrabold text-green-700 dark:text-green-400 mt-0.5">{agent.clients_served || 0}+</p>
            </div>
            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-2.5 text-center border border-purple-100 dark:border-purple-900/40">
              <p className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center justify-center gap-0.5">
                <Store size={10} className="text-purple-600" /> Maduka
              </p>
              <p className="text-sm font-extrabold text-purple-700 dark:text-purple-400 mt-0.5">{agent.verified_stores || 0}+</p>
            </div>
          </div>

          {agent.experience_years && (
            <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
              <Clock size={12} />
              {i18n.language === 'sw'
                ? `Amefanya kazi na Skyfall kwa miaka ${agent.experience_years}`
                : `Working with Skyfall for ${agent.experience_years} years`}
            </div>
          )}

          <div className="mt-4 bg-orange-50/70 dark:bg-[#1a1000] border-l-4 border-[#f97316] p-3 rounded-r-lg">
            <p className="text-xs text-gray-800 dark:text-gray-200 italic leading-relaxed m-0">
              "{i18n.language === 'sw' ? agent.tweet_sw : agent.tweet}"
            </p>
          </div>

          <div className="mt-4">
            <h5 className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
              {i18n.language === 'sw' ? 'Kuhusu Winga Huyu' : 'About This Winga'}
            </h5>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed m-0">
              {i18n.language === 'sw' ? agent.bio_sw : agent.bio}
            </p>
          </div>

          <div className="flex gap-2 mt-5">
            <button
              onClick={handleMessage}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              <MessageCircle size={16} /> {i18n.language === 'sw' ? 'Wasiliana' : 'Message'}
            </button>
            <button
              onClick={() => navigate('/agents')}
              className="flex-1 bg-[#f97316] hover:bg-orange-600 text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              {i18n.language === 'sw' ? 'Mawinga Wengine' : 'Other Winga'}
            </button>
          </div>
        </div>

        {/* 🔥 BIDHAA ZA MADUKA YAKE */}
        {agent.approved_stores && agent.approved_stores.length > 0 && (
          <div className="bg-white dark:bg-[#111] rounded-2xl p-4 border border-gray-200 dark:border-gray-800 shadow-sm">
            <h3 className="text-sm font-extrabold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <ShoppingBag size={16} className="text-[#f97316]" />
              {i18n.language === 'sw' ? 'Bidhaa za Maduka Yake' : 'Products from Their Stores'}
              <span className="text-[10px] bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 px-2 py-0.5 rounded-full font-bold">
                {storeProducts.length}
              </span>
            </h3>

            {/* Orodha ya maduka (clickable -> Store Page) */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {agent.approved_stores.map((store) => (
                <button
                  key={store.id}
                  onClick={() => handleOpenStore(store)}
                  className="text-[10px] bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                >
                  <Store size={10} /> {store.store_name}
                  {store.is_verified && <ShieldCheck size={10} className="text-blue-600" />}
                </button>
              ))}
            </div>

            {loadingProducts ? (
              <div className="text-center py-6 text-xs text-gray-500">Inapakia bidhaa...</div>
            ) : storeProducts.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-4">
                {i18n.language === 'sw'
                  ? 'Hakuna bidhaa zilizowekwa bado.'
                  : 'No products available yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {storeProducts.slice(0, 12).map((p) => (
                  <div
                    key={p.id}
                    onClick={() => navigate(`/product/${p.id}`)}
                    className="bg-gray-50 dark:bg-[#1a1a1a] rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 cursor-pointer hover:shadow-md transition-all group"
                  >
                    <div className="w-full h-24 bg-gray-100 dark:bg-gray-900 overflow-hidden">
                      <img
                        src={
                          p.cover_image_url ||
                          (p.cover_image ? `${p.cover_image}` : 'https://via.placeholder.com/150')
                        }
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://via.placeholder.com/150';
                        }}
                      />
                    </div>
                    <div className="p-2">
                      <p className="text-[11px] font-semibold text-gray-900 dark:text-white truncate m-0">
                        {p.name}
                      </p>
                      <p className="text-xs font-bold text-[#f97316] m-0 mt-0.5">
                        TZS {Number(p.price).toLocaleString()}
                      </p>
                      <p className="text-[9px] text-gray-500 m-0 mt-0.5 flex items-center gap-1">
                        <Store size={9} /> {p._store.store_name}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 🔥 SEHEMU YA TOA MAONI & RATING */}
        <div className="bg-white dark:bg-[#111] rounded-2xl p-4 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <Star size={16} className="text-yellow-500" fill="currentColor" />
              {i18n.language === 'sw' ? 'Toa Maoni & Rating' : 'Rate & Review'}
            </h3>
            <button
              onClick={handleWriteReviewClick}
              className="text-xs font-bold text-[#f97316] hover:underline"
            >
              {!isAuthenticated
                ? (i18n.language === 'sw' ? 'Ingia Kuandika' : 'Login to Review')
                : showReviewForm
                  ? (i18n.language === 'sw' ? 'Funga' : 'Close')
                  : (i18n.language === 'sw' ? 'Andika Maoni' : 'Write Review')}
            </button>
          </div>

          {!isAuthenticated && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/40 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-700 dark:text-gray-300 m-0 mb-2">
                {i18n.language === 'sw'
                  ? 'Tafadhali ingia kwenye akaunti yako ili kuandika maoni na kumpa winga huyu rating.'
                  : 'Please sign in to your account to write a review and rate this winga.'}
              </p>
              <button
                onClick={() => navigate('/dashboard/login', { state: { from: `/agent/${id}` } })}
                className="px-4 py-2 bg-[#f97316] hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-colors"
              >
                {i18n.language === 'sw' ? 'Ingia Sasa' : 'Sign In Now'}
              </button>
            </div>
          )}

          {isAuthenticated && showReviewForm && (
            <form onSubmit={handleSubmitReview} className="space-y-3">
              <div className="flex items-center justify-center gap-1.5">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      size={28}
                      fill={(hoverRating || rating) >= star ? '#facc15' : 'none'}
                      className={(hoverRating || rating) >= star ? 'text-yellow-500' : 'text-gray-300 dark:text-gray-600'}
                    />
                  </button>
                ))}
              </div>
              <p className="text-center text-xs text-gray-500 dark:text-gray-400">
                {rating > 0
                  ? `${rating} / 5 ${i18n.language === 'sw' ? 'nyota' : 'stars'}`
                  : (i18n.language === 'sw' ? 'Chagua nyota' : 'Select stars')}
              </p>

              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                placeholder={i18n.language === 'sw' ? 'Andika maoni yako kuhusu winga huyu...' : 'Write your review about this winga...'}
                className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#0f172a] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#f97316]"
              />

              <button
                type="submit"
                disabled={mutation.isPending}
                className="w-full bg-[#f97316] hover:bg-orange-600 text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
              >
                <Send size={14} /> {mutation.isPending ? 'Inatuma...' : (i18n.language === 'sw' ? 'Tuma Maoni' : 'Submit Review')}
              </button>
            </form>
          )}
        </div>

        {/* 🔥 MAONI YA WATEJA */}
        {agent.reviews && agent.reviews.length > 0 && (
          <div className="bg-white dark:bg-[#111] rounded-2xl p-4 border border-gray-200 dark:border-gray-800 shadow-sm">
            <h3 className="text-sm font-extrabold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <ThumbsUp size={16} className="text-blue-600" />
              {i18n.language === 'sw' ? 'Maoni ya Wateja' : 'Customer Reviews'}
              <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-bold">
                {agent.reviews.length}
              </span>
            </h3>
            <div className="space-y-3">
              {agent.reviews.map((r, idx) => (
                <div
                  key={idx}
                  className="bg-gray-50 dark:bg-[#1a1a1a] border border-gray-200 dark:border-gray-700 rounded-xl p-3"
                >
                  <div className="flex items-start gap-2">
                    <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center shrink-0">
                      <Users size={14} className="text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-gray-900 dark:text-white m-0 truncate">
                          {r.user_name || 'Mteja'}
                        </p>
                        <span className="text-[10px] font-bold text-yellow-600 flex items-center gap-0.5 shrink-0">
                          <Star size={10} fill="currentColor" /> {r.rating}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-1.5 italic leading-relaxed m-0">
                        "{r.comment}"
                      </p>
                      {r.created_at && (
                        <p className="text-[9px] text-gray-400 mt-1">
                          {new Date(r.created_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* USHUHUDA WA MADUKA */}
        {agent.testimonials && agent.testimonials.length > 0 && (
          <div className="bg-white dark:bg-[#111] rounded-2xl p-4 border border-gray-200 dark:border-gray-800 shadow-sm">
            <h3 className="text-sm font-extrabold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <ThumbsUp size={16} className="text-green-600" />
              {i18n.language === 'sw' ? 'Ushuhuda kutoka Maduka' : 'Store Testimonials'}
              <span className="text-[10px] bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 px-2 py-0.5 rounded-full font-bold">
                {agent.testimonials.length}
              </span>
            </h3>
            <div className="space-y-3">
              {agent.testimonials.map((t, idx) => (
                <div
                  key={idx}
                  className="bg-gray-50 dark:bg-[#1a1a1a] border border-gray-200 dark:border-gray-700 rounded-xl p-3"
                >
                  <div className="flex items-start gap-2">
                    <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center shrink-0">
                      <Store size={14} className="text-green-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-gray-900 dark:text-white m-0 flex items-center gap-1 truncate">
                          {t.store_name}
                          {t.is_verified_store && (
                            <ShieldCheck size={12} className="text-blue-600 shrink-0" />
                          )}
                        </p>
                        <span className="text-[10px] font-bold text-yellow-600 flex items-center gap-0.5 shrink-0">
                          <Star size={10} fill="currentColor" /> {t.rating}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-1.5 italic leading-relaxed m-0">
                        "{t.comment}"
                      </p>
                      {t.is_verified_store && (
                        <p className="text-[9px] text-blue-600 dark:text-blue-400 font-semibold mt-1.5 flex items-center gap-1">
                          <CheckCircle size={9} /> {i18n.language === 'sw' ? 'Duka Limethibitishwa' : 'Verified Store'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* UBOREZI */}
        <div className="bg-white dark:bg-[#111] rounded-2xl p-4 border border-gray-200 dark:border-gray-800 shadow-sm">
          <h3 className="text-sm font-extrabold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <Award size={16} className="text-[#f97316]" />
            {i18n.language === 'sw' ? 'Ubobezi Wake' : 'Specialties'}
          </h3>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 text-xs font-bold border border-orange-200 dark:border-orange-800">
              {agent.specialization}
            </span>
            {agent.category_name && (
              <span className="px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold border border-blue-200 dark:border-blue-800">
                {i18n.language === 'sw' ? agent.category_name_sw || agent.category_name : agent.category_name}
              </span>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}