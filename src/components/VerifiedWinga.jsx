// src/components/VerifiedWinga.jsx
import React, { useRef, useState, useEffect, useMemo } from 'react';
import { ChevronRight, ChevronLeft, ShieldCheck, Share2, ArrowRight, UserCheck, Users, Star } from "lucide-react";
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import api from '../axiosConfig';

// 🔥 Fetch agents + current user profile
const fetchAgentsAndProfile = async () => {
  const token = localStorage.getItem('access_token');
  const [agentsRes, profileRes] = await Promise.all([
    api.get('/agents/'),
    token
      ? api.get('/profile/').catch(() => ({ data: null }))
      : Promise.resolve({ data: null }),
  ]);
  const agents = agentsRes.data.results || agentsRes.data || [];
  const currentProfile = profileRes.data || null;
  return { agents, currentProfile };
};

export default function VerifiedWinga({ navigate }) {
  const { i18n } = useTranslation();
  const scrollRef = useRef(null);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['verifiedAgents'],
    queryFn: fetchAgentsAndProfile,
    staleTime: 1000 * 60 * 5,
  });

  const agents = data?.agents || [];
  const currentProfile = data?.currentProfile || null;

  // 🔥 Top Agents — toa Winga aliyeingia (jina lake mwenyewe)
  const topAgents = useMemo(() => {
    const currentProfileId = currentProfile?.id || null;

    const filtered = agents.filter((agent) => {
      if (!currentProfileId) return true; // mgeni -> waone wote
      const agentProfileId =
        agent.profile_id || agent.profile?.id || agent.profile || null;
      return String(agentProfileId) !== String(currentProfileId);
    });

    const scored = filtered.map((agent) => {
      const followers = agent.followers_count || 0;
      const rating = Number(agent.rating) || 0;
      const deals = agent.deals_closed || 0;

      const score =
        followers * 0.5 +
        rating * 1000 * 0.3 +
        deals * 10 * 0.2;

      return { ...agent, _score: score };
    });

    return scored
      .sort((a, b) => b._score - a._score)
      .slice(0, 30);
  }, [agents, currentProfile]);

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeft(scrollLeft > 10);
      setShowRight(scrollLeft + clientWidth < scrollWidth - 10);
    }
  };

  const scroll = (dir) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dir === 'left' ? -300 : 300, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.addEventListener('scroll', checkScroll);
      setTimeout(checkScroll, 100);
      return () => el.removeEventListener('scroll', checkScroll);
    }
  }, [topAgents]);

  const openAgentsCommunity = () => {
    const url = '/agents';
    if (window.innerWidth > 1024) {
      window.open(url, '_blank');
    } else {
      navigate(url);
    }
  };

  const handleShareAgents = async (e) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/agents`;
    const shareData = {
      title: 'Skyfall Winga / Madalali',
      text: 'Angalia mawinga wote waliothibitishwa kwenye Skyfall — wataalamu wa kuunganisha bidhaa sokoni kwa bei safi!',
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        alert('Link ya jamii ya mawinga imenakiliwa! Unaweza kushare na mtu mwingine.');
      }
    } catch (err) {
      console.log('Share cancelled');
    }
  };

  if (isLoading) {
    return (
      <div className="w-full bg-white dark:bg-black border-y border-[#e5e7eb] dark:border-[#334155] py-4">
        <div className="flex justify-between items-center px-3 py-3 bg-[#fff7ed] dark:bg-black dark:border-b dark:border-[#334155] rounded-t-xl mb-1">
          <div className="h-5 w-40 bg-gray-200 dark:bg-gray-800 rounded animate-pulse"></div>
        </div>
        <div className="flex gap-2 px-3 py-2 overflow-hidden">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="w-[160px] h-[220px] shrink-0 bg-gray-100 dark:bg-[#1a1a1a] rounded-xl p-3 animate-pulse">
              <div className="w-12 h-12 rounded-full bg-gray-300 dark:bg-gray-700 mx-auto mb-2"></div>
              <div className="h-3 w-20 bg-gray-300 dark:bg-gray-700 rounded mx-auto mb-1"></div>
              <div className="h-2 w-16 bg-gray-200 dark:bg-gray-800 rounded mx-auto"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError || topAgents.length === 0) return null;

  return (
    <div className="relative w-full bg-white dark:bg-black border-y border-[#e5e7eb] dark:border-[#334155] py-4">
      {/* HEADER */}
      <div
        data-aos="fade-down"
        className="flex justify-between items-center px-3 py-3 bg-[#fff7ed] dark:bg-black dark:border-b dark:border-[#334155] rounded-t-xl mb-1 text-black dark:text-white"
      >
        <div className="flex flex-col">
          <div className="flex items-center gap-2.5">
            <UserCheck className="text-[#f97316] dark:text-[#fbbf24] w-[18px] h-[18px] md:w-6 md:h-6" />
            <h2 className="text-sm md:text-base lg:text-xl font-bold m-0">
              {i18n.language === 'sw' ? 'Skyfall Winga Bora' : 'Skyfall Top Winga'}
            </h2>
          </div>
          <p className="text-[10px] md:text-xs lg:text-sm text-[#888] dark:text-[#94a3b8] m-0 mt-1 lg:mt-0 lg:pl-[34px]">
            {i18n.language === 'sw'
              ? 'Wataalamu wa kuunganisha bidhaa sokoni kwa bei safi'
              : 'Trusted experts connecting you to fair-priced goods'}
          </p>
        </div>

        <button
          className="bg-transparent border-none cursor-pointer flex items-center justify-center text-black dark:text-white p-1 transition-transform hover:translate-x-1 hover:text-[#f97316] active:scale-95"
          onClick={openAgentsCommunity}
        >
          <ArrowRight size={24} />
        </button>
      </div>

      {/* CAROUSEL */}
      <div className="relative flex items-center px-1">
        {showLeft && (
          <button
            className="absolute z-20 w-8 h-8 md:w-9 md:h-9 bg-white dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155] rounded-full flex items-center justify-center cursor-pointer shadow-lg top-1/2 -translate-y-1/2 text-black dark:text-white hover:bg-[#eab308] hover:text-white left-2 md:left-4"
            onClick={() => scroll('left')}
          >
            <ChevronLeft size={20} />
          </button>
        )}

        <div
          ref={scrollRef}
          className="flex flex-nowrap overflow-x-auto overflow-y-hidden scroll-smooth px-1 py-2 w-full gap-2 md:gap-3 snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] items-stretch"
        >
          {topAgents.map((agent, idx) => (
            <div
              key={agent.id}
              data-aos="fade-right"
              data-aos-delay={idx < 5 ? idx * 80 : 0}
              onClick={openAgentsCommunity}
              className="flex-[0_0_160px] sm:flex-[0_0_180px] md:flex-[0_0_200px] snap-start cursor-pointer h-full"
            >
              {/* 🔥 Kadi imepunguzwa urefu kutoka 260px -> 220px */}
              <div className="relative bg-white dark:bg-[#111] border border-[#e5e7eb] dark:border-[#334155] rounded-2xl p-2.5 shadow-sm hover:shadow-md transition-all h-[220px] flex flex-col justify-between">
                
                <button
                  onClick={handleShareAgents}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-gray-100 dark:bg-[#1f2937] flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-[#f97316] hover:text-white transition-colors z-10"
                  title="Share Mawinga Wote"
                >
                  <Share2 size={14} />
                </button>

                <div className="flex flex-col items-center mt-3 flex-1">
                  <div className="relative w-12 h-12 md:w-14 md:h-14 rounded-full overflow-hidden bg-gray-100 dark:bg-[#1f2937] mb-1.5 ring-2 ring-[#f97316]/40">
                    <img
                      src={agent.profile_image || `https://ui-avatars.com/api/?name=${encodeURIComponent(agent.name || 'Winga')}&background=f97316&color=fff`}
                      alt={agent.name}
                      className="w-full h-full object-cover"
                    />
                    {agent.is_verified && (
                      <span className="absolute bottom-0 right-0 bg-blue-600 text-white w-4 h-4 rounded-full flex items-center justify-center border-2 border-white dark:border-black">
                        <ShieldCheck size={10} />
                      </span>
                    )}
                  </div>

                  <h4 className="text-xs md:text-sm font-bold text-gray-900 dark:text-white text-center m-0 truncate w-full">
                    {agent.name}
                  </h4>

                  {/* 🔥 Bio — urefu wa kudumu umepunguzwa */}
                  <div className="h-[40px] overflow-hidden w-full mt-1">
                    <p className="text-[10px] md:text-[11px] text-gray-600 dark:text-gray-300 text-center italic leading-snug m-0 line-clamp-3">
                      "{i18n.language === 'sw' ? (agent.bio_sw || agent.bio) : agent.bio}"
                    </p>
                  </div>

                  <div className="mt-1.5 flex items-center gap-2 text-[9px] font-semibold">
                    <span className="flex items-center gap-0.5 text-blue-600 dark:text-blue-400">
                      <Users size={10} /> {agent.followers_count || 0}
                    </span>
                    <span className="flex items-center gap-0.5 text-yellow-600 dark:text-yellow-400">
                      <Star size={10} fill="currentColor" /> {agent.rating}
                    </span>
                  </div>
                </div>

                {/* Verified badge chini kabisa */}
                <div className="flex items-center justify-center gap-1 text-[9px] text-blue-600 dark:text-blue-400 font-semibold mt-1">
                  <ShieldCheck size={10} />
                  <span>{i18n.language === 'sw' ? 'Amethibitishwa' : 'Verified'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {showRight && (
          <button
            className="absolute z-20 w-8 h-8 md:w-9 md:h-9 bg-white dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155] rounded-full flex items-center justify-center cursor-pointer shadow-lg top-1/2 -translate-y-1/2 text-black dark:text-white hover:bg-[#eab308] hover:text-white right-2 md:right-4"
            onClick={() => scroll('right')}
          >
            <ChevronRight size={20} />
          </button>
        )}
      </div>
    </div>
  );
}