// src/pages/WingaDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, MapPin, Star, ShieldCheck, Store, Users, TrendingUp,
  Edit3, Save, X, Camera, Award, Clock, Phone, CheckCircle, XCircle,
  ClipboardList, User, MessageSquare, LogOut, Eye, Globe
} from 'lucide-react';
import api from '../axiosConfig';
import toast, { Toaster } from 'react-hot-toast';

// ==========================================
// 🔥 FETCH WINGA PROFILE (self) - full fields
// ==========================================
const fetchMyWingaProfile = async () => {
  const token = localStorage.getItem('access_token');
  if (!token) throw new Error('No token');

  // 1. Profile ya mtumiaji
  const profileRes = await api.get('/profile/');
  const profile = profileRes.data;

  // 2. Agent object yake — jaribu /agents/ kwa profile param, kisha fallback kwa /agents/me/
  let agent = null;
  try {
    const agentRes = await api.get('/agents/', {
      params: { profile: profile.id },
    });
    const agents = agentRes.data.results || agentRes.data || [];
    agent = agents.length > 0 ? agents[0] : null;
  } catch (err) {
    console.error('Error fetching agent by profile:', err);
  }

  // Fallback: kama haijapatikana, jaribu /agents/me/
  if (!agent) {
    try {
      const meRes = await api.get('/agents/me/');
      agent = meRes.data;
    } catch (err) {
      console.error('Error fetching /agents/me/:', err);
    }
  }

  // 3. Maombi yake
  let requests = [];
  try {
    const reqRes = await api.get('/store-agent-requests/');
    requests = reqRes.data.results || reqRes.data || [];
  } catch (err) {
    console.error('Error fetching requests:', err);
  }

  return { profile, agent, requests };
};

