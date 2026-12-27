import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { clearApiKeysCache } from '../lib/apiClient';

export default function Settings() {
  const [anthropicKey, setAnthropicKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const { data: userData } = await supabase.auth.getUser();
    const { data } = await supabase
      .from('user_api_keys')
      .select('*')
      .eq('user_id', userData.user.id)
      .maybeSingle();
    if (data) {
      setAnthropicKey(data.anthropic_api_key || '');
      setOpenaiKey(data.openai_api_key || '');
    }
    setLoading(false);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const { error: upsertErr } = await supabase.from('user_api_keys').upsert({
        user_id: userData.user.id,
        anthropic_api_key: anthropicKey.trim(),
        openai_api_key: openaiKey.trim(),
        updated_at: new Date().toISOString(),
      });
      if (upsertErr) throw upsertErr;
      clearApiKeysCache();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="spinner-text">Chargement…</p>;

  return (
    <div>
      <h2>Paramètres — Clés API</h2>
      <div className="card">
        <p style={{ color: '#9aa0ac', fontSize: 14 }}>
          Écrivo utilise <strong>tes propres clés API</strong> : chaque génération (texte, couverture)
          est facturée directement par Anthropic et OpenAI sur ton compte, pas par Écrivo. Tes clés
          restent privées — seul toi peux les voir ou les modifier.
        </p>

        <form onSubmit={handleSave}>
          <label style={{ marginTop: 0 }}>
            Clé API Anthropic (pour la génération de texte — idées, plans, chapitres, styles)
          </label>
          <input
            type="password"
            value={anthropicKey}
            onChange={(e) => setAnthropicKey(e.target.value)}
            placeholder="sk-ant-..."
            autoComplete="off"
          />
          <p style={{ fontSize: 12, color: '#9aa0ac', marginTop: 4 }}>
            Crée-la sur{' '}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer" style={{ color: '#d4a95a' }}>
              console.anthropic.com/settings/keys
            </a>{' '}
            (ajoute du crédit dans Billing pour qu'elle fonctionne).
          </p>

          <label>Clé API OpenAI (pour la génération des couvertures)</label>
          <input
            type="password"
            value={openaiKey}
            onChange={(e) => setOpenaiKey(e.target.value)}
            placeholder="sk-proj-..."
            autoComplete="off"
          />
          <p style={{ fontSize: 12, color: '#9aa0ac', marginTop: 4 }}>
            Crée-la sur{' '}
            <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" style={{ color: '#d4a95a' }}>
              platform.openai.com/api-keys
            </a>{' '}
            (ajoute du crédit dans Settings &gt; Billing). Optionnelle si tu ne génères pas de couvertures.
          </p>

          {error && <div className="error-box">{error}</div>}

          <button type="submit" disabled={saving}>
            {saving ? 'Enregistrement…' : saved ? 'Enregistré !' : 'Enregistrer mes clés'}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3>Comment configurer tes clés API — guide pas à pas</h3>
        <p style={{ color: '#9aa0ac', fontSize: 14 }}>
          Écrivo n'a pas de quota mensuel ni de coût caché : tu connectes ton propre compte
          Anthropic (génération de texte) et ton propre compte OpenAI (couvertures). Chaque
          génération est facturée directement par ces fournisseurs, au prix réel. Le coût est
          faible : généralement quelques centimes par chapitre généré, environ 0,04 $ par
          couverture, et moins de 2 à 3 € d'appels API pour un livre complet.
        </p>

        <h4 style={{ marginBottom: 6 }}>1. Créer ta clé API Anthropic (Claude)</h4>
        <p style={{ color: '#9aa0ac', fontSize: 13, marginTop: 0 }}>
          Utilisée pour la génération de texte : idées, plans, chapitres, styles, suites.
        </p>
        <ol style={{ color: '#c9cdd6', fontSize: 14, lineHeight: 1.7, paddingLeft: 20 }}>
          <li>
            Va sur{' '}
            <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" style={{ color: '#d4a95a' }}>
              console.anthropic.com
            </a>{' '}
            et connecte-toi, ou crée un compte si tu n'en as pas encore.
          </li>
          <li>Dans le menu de gauche, clique sur « API Keys » (Clés API).</li>
          <li>Clique sur « Create Key », donne-lui un nom (par exemple <em>ecrivo</em>), puis valide.</li>
          <li>
            La clé s'affiche <strong>une seule fois</strong>. Copie-la immédiatement dans un
            endroit sûr — elle commence par <code>sk-ant-…</code>
          </li>
          <li>
            Va dans « Billing » (Facturation), ajoute une carte bancaire et crédite ton compte
            (5 à 10 € suffisent largement pour commencer). Sans crédit, la clé existe mais ne
            fonctionnera pas.
          </li>
        </ol>
        <p style={{ color: '#9aa0ac', fontSize: 13 }}>
          <strong>Important :</strong> si tu perds cette clé, impossible de la retrouver ensuite —
          il faudra simplement en créer une nouvelle. Ce n'est pas grave, l'ancienne reste valable
          tant que tu ne la supprimes pas.
        </p>

        <h4 style={{ marginBottom: 6 }}>2. Créer ta clé API OpenAI</h4>
        <p style={{ color: '#9aa0ac', fontSize: 13, marginTop: 0 }}>
          Utilisée uniquement pour les images de couverture. Facultatif si tu ne génères pas de
          couvertures.
        </p>
        <ol style={{ color: '#c9cdd6', fontSize: 14, lineHeight: 1.7, paddingLeft: 20 }}>
          <li>
            Va sur{' '}
            <a href="https://platform.openai.com" target="_blank" rel="noreferrer" style={{ color: '#d4a95a' }}>
              platform.openai.com
            </a>{' '}
            et connecte-toi, ou crée un compte.
          </li>
          <li>
            Dans le menu, va sur « API Keys » (raccourci :{' '}
            <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" style={{ color: '#d4a95a' }}>
              platform.openai.com/api-keys
            </a>
            ).
          </li>
          <li>Clique sur « Create new secret key », donne-lui un nom, valide.</li>
          <li>
            Copie-la immédiatement — elle commence par <code>sk-proj-…</code> et ne se réaffichera
            plus jamais en entier.
          </li>
          <li>
            Va dans « Settings » puis « Billing », ajoute une carte et crédite ton compte (quelques
            euros suffisent — chaque couverture coûte environ 0,04 $).
          </li>
        </ol>

        <h4 style={{ marginBottom: 6 }}>3. Configurer tes clés dans Écrivo</h4>
        <ol style={{ color: '#c9cdd6', fontSize: 14, lineHeight: 1.7, paddingLeft: 20 }}>
          <li>Colle ta clé Anthropic (<code>sk-ant-…</code>) dans le premier champ ci-dessus.</li>
          <li>
            Colle ta clé OpenAI (<code>sk-proj-…</code>) dans le second champ — laisse-le vide si
            tu ne comptes générer que du texte, sans couvertures.
          </li>
          <li>
            Clique sur « Enregistrer mes clés ». C'est terminé — tu peux commencer à créer ton
            premier livre.
          </li>
        </ol>

        <p style={{ color: '#9aa0ac', fontSize: 13 }}>
          <strong>Confidentialité :</strong> tes clés sont personnelles et privées. Elles ne
          servent qu'à faire fonctionner tes propres générations sur ton compte Écrivo — ne les
          partage jamais avec qui que ce soit, y compris par email ou messagerie.
        </p>
      </div>
    </div>
  );
}
