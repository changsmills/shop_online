// src/pages/RegisterWinga.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  ArrowLeft, Store, MapPin, Award, Phone, Send, CheckCircle,
  Info, Upload, IdCard, Camera, User, ChevronRight, ChevronLeft,
  Search, X
} from 'lucide-react';
import api from '../axiosConfig';
import toast, { Toaster } from 'react-hot-toast';

const fetchStores = async () => {
  const res = await api.get('/stores/', { params: { public_view: 'true', limit: 200 } });
  return res.data.results || res.data || [];
};
const fetchCategories = async () => {
  const res = await api.get('/categories/');
  return res.data.results || res.data || [];
};
const submitAgentRequest = async (data) => {
  const res = await api.post('/store-agent-requests/', data);
  return res.data;
};

// 🔥 Mikoa yote ya Tanzania
const TANZANIA_REGIONS = [
  'Arusha', 'Dar es Salaam', 'Dodoma', 'Geita', 'Iringa', 'Kagera',
  'Katavi', 'Kigoma', 'Kilimanjaro', 'Lindi', 'Manyara', 'Mara',
  'Mbeya', 'Morogoro', 'Mtwara', 'Mwanza', 'Njombe', 'Pwani',
  'Rukwa', 'Ruvuma', 'Shinyanga', 'Simiyu', 'Singida', 'Songwe',
  'Tabora', 'Tanga', 'Zanzibar Kaskazini', 'Zanzibar Kusini',
  'Zanzibar Mjini Magharibi', 'Pemba Kaskazini', 'Pemba Kusini'
];

// 🔥 Aina za Huduma (Seller / Service Provider Types)
const SERVICE_TYPES = [
  { value: 'wholesale', labelSw: 'Bidhaa za Jumla', labelEn: 'Wholesale Goods' },
  { value: 'retail', labelSw: 'Bidhaa za Rejareja', labelEn: 'Retail Goods' },
  { value: 'electronics', labelSw: 'Elektroniki & Vifaa', labelEn: 'Electronics & Appliances' },
  { value: 'home_decor', labelSw: 'Mashuka, Mapambo & Mitindo', labelEn: 'Home Decor & Fashion' },
  { value: 'food', labelSw: 'Chakula & Kilimo', labelEn: 'Food & Agriculture' },
  { value: 'construction', labelSw: 'Ujenzi & Vifaa', labelEn: 'Construction & Hardware' },
  { value: 'cosmetics', labelSw: 'Vipodozi & Urembo', labelEn: 'Cosmetics & Beauty' },
  { value: 'other', labelSw: 'Nyingine', labelEn: 'Other' },
];

