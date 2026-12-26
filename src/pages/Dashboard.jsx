// src/pages/Dashboard.jsx
import React, { Suspense, lazy, useState, useEffect, useRef } from "react";
import ReactDOM from 'react-dom';
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import api from "../axiosConfig";
import DashboardCard from "../components/DashboardCard";

// Tumeongeza useQuery na useQueryClient
import { useQuery, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';

const TopStores = lazy(() => import("../components/TopStores"));
const JustForYou = lazy(() => import("../components/JustForYou"));
const TopDeals = lazy(() => import("../components/TopDeals"));
const NewArrivals = lazy(() => import("../components/NewArrivals"));
const RecentlyViewed = lazy(() => import("../components/RecentlyViewed"));
const TrendingNow = lazy(() => import("../components/TrendingNow"));
const VerifiedWinga = lazy(() => import("../components/VerifiedWinga"));

const getToken = () => localStorage.getItem("access_token");

import { useDashboardData } from "../hooks/useDashboardData";
import BottomNav from "../components/BottomNav";
import MobileCategorySlider from "../components/MobileCategorySlider";
import { useTranslation } from 'react-i18next';

import {
  Star, Shirt, Headphones, Dribbble, Sparkles, Gem, ChevronRight,
  ShoppingBag, Home, Bike, Car, Wrench, Sun, Battery, ShieldCheck,
  Truck, Sprout, Layers, Settings, Baby, HeartPulse, Gift, Dog,
  PenTool, Factory, HardHat, Warehouse, Plus, ChevronLeft, X
} from "lucide-react";

const placeholderImg = "https://via.placeholder.com/100?text=Skyfall";
const ALL_CATEGORY = { id: 'all', name: 'All', name_sw: 'Zote', isAll: true };

// ==========================================
// 0. LAZY SECTION COMPONENT
// ==========================================
const LazySection = ({ children, height = "300px" }) => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => {
      if (sectionRef.current) observer.unobserve(sectionRef.current);
    };
  }, []);

  return (
    <div ref={sectionRef} style={{ minHeight: isVisible ? 'auto' : height }}>
      {isVisible ? children : null}
    </div>
  );
};

// ==========================================
// 1. FUNCTIONS ZA KUCHUKUA DATA
// ==========================================
const fetchAds = async ({ queryKey }) => {
  
  const [_, categoryId] = queryKey; 

  const response = await api.get('/advertisements/', { params: { status: 'active' } });
  const adsData = response.data.results || response.data || [];

  // 1. Kama category ni 'all' au haipo, rudisha matangazo yote
  if (!categoryId || categoryId === 'all') {
    return adsData;
  }

  // 2. Chuja matangazo kulingana na category
  const filteredAds = adsData.filter(ad => {
    const adCategoryId = ad.store_category_id || ad.store?.category_id;
    return String(adCategoryId) === String(categoryId);
  });

  // 3. 🔥 FALLBACK: Kama hakuna tangazo kwenye category hii, rudisha matangazo yote
  // Hii inazuia sehemu kuwa tupu (white space)
  if (filteredAds.length === 0) {
    console.log(`Hakuna tangazo la category ${categoryId}, tunaonyesha matangazo yote.`);
    return adsData; // Rudisha yote badala ya tupu
  }

  // 4. Kama yapo, rudisha yaliyochujwa
  return filteredAds;
};

const fetchFeaturedProducts = async ({ queryKey }) => {
  const [_, categoryId] = queryKey;
  const isAll = categoryId === 'all';
  const params = { limit: 17, ordering: '-views' };
  if (!isAll) params.parent_category = categoryId;

  const response = await api.get('/products/', { params });
  const data = response.data.results || response.data || [];

  return data.map((product) => ({
    id: product.id,
    leaf_category_id: product.leaf_category_id || product.id,
    cover_image_url: product.cover_image_url,
    name: product.leaf_category_name || product.name,
    name_sw: product.leaf_category_name || product.name
  }));
};

const fetchSubCategories = async ({ queryKey }) => {
  const [_, categoryId] = queryKey;
  if (!categoryId || categoryId === 'all') return [];
  
  const response = await api.get('/subcategories/', { params: { category_id: categoryId } });
  return (response.data || []).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
};

const fetchLeafsForSub = async ({ queryKey, pageParam = 0 }) => {
  const [_, subCategoryId] = queryKey;
  if (!subCategoryId) return { data: [], nextPage: undefined };

  const response = await api.get('/products/', {
    params: { sub_category: subCategoryId, limit: 17, offset: pageParam, ordering: '-views' }
  });
  const data = response.data.results || response.data || [];
  const next = response.data.next;

  return {
    data: data.map((product) => ({
      id: product.id,
      leaf_category_id: product.leaf_category_id || product.id,
      cover_image_url: product.cover_image_url,
      name: product.leaf_category_name || product.name,
      name_sw: product.leaf_category_name || product.name
    })),
    nextPage: next ? pageParam + 17 : undefined
  };
};