export default function WingaDashboard() {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);

  // Edit states - fields ZOTE za Agent table
  const [editForm, setEditForm] = useState({
    full_name: '',
    location: '',
    specialization: '',
    bio: '',
    bio_sw: '',
    tweet: '',
    tweet_sw: '',
    phone: '',
    physical_address: '',
    id_type: '',
    id_number: '',
    id_image_url: '',
    selfie_url: '',
    experience_years: 0,
    messenger_url: '',
    category_id: '',
    status: '',
    application_status: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['wingaDashboard'],
    queryFn: fetchMyWingaProfile,
    staleTime: 0,
    refetchOnMount: true,
  });

  const profile = data?.profile || null;
  const agent = data?.agent || null;
  const requests = data?.requests || [];

  // 🔥 Jaza fomu kwa data HALISI kutoka Agent table
  useEffect(() => {
    if (profile && agent) {
      setEditForm({
        full_name: profile.full_name || '',
        location: agent.location || '',
        specialization: agent.specialization || '',
        bio: agent.bio || '',
        bio_sw: agent.bio_sw || '',
        tweet: agent.tweet || '',
        tweet_sw: agent.tweet_sw || '',
        phone: agent.phone || profile.phone_number || '',
        physical_address: agent.physical_address || '',
        id_type: agent.id_type || '',
        id_number: agent.id_number || '',
        id_image_url: agent.id_image_url || '',
        selfie_url: agent.selfie_url || '',
        experience_years: agent.experience_years || 0,
        messenger_url: agent.messenger_url || '',
        category_id: agent.category_id || agent.category || '',
        status: agent.status || '',
        application_status: agent.application_status || '',
      });
    }
  }, [profile, agent]);

  // ========== HANDLERS ==========
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Tafadhali chagua picha tu');
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Picha inapaswa kuwa chini ya 2MB');
        return;
      }
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSaveProfile = async () => {
    if (!editForm.full_name.trim()) {
      toast.error('Jina kamili linahitajika');
      return;
    }
    setIsSaving(true);
    try {
      // 1. Sasisha Profile
      const profileData = new FormData();
      profileData.append('full_name', editForm.full_name);
      if (avatarFile) profileData.append('avatar_file', avatarFile);

      await api.patch('/profile/', profileData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // 2. Sasisha Agent — fields ZOTE
      if (agent?.id) {
        const agentPayload = {
          location: editForm.location,
          specialization: editForm.specialization,
          bio: editForm.bio,
          bio_sw: editForm.bio_sw,
          tweet: editForm.tweet,
          tweet_sw: editForm.tweet_sw,
          phone: editForm.phone,
          physical_address: editForm.physical_address,
          id_type: editForm.id_type,
          id_number: editForm.id_number,
          experience_years: parseInt(editForm.experience_years) || 0,
          messenger_url: editForm.messenger_url,
        };
        if (editForm.category_id) {
          agentPayload.category = editForm.category_id;
        }
        // Usibadilishe status/application_status/is_verified kutoka hapa —
        // hiyo ni kazi ya admin/store approval
        await api.patch(`/agents/${agent.id}/`, agentPayload);
      }

      toast.success('Profile imesasishwa kikamilifu!');
      setIsEditing(false);
      setAvatarFile(null);
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
        setAvatarPreview(null);
      }
      queryClient.invalidateQueries({ queryKey: ['wingaDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['accountSettings'] });
    } catch (err) {
      toast.error(
        'Imeshindikwa kusasisha: ' +
          (err.response?.data?.detail ||
            JSON.stringify(err.response?.data) ||
            err.message)
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    queryClient.clear();
    navigate('/');
    toast.success('Umefanikiwa kutoka!');
  };

  // ========== LOADING ==========
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-black">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#f97316] mx-auto"></div>
          <p className="text-sm text-gray-500 mt-3">Inapakia Dashboard...</p>
        </div>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-black text-center p-6">
        <p className="text-4xl mb-2">🙁</p>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Imeshindikana</h2>
        <p className="text-sm text-gray-500 mt-1">Tafadhali ingia tena.</p>
        <button
          onClick={() => navigate('/dashboard/login')}
          className="mt-4 px-5 py-2 bg-[#f97316] text-white rounded-xl font-bold text-sm"
        >
          Ingia
        </button>
      </div>
    );
  }

  const approvedRequests = requests.filter((r) => r.status === 'approved');
  const pendingRequests = requests.filter((r) => r.status === 'pending');

  // 🔥 DATA HALISI kutoka Agent table (sio mock)
  const rating = agent?.rating ?? 0;
  const dealsClosed = agent?.deals_closed ?? 0;
  const clientsServed = agent?.clients_served ?? 0;
  const verifiedStores = agent?.verified_stores ?? approvedRequests.length ?? 0;
  const followersCount = agent?.followers_count ?? 0;

  return (
    <div className="min-h-screen bg-[#f8f8f8] dark:bg-black pb-20 font-sans">
      <Toaster position="top-center" />

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-white dark:bg-[#0a0a0a] border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-white"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-base font-extrabold text-gray-900 dark:text-white m-0">
            {i18n.language === 'sw' ? 'Dashboard ya Winga' : 'Winga Dashboard'}
          </h1>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs font-bold"
        >
          <LogOut size={14} /> {i18n.language === 'sw' ? 'Toka' : 'Logout'}
        </button>
      </header>

      {/* TABS */}
      <div className="max-w-3xl mx-auto px-4 pt-4">
        <div className="flex gap-1.5 bg-white dark:bg-[#111] p-1.5 rounded-xl border border-gray-200 dark:border-gray-800">
          {[
            { id: 'overview', label: i18n.language === 'sw' ? 'Muhtasari' : 'Overview', icon: <TrendingUp size={14} /> },
            { id: 'profile', label: i18n.language === 'sw' ? 'Profaili' : 'Profile', icon: <User size={14} /> },
            { id: 'requests', label: i18n.language === 'sw' ? 'Maombi' : 'Requests', icon: <ClipboardList size={14} /> },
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
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 pt-4 space-y-4">

        {/* ===== OVERVIEW TAB ===== */}
        {activeTab === 'overview' && (
          <>
            <div className="bg-white dark:bg-[#111] rounded-2xl p-5 border border-gray-200 dark:border-gray-800 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="relative w-20 h-20 rounded-full overflow-hidden bg-gray-100 ring-2 ring-[#f97316] shrink-0">
                  {avatarPreview || profile.avatar_url ? (
                    <img
                      src={avatarPreview || profile.avatar_url}
                      alt={profile.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl font-bold text-[#f97316]">
                      {(profile.full_name || profile.email)?.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-extrabold text-gray-900 dark:text-white m-0 truncate">
                    {profile.full_name || profile.email?.split('@')[0]}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                    {profile.email}
                  </p>
                  {agent?.location && (
                    <p className="text-xs text-gray-600 dark:text-gray-300 flex items-center gap-1 mt-1">
                      <MapPin size={12} /> {agent.location}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span className="text-[10px] text-purple-700 dark:text-purple-300 font-bold bg-purple-100 dark:bg-purple-900/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Award size={11} /> Winga
                    </span>
                    {agent?.is_verified && (
                      <span className="text-[10px] text-blue-700 dark:text-blue-300 font-bold bg-blue-100 dark:bg-blue-900/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <ShieldCheck size={11} /> Verified
                      </span>
                    )}
                    {agent?.status && (
                      <span className="text-[10px] text-green-700 dark:text-green-300 font-bold bg-green-100 dark:bg-green-900/40 px-2 py-0.5 rounded-full">
                        {agent.status}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsEditing(true);
                    setActiveTab('profile');
                  }}
                  className="px-3 py-1.5 bg-gray-100 dark:bg-[#1f2937] text-gray-700 dark:text-gray-200 text-xs font-bold rounded-full flex items-center gap-1 shrink-0"
                >
                  <Edit3 size={12} /> {i18n.language === 'sw' ? 'Hariri' : 'Edit'}
                </button>
              </div>

              {/* TAKWIMU HALISI */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4">
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-2.5 text-center border border-yellow-100 dark:border-yellow-900/40">
                  <p className="text-[10px] text-gray-500 flex items-center justify-center gap-0.5">
                    <Star size={10} fill="currentColor" className="text-yellow-500" /> Rating
                  </p>
                  <p className="text-sm font-extrabold text-yellow-700 dark:text-yellow-400 mt-0.5">
                    {Number(rating).toFixed(2)}
                  </p>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-2.5 text-center border border-blue-100 dark:border-blue-900/40">
                  <p className="text-[10px] text-gray-500 flex items-center justify-center gap-0.5">
                    <TrendingUp size={10} className="text-blue-500" /> Deals
                  </p>
                  <p className="text-sm font-extrabold text-blue-700 dark:text-blue-400 mt-0.5">
                    {dealsClosed}
                  </p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-2.5 text-center border border-green-100 dark:border-green-900/40">
                  <p className="text-[10px] text-gray-500 flex items-center justify-center gap-0.5">
                    <Users size={10} className="text-green-600" /> Wateja
                  </p>
                  <p className="text-sm font-extrabold text-green-700 dark:text-green-400 mt-0.5">
                    {clientsServed}
                  </p>
                </div>
                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-2.5 text-center border border-purple-100 dark:border-purple-900/40">
                  <p className="text-[10px] text-gray-500 flex items-center justify-center gap-0.5">
                    <Store size={10} className="text-purple-600" /> Maduka
                  </p>
                  <p className="text-sm font-extrabold text-purple-700 dark:text-purple-400 mt-0.5">
                    {verifiedStores}
                  </p>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-2.5 text-center border border-orange-100 dark:border-orange-900/40">
                  <p className="text-[10px] text-gray-500 flex items-center justify-center gap-0.5">
                    <Users size={10} className="text-orange-600" /> Followers
                  </p>
                  <p className="text-sm font-extrabold text-orange-700 dark:text-orange-400 mt-0.5">
                    {followersCount}
                  </p>
                </div>
              </div>

              {/* TWEET / BIO */}
              {(agent?.tweet || agent?.bio) && (
                <div className="mt-4 bg-orange-50/70 dark:bg-[#1a1000] border-l-4 border-[#f97316] p-3 rounded-r-lg">
                  <p className="text-xs text-gray-800 dark:text-gray-200 italic leading-relaxed m-0">
                    "{i18n.language === 'sw' ? (agent.tweet_sw || agent.bio_sw || agent.tweet || agent.bio) : (agent.tweet || agent.bio)}"
                  </p>
                </div>
              )}

              {agent?.experience_years > 0 && (
                <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  <Clock size={12} />
                  {i18n.language === 'sw'
                    ? `Amefanya kazi na Skyfall kwa miaka ${agent.experience_years}`
                    : `Working with Skyfall for ${agent.experience_years} years`}
                </div>
              )}
            </div>

            {/* QUICK ACTIONS */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setActiveTab('requests')}
                className="bg-white dark:bg-[#111] rounded-2xl p-4 border border-gray-200 dark:border-gray-800 text-left hover:border-[#f97316] transition-colors"
              >
                <ClipboardList size={20} className="text-[#f97316] mb-2" />
                <p className="text-sm font-bold text-gray-900 dark:text-white m-0">Maombi Yangu</p>
                <p className="text-xs text-gray-500 m-0 mt-1">
                  {approvedRequests.length} yamekubaliwa, {pendingRequests.length} yanasubiri
                </p>
              </button>
              <button
                onClick={() => navigate('/agents')}
                className="bg-white dark:bg-[#111] rounded-2xl p-4 border border-gray-200 dark:border-gray-800 text-left hover:border-[#f97316] transition-colors"
              >
                <Eye size={20} className="text-[#f97316] mb-2" />
                <p className="text-sm font-bold text-gray-900 dark:text-white m-0">Ona Mawinga Wengine</p>
                <p className="text-xs text-gray-500 m-0 mt-1">Tafuta winga wengine kwenye mfumo</p>
              </button>
            </div>
          </>
        )}

        {/* ===== PROFILE TAB (EDIT) - FULL FIELDS ===== */}
        {activeTab === 'profile' && (
          <div className="bg-white dark:bg-[#111] rounded-2xl p-5 border border-gray-200 dark:border-gray-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white m-0">
                {isEditing
                  ? i18n.language === 'sw'
                    ? 'Hariri Profaili Yako'
                    : 'Edit Your Profile'
                  : i18n.language === 'sw'
                  ? 'Profaili Yako'
                  : 'Your Profile'}
              </h3>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-3 py-1.5 bg-[#f97316] text-white text-xs font-bold rounded-lg flex items-center gap-1"
                >
                  <Edit3 size={12} /> {i18n.language === 'sw' ? 'Hariri' : 'Edit'}
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-3">
                {/* AVATAR */}
                <div className="text-center">
                  <div className="relative inline-block w-24 h-24 rounded-full bg-gray-100 dark:bg-[#1a1a1a] border-2 border-[#f97316]">
                    {avatarPreview || profile.avatar_url ? (
                      <img
                        src={avatarPreview || profile.avatar_url}
                        alt="Avatar"
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <User size={40} className="text-gray-300 m-auto mt-6" />
                    )}
                    <label
                      htmlFor="agent-avatar-upload"
                      className="absolute bottom-0 right-0 bg-[#f97316] rounded-full w-8 h-8 flex items-center justify-center cursor-pointer text-white border-2 border-white"
                    >
                      <Camera size={14} />
                      <input
                        id="agent-avatar-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={editForm.full_name}
                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                      Mkoa / Eneo
                    </label>
                    <input
                      type="text"
                      value={editForm.location}
                      onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                      placeholder="Dar es Salaam"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                      Simu
                    </label>
                    <input
                      type="text"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      placeholder="+255..."
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Ubobezi (Specialization)
                  </label>
                  <input
                    type="text"
                    value={editForm.specialization}
                    onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                    placeholder="Mfano: Bidhaa za Jumla & Rejareja"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Anwani / Physical Address
                  </label>
                  <input
                    type="text"
                    value={editForm.physical_address}
                    onChange={(e) => setEditForm({ ...editForm, physical_address: e.target.value })}
                    placeholder="KIVULE"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Bio / Maelezo (Kiingereza)
                  </label>
                  <textarea
                    value={editForm.bio}
                    onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                    rows={3}
                    placeholder="Eleza kuhusu wewe..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Bio / Maelezo (Kiswahili)
                  </label>
                  <textarea
                    value={editForm.bio_sw}
                    onChange={(e) => setEditForm({ ...editForm, bio_sw: e.target.value })}
                    rows={3}
                    placeholder="Eleza kuhusu wewe kwa Kiswahili..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Tweet (Kiingereza)
                  </label>
                  <input
                    type="text"
                    value={editForm.tweet}
                    onChange={(e) => setEditForm({ ...editForm, tweet: e.target.value })}
                    placeholder="Hi, I focus on..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Tweet (Kiswahili)
                  </label>
                  <input
                    type="text"
                    value={editForm.tweet_sw}
                    onChange={(e) => setEditForm({ ...editForm, tweet_sw: e.target.value })}
                    placeholder="Habari, ninalenga..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                      Uzoefu (Miaka)
                    </label>
                    <input
                      type="number"
                      value={editForm.experience_years}
                      onChange={(e) => setEditForm({ ...editForm, experience_years: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                      Namba ya Kitambulisho
                    </label>
                    <input
                      type="text"
                      value={editForm.id_number}
                      onChange={(e) => setEditForm({ ...editForm, id_number: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Messenger URL
                  </label>
                  <input
                    type="text"
                    value={editForm.messenger_url}
                    onChange={(e) => setEditForm({ ...editForm, messenger_url: e.target.value })}
                    placeholder="https://m.me/SkyfallTz"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#333] bg-white dark:bg-[#0a0a0a] text-sm"
                  />
                </div>

                {/* Info za kusoma tu (read-only) */}
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3 space-y-1">
                  <p className="text-[11px] text-gray-500 m-0">
                    <strong>Status:</strong> {agent?.status || '—'}
                  </p>
                  <p className="text-[11px] text-gray-500 m-0">
                    <strong>Application:</strong> {agent?.application_status || '—'}
                  </p>
                  <p className="text-[11px] text-gray-500 m-0">
                    <strong>ID Type:</strong> {agent?.id_type || '—'}
                  </p>
                  <p className="text-[11px] text-gray-500 m-0">
                    <strong>Applied At:</strong>{' '}
                    {agent?.applied_at
                      ? new Date(agent.applied_at).toLocaleDateString()
                      : '—'}
                  </p>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setAvatarFile(null);
                      if (avatarPreview) {
                        URL.revokeObjectURL(avatarPreview);
                        setAvatarPreview(null);
                      }
                      setEditForm({
                        full_name: profile.full_name || '',
                        location: agent?.location || '',
                        specialization: agent?.specialization || '',
                        bio: agent?.bio || '',
                        bio_sw: agent?.bio_sw || '',
                        tweet: agent?.tweet || '',
                        tweet_sw: agent?.tweet_sw || '',
                        phone: agent?.phone || profile.phone_number || '',
                        physical_address: agent?.physical_address || '',
                        id_type: agent?.id_type || '',
                        id_number: agent?.id_number || '',
                        id_image_url: agent?.id_image_url || '',
                        selfie_url: agent?.selfie_url || '',
                        experience_years: agent?.experience_years || 0,
                        messenger_url: agent?.messenger_url || '',
                        category_id: agent?.category_id || agent?.category || '',
                        status: agent?.status || '',
                        application_status: agent?.application_status || '',
                      });
                    }}
                    className="px-4 py-2 bg-gray-100 dark:bg-[#1a1a1a] rounded-lg text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveProfile}
                    disabled={isSaving}
                    className="px-4 py-2 bg-[#f97316] text-white rounded-lg text-sm font-bold flex items-center gap-1 disabled:opacity-50"
                  >
                    <Save size={16} /> {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Jina Kamili</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {profile.full_name || '—'}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Email</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {profile.email || '—'}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Mkoa</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {agent?.location || '—'}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Ubobezi</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {agent?.specialization || '—'}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Bio (EN)</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {agent?.bio || '—'}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Bio (SW)</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {agent?.bio_sw || '—'}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Anwani</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {agent?.physical_address || '—'}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Simu</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {agent?.phone || '—'}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Uzoefu</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {agent?.experience_years ? `${agent.experience_years} miaka` : '—'}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#0f172a] rounded-xl p-3">
                  <p className="text-xs text-gray-500 m-0">Kitambulisho</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white m-0">
                    {agent?.id_type?.toUpperCase()} - {agent?.id_number || '—'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===== REQUESTS TAB ===== */}
        {activeTab === 'requests' && (
          <div className="space-y-3">
            {requests.length === 0 ? (
              <div className="bg-white dark:bg-[#111] rounded-2xl p-8 text-center border border-gray-200 dark:border-gray-800">
                <ClipboardList size={40} className="text-gray-300 mx-auto mb-3" />
                <p className="text-sm text-gray-500">Hakuna maombi bado.</p>
              </div>
            ) : (
              requests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white dark:bg-[#111] rounded-2xl p-4 border border-gray-200 dark:border-gray-800"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Store size={18} className="text-[#f97316]" />
                      <p className="text-sm font-bold text-gray-900 dark:text-white m-0">
                        {req.store_name || `Store #${req.store}`}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        req.status === 'approved'
                          ? 'bg-green-100 text-green-700'
                          : req.status === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {req.status.toUpperCase()}
                    </span>
                  </div>
                  {req.message && (
                    <p className="text-xs text-gray-500 italic m-0 mb-2">
                      "{req.message}"
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400">
                    <div>
                      <span className="font-semibold">Simu:</span> {req.phone || '—'}
                    </div>
                    <div>
                      <span className="font-semibold">Eneo:</span> {req.physical_address || '—'}
                    </div>
                    <div>
                      <span className="font-semibold">Uzoefu:</span> {req.experience_years || 0} miaka
                    </div>
                    <div>
                      <span className="font-semibold">Ubobezi:</span> {req.specialization || '—'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}