export default function RegisterWinga() {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isSw = i18n.language === 'sw';

  const STEPS = [
    { id: 1, label: isSw ? 'Taarifa za Msingi' : 'Basic Info' },
    { id: 2, label: isSw ? 'Ubobezi & Kategoria' : 'Specialty & Category' },
    { id: 3, label: isSw ? 'Uthibitisho (NIDA/Selfie)' : 'Verification (ID/Selfie)' },
    { id: 4, label: isSw ? 'Chagua Duka & Tuma' : 'Select Store & Submit' },
  ];

  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);

  // Step 1
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('');
  const [physicalAddress, setPhysicalAddress] = useState('');

  // Step 2
  const [specialization, setSpecialization] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [experienceYears, setExperienceYears] = useState('');

  // Step 3
  const [idType, setIdType] = useState('nida');
  const [idNumber, setIdNumber] = useState('');
  const [idImagePreview, setIdImagePreview] = useState(null);
  const [selfiePreview, setSelfiePreview] = useState(null);
  const [idImageUrl, setIdImageUrl] = useState('');
  const [selfieUrl, setSelfieUrl] = useState('');
  const [uploadingId, setUploadingId] = useState(false);
  const [uploadingSelfie, setUploadingSelfie] = useState(false);

  // Step 4
  const [storeId, setStoreId] = useState('');
  const [message, setMessage] = useState('');
  const [storeSearch, setStoreSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('');

  const isAuthenticated = !!localStorage.getItem('access_token');

  useEffect(() => {
    if (!isAuthenticated) {
      toast(isSw ? 'Tafadhali ingia kwanza ili kuomba kuwa Winga.' : 'Please sign in first to apply as a Winga.', { icon: '🔐', duration: 3000 });
      navigate('/dashboard/login', { state: { from: '/register-winga' } });
    }
  }, [isAuthenticated, navigate, isSw]);

  const { data: stores = [], isLoading: loadingStores } = useQuery({
    queryKey: ['storesForAgent'],
    queryFn: fetchStores,
    staleTime: 1000 * 60 * 5,
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['categoriesForAgent'],
    queryFn: fetchCategories,
    staleTime: 1000 * 60 * 5,
  });

  // 🔥 Chuja maduka kwa kategoria + mkoa + search
  const filteredStores = useMemo(() => {
    let list = stores;
    if (categoryId) {
      list = list.filter(store => String(store.category_id || store.category) === String(categoryId));
    }
    if (regionFilter) {
      list = list.filter(store => (store.city || '').toLowerCase() === regionFilter.toLowerCase());
    }
    if (storeSearch.trim()) {
      const q = storeSearch.toLowerCase();
      list = list.filter(store =>
        (store.store_name || '').toLowerCase().includes(q) ||
        (store.city || '').toLowerCase().includes(q) ||
        (store.business_type || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [stores, categoryId, regionFilter, storeSearch]);

  const selectedStore = stores.find(s => String(s.id) === String(storeId));

  const mutation = useMutation({
    mutationFn: submitAgentRequest,
    onSuccess: () => {
      toast.success(isSw ? 'Ombi lako limetumwa! Duka litapokea na kukujibu.' : 'Request submitted! The store will review and respond soon.', { duration: 4000 });
      setSubmitted(true);
    },
    onError: (err) => {
      const msg = err.response?.data?.detail || (isSw ? 'Imeshindwa kutuma ombi. Jaribu tena.' : 'Failed to submit request. Please try again.');
      toast.error(msg, { duration: 4000 });
    },
  });

  const handleIdImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error(isSw ? 'Chagua picha tu' : 'Please select an image only'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error(isSw ? 'Picha isizidi 5MB' : 'Image must be under 5MB'); return; }
    setIdImagePreview(URL.createObjectURL(file));
    setUploadingId(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/upload-id/', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setIdImageUrl(res.data.url);
      toast.success(isSw ? 'Picha ya kitambulisho imepakiwa!' : 'ID image uploaded!');
    } catch (err) {
      setIdImageUrl(URL.createObjectURL(file));
      toast.success(isSw ? 'Picha imechaguliwa' : 'Image selected');
    } finally {
      setUploadingId(false);
    }
  };

  const handleSelfieChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error(isSw ? 'Chagua picha tu' : 'Please select an image only'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error(isSw ? 'Picha isizidi 5MB' : 'Image must be under 5MB'); return; }
    setSelfiePreview(URL.createObjectURL(file));
    setUploadingSelfie(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/upload-selfie/', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSelfieUrl(res.data.url);
      toast.success(isSw ? 'Selfie imepakiwa!' : 'Selfie uploaded!');
    } catch (err) {
      setSelfieUrl(URL.createObjectURL(file));
      toast.success(isSw ? 'Selfie imechaguliwa' : 'Selfie selected');
    } finally {
      setUploadingSelfie(false);
    }
  };

  const validateStep = () => {
    if (step === 1) {
      if (!fullName.trim() || !phone.trim() || !region || !physicalAddress.trim()) {
        toast.error(isSw ? 'Tafadhali jaza sehemu zote za msingi.' : 'Please fill all required basic fields.');
        return false;
      }
    }
    if (step === 2) {
      if (!specialization.trim() || !serviceType || !experienceYears) {
        toast.error(isSw ? 'Tafadhali jaza ubobezi, aina ya huduma na miaka ya uzoefu.' : 'Please fill specialty, service type and years of experience.');
        return false;
      }
    }
    if (step === 3) {
      if (!idType || !idNumber.trim()) {
        toast.error(isSw ? 'Tafadhali weka aina ya kitambulisho na namba.' : 'Please provide ID type and number.');
        return false;
      }
      if (!idImageUrl && !idImagePreview) {
        toast.error(isSw ? 'Tafadhali pakia picha ya kitambulisho.' : 'Please upload an ID image.');
        return false;
      }
      if (!selfieUrl && !selfiePreview) {
        toast.error(isSw ? 'Tafadhali pakia selfie.' : 'Please upload a selfie.');
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (!validateStep()) return;
    setStep(prev => Math.min(prev + 1, 4));
  };
  const prevStep = () => setStep(prev => Math.max(prev - 1, 1));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!storeId) { toast.error(isSw ? 'Tafadhali chagua duka.' : 'Please select a store.'); return; }
    mutation.mutate({
      store: storeId,
      location: region,
      physical_address: physicalAddress,
      specialization,
      service_type: serviceType,
      category_id: categoryId || null,
      experience_years: Number(experienceYears) || 0,
      phone,
      message,
      id_type: idType,
      id_number: idNumber,
      id_image_url: idImageUrl || idImagePreview || '',
      selfie_url: selfieUrl || selfiePreview || '',
    });
  };

  if (!isAuthenticated) return null;

  // Hali ya Mafanikio
  if (submitted) {
    return (
      <div className="min-h-screen bg-[#f8f8f8] dark:bg-black flex flex-col items-center justify-center p-6 text-center">
        <Toaster position="top-center" />
        <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-5">
          <CheckCircle size={40} className="text-green-600" />
        </div>
        <h2 className="text-xl md:text-2xl font-extrabold text-gray-900 dark:text-white mb-2 tracking-tight">
          {isSw ? 'Ombi Lako Limetumwa!' : 'Request Submitted!'}
        </h2>
        <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 max-w-md mb-6 leading-relaxed">
          {isSw
            ? 'Duka litapokea ombi lako na kukujibu hivi karibuni. Utapata arifa ukikubaliwa.'
            : 'The store will receive your request and respond soon. You will be notified once approved.'}
        </p>
        <div className="flex gap-3">
          <button onClick={() => navigate('/dashboard/settings')} className="px-6 py-3 bg-[#ff6a00] hover:bg-[#e55a00] text-white text-sm md:text-base font-bold rounded-xl transition-colors">
            {isSw ? 'Rudi Settings' : 'Back to Settings'}
          </button>
          <button onClick={() => navigate('/agents')} className="px-6 py-3 bg-gray-100 dark:bg-[#1a1a1a] text-gray-700 dark:text-gray-200 text-sm md:text-base font-bold rounded-xl border border-gray-300 dark:border-gray-700 transition-colors">
            {isSw ? 'Tazama Mawinga' : 'View Winga'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f8f8] dark:bg-black font-sans text-gray-900 dark:text-white pb-20">
      <Toaster position="top-center" reverseOrder={false} />

      {/* HEADER */}
      <div className="sticky top-0 z-40 bg-white dark:bg-[#0a0a0a] border-b border-gray-200 dark:border-gray-800 px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className=" md:hidden p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-white">
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-lg md:text-xl font-extrabold text-gray-900 dark:text-white m-0 tracking-tight">
            {isSw ? 'Jiunge kama Winga' : 'Become a Winga'}
          </h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-5">

        {/* PROGRESS BAR */}
        <div className="flex items-center justify-between mb-8">
          {STEPS.map((s, idx) => (
            <div key={s.id} className="flex-1 flex flex-col items-center relative">
              {idx > 0 && (
                <div className={`absolute top-4 -left-1/2 w-full h-1 ${step > s.id - 1 ? 'bg-[#ff6a00]' : 'bg-gray-200 dark:bg-gray-700'}`} />
              )}
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold z-10 transition-colors ${
                step >= s.id ? 'bg-[#ff6a00] text-white shadow-md' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
              }`}>
                {step > s.id ? <CheckCircle size={18} /> : s.id}
              </div>
              <span className={`text-[10px] md:text-[11px] mt-1.5 text-center font-semibold leading-tight ${
                step >= s.id ? 'text-[#ff6a00]' : 'text-gray-500 dark:text-gray-400'
              }`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="bg-white dark:bg-[#111] rounded-2xl p-5 md:p-6 border border-gray-200 dark:border-gray-800 space-y-5 shadow-sm">

          {/* ===== STEP 1 ===== */}
          {step === 1 && (
            <>
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                <User size={20} className="text-[#ff6a00]" />
                <h2 className="text-base md:text-lg font-extrabold text-gray-900 dark:text-white m-0 tracking-tight">
                  {isSw ? 'Taarifa za Msingi' : 'Basic Information'}
                </h2>
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Jina Kamili' : 'Full Name'} <span className="text-red-500">*</span>
                </label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00]" required />
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-1.5">
                  <Phone size={14} className="text-[#ff6a00]" />
                  {isSw ? 'Namba ya Simu (Call / WhatsApp)' : 'Phone Number (Call / WhatsApp)'} <span className="text-red-500">*</span>
                </label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00]" placeholder="+255 7XX XXX XXX" required />
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-1.5">
                  <MapPin size={14} className="text-[#ff6a00]" />
                  {isSw ? 'Mkoa' : 'Region'} <span className="text-red-500">*</span>
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00]"
                  required
                >
                  <option value="">{isSw ? '-- Chagua Mkoa --' : '-- Select Region --'}</option>
                  {TANZANIA_REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Sehemu Anayoishi (Physical Address)' : 'Physical Address'} <span className="text-red-500">*</span>
                </label>
                <textarea value={physicalAddress} onChange={(e) => setPhysicalAddress(e.target.value)} rows={2} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00] resize-y" placeholder={isSw ? 'Mfano: Kariakoo, Mtaa wa Kongo, Nyumba No. 56' : 'e.g. Kariakoo, Kongo Street, House No. 56'} required />
              </div>
            </>
          )}

          {/* ===== STEP 2 ===== */}
          {step === 2 && (
            <>
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                <Award size={20} className="text-[#ff6a00]" />
                <h2 className="text-base md:text-lg font-extrabold text-gray-900 dark:text-white m-0 tracking-tight">
                  {isSw ? 'Ubobezi & Kategoria' : 'Specialty & Category'}
                </h2>
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Ubobezi Wako (Maelezo)' : 'Your Specialty (Description)'} <span className="text-red-500">*</span>
                </label>
                <input type="text" value={specialization} onChange={(e) => setSpecialization(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00]" placeholder={isSw ? 'Mfano: Bidhaa za Jumla & Rejareja' : 'e.g. Wholesale & Retail'} required />
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Aina ya Huduma / Bidhaa' : 'Service / Product Type'} <span className="text-red-500">*</span>
                </label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00]"
                  required
                >
                  <option value="">{isSw ? '-- Chagua Aina ya Huduma --' : '-- Select Service Type --'}</option>
                  {SERVICE_TYPES.map(st => (
                    <option key={st.value} value={st.value}>
                      {isSw ? st.labelSw : st.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Kategoria Kuu (Hiari)' : 'Main Category (Optional)'}
                </label>
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00]">
                  <option value="">{isSw ? '-- Chagua Kategoria --' : '-- Select Category --'}</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{isSw ? (cat.name_sw || cat.name) : cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Miaka ya Uzoefu' : 'Years of Experience'} <span className="text-red-500">*</span>
                </label>
                <input type="number" min="0" max="50" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00]" placeholder={isSw ? 'Mfano: 3' : 'e.g. 3'} required />
              </div>
            </>
          )}

          {/* ===== STEP 3 ===== */}
          {step === 3 && (
            <>
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                <IdCard size={20} className="text-[#ff6a00]" />
                <h2 className="text-base md:text-lg font-extrabold text-gray-900 dark:text-white m-0 tracking-tight">
                  {isSw ? 'Uthibitisho wa Utambulisho' : 'Identity Verification'}
                </h2>
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Aina ya Kitambulisho' : 'ID Type'} <span className="text-red-500">*</span>
                </label>
                <select value={idType} onChange={(e) => setIdType(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00]">
                  <option value="nida">{isSw ? 'NIDA (Namba ya NIDA)' : 'NIDA (National ID)'}</option>
                  <option value="voter">{isSw ? 'Kadi ya Mpiga Kura' : 'Voter ID'}</option>
                  <option value="tin">{isSw ? 'TIN (Mfanyabiashara)' : 'TIN (Business)'}</option>
                  <option value="passport">Passport</option>
                </select>
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Namba ya Kitambulisho' : 'ID Number'} <span className="text-red-500">*</span>
                </label>
                <input type="text" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00]" placeholder="19900101-12345-00001-12" required />
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Picha ya Kitambulisho (NIDA/Mpiga Kura)' : 'ID Image (NIDA/Voter ID)'} <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer bg-gray-100 dark:bg-[#1a1a1a] border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm font-semibold flex items-center gap-2 hover:bg-gray-200 dark:hover:bg-[#333] transition-colors">
                    <Upload size={16} />
                    {uploadingId ? (isSw ? 'Inapakia...' : 'Uploading...') : (isSw ? 'Pakia Picha' : 'Upload Image')}
                    <input type="file" accept="image/*" onChange={handleIdImageChange} className="hidden" />
                  </label>
                  {idImagePreview && (
                    <img src={idImagePreview} alt="ID" className="w-16 h-16 object-cover rounded-lg border border-gray-200 dark:border-gray-700" />
                  )}
                </div>
                {idImageUrl && (
                  <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                    <CheckCircle size={12} /> {isSw ? 'Picha ya kitambulisho imepakiwa' : 'ID image uploaded'}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Selfie (Picha ya Uso)' : 'Selfie (Face Photo)'} <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer bg-gray-100 dark:bg-[#1a1a1a] border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm font-semibold flex items-center gap-2 hover:bg-gray-200 dark:hover:bg-[#333] transition-colors">
                    <Camera size={16} />
                    {uploadingSelfie ? (isSw ? 'Inapakia...' : 'Uploading...') : (isSw ? 'Pakia Selfie' : 'Upload Selfie')}
                    <input type="file" accept="image/*" capture="user" onChange={handleSelfieChange} className="hidden" />
                  </label>
                  {selfiePreview && (
                    <img src={selfiePreview} alt="Selfie" className="w-16 h-16 object-cover rounded-full border border-gray-200 dark:border-gray-700" />
                  )}
                </div>
                {selfieUrl && (
                  <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                    <CheckCircle size={12} /> {isSw ? 'Selfie imepakiwa' : 'Selfie uploaded'}
                  </p>
                )}
              </div>
            </>
          )}

          {/* ===== STEP 4: SEARCH + FILTER MKOA + ORODHA YA MADUKA ===== */}
          {step === 4 && (
            <>
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                <Store size={20} className="text-[#ff6a00]" />
                <h2 className="text-base md:text-lg font-extrabold text-gray-900 dark:text-white m-0 tracking-tight">
                  {isSw ? 'Chagua Duka & Tuma Ombi' : 'Select Store & Submit Request'}
                </h2>
              </div>

              {/* Search + Filter ya Mkoa */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={storeSearch}
                    onChange={(e) => setStoreSearch(e.target.value)}
                    placeholder={isSw ? 'Tafuta duka kwa jina...' : 'Search store by name...'}
                    className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm focus:outline-none focus:ring-2 focus:ring-[#ff6a00]"
                  />
                  {storeSearch && (
                    <button type="button" onClick={() => setStoreSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400">
                      <X size={14} />
                    </button>
                  )}
                </div>
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm focus:outline-none focus:ring-2 focus:ring-[#ff6a00]"
                >
                  <option value="">{isSw ? 'Mkoa wote' : 'All Regions'}</option>
                  {TANZANIA_REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              {/* Orodha ya maduka */}
              <div className="max-h-64 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-[#0f172a]">
                {loadingStores ? (
                  <div className="p-4 text-center text-xs text-gray-500">{isSw ? 'Inapakia maduka...' : 'Loading stores...'}</div>
                ) : filteredStores.length === 0 ? (
                  <div className="p-4 text-center text-xs text-gray-500">{isSw ? 'Hakuna duka linalolingana.' : 'No matching stores.'}</div>
                ) : (
                  filteredStores.map(store => (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() => setStoreId(store.id)}
                      className={`w-full text-left px-4 py-3 text-xs flex items-center justify-between border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-orange-50 dark:hover:bg-[#1a1a1a] transition-colors ${
                        String(storeId) === String(store.id) ? 'bg-orange-50 dark:bg-[#1a1000]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-white m-0 truncate">{store.store_name}</p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 m-0">
                          {store.city || 'Tanzania'} • {store.business_type || 'Store'}
                        </p>
                      </div>
                      {String(storeId) === String(store.id) && (
                        <CheckCircle size={16} className="text-[#ff6a00] shrink-0" />
                      )}
                    </button>
                  ))
                )}
              </div>

              {selectedStore && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/40 rounded-xl p-3 text-xs text-green-700 dark:text-green-300">
                  ✅ {isSw ? 'Umechagua:' : 'Selected:'} <strong>{selectedStore.store_name}</strong> ({selectedStore.city || 'Tanzania'})
                </div>
              )}

              <div>
                <label className="block text-[13px] md:text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {isSw ? 'Ujumbe kwa Duka (Hiari)' : 'Message to Store (Optional)'}
                </label>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f172a] text-sm md:text-[15px] focus:outline-none focus:ring-2 focus:ring-[#ff6a00] resize-y" placeholder={isSw ? 'Eleza kwa nini unafaa kuwa winga wa duka hili...' : 'Explain why you are a good fit for this store...'} />
              </div>

              <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-900/40 rounded-xl p-4 flex items-start gap-3">
                <Info size={18} className="text-[#ff6a00] shrink-0 mt-0.5" />
                <p className="text-xs md:text-[13px] text-gray-700 dark:text-gray-300 m-0 leading-relaxed">
                  {isSw
                    ? 'Kumbuka: Utapata commission kwa kila mauzo unayoyaleta. Malipo hufanyika baada ya muda maalum (mfano: kila mwezi) kulingana na mauzo yaliyokamilika.'
                    : 'Note: You will earn commission on every sale you bring. Payouts are made after a specific period (e.g., monthly) based on completed sales.'}
                </p>
              </div>
            </>
          )}

          {/* BUTTONS */}
          <div className="flex gap-3 justify-between pt-5">
            {step > 1 ? (
              <button type="button" onClick={prevStep} className="px-5 py-3 bg-gray-100 dark:bg-[#1a1a1a] rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-gray-200 dark:hover:bg-[#333] transition-colors">
                <ChevronLeft size={16} /> {isSw ? 'Nyuma' : 'Back'}
              </button>
            ) : <div />}
            {step < 4 ? (
              <button type="button" onClick={nextStep} className="px-6 py-3 bg-[#ff6a00] hover:bg-[#e55a00] text-white rounded-xl text-sm font-bold flex items-center gap-2 transition-colors shadow-sm">
                {isSw ? 'Mbele' : 'Next'} <ChevronRight size={16} />
              </button>
            ) : (
              <button type="submit" disabled={mutation.isPending} className="px-6 py-3 bg-[#ff6a00] hover:bg-[#e55a00] text-white rounded-xl text-sm font-bold flex items-center gap-2 disabled:opacity-50 transition-colors shadow-sm">
                <Send size={16} /> {mutation.isPending ? (isSw ? 'Inatuma...' : 'Submitting...') : (isSw ? 'Tuma Ombi' : 'Submit Request')}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}