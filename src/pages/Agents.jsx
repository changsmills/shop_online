// src/pages/Agents.jsx
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  Search, MapPin, Star, ShieldCheck, Share2, MessageCircle, ArrowLeft,
  ThumbsUp, Link2, Link2Off, Store, Award, ChevronDown, ChevronUp, Filter, X
} from 'lucide-react';
import api from '../axiosConfig';

// 🔥 Fetch agents kutoka backend
const fetchAgents = async () => {
  const response = await api.get('/agents/');
  return response.data.results || response.data || [];
};

export default function Agents() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [followedAgents, setFollowedAgents] = useState({});
  const [expandedAgent, setExpandedAgent] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { data: agents = [], isLoading, isError } = useQuery({
    queryKey: ['agents'],
    queryFn: fetchAgents,
    staleTime: 1000 * 60 * 5,
  });

  // 🔥 Mikoa yote
  const locations = useMemo(() => {
    const locs = agents.map(a => a.location).filter(Boolean);
    return ['All', ...new Set(locs)];
  }, [agents]);

  // 🔥 Kategoria za bidhaa
  const categories = useMemo(() => {
    const cats = agents
      .filter(a => a.category_id || a.category_name)
      .map(a => ({
        id: a.category_id || a.category_name,
        name: a.category_name || a.category_id,
        name_sw: a.category_name_sw || a.category_name,
      }));
    const unique = Array.from(new Map(cats.map(c => [c.id, c])).values());
    return [{ id: 'All', name: 'All', name_sw: 'Zote' }, ...unique];
  }, [agents]);

  // 🔥 Filter
  const filteredAgents = useMemo(() => {
    return agents.filter(agent => {
      const search = searchTerm.toLowerCase();
      const matchesSearch =
        (agent.name || '').toLowerCase().includes(search) ||
        (agent.specialization || '').toLowerCase().includes(search) ||
        (agent.category_name || '').toLowerCase().includes(search);

      const matchesLocation =
        selectedLocation === 'All' || agent.location === selectedLocation;

      const matchesCategory =
        selectedCategory === 'All' ||
        String(agent.category_id) === String(selectedCategory) ||
        agent.category_name === selectedCategory;

      return matchesSearch && matchesLocation && matchesCategory;
    });
  }, [agents, searchTerm, selectedLocation, selectedCategory]);

  // 🔥 Share all
  const handleShareAll = async () => {
    const shareUrl = `${window.location.origin}/agents`;
    const shareData = {
      title: 'Skyfall Winga / Madalali',
      text: 'Angalia mawinga wote waliothibitishwa kwenye Skyfall — wataalamu wa kuunganisha bidhaa sokoni kwa bei safi!',
      url: shareUrl,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await navigator.clipboard.writeText(shareUrl); alert('Link imenakiliwa!'); }
    } catch (err) { console.log('Share cancelled'); }
  };

  const toggleFollow = (agentId) => {
    setFollowedAgents(prev => ({ ...prev, [agentId]: !prev[agentId] }));
  };

  const toggleExpand = (agentId) => {
    setExpandedAgent(prev => (prev === agentId ? null : agentId));
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedLocation('All');
    setSelectedCategory('All');
  };

  // 🔥 KUFUNGUA MASSAGE NA WINGA HUYU (kupitia Messages page)
  const handleMessageAgent = (agent) => {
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

  // 🔥 KUFUNGUA PROFILE YA WINGA
  const handleOpenProfile = (agentId) => {
    const url = `/agent/${agentId}`;
    if (window.innerWidth > 1024) {
      window.open(url, '_blank');
    } else {
      navigate(url);
    }
  };

  const FilterContent = () => (
    <>
      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder={i18n.language === 'sw' ? 'Tafuta winga...' : 'Search winga...'}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#f97316]"
        />
      </div>

      {/* Mkoa */}
      <div>
        <p className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5 flex items-center gap-1">
          <MapPin size={11} /> {i18n.language === 'sw' ? 'Mkoa' : 'Location'}
        </p>
        <div className="flex flex-col gap-1">
          {locations.map(loc => (
            <button
              key={loc}
              onClick={() => setSelectedLocation(loc)}
              className={`text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                selectedLocation === loc
                  ? 'bg-[#f97316] text-white'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1a1a1a]'
              }`}
            >
              {loc === 'All' ? (i18n.language === 'sw' ? 'Zote' : 'All') : loc}
            </button>
          ))}
        </div>
      </div>

      {/* Kategoria */}
      <div>
        <p className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5 flex items-center gap-1">
          <Award size={11} /> {i18n.language === 'sw' ? 'Kategoria ya Bidhaa' : 'Product Category'}
        </p>
        <div className="flex flex-col gap-1">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors leading-tight ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1a1a1a]'
              }`}
            >
              {cat.id === 'All'
                ? (i18n.language === 'sw' ? 'Zote' : 'All')
                : (i18n.language === 'sw' ? cat.name_sw : cat.name)}
            </button>
          ))}
        </div>
      </div>

      {(searchTerm || selectedLocation !== 'All' || selectedCategory !== 'All') && (
        <button
          onClick={resetFilters}
          className="w-full mt-2 text-[11px] text-red-500 font-semibold flex items-center justify-center gap-1 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
        >
          <X size={12} /> {i18n.language === 'sw' ? 'Ondoa Vichujio' : 'Clear Filters'}
        </button>
      )}
    </>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8f8f8] dark:bg-black p-4">
        <div className="max-w-6xl mx-auto flex gap-6">
          <div className="hidden lg:block w-[260px] h-96 bg-white dark:bg-[#111] rounded-2xl animate-pulse"></div>
          <div className="flex-1 max-w-2xl space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white dark:bg-[#111] rounded-2xl p-4 h-40 animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center p-6">
        <div>
          <p className="text-4xl mb-2">⚠️</p>
          <p className="text-sm text-gray-500">Imeshindwa kupata data ya mawinga. Jaribu tena.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f8f8] dark:bg-black font-sans pb-20">
      {/* HEADER */}
      <div className="sticky top-0 z-40 bg-white dark:bg-[#0a0a0a] border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-white"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-base md:text-lg font-extrabold text-gray-900 dark:text-white m-0">
            {i18n.language === 'sw' ? 'Jamii ya Mawinga' : 'Winga Community Feed'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-xs font-semibold"
          >
            <Filter size={14} /> {i18n.language === 'sw' ? 'Chuja' : 'Filter'}
          </button>
          <button
            onClick={handleShareAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f97316] text-white text-xs font-bold hover:bg-orange-600 transition-colors active:scale-95"
          >
            <Share2 size={14} />
            <span className="hidden sm:inline">{i18n.language === 'sw' ? 'Share Wote' : 'Share All'}</span>
          </button>
        </div>
      </div>

      {/* MAIN LAYOUT */}
      <div className="max-w-6xl mx-auto px-4 pt-4 flex gap-6">
        <aside className="hidden lg:block w-[260px] shrink-0">
          <div className="sticky top-[70px] bg-white dark:bg-[#111] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 space-y-4 shadow-sm">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-gray-900 dark:text-white flex items-center gap-1.5">
              <Filter size={14} className="text-[#f97316]" />
              {i18n.language === 'sw' ? 'Vichujio vya Utafutaji' : 'Search Filters'}
            </h3>
            <FilterContent />
          </div>
        </aside>

        <main className="flex-1 max-w-2xl mx-auto space-y-4">
          {filteredAgents.length === 0 ? (
            <div className="text-center py-12 text-gray-500 bg-white dark:bg-[#111] rounded-2xl border border-gray-200 dark:border-gray-800">
              <p className="text-3xl mb-2">🔍</p>
              <p className="font-semibold">{i18n.language === 'sw' ? 'Hakuna Winga aliyepatikana.' : 'No Winga found.'}</p>
              <button onClick={resetFilters} className="mt-3 text-xs text-[#f97316] font-bold hover:underline">
                {i18n.language === 'sw' ? 'Ondoa Vichujio' : 'Clear Filters'}
              </button>
            </div>
          ) : (
            filteredAgents.map(agent => {
              const isFollowed = !!followedAgents[agent.id];
              const isExpanded = expandedAgent === agent.id;

              return (
                <div
                  key={agent.id}
                  className="bg-white dark:bg-[#111] border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden"
                >
                  {/* POST HEADER - Bonyeza profile */}
                  <div
                    onClick={() => handleOpenProfile(agent.id)}
                    className="flex items-start gap-3 p-4 pb-2 cursor-pointer hover:bg-gray-50/50 dark:hover:bg-[#1a1a1a]/50 transition-colors"
                  >
                    <div className="relative w-12 h-12 rounded-full overflow-hidden bg-gray-100 shrink-0 ring-2 ring-[#f97316]/40">
                      <img
                        src={agent.profile_image || `https://ui-avatars.com/api/?name=${encodeURIComponent(agent.name || 'Winga')}&background=f97316&color=fff`}
                        alt={agent.name}
                        className="w-full h-full object-cover"
                      />
                      {agent.is_verified && (
                        <span className="absolute bottom-0 right-0 bg-blue-600 text-white w-4 h-4 rounded-full flex items-center justify-center border border-white">
                          <ShieldCheck size={10} />
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-bold text-gray-900 dark:text-white m-0 flex items-center gap-1.5">
                            {agent.name}
                            {agent.is_verified && (
                              <span className="text-[9px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded-full font-semibold flex items-center gap-0.5">
                                <ShieldCheck size={9} /> {i18n.language === 'sw' ? 'Amethibitishwa' : 'Verified'}
                              </span>
                            )}
                          </h4>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 m-0 flex items-center gap-1 mt-0.5">
                            <MapPin size={10} /> {agent.location}
                          </p>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleFollow(agent.id); }}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all active:scale-95 ${
                            isFollowed
                              ? 'bg-gray-100 dark:bg-[#1f2937] text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600'
                              : 'bg-[#f97316] text-white hover:bg-orange-600'
                          }`}
                        >
                          {isFollowed ? (
                            <><Link2Off size={12} /> {i18n.language === 'sw' ? 'Unfollow' : 'Unfollow'}</>
                          ) : (
                            <><Link2 size={12} /> {i18n.language === 'sw' ? 'Follow' : 'Follow'}</>
                          )}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1 mt-1.5">
                        <span className="text-[9px] bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                          <Award size={9} /> {agent.specialization}
                        </span>
                        {agent.category_name && (
                          <span className="text-[9px] bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-semibold">
                            {i18n.language === 'sw' ? agent.category_name_sw || agent.category_name : agent.category_name}
                          </span>
                        )}
                        <span className="text-[9px] bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                          <Star size={9} fill="currentColor" /> {agent.rating} ({agent.deals_closed} deals)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* POST CONTENT */}
                  <div className="px-4 pb-2">
                    <p className="text-xs text-gray-800 dark:text-gray-200 italic leading-relaxed m-0 bg-orange-50/70 dark:bg-[#1a1000] border-l-4 border-[#f97316] p-3 rounded-r-lg">
                      "{i18n.language === 'sw' ? agent.tweet_sw : agent.tweet}"
                    </p>
                  </div>

                  {/* TESTIMONIALS */}
                  {agent.testimonials && agent.testimonials.length > 0 && (
                    <div className="px-4 pb-2 space-y-2">
                      <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide flex items-center gap-1">
                        <Store size={11} /> {i18n.language === 'sw' ? 'Ushuhuda kutoka Maduka' : 'Store Testimonials'}
                      </p>
                      {agent.testimonials.slice(0, isExpanded ? 10 : 1).map((t, idx) => (
                        <div
                          key={idx}
                          className="bg-gray-50 dark:bg-[#1a1a1a] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 flex items-start gap-2"
                        >
                          <ThumbsUp size={12} className="text-green-600 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] text-gray-700 dark:text-gray-300 m-0 leading-snug">
                              "{t.comment}"
                            </p>
                            <p className="text-[10px] text-gray-500 dark:text-gray-400 m-0 mt-1 font-semibold flex items-center gap-1">
                              <Store size={9} /> {t.store_name}
                              {t.is_verified_store && <ShieldCheck size={9} className="text-blue-600" />}
                              <span className="text-yellow-600 ml-1">★ {t.rating}</span>
                            </p>
                          </div>
                        </div>
                      ))}
                      {agent.testimonials.length > 1 && (
                        <button
                          onClick={() => toggleExpand(agent.id)}
                          className="text-[10px] text-[#f97316] font-semibold flex items-center gap-1 hover:underline"
                        >
                          {isExpanded ? (
                            <><ChevronUp size={12} /> {i18n.language === 'sw' ? 'Onyesha kidogo' : 'Show less'}</>
                          ) : (
                            <><ChevronDown size={12} /> {i18n.language === 'sw' ? 'Onyesha ushuhuda wote' : 'Show all testimonials'}</>
                          )}
                        </button>
                      )}
                    </div>
                  )}

                  {/* FOOTER */}
                  <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-3">
                      {/* 🔥 WASILIANA: Nenda kwenye Messages page */}
                      <button
                        onClick={() => handleMessageAgent(agent)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <MessageCircle size={14} /> {i18n.language === 'sw' ? 'Wasiliana' : 'Message'}
                      </button>
                      {/* 🔥 SHARE: Inashare wote */}
                      <button
                        onClick={handleShareAll}
                        className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-[#f97316] transition-colors"
                      >
                        <Share2 size={14} /> {i18n.language === 'sw' ? 'Share' : 'Share'}
                      </button>
                    </div>
                    <button
                      onClick={() => handleOpenProfile(agent.id)}
                      className="text-[11px] font-bold text-[#f97316] hover:underline"
                    >
                      {i18n.language === 'sw' ? 'Angalia Zaidi →' : 'View More →'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </main>
      </div>

      {/* MOBILE FILTER MODAL */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end lg:hidden" onClick={() => setMobileFiltersOpen(false)}>
          <div className="w-full bg-white dark:bg-[#111] rounded-t-2xl p-4 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Filter size={16} className="text-[#f97316]" /> {i18n.language === 'sw' ? 'Vichujio' : 'Filters'}
              </h3>
              <button onClick={() => setMobileFiltersOpen(false)} className="p-1.5 rounded-full bg-gray-100 dark:bg-[#1f2937]">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <FilterContent />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}