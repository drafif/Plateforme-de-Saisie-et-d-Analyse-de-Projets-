/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User } from '../types';
import { Mail, Lock, Key, AlertCircle, CheckCircle, RefreshCw, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import platformLogo from '@/img/logoV1.png';

interface LoginProps {
  users: User[];
  onLoginSuccess: (user: User) => void;
}

export default function Login({ users, onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Recovery views: 'login' | 'forgot' | 'reset-email' | 'contact-admin'
  const [recoveryStep, setRecoveryStep] = useState<'login' | 'forgot' | 'reset-email' | 'contact-admin'>('login');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [simulatedPassword, setSimulatedPassword] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const user = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password
    );

    if (user && user.active === false) {
      setLoginError("Ce compte est désactivé. Contactez un administrateur.");
      return;
    }

    if (user) {
      onLoginSuccess(user);
    } else {
      setLoginError("Identifiant (e-mail) ou mot de passe incorrect.");
    }
  };

  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    setRecoveryMessage(null);
    setSimulatedPassword(null);

    const targetUser = users.find(
      (u) => u.email.toLowerCase() === recoveryEmail.toLowerCase().trim()
    );

    if (!targetUser) {
      setRecoveryError("Aucun compte n'est enregistré avec cette adresse e-mail.");
      return;
    }

    // Go to choose option or execute simulated reset immediately
    // Let's prompt options: Reset simulated, or show Admins
  };

  const executeSimulatedReset = (user: User) => {
    // Generate a random password
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
    let newPass = '';
    for (let i = 0; i < 8; i++) {
      newPass += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    // In a real database we would update the password here, but since this is passed down as users
    // we can update it in localStorage and locally. Wait! To make it actually work, we should handle this
    // in the parent component App.tsx where the user accounts state is.
    // So let's write a callback for reset password or let the login page display the simulated reset,
    // but how do we update the user's password in localStorage?
    // We can retrieve the users from localStorage directly, modify the password, and write it back!
    // That is fully functional and guarantees it actually works!
    try {
      const storedUsers = localStorage.getItem('p_users_list');
      if (storedUsers) {
        const allUsers: User[] = JSON.parse(storedUsers);
        const updatedUsers = allUsers.map(u => {
          if (u.id === user.id) {
            return { ...u, password: newPass };
          }
          return u;
        });
        localStorage.setItem('p_users_list', JSON.stringify(updatedUsers));
        
        // Force the app users list to reload (since we are updating localStorage, the next time Login accesses the updated localStorage list, it will have the new password!)
        // Wait, to make it immediately valid in this component session, we can mutate our current local instance or trigger a reload.
        // Even simpler: we can display the new password, and since the localStorage is updated, the user can immediately log in with it!
        user.password = newPass; // update in-memory reference as well
      }
    } catch (e) {
      console.error(e);
    }

    setSimulatedPassword(newPass);
    setRecoveryStep('reset-email');
  };

  const showAdminsInfo = () => {
    setRecoveryStep('contact-admin');
  };

  const getAdmins = () => {
    return users.filter(u => u.profile === 'admin');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-radial from-slate-900 via-slate-950 to-black p-4 relative overflow-hidden font-sans">
      
      {/* Background blobs for premium aesthetic */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-emerald-500/5 blur-[120px]" />

      <div className="w-full max-w-md" id="login-container">
        
        {/* Header/Logo */}
        <div className="text-center mb-8 space-y-2.5">
          <div className="inline-flex items-center justify-center size-[100px] max-sm:size-[72px] bg-indigo-650/10 border border-indigo-500/20 rounded-2xl shadow-xl shadow-indigo-950/20 overflow-hidden">
            <img
              src={platformLogo}
              alt="Logo du ministère de la jeunesse et des sports"
              className="h-full w-full object-contain p-1.5"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white font-display">
              Plateforme de Saisie et d'Analyse
            </h1>
            <p className="text-xs text-slate-400 font-medium tracking-wide">
              Système National de Planification et de Suivi de Projets
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-2xl p-6 md:p-8 shadow-2xl relative">
          
          <AnimatePresence mode="wait">
            
            {/* 1. Login View */}
            {recoveryStep === 'login' && (
              <motion.div
                key="step-login"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
              >
                <div className="space-y-1 text-center md:text-left">
                  <h2 className="text-lg font-bold text-white">Connexion à votre espace</h2>
                  <p className="text-xs text-slate-400">Veuillez saisir vos identifiants professionnels.</p>
                </div>

                {loginError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-200 text-xs rounded-lg flex items-center gap-2" id="login-error-alert">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>{loginError}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  {/* Email */}
                  <div className="space-y-1.5">
                    <label htmlFor="login-email" className="block text-xs font-semibold text-slate-350 uppercase tracking-wider">
                      Adresse e-mail
                    </label>
                    <div className="relative">
                      <input
                        id="login-email"
                        type="email"
                        required
                        placeholder="nom@plateforme.tn"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full text-xs text-white bg-slate-950/60 border border-slate-800 focus:border-indigo-500 rounded-lg pl-9 pr-3.5 py-2.5 focus:outline-none transition-all placeholder:text-slate-600"
                      />
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label htmlFor="login-password" className="block text-xs font-semibold text-slate-350 uppercase tracking-wider">
                        Mot de passe
                      </label>
                      <button
                        type="button"
                        onClick={() => setRecoveryStep('forgot')}
                        className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-350 hover:underline cursor-pointer"
                      >
                        Mot de passe oublié ?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type="password"
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full text-xs text-white bg-slate-950/60 border border-slate-800 focus:border-indigo-500 rounded-lg pl-9 pr-3.5 py-2.5 focus:outline-none transition-all placeholder:text-slate-600"
                      />
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                    </div>
                  </div>

                  <button
                    id="btn-submit-login"
                    type="submit"
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-all shadow-md hover:shadow-lg shadow-indigo-950/30 cursor-pointer mt-2"
                  >
                    Se connecter de manière sécurisée
                  </button>
                </form>

                {/* Info badge */}
                <div className="p-3 bg-slate-950/50 border border-slate-850/50 rounded-lg text-[11px] text-slate-400 leading-normal text-center space-y-1.5">
                  <p className="font-semibold text-indigo-400">ℹ️ Identifiants par défaut pour test :</p>
                  <p>Admin : <span className="font-mono text-slate-200">admin@plateforme.tn</span> / MDP : <span className="font-mono text-slate-200">admin</span></p>
                  <p>Utilisateur : <span className="font-mono text-slate-200">user@plateforme.tn</span> / MDP : <span className="font-mono text-slate-200">user</span></p>
                </div>
              </motion.div>
            )}

            {/* 2. Forgot Password Input View */}
            {recoveryStep === 'forgot' && (
              <motion.div
                key="step-forgot"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
              >
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setRecoveryStep('login');
                      setRecoveryError(null);
                      setRecoveryEmail('');
                    }}
                    className="p-1 hover:bg-slate-800 border border-slate-800 text-slate-400 rounded-md cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <h2 className="text-lg font-bold text-white">Récupération de compte</h2>
                </div>

                <p className="text-xs text-slate-450 leading-relaxed">
                  Entrez votre adresse e-mail professionnelle pour localiser votre compte et procéder à la réinitialisation de votre mot de passe.
                </p>

                {recoveryError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-200 text-xs rounded-lg flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>{recoveryError}</span>
                  </div>
                )}

                <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="recovery-email" className="block text-xs font-semibold text-slate-350 uppercase tracking-wider">
                      Votre adresse e-mail
                    </label>
                    <div className="relative">
                      <input
                        id="recovery-email"
                        type="email"
                        required
                        placeholder="nom@plateforme.tn"
                        value={recoveryEmail}
                        onChange={(e) => setRecoveryEmail(e.target.value)}
                        className="w-full text-xs text-white bg-slate-950/60 border border-slate-800 focus:border-indigo-500 rounded-lg pl-9 pr-3.5 py-2.5 focus:outline-none transition-all placeholder:text-slate-600"
                      />
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                    </div>
                  </div>

                  {/* Actions for local/simulated recovery */}
                  <div className="space-y-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const targetUser = users.find(u => u.email.toLowerCase() === recoveryEmail.toLowerCase().trim());
                        if (targetUser) {
                          executeSimulatedReset(targetUser);
                        } else {
                          setRecoveryError("Aucun compte n'est enregistré avec cette adresse e-mail.");
                        }
                      }}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Key className="h-4 w-4" />
                      <span>Simuler une réinitialisation par e-mail</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const targetUser = users.find(u => u.email.toLowerCase() === recoveryEmail.toLowerCase().trim());
                        if (targetUser) {
                          showAdminsInfo();
                        } else {
                          setRecoveryError("Aucun compte n'est enregistré avec cette adresse e-mail.");
                        }
                      }}
                      className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold transition-all border border-slate-750 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>Contacter un Administrateur</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* 3. Recovery Email Simulated success View */}
            {recoveryStep === 'reset-email' && (
              <motion.div
                key="step-reset-email"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 text-center"
              >
                <div className="inline-flex p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full">
                  <CheckCircle className="h-8 w-8" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-lg font-bold text-white">Réinitialisation simulée effectuée !</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Un e-mail de récupération a été simulé. Le système a réinitialisé le mot de passe du compte.
                  </p>
                </div>

                <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-2">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase">Nouveau mot de passe généré :</span>
                  <span className="font-mono text-lg font-extrabold text-emerald-400 select-all tracking-wider">{simulatedPassword}</span>
                  <p className="text-[10px] text-slate-500 italic">Copiez ce mot de passe temporaire pour vous connecter.</p>
                </div>

                <button
                  onClick={() => {
                    setRecoveryStep('login');
                    setPassword(simulatedPassword || '');
                    setEmail(recoveryEmail);
                    setRecoveryEmail('');
                    setSimulatedPassword(null);
                  }}
                  className="w-full py-2.5 bg-indigo-650 hover:bg-indigo-750 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer"
                >
                  Retourner à la page de connexion
                </button>
              </motion.div>
            )}

            {/* 4. Contact Admin View */}
            {recoveryStep === 'contact-admin' && (
              <motion.div
                key="step-contact-admin"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
              >
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setRecoveryStep('forgot')}
                    className="p-1 hover:bg-slate-800 border border-slate-800 text-slate-400 rounded-md cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <h2 className="text-lg font-bold text-white">Admins de la plateforme</h2>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Veuillez contacter l'un des administrateurs ci-dessous par e-mail ou sur leur poste pour qu'ils réinitialisent votre mot de passe depuis leur espace d'administration.
                </p>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {getAdmins().map((adm, i) => (
                    <div key={`admrec-${i}`} className="bg-slate-950 p-3.5 border border-slate-850 rounded-xl space-y-1.5 text-left text-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-white">{adm.firstName} {adm.lastName}</span>
                        <span className="text-[9px] font-bold uppercase tracking-wide bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/20">Admin</span>
                      </div>
                      <p className="text-[11px] text-slate-500">{adm.position}</p>
                      <a href={`mailto:${adm.email}`} className="block text-[11px] text-indigo-400 hover:underline pt-1 truncate">
                        ✉️ {adm.email}
                      </a>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => {
                    setRecoveryStep('login');
                    setRecoveryEmail('');
                  }}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-750 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                >
                  Retourner à la page de connexion
                </button>
              </motion.div>
            )}

          </AnimatePresence>

        </div>

      </div>

    </div>
  );
}
