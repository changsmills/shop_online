// src/pages/Favorites.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Heart, Trash2, ShoppingCart, Star, Store, Eye } from 'lucide-react';
import api from '../axiosConfig';
import toast, { Toaster } from 'react-hot-toast';
import { useCart } from '../context/CartContext';

// 🔥 Fetch favorites
const fetchFavorites = async () => {
  const token = localStorage.getItem('access_token');
  if (!token) return [];
  const res = await api.get('/favorites/', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.results || res.data || [];
};

export default function Favorites() {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { addToCart } = useCart();

  const isAuthenticated = !!localStorage.getItem('access_token');

  const { data: favorites = [], isLoading, isError } = useQuery({
    queryKey: ['myFavorites'],
    queryFn: fetchFavorites,
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 2,
  });

  const handleRemoveFavorite = async (favoriteId) => {
    if (!window.confirm('Una uhakika unataka kuondoa bidhaa hii kwenye favorites?')) return;
    try {
      const token = localStorage.getItem('access_token');
      await api.delete(`/favorites/${favoriteId}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Imeondolewa kwenye favorites.');
      queryClient.invalidateQueries({ queryKey: ['myFavorites'] });
    } catch (err) {
      toast.error('Imeshindwa kuondoa: ' + (err.response?.data?.detail || err.message));
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-gray-50 dark:bg-black">
        <Heart size={48} className="text-gray-300 mb-3" />
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
          Ingia ili kuona Vipendwa Vyako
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
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-56 bg-white dark:bg-[#111] rounded-2xl animate-pulse" />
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
          <p className="text-sm text-gray-500">Imeshindwa kupata favorites. Jaribu tena.</p>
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
        <h1 className="text-base font-extrabold text-gray-900 dark:text-white m-0 flex items-center gap-2">
          <Heart size={18} className="text-red-500" fill="currentColor" />
          {i18n.language === 'sw' ? 'Vipendwa Vyangu' : 'My Favorites'}
        </h1>
      </div>

      <div className="max-w-6xl mx-auto px-3 md:px-4 pt-4">
        {favorites.length === 0 ? (
          <div className="bg-white dark:bg-[#111] rounded-2xl p-10 text-center border border-gray-200 dark:border-gray-800">
            <Heart size={48} className="text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">
              {i18n.language === 'sw'
                ? 'Hujabonyeza moyo kwenye bidhaa yoyote bado.'
                : 'You haven\'t favorited any product yet.'}
            </p>
            <button
              onClick={() => navigate('/dashboard')}
              className="mt-4 px-5 py-2 bg-[#f97316] text-white rounded-xl font-bold text-sm"
            >
              {i18n.language === 'sw' ? 'Tembelea Duka' : 'Browse Products'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {favorites.map((fav) => {
              const product = fav.product || fav;
              const image =
                product.cover_image_url ||
                product.cover_image ||
                'https://via.placeholder.com/200';

              return (
                <div
                  key={fav.id}
                  className="bg-white dark:bg-[#111] rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                >
                  {/* Image */}
                  <div
                    onClick={() => navigate(`/product/${product.id}`)}
                    className="relative w-full aspect-square bg-gray-100 dark:bg-gray-900 overflow-hidden cursor-pointer"
                  >
                    <img
                      src={image}
                      alt={product.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://via.placeholder.com/200';
                      }}
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFavorite(fav.id);
                      }}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 text-red-500 flex items-center justify-center shadow-md hover:bg-red-500 hover:text-white transition-colors"
                      title="Remove"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Info */}
                  <div className="p-3 flex-1 flex flex-col">
                    <h4
                      onClick={() => navigate(`/product/${product.id}`)}
                      className="text-xs md:text-[13px] font-bold text-gray-900 dark:text-white m-0 mb-1 line-clamp-2 cursor-pointer hover:text-[#f97316]"
                    >
                      {product.name}
                    </h4>

                    {product.store_name && (
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 m-0 flex items-center gap-1">
                        <Store size={10} /> {product.store_name}
                      </p>
                    )}

                    <p className="text-sm font-extrabold text-[#f97316] m-0 mt-1">
                      TZS {Number(product.price).toLocaleString()}
                    </p>

                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => navigate(`/product/${product.id}`)}
                        className="flex-1 py-2 bg-gray-100 dark:bg-[#1f2937] text-gray-700 dark:text-gray-200 text-[10px] font-bold rounded-lg flex items-center justify-center gap-1 hover:bg-gray-200"
                      >
                        <Eye size={12} /> Ona
                      </button>
                      <button
                        onClick={() => {
                          addToCart({
                            ...product,
                            quantity: 1,
                            selected_color: product.selected_color || null,
                            selected_size: product.selected_size || null,
                          });
                          toast.success('Imeongezwa kwenye kikapu!');
                        }}
                        className="flex-1 py-2 bg-[#f97316] text-white text-[10px] font-bold rounded-lg flex items-center justify-center gap-1 hover:bg-[#e55a00]"
                      >
                        <ShoppingCart size={12} /> Ongeza
                      </button>
                    </div>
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