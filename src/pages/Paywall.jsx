import React, { useState, useEffect } from 'react';
import { useAuth } from '../lib/AuthContext.jsx';
import { supabase } from '../lib/supabase';

// Prix affiché — doit rester identique au prix du produit Stripe (STRIPE_PRICE_ID)
// et au prix annoncé sur la page de vente. Décision de Michael le 27 décembre 2026 :
// on garde le tarif de lancement de 69 €, sans date de fin annoncée.
const CURRENT_PRICE = '69€';

export default function Paywall() {
  const { signOut, refreshSubscription, subscription } = useAuth();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const justPaid = new URLSearchParams(window.location.search).get('checkout') === 'success';

  const [checkingTrial, setCheckingTrial] = useState(false);
  const [trialMessage, setTrialMessage] = useState('');

  useEffect(() => {
    checkGrantedAccess();
    checkTrialLink();
  }, []);

  async function checkGrantedAccess() {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;

      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'claim' }),
      });
      const data = await res.json();
      if (data.granted) {
        await refreshSubscription();
      }
    } catch (err) {
      // Silencieux : si la vérification échoue, l'utilisateur voit simplement l'écran de paiement normal.
    }
  }

  async function checkTrialLink() {
    const trialToken = localStorage.getItem('ecrivo_trial_token');
    if (!trialToken) return;

    setCheckingTrial(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;

      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'claim-trial', trialToken }),
      });
      const data = await res.json();
      localStorage.removeItem('ecrivo_trial_token');

      if (data.granted) {
        await refreshSubscription();
      } else if (data.reason === 'already_used') {
        setTrialMessage("Ce lien d'essai a déjà été utilisé.");
      } else if (data.reason === 'invalid') {
        setTrialMessage("Ce lien d'essai n'est plus valide.");
      }
    } catch (err) {
      // Silencieux
    } finally {
      setCheckingTrial(false);
    }
  }

  async function handleSubscribe() {
    setLoading(true);
    setError('');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de la création du paiement.');
      }
      const data = await res.json();
      window.location.href = data.url;
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    await refreshSubscription();
    setRefreshing(false);
  }

  return (
    <div className="center-screen">
      <div className="auth-box" style={{ width: 420 }}>
        <h2 style={{ color: '#d4a95a', marginTop: 0 }}>Écrivo</h2>

        {checkingTrial && <p style={{ fontSize: 13, color: '#9aa0ac' }}>Vérification de ton lien d'essai…</p>}
        {trialMessage && <div className="error-box">{trialMessage}</div>}

        {justPaid ? (
          <>
            <p style={{ color: '#9aa0ac', fontSize: 14 }}>
              Paiement reçu ! L'activation de ton compte prend quelques secondes le temps que
              Stripe nous confirme le paiement.
            </p>
            {subscription?.status && (
              <p style={{ fontSize: 13, color: '#9aa0ac' }}>Statut actuel : {subscription.status}</p>
            )}
            <button onClick={handleRefresh} disabled={refreshing} style={{ width: '100%' }}>
              {refreshing ? 'Vérification…' : 'Rafraîchir mon statut'}
            </button>
          </>
        ) : (
          <>
            <p style={{ color: '#9aa0ac', fontSize: 14 }}>
              Débloque l'accès à vie à Écrivo, en un seul paiement : génération illimitée d'idées
              de livres, rédaction de chapitres, carnets bas-contenu, couvertures, et export prêt
              pour Amazon KDP. Sans abonnement, sans renouvellement.
            </p>
            <p style={{ color: '#9aa0ac', fontSize: 13 }}>
              Écrivo fonctionne avec tes propres clés API Anthropic (texte) et OpenAI
              (couvertures) : chaque génération est facturée directement par ces services sur ton
              compte, sans marge ni quota de notre part. On te guide pas à pas pour créer tes
              clés juste après l'inscription, dans Paramètres.
            </p>

            <div style={{ background: '#1e222b', border: '1px solid #2a2f3a', borderRadius: 8, padding: '14px 16px', margin: '16px 0' }}>
              <p style={{ margin: 0, fontSize: 28, fontWeight: 700, color: '#f2ede3' }}>
                {CURRENT_PRICE}
                <span style={{ fontSize: 13, fontWeight: 400, color: '#9aa0ac', marginLeft: 8 }}>
                  paiement unique
                </span>
              </p>
              <p style={{ margin: '6px 0 0 0', fontSize: 12.5, color: '#e0b568' }}>
                Tarif de lancement
              </p>
            </div>

            {error && <div className="error-box">{error}</div>}
            <button onClick={handleSubscribe} disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Redirection…' : "Débloquer l'accès"}
            </button>
          </>
        )}

        <button className="secondary" style={{ width: '100%', marginTop: 8 }} onClick={signOut}>
          Déconnexion
        </button>
      </div>
    </div>
  );
}
