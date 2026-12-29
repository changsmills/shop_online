// src/components/WingaRequests.jsx
import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../axiosConfig';
import toast from 'react-hot-toast';
import {
  User, UserCheck, UserX, Star, TrendingUp, Users, Store,
  AlertTriangle, X, ShieldOff
} from 'lucide-react';

// Fetch Winga requests
const fetchAgentRequests = async () => {
  const token = localStorage.getItem('access_token');
  if (!token) return [];
  const res = await api.get('/store-agent-requests/', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.results || res.data || [];
};

const WingaRequests = ({ storeId, onActionDone }) => {
  const queryClient = useQueryClient();
  const [revokeModal, setRevokeModal] = useState(null); // req object
  const [revokeReason, setRevokeReason] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);

  const {
    data: agentRequests = [],
    isLoading: loadingAgentRequests,
    refetch: refetchAgentRequests,
  } = useQuery({
    queryKey: ['storeAgentRequests', storeId],
    queryFn: fetchAgentRequests,
    enabled: !!storeId,
    staleTime: 1000 * 60 * 2,
  });

  const handleApproveAgent = async (requestId) => {
    if (!window.confirm('Una uhakika unataka kumkubali Winga huyu?')) return;
    try {
      const token = localStorage.getItem('access_token');
      await api.post(
        `/store-agent-requests/${requestId}/approve/`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Winga amekubaliwa! Role yake imebadilishwa kuwa Winga.');
      refetchAgentRequests();
      queryClient.invalidateQueries({ queryKey: ['accountSettings'] });
      if (onActionDone) onActionDone();
    } catch (err) {
      toast.error(
        'Imeshindwa kukubali: ' + (err.response?.data?.detail || err.message)
      );
    }
  };

  const handleRejectAgent = async (requestId) => {
    if (
      !window.confirm(
        'Una uhakika unataka kukataa ombi hili? Role yake haitabadilishwa.'
      )
    )
      return;
    try {
      const token = localStorage.getItem('access_token');
      await api.post(
        `/store-agent-requests/${requestId}/reject/`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Ombi limekataliwa. Role ya mtumiaji haibadilishwi.');
      refetchAgentRequests();
      if (onActionDone) onActionDone();
    } catch (err) {
      toast.error(
        'Imeshindwa kukataa: ' + (err.response?.data?.detail || err.message)
      );
    }
  };

  // 🔥 Revoke (Toa Uwinga) - inahitaji sababu
  const handleRevokeAgent = async () => {
    if (!revokeModal) return;
    if (!revokeReason.trim()) {
      toast.error('Tafadhali toa sababu ya kumtoa Winga huyu.');
      return;
    }
    setIsRevoking(true);
    try {
      const token = localStorage.getItem('access_token');
      await api.post(
        `/store-agent-requests/${revokeModal.id}/revoke/`,
        { reason: revokeReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Winga ameondolewa kwenye duka lako.');
      setRevokeModal(null);
      setRevokeReason('');
      refetchAgentRequests();
      if (onActionDone) onActionDone();
      queryClient.invalidateQueries({ queryKey: ['accountSettings'] });
    } catch (err) {
      toast.error(
        'Imeshindwa kumtoa: ' + (err.response?.data?.detail || err.message)
      );
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className="block animate-[fadeIn_0.2s_ease]">
      <div className="mb-6">
        <h2 className="text-xl font-extrabold mb-2 text-gray-900 dark:text-white flex items-center gap-2">
          <UserCheck className="text-brand-orange" size={24} /> Winga Requests
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Maombi ya mawinga wanaotaka kuwakilisha duka lako. Angalia taarifa zao
          (NIDA, eneo, uzoefu, rating) kabla ya kukubali au kukataa.
        </p>
      </div>

      {loadingAgentRequests ? (
        <div className="flex items-center justify-center py-10 text-gray-500">
          Inapakia maombi...
        </div>
      ) : agentRequests.length === 0 ? (
        <div className="bg-white dark:bg-[#0a0a0a] rounded-2xl border border-gray-200 dark:border-gray-800 p-8 text-center">
          <UserX
            size={40}
            className="text-gray-300 dark:text-gray-700 mx-auto mb-3"
          />
          <p className="text-sm text-gray-500">
            Hakuna maombi ya winga kwa sasa.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {agentRequests.map((req) => {
            const agentProfile = req.agent_profile || {};
            const rating = req.agent_rating ?? 0;
            const deals = req.agent_deals ?? 0;
            const clients = req.agent_clients ?? 0;
            const stores = req.agent_stores ?? 0;

            return (
              <div
                key={req.id}
                className="bg-white dark:bg-[#0a0a0a] rounded-2xl border border-gray-200 dark:border-gray-800 p-4 md:p-5"
              >
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-[#f97316]/30">
                    {agentProfile.avatar_url ? (
                      <img
                        src={agentProfile.avatar_url}
                        alt={agentProfile.full_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={24} className="text-gray-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white m-0">
                          {agentProfile.full_name || 'Winga'}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {agentProfile.email}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          req.status === 'approved'
                            ? 'bg-green-100 text-green-700'
                            : req.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : req.status === 'revoked'
                            ? 'bg-gray-200 text-gray-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {req.status.toUpperCase()}
                      </span>
                    </div>

                    {/* 🔥 RATING & TAKWIMU MUHIMU */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
                      <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-2 text-center border border-yellow-100 dark:border-yellow-900/40">
                        <p className="text-[9px] text-gray-500 flex items-center justify-center gap-0.5 m-0">
                          <Star size={9} fill="currentColor" className="text-yellow-500" /> Rating
                        </p>
                        <p className="text-xs font-extrabold text-yellow-700 dark:text-yellow-400 m-0 mt-0.5">
                          {Number(rating).toFixed(2)}
                        </p>
                      </div>
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-2 text-center border border-blue-100 dark:border-blue-900/40">
                        <p className="text-[9px] text-gray-500 flex items-center justify-center gap-0.5 m-0">
                          <TrendingUp size={9} className="text-blue-500" /> Deals
                        </p>
                        <p className="text-xs font-extrabold text-blue-700 dark:text-blue-400 m-0 mt-0.5">
                          {deals}
                        </p>
                      </div>
                      <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-2 text-center border border-green-100 dark:border-green-900/40">
                        <p className="text-[9px] text-gray-500 flex items-center justify-center gap-0.5 m-0">
                          <Users size={9} className="text-green-600" /> Wateja
                        </p>
                        <p className="text-xs font-extrabold text-green-700 dark:text-green-400 m-0 mt-0.5">
                          {clients}
                        </p>
                      </div>
                      <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-2 text-center border border-purple-100 dark:border-purple-900/40">
                        <p className="text-[9px] text-gray-500 flex items-center justify-center gap-0.5 m-0">
                          <Store size={9} className="text-purple-600" /> Maduka
                        </p>
                        <p className="text-xs font-extrabold text-purple-700 dark:text-purple-400 m-0 mt-0.5">
                          {stores}
                        </p>
                      </div>
                    </div>

                    {/* TAARIFA MUHIMU */}
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400">
                      <div><span className="font-semibold">Mkoa:</span> {req.location || '—'}</div>
                      <div><span className="font-semibold">Simu:</span> {req.phone || '—'}</div>
                      <div><span className="font-semibold">Uzoefu:</span> {req.experience_years || 0} miaka</div>
                      <div><span className="font-semibold">Kategoria:</span> {req.category_name || '—'}</div>
                      <div><span className="font-semibold">ID:</span> {req.id_type?.toUpperCase()} - {req.id_number || '—'}</div>
                      <div><span className="font-semibold">Ubobezi:</span> {req.specialization || '—'}</div>
                    </div>

                    {req.message && (
                      <div className="mt-2 bg-gray-50 dark:bg-gray-900 rounded-lg p-2 text-xs italic text-gray-600 dark:text-gray-300">
                        "{req.message}"
                      </div>
                    )}

                    {/* Picha za ID na Selfie */}
                    <div className="flex gap-3 mt-3">
                      {req.id_image_url && (
                        <a href={req.id_image_url} target="_blank" rel="noopener noreferrer">
                          <img src={req.id_image_url} alt="ID" className="w-16 h-16 object-cover rounded-lg border" />
                        </a>
                      )}
                      {req.selfie_url && (
                        <a href={req.selfie_url} target="_blank" rel="noopener noreferrer">
                          <img src={req.selfie_url} alt="Selfie" className="w-16 h-16 object-cover rounded-full border" />
                        </a>
                      )}
                    </div>

                    {/* ACTIONS */}
                    {req.status === 'pending' && (
                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={() => handleApproveAgent(req.id)}
                          className="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1"
                        >
                          <UserCheck size={14} /> Kubali
                        </button>
                        <button
                          onClick={() => handleRejectAgent(req.id)}
                          className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1"
                        >
                          <UserX size={14} /> Kataa
                        </button>
                      </div>
                    )}

                    {/* 🔥 APPROVED: Ongeza "Toa Uwinga" */}
                    {req.status === 'approved' && (
                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={() => {
                            setRevokeModal(req);
                            setRevokeReason('');
                          }}
                          className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1"
                        >
                          <ShieldOff size={14} /> Toa Uwinga
                        </button>
                      </div>
                    )}

                    {req.status === 'revoked' && req.revoke_reason && (
                      <div className="mt-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/40 rounded-lg p-2 text-xs text-red-700 dark:text-red-300">
                        <strong>Sababu ya kutoa:</strong> {req.revoke_reason}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 🔥 REVOKE MODAL */}
      {revokeModal && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111] rounded-2xl w-full max-w-md p-5 shadow-2xl">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="text-red-600" size={20} />
                <h3 className="text-base font-bold text-gray-900 dark:text-white m-0">
                  Toa Uwinga
                </h3>
              </div>
              <button
                onClick={() => {
                  setRevokeModal(null);
                  setRevokeReason('');
                }}
                className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
              Una uhakika unataka kumtoa{' '}
              <strong>{revokeModal.agent_profile?.full_name || 'Winga huyu'}</strong>{' '}
              kwenye duka lako? Tafadhali toa sababu.
            </p>
            <textarea
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              rows={3}
              placeholder="Mfano: Hakufanya kazi kwa ufanisi, hakuwahi kuwasiliana..."
              className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#0a0a0a] text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <div className="flex gap-2 justify-end mt-4">
              <button
                onClick={() => {
                  setRevokeModal(null);
                  setRevokeReason('');
                }}
                className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-[#1a1a1a] text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleRevokeAgent}
                disabled={isRevoking || !revokeReason.trim()}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-bold disabled:opacity-50 flex items-center gap-1"
              >
                <ShieldOff size={14} /> {isRevoking ? 'Inatoa...' : 'Toa Uwinga'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WingaRequests;