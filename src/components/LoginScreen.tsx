import {AlertCircle, BookOpen, Eye, EyeOff, Lock, User} from 'lucide-react';
import React, {useState} from 'react';

interface LoginScreenProps {
  onLoginSuccess: (token: string, username: string) => void;
}

const LOGIN_HERO_IMAGE = '/src/assets/images/login_anatolian_study_1796804666121.jpg';

export function LoginScreen({onLoginSuccess}: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Lütfen kullanıcı adı ve şifre alanlarını doldurun.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username: username.trim(), password}),
      });

      const data = (await response.json()) as {token?: string; username?: string; error?: string};
      if (!response.ok || !data.token || !data.username) {
        setError(data.error || 'Giriş yapılamadı. Bilgilerinizi kontrol edin.');
        return;
      }

      onLoginSuccess(data.token, data.username);
    } catch {
      setError('Sunucuya bağlanılamadı. Lütfen tekrar deneyin.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 items-stretch bg-slate-50">
      {/* Sol Editorial Görsel Alanı */}
      <div className="relative lg:col-span-5 min-h-[260px] lg:min-h-screen overflow-hidden bg-slate-900">
        {!imageFailed ? (
          <img
            src={LOGIN_HERO_IMAGE}
            alt="Anadolu Selçuklu taş işçiliği ve ders çalışma masası"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-10 text-slate-200">
            <BookOpen className="h-12 w-12 text-teal-400 mb-4" aria-hidden="true" />
            <p className="font-display text-xl text-center">Din Kültürü ve Ahlak Bilgisi</p>
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-slate-950/15"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 bottom-0 p-8 sm:p-10 text-white">
          <p className="text-xs font-medium text-teal-200 mb-2">
            2026–2027 Eğitim Öğretim Yılı · MEB Öğretim Programı
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-balance">
            Din Kültürü ve Ahlak Bilgisi Yıllık Ders Planı
          </h1>
          <p className="mt-3 text-sm text-slate-200 leading-relaxed max-w-md">
            5., 6. ve 7. sınıflar için haftalık kazanım çizelgeleri, sure ve dua takibi, ders
            işleniş akışları ve öğretmen notları.
          </p>
        </div>
      </div>

      {/* Sağ Öğretmen Giriş Formu */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
          <div className="mb-8">
            <p className="text-xs font-medium text-teal-700 mb-2">
              Öğretmen Çalışma Alanı
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 text-balance">
              Planları Görüntülemek İçin Giriş Yapın
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Kayıtlı kullanıcı adı ve şifrenizle 5., 6. ve 7. sınıf ders planlarına erişin.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="teacher-username"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Kullanıcı Adı
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="teacher-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Kullanıcı adınızı girin"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="teacher-password"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Şifre
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="teacher-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Şifrenizi girin"
                  className="w-full min-h-[44px] pl-10 pr-11 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors whitespace-nowrap"
            >
              {submitting ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>5. · 6. · 7. Sınıf DKAB</span>
            <span>36 Hafta / Sınıf</span>
          </div>
        </div>
      </div>
    </div>
  );
}