// ==========================================
// 2. DASHBOARD COMPONENT
// ==========================================
export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    categories,
    trendingProducts,
    loading: dataLoading,
  } = useDashboardData();

  const [search, setSearch] = useState("");
  const [session, setSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeMenu, setActiveMenu] = useState(null);
  const [viewMode, setViewMode] = useState('products');
  const [selectedSubCategory, setSelectedSubCategory] = useState(null);

  const timeoutRef = useRef(null);
  const abortRef = useRef(null);

  const [mobileActiveMenu, setMobileActiveMenu] = useState('categories');
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY);
  const [selectedCategoryForComponents, setSelectedCategoryForComponents] = useState(ALL_CATEGORY);
  const [mobileCategory, setMobileCategory] = useState(ALL_CATEGORY);


  // ==========================================
  // 3. QUERIES (TanStack Query)
  // ==========================================
  
  // 🔥 Chukua category ID kutoka kwenye mobileCategory
  const adCategoryId = mobileCategory?.isAll ? 'all' : mobileCategory?.id;

  const { data: cachedAds = [], isLoading: loadingAds } = useQuery({
    queryKey: ['ads', adCategoryId], // 🔥 Ongeza adCategoryId hapa
    queryFn: fetchAds,
    staleTime: 1000 * 60 * 5,
  });

  const selectedCategoryId = selectedCategory?.isAll ? 'all' : selectedCategory?.id;
  
  const { data: featuredProducts = [], isLoading: loadingFeatured } = useQuery({
    queryKey: ['featuredProducts', selectedCategoryId],
    queryFn: fetchFeaturedProducts,
    enabled: !!selectedCategoryId,
    staleTime: 1000 * 60 * 5,
  });

  const { data: subCategories = [] } = useQuery({
    queryKey: ['subCategories', selectedCategoryId],
    queryFn: fetchSubCategories,
    enabled: !!selectedCategoryId && selectedCategoryId !== 'all',
    staleTime: 1000 * 60 * 5,
  });

const { 
  data: leafsForSubData, 
  isLoading: loadingLeafs,
  fetchNextPage: fetchNextLeafs,
  hasNextPage: hasNextLeafs,
  isFetchingNextPage: isFetchingNextLeafs
} = useInfiniteQuery({
  queryKey: ['leafsForSub', selectedSubCategory?.id],
  queryFn: fetchLeafsForSub,
  getNextPageParam: (lastPage) => lastPage.nextPage,
  enabled: !!selectedSubCategory?.id && viewMode === 'subcategories',
  staleTime: 1000 * 60 * 5,
});

// 🔥 Tengeneza array moja
const leafsForSub = leafsForSubData?.pages.flatMap((page) => page.data) || [];

  useEffect(() => {
    if (subCategories.length > 0 && !selectedSubCategory) {
      setSelectedSubCategory(subCategories[0]);
    }
  }, [subCategories]);


  // ==========================================
  // 4. EFFECTS ZILIZOSALIA
  // ==========================================
  const activeAd = cachedAds[currentAdIndex] || null;

  const isVideoAd = (ad) => {
    if (!ad?.media_url) return false;
    return ad.media_url.match(/\.(mp4|webm|mov)$/i) !== null;
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const categoryIdFromUrl = urlParams.get('category');

    if (categoryIdFromUrl && categories.length > 0) {
      const foundCategory = categories.find(c => String(c.id) === String(categoryIdFromUrl));
      if (foundCategory) {
        setSelectedCategory(foundCategory);
        setSelectedCategoryForComponents(foundCategory);
        return;
      }
    }

    if (!selectedCategory) {
      setSelectedCategory(ALL_CATEGORY);
      setSelectedCategoryForComponents(ALL_CATEGORY);
    }
  }, [categories]);

  useEffect(() => {
    if (cachedAds.length === 0) return;
    let timeoutId;
    const getDurationForAd = (ad) => ad?.media_type === 'video' ? 10000 : 5000;
    const rotateAd = () => setCurrentAdIndex((prev) => (prev + 1) % cachedAds.length);
    const scheduleNext = () => {
      if (timeoutId) clearTimeout(timeoutId);
      const activeAd = cachedAds[currentAdIndex];
      if (!activeAd) return;
      const duration = getDurationForAd(activeAd);
      timeoutId = setTimeout(() => { rotateAd(); }, duration);
    };
    scheduleNext();
    return () => { if (timeoutId) clearTimeout(timeoutId); };
  }, [cachedAds, currentAdIndex]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

useEffect(() => {
  let isMounted = true;
  const checkAuth = async () => {
    const token = getToken();
    
    // 1. Kama hana token, mpeleke kwenye login (au acha abaki kama mgeni)
    if (!token) {
      if (isMounted) { 
        setSession(null); 
        setSessionLoading(false); 
      }
      return;
    }

    // 2. Kama ana token, weka session ya awali ili UI ionyeshe ameingia
    if (isMounted) { 
      setSession({ user: { id: "authenticated" } }); 
      setSessionLoading(false); 
    }

    try {
      // 3. Chukua profile yake
      const profileRes = await api.get('/profile/');
      const userProfile = profileRes.data;
      if (!isMounted) return;

      // 4. Kama ni Supplier
      if (userProfile.role === 'supplier') {
        
        // 4a. Kama haja-verify OTP, mpeleke kwenye ukurasa wa OTP
        if (!userProfile.is_otp_verified) {
          navigate('/verify-seller-otp');
          return;
        }

        // 4b. Kama ame-verify, tafuta store yake
        const storeRes = await api.get('/stores/', { params: { owner_id: userProfile.id } });
        const storeData = storeRes.data;

        if (storeData && storeData.length > 0) {
          // 🔥 HAPA NDIPO PAMEBAILISHWA: Chagua duka linalomilikiwa na mtumiaji huyu
          const myStore = storeData.find(store => 
            String(store.owner_id) === String(userProfile.id) || 
            String(store.owner) === String(userProfile.id)
          ) || storeData[0]; // Kama haipatikani, chukua ya kwanza

          navigate(`/dashboard/sellerboard/${myStore.id}`);
        } else {
          // Kama hana store, mpeleke kutengeneza store
          navigate('/create-store');
        }
        return; // Acha kufanya kazi nyingine
      }

      // 5. Kama ni Buyer, acha abaki kwenye dashboard ya mteja
      setSession({ user: { id: userProfile.id } });

    } catch (err) {
      if (!isMounted) return;
      // Kama kuna kosa (mfano token imeisha muda), mtoe
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      setSession(null);
    }
  };
  
  checkAuth();
  return () => { isMounted = false; };
}, [navigate]);

  useEffect(() => {
    const handleOnline = () => {
      console.log("🌐 Mtandao umeunganishwa! Inapakia data upya...");
      queryClient.invalidateQueries(); 
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [queryClient]);


  const desktopLeafLoadMoreRef = useRef(null);
const mobileLeafLoadMoreRef = useRef(null);

// 🔥 Observer ya Desktop
useEffect(() => {
  if (!desktopLeafLoadMoreRef.current || viewMode !== 'subcategories') return;
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && hasNextLeafs && !isFetchingNextLeafs) {
        fetchNextLeafs();
      }
    },
    { threshold: 0.1 }
  );
  observer.observe(desktopLeafLoadMoreRef.current);
  return () => observer.disconnect();
}, [hasNextLeafs, isFetchingNextLeafs, fetchNextLeafs, viewMode]);

