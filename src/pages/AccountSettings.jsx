// src/pages/AccountSettings.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../axiosConfig';
import {
  Settings, Search, User, LogOut, ChevronRight, ChevronLeft, X, Eye, EyeOff,
  Camera, Save, HelpCircle, Globe, Store,
  ClipboardList, MessageSquare, ShoppingCart, Heart, Ticket, Info, Lock, Mail, Shield
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../context/LanguageContext.jsx';
import toast from 'react-hot-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';

// 🔥 Fetch Account Data
const fetchAccountData = async () => {
  const token = localStorage.getItem('access_token');
  if (!token) return { profile: null, userStoreId: null, isGuest: true };

  try {
    const profileRes = await api.get('/profile/');
    const profile = profileRes.data;
    let userStoreId = null;
    try {
      const storesRes = await api.get('/stores/', { params: { owner: profile.id } });
      const stores = storesRes.data.results || storesRes.data || [];
      if (stores.length > 0) userStoreId = stores[0].id;
    } catch (err) { console.error("Error checking store:", err); }
    return { profile, userStoreId, isGuest: false };
  } catch (err) {
    return { profile: null, userStoreId: null, isGuest: true };
  }
};

const AccountSettings = () => {
  const { i18n } = useTranslation();
  const { language, changeLanguage } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeView, setActiveView] = useState('list');

  // Profile edit states
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);

  // Email edit states
  const [newEmail, setNewEmail] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);

  // Password edit states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const token = localStorage.getItem('access_token');

  const { data: accountData, isLoading: loading } = useQuery({
    queryKey: ['accountSettings', token],
    queryFn: fetchAccountData,
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    retry: false,
  });

  const profile = accountData?.profile || null;
  const userStoreId = accountData?.userStoreId || null;
  const isGuest = accountData?.isGuest || !profile;

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setUsername(profile.username || '');
      setBio(profile.bio || '');
    }
  }, [profile]);

  // 🔥 NAVIGATION HELPER: Desktop = window.open, Mobile = navigate
  const goToPage = (url) => {
    if (window.innerWidth >= 1024) {
      window.open(url, '_blank');
    } else {
      navigate(url);
    }
  };

  // ========== HANDLERS ==========
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) { toast.error('Tafadhali chagua picha tu'); return; }
      if (file.size > 2 * 1024 * 1024) { toast.error('Picha inapaswa kuwa chini ya 2MB'); return; }
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleUpdateProfile = async () => {
    if (!fullName.trim()) { toast.error('Tafadhali weka jina lako kamili'); return; }
    setProfileSaving(true);
    try {
      const formData = new FormData();
      formData.append('full_name', fullName);
      formData.append('username', username || '');
      formData.append('bio', bio || '');
      if (avatarFile) formData.append('avatar_file', avatarFile);

      await api.patch('/profile/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success('Profile imesasishwa kwa mafanikio!');
      setActiveView('list');
      setAvatarFile(null);
      if (avatarPreview) { URL.revokeObjectURL(avatarPreview); setAvatarPreview(null); }
      queryClient.invalidateQueries({ queryKey: ['accountSettings'] });
    } catch (error) {
      toast.error('Imeshindikana kusasisha profile: ' + (error.response?.data?.detail || error.message));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleUpdateEmail = async () => {
    if (!newEmail.trim()) { toast.error('Tafadhali weka email mpya'); return; }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) { toast.error('Tafadhali weka email sahihi'); return; }
    setEmailLoading(true);
    try {
      await api.post('/api/change-email/', { new_email: newEmail });
      toast.success('Maombi yamepokelewa! Kagua email yako mpya kuthibitisha.');
      setActiveView('list');
      setNewEmail('');
    } catch (error) {
      toast.error('Imeshindikana kusasisha email: ' + (error.response?.data?.detail || error.message));
    } finally {
      setEmailLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!currentPassword.trim()) { toast.error('Tafadhali weka password yako ya sasa'); return; }
    if (!newPassword.trim()) { toast.error('Tafadhali weka password mpya'); return; }
    if (newPassword.length < 6) { toast.error('Password mpya lazima iwe na herufi 6 au zaidi'); return; }
    if (newPassword !== confirmPassword) { toast.error('Password mpya na uthibitisho hazifanani'); return; }
    setPasswordLoading(true);
    try {
      await api.post('/api/change-password/', {
        old_password: currentPassword,
        new_password: newPassword
      });
      toast.success('Password imesasishwa kwa mafanikio!');
      setActiveView('list');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast.error('Imeshindikana kusasisha password: ' + (error.response?.data?.detail || error.message));
    } finally {
      setPasswordLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!profile?.email) {
      toast.error('Tafadhali ingia kwanza.');
      navigate('/dashboard/login');
      return;
    }
    try {
      await api.post('/api/password-reset/', { email: profile.email });
      toast.success(`Link imetumwa kwenye email yako: ${profile.email}`, { duration: 6000 });
      setActiveView('list');
    } catch (error) {
      toast.error("Error: " + (error.response?.data?.detail || error.message));
    }
  };

  const handleDeleteAccount = async () => {
    const confirm = window.confirm('Je, una uhakika unataka kufuta akaunti yako? Hatua hii haiwezi kubadilishwa!');
    if (!confirm) return;
    try {
      await api.delete('/api/delete-account/');
      toast.success('Akaunti imefutwa kwa mafanikio');
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      queryClient.clear();
      window.location.href = '/';
    } catch (error) {
      toast.error('Imeshindikana kufuta akaunti: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleSellNavigation = async () => {
    if (isGuest) {
      toast('Tafadhali ingia kwanza ili kuanza kuuza.', { icon: '🔐', duration: 3000 });
      navigate('/dashboard/login', { state: { from: '/dashboard/settings' } });
      return;
    }
    if (profile?.role === 'supplier') {
      const url = userStoreId ? `/dashboard/sellerboard/${userStoreId}` : '/create-store';
      goToPage(url);
    } else {
      goToPage('/dashboard/seller');
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    queryClient.clear();
    navigate('/');
    toast.success('Umefanikiwa kutoka!');
  };

  const requireAuth = (path) => {
    if (isGuest) {
      toast('Tafadhali ingia kwanza ili kuendelea.', { icon: '🔐', duration: 3000 });
      navigate('/dashboard/login', { state: { from: path } });
      return;
    }
    goToPage(path); // 🔥 Tumia goToPage badala ya navigate
  };

  // Badge ya role
  const getRoleBadge = () => {
    if (!profile?.role) return null;
    const roleMap = {
      supplier: { label: i18n.language === 'sw' ? 'Muuzaji' : 'Supplier', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
      agent: { label: i18n.language === 'sw' ? 'Winga' : 'Winga', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300' },
      buyer: { label: i18n.language === 'sw' ? 'Mteja' : 'Buyer', color: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
      admin: { label: 'Admin', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' },
      super_admin: { label: 'Super Admin', color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
    };
    const r = roleMap[profile.role] || { label: profile.role, color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' };
    return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${r.color}`}>{r.label}</span>;
  };

const isAlreadyWinga = profile?.role === 'agent';
const wingaDashboardUrl = '/dashboard/agent';

  // ========== ORODHA YA SETTINGS ==========
  const mainSettings = [
    { icon: <ClipboardList size={18} />, label: i18n.language === 'sw' ? 'Simamia Oda' : 'Manage Orders', onClick: () => requireAuth('/dashboard/orders') },
    { icon: <MessageSquare size={18} />, label: i18n.language === 'sw' ? 'Ujumbe' : 'Messenger', onClick: () => requireAuth('/dashboard/messages') },
    { icon: <ShoppingCart size={18} />, label: i18n.language === 'sw' ? 'Kikapu' : 'Shopping Cart', onClick: () => goToPage('/cart') },
    { icon: <Heart size={18} />, label: i18n.language === 'sw' ? 'Vipendwa Vyangu' : 'My Favorites', onClick: () => requireAuth('/dashboard/favorites') },
    { icon: <Ticket size={18} />, label: i18n.language === 'sw' ? 'Kuponi Zangu' : 'My Coupons', onClick: () => requireAuth('/dashboard/coupons') },
    { icon: <Store size={18} />, label: i18n.language === 'sw' ? 'Jinsi ya Kuuza Skyfall' : 'How to sell on Skyfall', onClick: handleSellNavigation },
    { icon: <HelpCircle size={18} />, label: i18n.language === 'sw' ? 'Kituo cha Msaada' : 'Help Center', onClick: () => goToPage('/help-center') },
  ];

  const generalSettings = [
    { icon: <Globe size={18} />, label: i18n.language === 'sw' ? 'Nchi/Mkoa, Sarafu & Lugha' : 'Country/Region, Currency & Language', onClick: () => setActiveView('country') },
    { icon: <Settings size={18} />, label: i18n.language === 'sw' ? 'Mipangilio' : 'Setting', onClick: () => {
      if (isGuest) {
        toast('Ingia ili kubadilisha mipangilio ya akaunti.', { icon: '🔐', duration: 3000 });
        navigate('/dashboard/login', { state: { from: '/dashboard/settings' } });
      } else {
        setActiveView('settings');
      }
    }},
    { icon: <Info size={18} />, label: i18n.language === 'sw' ? 'Kuhusu Skyfall' : 'About Skyfall', onClick: () => goToPage('/about-skyfall') },
  ];

  // 🔥 Filter kwa searchQuery
  const q = searchQuery.trim().toLowerCase();
  const filteredMain = mainSettings.filter(item => item.label.toLowerCase().includes(q));
  const filteredGeneral = generalSettings.filter(item => item.label.toLowerCase().includes(q));
  const showProfile = !q || 'profile'.includes(q);
  const showCountry = !q || 'country'.includes(q) || 'language'.includes(q) || 'lugha'.includes(q) || 'nchi'.includes(q) || 'sarafu'.includes(q);
  const showBecomeWinga = !isGuest && (!q || 'winga'.includes(q) || 'kuwa winga'.includes(q) || 'become a store winga'.includes(q));
  const showSignOut = !isGuest && (!q || 'toka'.includes(q) || 'sign out'.includes(q) || 'logout'.includes(q));

  if (loading) {
    return (
      <div className="flex flex-col h-screen w-full overflow-hidden font-sans bg-white dark:bg-black">
        <div className="h-[60px] bg-white dark:bg-[#111] border-b border-gray-200 dark:border-[#1f1f1f] animate-pulse" />
        <div className="flex-1 bg-gray-50 dark:bg-black p-4 pt-6">
          <div className="max-w-[1000px] mx-auto h-[200px] bg-white dark:bg-[#111] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  const MobileBackButton = () => (
    <button
      onClick={() => setActiveView('list')}
      className="md:hidden flex items-center gap-2 text-gray-600 dark:text-gray-300 mb-4 hover:text-[#ff6a00] transition-colors"
    >
      <ChevronLeft size={20} />
      <span className="text-sm font-medium">{i18n.language === 'sw' ? 'Rudi' : 'Back'}</span>
    </button>
  );

  // ========== KADI YA JUU ==========
  const ProfileHeaderCard = () => (
    <div className="bg-white dark:bg-[#111] px-4 py-5 mb-2 rounded-xl">
      {isGuest ? (
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-[#1f2937] flex items-center justify-center">
            <User size={32} className="text-gray-400" />
          </div>
          <button
            onClick={() => navigate('/dashboard/login')}
            className="px-5 py-2.5 bg-[#ff6a00] hover:bg-[#e55a00] text-white text-xs font-bold rounded-full"
          >
            {i18n.language === 'sw' ? 'Ingia au Jisajili' : 'Sign in or Register'}
          </button>
        </div>
      ) : (
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-100 ring-2 ring-[#ff6a00] shrink-0">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xl font-bold text-[#ff6a00]">
                {(profile?.full_name || profile?.email)?.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-extrabold text-gray-900 dark:text-white truncate">
                {profile.full_name || profile.email?.split('@')[0]}
              </h2>
              {getRoleBadge()}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{profile.email}</p>
            {profile.username && <p className="text-[11px] text-gray-400 dark:text-gray-500 font-mono mt-0.5">@{profile.username}</p>}
            {profile.bio && <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{profile.bio}</p>}
          </div>
          <button onClick={() => setActiveView('profile')} className="px-3 py-1.5 bg-gray-100 dark:bg-[#1f2937] text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-full shrink-0">
            {i18n.language === 'sw' ? 'Hariri' : 'Edit'}
          </button>
        </div>
      )}
    </div>
  );

  // ========== ORODHA YA SETTINGS (Mobile tu) ==========
  const SettingsListMobile = () => (
    <>
      <div className="md:hidden bg-white dark:bg-[#111] mb-2 rounded-xl overflow-hidden">
        {filteredMain.map((item, idx) => (
          <div key={idx} onClick={item.onClick} className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1a1a1a]">
            <div className="flex items-center gap-3">
              <span className="text-gray-600 dark:text-gray-300">{item.icon}</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{item.label}</span>
            </div>
            <ChevronRight size={16} className="text-gray-400" />
          </div>
        ))}
      </div>

      <div className="md:hidden bg-white dark:bg-[#111] mb-2 rounded-xl overflow-hidden">
        {filteredGeneral.map((item, idx) => (
          <div key={idx} onClick={item.onClick} className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1a1a1a]">
            <div className="flex items-center gap-3">
              <span className="text-gray-600 dark:text-gray-300">{item.icon}</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{item.label}</span>
            </div>
            <ChevronRight size={16} className="text-gray-400" />
          </div>
        ))}

        {showCountry && (
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <Globe size={18} className="text-gray-600 dark:text-gray-300" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">{i18n.language === 'sw' ? 'Lugha' : 'Language'}</span>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => changeLanguage('en')} className={`px-3 py-1 rounded-md text-xs font-medium border ${language === 'en' ? 'bg-[#ff6a00] text-white border-[#ff6a00]' : 'text-gray-500 border-gray-200'}`}>EN</button>
              <button onClick={() => changeLanguage('sw')} className={`px-3 py-1 rounded-md text-xs font-medium border ${language === 'sw' ? 'bg-[#ff6a00] text-white border-[#ff6a00]' : 'text-gray-500 border-gray-200'}`}>SW</button>
            </div>
          </div>
        )}
      </div>
    </>
  );

  // ========== RENDER MAIN CONTENT ==========
  const renderProfileContent = () => {
    if (activeView === 'profile') {
      return (
        <div className="bg-white dark:bg-[#111] p-5 rounded-xl">
          <MobileBackButton />
          <h2 className="text-lg font-bold mb-4">{i18n.language === 'sw' ? 'Hariri Profile' : 'Edit Profile'}</h2>
          <div className="space-y-4">
            <div className="text-center">
              <div className="relative inline-block w-24 h-24 rounded-full bg-gray-100 dark:bg-[#1a1a1a] border-2 border-[#ff6a00]">
                {avatarPreview || profile?.avatar_url ? (
                  <img src={avatarPreview || profile?.avatar_url} alt="Avatar" className="w-full h-full object-cover rounded-full" />
                ) : (
                  <User size={40} className="text-gray-300 m-auto mt-6" />
                )}
                <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 bg-[#ff6a00] rounded-full w-8 h-8 flex items-center justify-center cursor-pointer text-white border-2 border-white">
                  <Camera size={14} />
                  <input id="avatar-upload" type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Full Name *</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Username</label>
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Bio</label>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm" />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setActiveView('list'); setAvatarFile(null); if (avatarPreview) URL.revokeObjectURL(avatarPreview); }} className="px-4 py-2 bg-gray-100 dark:bg-[#1a1a1a] rounded-lg text-sm font-medium">Cancel</button>
              <button onClick={handleUpdateProfile} disabled={profileSaving} className="px-4 py-2 bg-[#ff6a00] text-white rounded-lg text-sm font-semibold flex items-center gap-1 disabled:opacity-50">
                <Save size={16} /> {profileSaving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (activeView === 'email') {
      return (
        <div className="bg-white dark:bg-[#111] p-5 rounded-xl">
          <MobileBackButton />
          <h2 className="text-lg font-bold mb-4">{i18n.language === 'sw' ? 'Badilisha Email' : 'Change Email'}</h2>
          <div className="space-y-4">
            <input type="email" placeholder="Email mpya" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setActiveView('list')} className="px-4 py-2 bg-gray-100 dark:bg-[#1a1a1a] rounded-lg text-sm">Cancel</button>
              <button onClick={handleUpdateEmail} disabled={emailLoading} className="px-4 py-2 bg-[#ff6a00] text-white rounded-lg text-sm font-semibold disabled:opacity-50">
                {emailLoading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (activeView === 'password') {
      return (
        <div className="bg-white dark:bg-[#111] p-5 rounded-xl">
          <MobileBackButton />
          <h2 className="text-lg font-bold mb-4">{i18n.language === 'sw' ? 'Badilisha Password' : 'Change Password'}</h2>
          <div className="space-y-3">
            <div className="relative">
              <input type={showCurrentPassword ? 'text' : 'password'} placeholder="Password ya sasa" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm pr-10" />
              <button onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="relative">
              <input type={showNewPassword ? 'text' : 'password'} placeholder="Password mpya" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm pr-10" />
              <button onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <input type="password" placeholder="Thibitisha password mpya" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setActiveView('list')} className="px-4 py-2 bg-gray-100 dark:bg-[#1a1a1a] rounded-lg text-sm">Cancel</button>
              <button onClick={handleUpdatePassword} disabled={passwordLoading} className="px-4 py-2 bg-[#ff6a00] text-white rounded-lg text-sm font-semibold disabled:opacity-50">
                {passwordLoading ? 'Updating...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (activeView === 'settings') {
      return (
        <div className="bg-white dark:bg-[#111] p-5 rounded-xl">
          <MobileBackButton />
          <h2 className="text-lg font-bold mb-4">{i18n.language === 'sw' ? 'Mipangilio ya Akaunti' : 'Account Settings'}</h2>
          <div className="space-y-2">
            {!isGuest && (
              <>
                <div onClick={() => setActiveView('email')} className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1a1a1a] rounded-lg">
                  <div className="flex items-center gap-3">
                    <Mail size={18} className="text-gray-600 dark:text-gray-300" />
                    <span className="text-sm font-medium">{i18n.language === 'sw' ? 'Badilisha Email' : 'Change Email'}</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
                <div onClick={() => setActiveView('password')} className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1a1a1a] rounded-lg">
                  <div className="flex items-center gap-3">
                    <Lock size={18} className="text-gray-600 dark:text-gray-300" />
                    <span className="text-sm font-medium">{i18n.language === 'sw' ? 'Badilisha Password' : 'Change Password'}</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
                <div onClick={handlePasswordReset} className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1a1a1a] rounded-lg">
                  <div className="flex items-center gap-3">
                    <Shield size={18} className="text-gray-600 dark:text-gray-300" />
                    <span className="text-sm font-medium">{i18n.language === 'sw' ? 'Umesahau Password?' : 'Forgot Password?'}</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
                <div onClick={handleDeleteAccount} className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-red-50 dark:hover:bg-[#2d1a1a] text-red-500 rounded-lg">
                  <div className="flex items-center gap-3">
                    <X size={18} />
                    <span className="text-sm font-medium">{i18n.language === 'sw' ? 'Futa Akaunti' : 'Delete Account'}</span>
                  </div>
                  <ChevronRight size={16} />
                </div>
                <div onClick={handleSignOut} className="flex items-center justify-between px-4 py-3.5 cursor-pointer text-red-500 rounded-lg">
                  <div className="flex items-center gap-3">
                    <LogOut size={18} />
                    <span className="text-sm font-medium">{i18n.language === 'sw' ? 'Toka' : 'Sign Out'}</span>
                  </div>
                  <ChevronRight size={16} />
                </div>
              </>
            )}
          </div>
        </div>
      );
    }

    if (activeView === 'country') {
      return (
        <div className="bg-white dark:bg-[#111] p-5 rounded-xl">
          <MobileBackButton />
          <h2 className="text-lg font-bold mb-4">{i18n.language === 'sw' ? 'Nchi/Mkoa, Sarafu & Lugha' : 'Country/Region, Currency & Language'}</h2>
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <Globe size={18} className="text-gray-600 dark:text-gray-300" />
              <span className="text-sm font-medium">{i18n.language === 'sw' ? 'Lugha' : 'Language'}</span>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => changeLanguage('en')} className={`px-3 py-1 rounded-md text-xs font-medium border ${language === 'en' ? 'bg-[#ff6a00] text-white border-[#ff6a00]' : 'text-gray-500 border-gray-200'}`}>EN</button>
              <button onClick={() => changeLanguage('sw')} className={`px-3 py-1 rounded-md text-xs font-medium border ${language === 'sw' ? 'bg-[#ff6a00] text-white border-[#ff6a00]' : 'text-gray-500 border-gray-200'}`}>SW</button>
            </div>
          </div>
        </div>
      );
    }

    // DEFAULT: LIST VIEW
    return (
      <>
        {showProfile && <ProfileHeaderCard />}

        {/* 🔥 DESKTOP: Kitufe cha Kuwa Winga */}
{showBecomeWinga && (
  <div className="hidden md:block bg-white dark:bg-[#111] p-4 rounded-xl mb-2 border border-orange-200 dark:border-orange-900/40">
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-900/30 flex items-center justify-center">
          <Store size={20} className="text-[#ff6a00]" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white m-0">
            {isAlreadyWinga
              ? (i18n.language === 'sw' ? 'Wewe ni Winga Tayari' : 'You are already a Winga')
              : (i18n.language === 'sw' ? 'Kuwa Winga wa Duka' : 'Become a Store Winga')}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 m-0">
            {isAlreadyWinga
              ? (i18n.language === 'sw'
                  ? 'Bonyeza kuona Dashboard yako ya Winga.'
                  : 'Click to view your Winga Dashboard.')
              : (i18n.language === 'sw'
                  ? 'Kuwa mwakilishi wa duka na upate commission kwa kila mauzo.'
                  : 'Represent a store and earn commission on every sale.')}
          </p>
        </div>
      </div>

      {isAlreadyWinga ? (
        <button
          onClick={() => goToPage(wingaDashboardUrl)}
          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
        >
          ✅ {i18n.language === 'sw' ? 'Dashboard ya Winga' : 'Winga Dashboard'}
        </button>
      ) : (
        <button
          onClick={() => goToPage('/register-winga')}
          className="px-4 py-2 bg-[#ff6a00] hover:bg-[#e55a00] text-white text-xs font-bold rounded-lg transition-colors"
        >
          {i18n.language === 'sw' ? 'Jiunge Sasa' : 'Join Now'}
        </button>
      )}
    </div>
  </div>
)}

{/* 🔥 MOBILE: Kuwa Winga */}
{showBecomeWinga && (
  <div className="md:hidden bg-white dark:bg-[#111] mb-2 rounded-xl overflow-hidden">
    <button
      onClick={() => {
        if (isAlreadyWinga) {
          navigate(wingaDashboardUrl);
        } else {
          navigate('/register-winga');
        }
      }}
      className={`w-full flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800 transition-colors ${
        isAlreadyWinga
          ? 'hover:bg-green-50 dark:hover:bg-green-900/20'
          : 'hover:bg-orange-50 dark:hover:bg-[#2a1a0a]'
      }`}
    >
      <div className="flex items-center gap-3">
        <Store size={18} className={isAlreadyWinga ? 'text-green-600' : 'text-[#ff6a00]'} />
        <div className="text-left">
          <span className="text-sm font-medium text-gray-900 dark:text-white block">
            {isAlreadyWinga
              ? (i18n.language === 'sw' ? 'Wewe ni Winga Tayari' : 'You are already a Winga')
              : (i18n.language === 'sw' ? 'Kuwa Winga wa Duka' : 'Become a Store Winga')}
          </span>
          <span className="text-[10px] text-gray-500 dark:text-gray-400">
            {isAlreadyWinga
              ? (i18n.language === 'sw' ? 'Bonyeza kuona Dashboard yako' : 'Tap to view your Dashboard')
              : (i18n.language === 'sw' ? 'Lipwa commission kwa kuwakilisha bidhaa' : 'Earn commission representing products')}
          </span>
        </div>
      </div>

      {isAlreadyWinga ? (
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
            ✅ {i18n.language === 'sw' ? 'Winga' : 'Winga'}
          </span>
          <ChevronRight size={16} className="text-green-600" />
        </div>
      ) : (
        <ChevronRight size={16} className="text-[#ff6a00]" />
      )}
    </button>
  </div>
)}
        <SettingsListMobile />

        {/* 🔥 LOGOUT KWENYE MAIN CONTENT (Mobile) */}
        {showSignOut && (
          <div className="md:hidden bg-white dark:bg-[#111] mt-2 rounded-xl overflow-hidden">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center justify-between px-4 py-3.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <div className="flex items-center gap-3">
                <LogOut size={18} />
                <span className="text-sm font-medium">{i18n.language === 'sw' ? 'Toka' : 'Sign Out'}</span>
              </div>
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        <div className="text-center py-6">
          <p className="text-[11px] text-gray-400">Skyfall.co.tz © 2024</p>
        </div>
      </>
    );
  };

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-[#f8f8f8] dark:bg-black font-sans text-gray-900 dark:text-white">

      {/* HEADER */}
      <header className="flex justify-between items-center px-1 py-3 md:px-6 border-b border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] z-[100] shrink-0">
        <div className="flex items-center gap-4 flex-1">
          <div className="sticky top-0 z-40 bg-white dark:bg-[#0a0a0a] border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="md:hidden p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-white"
            >
              <ChevronLeft size={22} />
            </button>
            <h1 className="text-base font-extrabold text-gray-900 dark:text-white m-0">
              {i18n.language === 'sw' ? 'Skyfall Yangu' : 'My Skyfall'}
            </h1>
          </div>
          <div className="flex-1 flex items-center bg-gray-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg ml-2 md:ml-4 max-w-md">
            <Search size={16} className="text-gray-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search setting..."
              className="bg-transparent border-none outline-none ml-2 text-sm text-gray-700 dark:text-gray-200 w-full"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative w-full">

        {/* SIDEBAR (Desktop only) */}
        <aside
          className={`hidden md:flex flex-col px-3 py-5 gap-2 bg-white dark:bg-[#1e293b] border-r border-gray-200 dark:border-slate-700 overflow-y-auto z-[100] transition-[width] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] shrink-0 ${
            isSidebarHovered ? 'w-60' : 'w-[75px]'
          }`}
          onMouseEnter={() => setIsSidebarHovered(true)}
          onMouseLeave={() => setIsSidebarHovered(false)}
        >
          {showProfile && (
            <button
              onClick={() => {
                if (isGuest) {
                  toast('Tafadhali ingia kwanza ili kuendelea.', { icon: '🔐', duration: 3000 });
                  navigate('/dashboard/login', { state: { from: '/dashboard/settings' } });
                  return;
                }
                setActiveView('profile');
              }}
              className={`flex items-center gap-4 min-w-[210px] px-4 py-3 rounded-xl no-underline text-[15px] font-medium text-left ${
                activeView === 'profile'
                  ? 'text-[#ff6a00] font-bold bg-orange-50 dark:bg-[#2d2d44]'
                  : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700/50'
              }`}
            >
              <div className="min-w-[24px] flex justify-center"><User size={18} /></div>
              <span className={`whitespace-nowrap transition-opacity duration-200 ${isSidebarHovered ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
                {i18n.language === 'sw' ? 'Profile' : 'Profile'}
              </span>
            </button>
          )}

          {filteredMain.map((item, idx) => (
            <button
              key={idx}
              onClick={item.onClick}
              className="flex items-center gap-4 min-w-[210px] px-4 py-3 rounded-xl no-underline text-[15px] font-medium text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700/50 text-left"
            >
              <div className="min-w-[24px] flex justify-center">{item.icon}</div>
              <span className={`whitespace-nowrap transition-opacity duration-200 ${isSidebarHovered ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
                {item.label}
              </span>
            </button>
          ))}

          {filteredGeneral.map((item, idx) => (
            <button
              key={idx}
              onClick={item.onClick}
              className="flex items-center gap-4 min-w-[210px] px-4 py-3 rounded-xl no-underline text-[15px] font-medium text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700/50 text-left"
            >
              <div className="min-w-[24px] flex justify-center">{item.icon}</div>
              <span className={`whitespace-nowrap transition-opacity duration-200 ${isSidebarHovered ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
                {item.label}
              </span>
            </button>
          ))}

          {showCountry && (
            <button
              onClick={() => setActiveView('country')}
              className={`flex items-center gap-4 min-w-[210px] px-4 py-3 rounded-xl no-underline text-[15px] font-medium text-left ${
                activeView === 'country'
                  ? 'text-[#ff6a00] font-bold bg-orange-50 dark:bg-[#2d2d44]'
                  : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700/50'
              }`}
            >
              <div className="min-w-[24px] flex justify-center"><Globe size={18} /></div>
              <span className={`whitespace-nowrap transition-opacity duration-200 ${isSidebarHovered ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
                {i18n.language === 'sw' ? 'Nchi/Mkoa, Sarafu & Lugha' : 'Country/Region, Currency & Language'}
              </span>
            </button>
          )}

          {showSignOut && (
            <button
              onClick={handleSignOut}
              className="flex items-center gap-4 min-w-[210px] px-4 py-3 rounded-xl text-[15px] font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 text-left mt-auto"
            >
              <div className="min-w-[24px] flex justify-center"><LogOut size={18} /></div>
              <span className={`whitespace-nowrap transition-opacity duration-200 ${isSidebarHovered ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
                {i18n.language === 'sw' ? 'Toka' : 'Sign Out'}
              </span>
            </button>
          )}
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 h-full p-4 md:p-6 bg-gray-50 dark:bg-[#0f172a] overflow-y-auto pb-6">
          {renderProfileContent()}
        </main>
      </div>
    </div>
  );
};

export default AccountSettings;