// 🔥 Observer ya Mobile
useEffect(() => {
  if (!mobileLeafLoadMoreRef.current || mobileActiveMenu !== 'subcategories') return;
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && hasNextLeafs && !isFetchingNextLeafs) {
        fetchNextLeafs();
      }
    },
    { threshold: 0.1 }
  );
  observer.observe(mobileLeafLoadMoreRef.current);
  return () => observer.disconnect();
}, [hasNextLeafs, isFetchingNextLeafs, fetchNextLeafs, mobileActiveMenu]);


  // ==========================================
  // 5. HANDLERS
  // ==========================================
  const handleMouseEnter = (menuName) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setActiveMenu(menuName);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setActiveMenu(null);
      setViewMode('products');
    }, 200);
  };

  const handleCategoryClick = (category) => {
    setSelectedCategory(category);
    setSelectedCategoryForComponents(category);
    setViewMode('products');
    setActiveMenu('categories');
  };

  const handleViewAll = () => { setViewMode('subcategories');
    if(subCategories && subCategories.length > 0 ){
      setSelectedSubCategory(subCategories[0]);
    } else {
      setSelectedSubCategory(null);
    }
  }
  const handleBack = () => setViewMode('products');

  const handleSubCategoryHover = (subCategory) => {
    setSelectedSubCategory(subCategory);
  };

  const handleLeafClick = (leafId) => {
    navigate(`/category/${leafId}`);
    setActiveMenu(null);
  };

  const handleProtectedAction = (id, type = "direct", sectionName = "") => {
    if (!session) {
      if(window.confirm("Login to view product details? Create an account to get started!")){
        navigate("/login", { state: { from: `/product/${id}`, redirectAfterLogin: true }});
      }
      return;
    }
    if (type === "direct") navigate(`/product/${id}`);
    else navigate("/products", { state: { priorityId: id, sectionName: sectionName } });
  };

  const getCategoryDisplayName = (category) => {
    if (!category) return '';
    if (category.id === null || category.isAll) return i18n.language === 'sw' ? 'Zote' : 'All';
    return i18n.language === 'sw' ? (category.name_sw || category.name) : category.name;
  };

  const getIcon = (iconName) => {
    const icons = {
      Shirt, Headphones, Dribbble, Sparkles, Gem, Home, Bike,
      ShoppingBag, Warehouse, Factory, HardHat, Car, Wrench,
      Sun, Battery, ShieldCheck, Truck, Sprout, Settings,
      Baby, HeartPulse, Gift, Dog, PenTool, Layers
    };
    const formattedName = iconName ? iconName.charAt(0).toUpperCase() + iconName.slice(1) : "";
    const IconComponent = icons[formattedName] || ShoppingBag;
    return <IconComponent size={18} />;
  };

  // ==========================================
  // 6. SKELETON COMPONENTS
  // ==========================================
  const SkeletonSection = () => (
    <div className="w-full py-4 px-2">
      <div className="flex justify-between items-center mb-4 px-1">
        <div className="w-32 h-6 bg-gray-200 dark:bg-gray-800 rounded animate-pulse"></div>
        <div className="w-16 h-4 bg-gray-200 dark:bg-gray-800 rounded animate-pulse"></div>
      </div>
      <div className="flex gap-2 sm:gap-3 overflow-hidden">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="w-[130px] sm:w-[160px] md:w-[180px] shrink-0">
            <div className="w-full aspect-square bg-gray-200 dark:bg-gray-800 rounded-xl mb-2 animate-pulse"></div>
            <div className="w-3/4 h-4 bg-gray-200 dark:bg-gray-800 rounded mb-1.5 animate-pulse"></div>
            <div className="w-1/2 h-4 bg-gray-200 dark:bg-gray-800 rounded animate-pulse"></div>
          </div>
        ))}
      </div>
    </div>
  );

  // Skeleton ya Sidebar Categories
  const SkeletonSidebar = () => (
    <div className="w-full flex flex-col gap-4 p-4">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="w-5 h-5 bg-gray-200 dark:bg-gray-800 rounded-full animate-pulse"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-3/4 animate-pulse"></div>
        </div>
      ))}
    </div>
  );

  // Skeleton ya Recently Viewed (Sidebar ya Kulia)
  const SkeletonRecent = () => (
    <div className="w-full flex flex-col gap-3 p-3">
      <div className="w-24 h-5 bg-gray-200 dark:bg-gray-800 rounded mb-2 animate-pulse"></div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-2">
          <div className="w-12 h-12 bg-gray-200 dark:bg-gray-800 rounded-lg animate-pulse"></div>
          <div className="flex-1">
            <div className="w-full h-3 bg-gray-200 dark:bg-gray-800 rounded mb-1 animate-pulse"></div>
            <div className="w-1/2 h-3 bg-gray-200 dark:bg-gray-800 rounded animate-pulse"></div>
          </div>
        </div>
      ))}
    </div>
  );

  // ==========================================
  // 7. RENDER (UI)
  // ==========================================
  return (
    <div key={i18n.language} className="flex flex-col min-h-screen bg-white dark:bg-black relative font-sans ">

      <div className="fixed md:sticky top-0 left-0 w-full z-[999]">
        <Header search={search} setSearch={setSearch} />
      </div>

      {/* 🔥 MOBILE CATEGORY SLIDER - Full Width */}
<div className="block lg:hidden w-full bg-white dark:bg-black sticky top-[60px] z-40">
  <MobileCategorySlider
    categories={[ALL_CATEGORY, ...categories]}
    selectedCategory={mobileCategory}
    onSelectCategory={(cat) => {
      setMobileCategory(cat);
    }}
    getDisplayName={getCategoryDisplayName}
  />
</div>

      <div className="flex-1 w-full">
        <div className="w-full max-w-[1400px] mx-auto px-0 pt-[65px] md:pt-0 lg:px-1 lg:pt-4 pb-6">
          
          {search && (
            <div className="py-4">
              <h3 className="mb-4 text-[1.1rem] text-textPrimary dark:text-white">{t('looking_for')}: {search}</h3>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(160px,1fr))] md:gap-3.5 lg:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] lg:gap-4.5 bg-bgPrimary">
                {trendingProducts
                  .filter(p => p.name?.toLowerCase().includes(search.toLowerCase()))
                  .map(product => (
                    <DashboardCard
                      key={product.id}
                      image={product.cover_image_url || product.cover_image}
                      title={product.name}
                      price={product.price}
                      onClick={() => handleProtectedAction(product.id, "direct")}
                    />
                  ))}
              </div>
            </div>
          )}

          {!search && (
            <div className="block w-full lg:grid lg:grid-cols-[320px_1fr_280px] lg:gap-4 lg:h-[350px] px-1">
              
              {/* ===== SIDEBAR CATEGORIES ===== */}
              <aside className="hidden lg:flex lg:flex-col h-full max-h-full overflow-hidden bg-[#f8f8f8] dark:bg-[#111111] border-r border-gray-100 dark:border-gray-800 rounded-xl shadow-sm w-full">
                <div className="flex items-center gap-3 px-4 py-4 shrink-0 border-b border-gray-200 dark:border-gray-800">
                  <Star size={18} className="text-gray-600 dark:text-gray-300 shrink-0" />
                  <span className="text-[16px] font-bold text-gray-900 dark:text-white tracking-wide whitespace-nowrap">Categories</span>
                </div>
                {/* 🔥 HAPA: Kama categories zinapakia, onyesha SkeletonSidebar */}
                {dataLoading && categories.length === 0 ? (
                  <SkeletonSidebar />
                ) : (
                  <ul className="list-none m-0 overflow-auto flex-1 py-1">
                    {categories.map(cat => (
                      <li key={cat.id} onClick={() => handleCategoryClick(cat)} className="flex justify-between items-center px-4 py-3 cursor-pointer transition-colors duration-200 hover:bg-gray-200/60 dark:hover:bg-gray-800/60 group">
                        <div className="flex items-center gap-3 text-gray-800 dark:text-gray-200 min-w-0">
                          <span className="shrink-0 text-gray-500 group-hover:text-black dark:group-hover:text-white transition-colors">{getIcon(cat.icon_name)}</span>
                          <span className="text-[14px] font-semibold truncate text-gray-900 dark:text-white">{getCategoryDisplayName(cat)}</span>
                        </div>
                        <ChevronRight size={16} className="text-gray-400 dark:text-gray-500 shrink-0 ml-2 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors" />
                      </li>
                    ))}
                  </ul>
                )}
              </aside>

              <div className="h-full pt-1">
  

  {/* ========================================= */}
  {/* BANNER NA SKELETON YAKE */}
  {/* ========================================= */}
  <div className="w-full overflow-hidden m-0 p-0 leading-none mt-1">
    {/* Nimebadilisha hapa: bg-gradient... imeondolewa, nimeweka bg-white dark:bg-[#111111] */}
    <div className="relative w-full aspect-[18/9] md:aspect-[16/7] lg:aspect-auto lg:h-[350px] bg-white dark:bg-[#111111] overflow-hidden rounded-xl max-h-[350px]">
      
      {/* 🔥 SKELETON: Nimeondoa border na kuweka rangi laini inayofanana na app */}
      {loadingAds || cachedAds.length === 0 ? (
         <div className="w-full h-full bg-gray-200 dark:bg-[#1a1a1a] animate-pulse flex items-center justify-center rounded-xl">
        </div>
         ) : (
           <>
          {activeAd && isVideoAd(activeAd) ? (
            <video src={activeAd.media_url} autoPlay muted playsInline onEnded={() => { if (cachedAds.length) setCurrentAdIndex((prev) => (prev + 1) % cachedAds.length); }} className="w-full h-full object-cover object-center block bg-white dark:bg-[#111111]" />
          ) : (
            activeAd && <img src={activeAd.media_url} className="w-full h-full object-cover object-center block bg-white dark:bg-[#111111]" alt="promo" loading="lazy" />
          )}
          
          {activeAd && (
            <div className="absolute inset-0 flex flex-col justify-center items-start px-4 pr-3 py-4 sm:pl-10 sm:pr-8 lg:pl-12 lg:pr-10 text-white bg-gradient-to-r from-black/90 via-black/60 to-transparent pointer-events-none">
              <span className="bg-brand-orange px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-bold w-fit mb-2 tracking-wide uppercase shadow-sm">{t('sponsored')}</span>
              <h2 className="text-lg sm:text-2xl lg:text-3xl font-extrabold leading-tight mb-1.5 sm:mb-2 max-w-[95%] sm:max-w-[80%] drop-shadow-md">{activeAd.business_name}</h2>
              <p className="text-xs sm:text-sm text-gray-100 max-w-[95%] sm:max-w-[75%] leading-snug sm:leading-relaxed mb-4 line-clamp-2 sm:line-clamp-3 drop-shadow-sm font-medium">{activeAd.description}</p>
              <button
  className="bg-[#FF6A00] hover:bg-[#e55a00] text-white font-bold px-5 py-2.5 sm:px-6 sm:py-2.5 
    rounded-full w-fit pointer-events-auto transition-all duration-300 ease-in-out shadow-[0_4px_10px_rgba(255,106,0,0.4)] hover:shadow-[0_6px_20px_rgba(255,106,0,0.6)] hover:-translate-y-0.5 active:translate-y-0 active:scale-95 text-sm sm:text-base flex items-center gap-1.5"
  onClick={() => {
    // 🔥 Sasa tunatumia store_id moja kwa moja kwa sababu tumeiongeza kwenye serializer
    const storeId = activeAd?.store_id;

    // 🔥 Zuia undefined kabla ya navigate
    if (!storeId || storeId === 'undefined') {
      console.error('❌ Hakuna store_id kwenye tangazo hili:', activeAd);
      alert('Tangazo hili halina duka. Tafadhali jaribu lingine.');
      return;
    }

    const storeUrl = `/store/${storeId}`;

    if (window.innerWidth > 1024) {
      window.open(storeUrl, '_blank');
    } else {
      navigate(storeUrl);
    }
  }}
>
  {t('source_now')} <span>→</span>
</button>
            </div>
          )}
        </>
      )}
    </div>
  </div>
</div>

              {/* ===== RECENTLY VIEWED SIDEBAR ===== */}
              <div className="hidden lg:flex lg:flex-col h-full bg-[#f8f8f8] dark:bg-black rounded-xl border border-gray-200 dark:border-gray-800 p-3 overflow-hidden shadow-sm">
                <Suspense fallback={<SkeletonRecent />}>
                  <RecentlyViewed key={`mini-${i18n.language}`} navigate={navigate} compact={true} />
                </Suspense>
              </div>
            </div>
          )}

  <div className="flex flex-col pt-4 bg-[#f8f8f8] dark:bg-black ">
  <div className="block lg:hidden">
    <Suspense fallback={<SkeletonSection />}>
      <RecentlyViewed key={i18n.language} navigate={navigate} />
    </Suspense>
  </div>

{/* ====== SEHEMU MPYA: VERIFIED TOP WINGA ====== */}
<LazySection height="250px">
  <Suspense fallback={<SkeletonSection />}>
    <VerifiedWinga key={i18n.language} navigate={navigate} />
  </Suspense>
</LazySection>

  {/* ========================================= */}
  {/* LAZY SECTIONS NA SKELETON ZAO */}
  {/* ========================================= */}

  <LazySection height="250px">
    <Suspense fallback={<SkeletonSection />}>
      {/* 🔥 TUMIA mobileCategory HAPA */}
      <NewArrivals key={i18n.language} navigate={navigate} mobileCategory={mobileCategory} />
    </Suspense>
  </LazySection>

  <LazySection height="250px">
    <Suspense fallback={<SkeletonSection />}>
      {/* 🔥 TUMIA mobileCategory HAPA */}
      <TrendingNow key={i18n.language} products={trendingProducts} navigate={navigate} getCategoryDisplayName={getCategoryDisplayName} mobileCategory={mobileCategory} />
    </Suspense>
  </LazySection>

  <LazySection height="250px">
    <Suspense fallback={<SkeletonSection />}>
      {/* 🔥 TUMIA mobileCategory HAPA */}
      <TopDeals key={i18n.language} navigate={navigate} mobileCategory={mobileCategory} />
    </Suspense>
  </LazySection>

  <LazySection height="250px">
    <Suspense fallback={<SkeletonSection />}>
      {/* 🔥 TUMIA mobileCategory HAPA (Hata TopStores inaipokea) */}
      <TopStores key={i18n.language} navigate={navigate} mobileCategory={mobileCategory} />
    </Suspense>
  </LazySection>

  <LazySection height="400px">
    <Suspense fallback={<SkeletonSection />}>
      {/* 🔥 TUMIA mobileCategory HAPA */}
      <JustForYou key={i18n.language} handleAction={handleProtectedAction} search={search} mobileCategory={mobileCategory} />
    </Suspense>
  </LazySection>

</div>

          <div className="block mt-0 hidden lg:block">
            <Footer />
          </div>
        </div>
      </div>

      <div className="hidden max-lg:block relative z-50">
        <BottomNav session={session} activeMenu={activeMenu} onOpenCategories={() => setMobileMenuOpen(true)} />
      </div>

{activeMenu === 'categories' && selectedCategory && ReactDOM.createPortal(
  <div className="fixed inset-0 top-[104.9px] z-[999] bg-black/60 flex justify-center items-start font-sans" onMouseEnter={() => handleMouseEnter('categories')} onMouseLeave={handleMouseLeave}>
    <div className="w-full h-full max-h-[calc(100vh-180px)] bg-white dark:bg-black border-b border-gray-200 dark:border-[#1f1f1f] overflow-hidden flex shadow-2xl">
      
      {/* ===== ASIDE (SIDEBAR) ===== */}
      <aside className="w-[250px] shrink-0 bg-gray-50 dark:bg-[#0a0a0a] border-r border-gray-200 dark:border-[#1f1f1f] overflow-y-auto py-2">
        {viewMode === 'products' ? (
          categories.map((cat) => (
            <div 
              key={cat.id} 
              onMouseEnter={() => setSelectedCategory(cat)} 
              className={`flex items-center justify-between px-3.5 py-2.5 cursor-pointer text-[13px] leading-tight border-b border-gray-100 dark:border-[#1a1a1a] transition-all duration-150 ${selectedCategory?.id === cat.id ? 'bg-white dark:bg-[#0a0a0a] text-brand-orange font-bold border-l-[3px] border-brand-orange' : 'text-black dark:text-white hover:bg-white dark:hover:bg-[#0a0a0a]'}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0">{getIcon(cat.icon_name)}</span>
                <span className="truncate">{getCategoryDisplayName(cat)}</span>
              </div>
              <ChevronRight size={14} className="shrink-0 text-gray-400" />
            </div>
          ))
        ) : (
          <>
            <div onClick={handleBack} className="flex items-center gap-2 px-3.5 py-3 cursor-pointer text-[13px] font-bold text-brand-orange border-b border-gray-100 dark:border-[#1a1a1a] bg-white dark:bg-black">
              <ChevronLeft size={16} /> {t('back_to')} {getCategoryDisplayName(selectedCategory)}
            </div>
            {subCategories.map((sub) => (
              <div 
                key={sub.id} 
                onMouseEnter={() => handleSubCategoryHover(sub)} 
                className={`px-3.5 py-2.5 cursor-pointer text-[13px] leading-tight border-b border-gray-100 dark:border-[#1a1a1a] transition-all duration-150 ${selectedSubCategory?.id === sub.id ? 'bg-white dark:bg-[#0a0a0a] text-brand-orange font-bold border-l-[3px] border-brand-orange' : 'text-black dark:text-white hover:bg-white dark:hover:bg-[#0a0a0a]'}`}
              >
                {i18n.language === 'sw' ? (sub.name_sw || sub.name) : sub.name}
              </div>
            ))}
            {/* 🔥 HAPA: Hakuna loadMoreRef hapa (imeondolewa) */}
          </>
        )}
      </aside>

      {/* ===== MAIN (GRID YA BIDHAA) ===== */}
      <main className="flex-1 min-w-0 overflow-y-auto p-5 lg:p-6 bg-white dark:bg-black">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-gray-100 dark:border-[#1a1a1a]">
          <h3 className="text-base lg:text-lg font-extrabold text-black dark:text-white m-0 truncate pr-3">
            {viewMode === 'products' ? `${t('top_categories')}: ${getCategoryDisplayName(selectedCategory)}` : (i18n.language === 'sw' ? (selectedSubCategory?.name_sw || selectedSubCategory?.name) : selectedSubCategory?.name)}
          </h3>
          <button onClick={() => { setActiveMenu(null); setSelectedCategory(null); }} className="w-9 h-9 shrink-0 rounded-full border border-gray-200 dark:border-[#1f1f1f] flex items-center justify-center cursor-pointer text-gray-700 dark:text-white transition-all duration-200 hover:bg-brand-orange hover:border-brand-orange hover:text-white hover:scale-105 active:scale-95">
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-2 sm:gap-3">
          {viewMode === 'products' ? (
            <>
              {loadingFeatured ? (
                [...Array(8)].map((_, idx) => (
                  <div key={`skeleton-${idx}`} className="flex flex-col items-center gap-1.5 animate-pulse">
                    <div className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full bg-gray-200 dark:bg-[#1a1a1a]"></div>
                    <div className="h-3 w-14 bg-gray-200 dark:bg-[#1a1a1a] rounded"></div>
                  </div>
                ))
              ) : featuredProducts.length > 0 ? (
                <>
                  {featuredProducts.map((leaf) => (
                    <div 
                      key={leaf.id} 
                      /* 🔥 PAMEBAILISHWA: Sasa inatumia window.open kama unavyotaka */
                      onClick={() => { 
                        const leafId = leaf.leaf_category_id || leaf.id;
                        window.open(`/category/${leafId}`, '_blank');
                        setActiveMenu(null); 
                      }} 
                      className="flex flex-col items-center text-center cursor-pointer p-1 rounded-lg transition-colors hover:bg-gray-50 dark:hover:bg-[#0a0a0a]"
                    >
                      <div className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full overflow-hidden bg-gray-100 dark:bg-[#1a1a1a] mb-1.5 flex items-center justify-center shrink-0">
                        <img src={leaf.cover_image_url || placeholderImg} alt={leaf.name} className="w-full h-full object-cover" />
                      </div>
                      <p className="text-[11px] sm:text-xs text-black dark:text-white m-0 leading-tight line-clamp-2 w-full">
                        {i18n.language === 'sw' ? (leaf.name_sw || leaf.name) : leaf.name}
                      </p>
                    </div>
                  ))}
                  <div onClick={handleViewAll} className="flex flex-col items-center text-center cursor-pointer p-1 rounded-lg transition-colors hover:bg-gray-50 dark:hover:bg-[#0a0a0a]">
                    <div className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full border-2 border-dashed border-brand-orange bg-orange-50 dark:bg-[#1a1000] mb-1.5 flex items-center justify-center shrink-0">
                      <Plus size={26} className="text-brand-orange" />
                    </div>
                    <p className="text-[11px] sm:text-xs text-brand-orange font-bold m-0">{t('see_all')}</p>
                  </div>
                </>
              ) : (
                <div className="col-span-full text-center py-10">
                  <div className="text-5xl mb-3">📦</div>
                  <p className="text-base font-bold text-black dark:text-white m-0">Tap a category to browse its products.</p>
                  <p className="text-sm text-gray-500 mt-1">Tafadhali chagua kategoria nyingine</p>
                </div>
              )}
            </>
          ) : (
            <>
              {loadingLeafs ? (
                [...Array(8)].map((_, idx) => (
                  <div key={`skeleton-sub-${idx}`} className="flex flex-col items-center gap-1.5 animate-pulse">
                    <div className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full bg-gray-200 dark:bg-[#1a1a1a]"></div>
                    <div className="h-3 w-14 bg-gray-200 dark:bg-[#1a1a1a] rounded"></div>
                  </div>
                ))
              ) : leafsForSub.length > 0 ? (
                <>
                  {leafsForSub.map((leaf) => (
                    <div 
                      key={leaf.id} 
                      /* 🔥 PAMEBAILISHWA: Sasa inatumia window.open kama unavyotaka */
                      onClick={() => { 
                        const leafId = leaf.leaf_category_id || leaf.id;
                        window.open(`/category/${leafId}`, '_blank');
                        setActiveMenu(null); 
                      }} 
                      className="flex flex-col items-center text-center cursor-pointer p-1 rounded-lg transition-colors hover:bg-gray-50 dark:hover:bg-[#0a0a0a]"
                    >
                      <div className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full overflow-hidden bg-gray-100 dark:bg-[#1a1a1a] mb-1.5 flex items-center justify-center shrink-0">
                        <img src={leaf.cover_image_url || leaf.cover_image || placeholderImg} alt={leaf.name} className="w-full h-full object-cover" />
                      </div>
                      <p className="text-[11px] sm:text-xs text-black dark:text-white m-0 leading-tight line-clamp-2 w-full">
                        {i18n.language === 'sw' ? (leaf.name_sw || leaf.name) : leaf.name}
                      </p>
                    </div>
                  ))}

                  {/* 🔥 HAPA: loadMoreRef ya Desktop (Inafanya kazi) */}
                  {hasNextLeafs && (
                    <div ref={desktopLeafLoadMoreRef} className="col-span-full flex justify-center py-4">
                      {isFetchingNextLeafs ? (
                        <span className="text-sm text-orange-500">Loading more...</span>
                      ) : (
                        <span className="text-sm text-gray-400">Scroll to load more</span>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="col-span-full text-center py-10">
                  <div className="text-5xl mb-3">📦</div>
                  <p className="text-base font-bold text-black dark:text-white m-0">Tap a subcategory to browse its products.</p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  </div>,
  document.body
)}

{mobileMenuOpen && ReactDOM.createPortal(
  <div className="fixed inset-0 bg-black/60 z-[99999] flex justify-center items-end font-sans" onClick={() => setMobileMenuOpen(false)}>
    <div className="w-full h-full bg-white dark:bg-[#0a0a0a] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
      
      {/* HEADER */}
      <div className="flex items-center justify-between px-3 h-14 bg-white dark:bg-black border-b border-gray-200 dark:border-[#1f1f1f] shrink-0">
        <button className="bg-transparent border-none cursor-pointer text-gray-800 dark:text-white p-1.5 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-[#1a1a1a]" onClick={() => setMobileMenuOpen(false)}>
          <ChevronLeft size={24} />
        </button>
        <h2 className="text-base font-bold text-black dark:text-white m-0 flex-1 text-center truncate">{t('categories')}</h2>
        <button className="bg-transparent border-none cursor-pointer text-gray-800 dark:text-white p-1.5 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-[#1a1a1a] text-xl font-bold" onClick={() => setMobileMenuOpen(false)}>✕</button>
      </div>

      <div className="flex flex-row flex-1 w-full overflow-hidden relative">
        
        {/* UPANDE WA KUSHOTO (SIDEBAR) */}
        <aside className="w-[120px] min-w-[120px] max-w-[120px] bg-[#fafafa] dark:bg-[#0a0a0a] overflow-y-auto border-r border-gray-200 dark:border-[#1f1f1f] py-1 shrink-0 relative z-10">
          {mobileActiveMenu === 'subcategories' ? (
            <>
              <div onClick={() => { setSelectedSubCategory(null); setMobileActiveMenu('categories'); setViewMode('products'); }} className="px-3 py-3 cursor-pointer text-brand-orange font-bold border-b border-gray-200 dark:border-[#1f1f1f] flex items-center gap-1.5 text-[13px] leading-tight">
                <ChevronLeft size={14} className="shrink-0" /> <span>Back</span>
              </div>
              {subCategories && subCategories.length > 0 ? (
                subCategories.map((sub) => (
                  <div key={sub.id} onClick={() => { setSelectedSubCategory(sub); }} className={`px-3 py-3 text-[13px] cursor-pointer text-left leading-tight transition-colors ${selectedSubCategory?.id === sub.id ? 'text-brand-orange font-bold border-l-[3px] border-brand-orange bg-white dark:bg-black' : 'text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-black'}`}>
                    {i18n.language === 'sw' ? (sub.name_sw || sub.name) : sub.name}
                  </div>
                ))
              ) : (
                <div className="p-3 text-gray-400 text-center text-[11px]">Hakuna</div>
              )}
            </>
          ) : (
            [ALL_CATEGORY, ...categories].map(cat => (
              <div key={cat.id} onClick={() => { setSelectedCategory(cat); setSelectedCategoryForComponents(cat); setMobileActiveMenu('categories'); setViewMode('products'); }} className={`px-3 py-3 text-[13px] cursor-pointer text-left leading-tight transition-colors ${selectedCategory?.id === cat.id ? 'text-brand-orange font-bold border-l-[3px] border-brand-orange bg-white dark:bg-black' : 'text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-black'}`}>
                {getCategoryDisplayName(cat)}
              </div>
            ))
          )}
        </aside>

        {/* UPANDE WA KULIA (MAUDHUI) */}
        <main className="flex-1 min-w-0 overflow-y-auto px-1 py-1 bg-white dark:bg-black box-border relative z-0 ml-1">
          <h3 className="text-[15px] font-bold text-black dark:text-white m-0 mb-3 text-left">
            {mobileActiveMenu === 'categories' ? 'Category Products' : 'Subcategory Products'}
          </h3>
          
          <div className="grid grid-cols-3 gap-x-2 gap-y-3 w-full">
            {loadingFeatured || loadingLeafs ? (
              [...Array(6)].map((_, idx) => (
                <div key={`mobile-skeleton-${idx}`} className="flex flex-col items-center gap-1.5 animate-pulse min-w-0">
                  <div className="w-[72px] h-[72px] rounded-full bg-gray-200 dark:bg-[#1a1a1a] shrink-0"></div>
                  <div className="h-2.5 w-full max-w-[48px] bg-gray-200 dark:bg-[#1a1a1a] rounded"></div>
                </div>
              ))
            ) : mobileActiveMenu === 'categories' ? (
              featuredProducts && featuredProducts.length > 0 ? (
                // 🔥 Kwenye categories, tunatumia slice(0, 9) kwa sababu ni featured tu
                featuredProducts.slice(0, 9).map((leaf) => (
                  <div key={leaf.id} onClick={() => { handleLeafClick(leaf.leaf_category_id || leaf.id); setMobileMenuOpen(false); }} className="flex flex-col items-center text-center cursor-pointer w-full min-w-0">
                    <div className="w-[72px] h-[72px] rounded-full overflow-hidden bg-gray-100 dark:bg-[#1a1a1a] mb-2 flex items-center justify-center shrink-0">
                      <img src={leaf.cover_image_url || placeholderImg} alt={leaf.name} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-[11px] text-gray-700 dark:text-white m-0 leading-tight line-clamp-2 w-full break-words">
                      {i18n.language === 'sw' ? (leaf.name_sw || leaf.name) : leaf.name}
                    </p>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-10">
                  <div className="text-4xl mb-3 ml-8">📦</div>
                  <p className="text-sm font-bold text-black dark:text-white m-0 px-8">No products available in this category.</p>
                </div>
              )
            ) : (
              // 🔥 Kwenye subcategories, tunatumia leafsForSub.map (bila slice) kwa infinite scroll
              leafsForSub && leafsForSub.length > 0 ? (
                leafsForSub.map((leaf) => (
                  <div key={leaf.id} onClick={() => { handleLeafClick(leaf.leaf_category_id || leaf.id); setMobileMenuOpen(false); }} className="flex flex-col items-center text-center cursor-pointer w-full min-w-0">
                    <div className="w-[72px] h-[72px] rounded-full overflow-hidden bg-gray-100 dark:bg-[#1a1a1a] mb-2 flex items-center justify-center shrink-0">
                      <img src={leaf.cover_image_url || placeholderImg} alt={leaf.name} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-[11px] text-gray-700 dark:text-white m-0 leading-tight line-clamp-2 w-full break-words">
                      {i18n.language === 'sw' ? (leaf.name_sw || leaf.name) : leaf.name}
                    </p>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-10">
                  <div className="text-4xl mb-3 ml-8">📦</div>
                  <p className="text-sm font-bold text-black dark:text-white m-0 px-8">No products available in this Subcategory.</p>
                </div>
              )
            )}

            {/* 🔥 HAPA: Mobile Infinite Scroll Trigger */}
            {hasNextLeafs && (
              <div ref={mobileLeafLoadMoreRef} className="col-span-full flex justify-center py-4">
                {isFetchingNextLeafs ? (
                  <span className="text-sm text-orange-500">Loading...</span>
                ) : (
                  <span className="text-sm text-gray-400">Scroll</span>
                )}
              </div>
            )}
            
            {mobileActiveMenu === 'categories' && !loadingFeatured && featuredProducts && featuredProducts.length > 0 && !selectedCategory?.isAll && (
              <div onClick={() => {
                 setMobileActiveMenu('subcategories');
                  setViewMode('subcategories'); 
                  
                  if(subCategories && subCategories.length > 0 ){
                    setSelectedSubCategory(subCategories[0]);
                   } else{
                    setSelectedSubCategory(null);
                   }
                }} className="flex flex-col items-center text-center cursor-pointer w-full min-w-0">
                <div className="w-[72px] h-[72px] rounded-full flex items-center justify-center mb-2 border-2 border-dashed border-brand-orange bg-orange-50 dark:bg-[#1a1000] shrink-0">
                  <Plus size={30} className="text-brand-orange" />
                </div>
                <p className="text-[11px] text-brand-orange font-bold m-0 line-clamp-2">{t('see_all')}</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  </div>,
  document.body
)}

    </div>
  );
}