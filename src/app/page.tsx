'use client'

import { useSession, signIn, signOut } from 'next-auth/react'
import Image from 'next/image'
import Link from 'next/link'

export default function Home() {
  const { data: session, status } = useSession()
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <header className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-800 mb-4">
            🌍 Travel Social
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Seyahat deneyimlerinizi paylaşın, rotalarınızı keşfedin ve dünya çapında gezginlerle bağlantı kurun
          </p>
        </header>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="bg-white rounded-lg p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">📸</div>
            <h3 className="text-xl font-semibold mb-2">Fotoğraf Paylaşımı</h3>
            <p className="text-gray-600">
              Seyahat anılarınızı güzel fotoğraflarla paylaşın ve hikayenizi anlatın
            </p>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">🗺️</div>
            <h3 className="text-xl font-semibold mb-2">Rota Planlama</h3>
            <p className="text-gray-600">
              İnteraktif haritalarla seyahat rotalarınızı oluşturun ve paylaşın
            </p>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">👥</div>
            <h3 className="text-xl font-semibold mb-2">Sosyal Bağlantı</h3>
            <p className="text-gray-600">
              Diğer gezginlerle tanışın, deneyimlerini keşfedin ve ilham alın
            </p>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="text-center space-y-4">
          {status === 'loading' ? (
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : session ? (
            <div className="space-y-4">
              <div className="bg-white rounded-lg p-6 shadow-lg max-w-md mx-auto">
                <div className="flex items-center space-x-4">
                  {session.user?.image && (
                    <Image
                      src={session.user.image}
                      alt={session.user.name || 'User'}
                      width={50}
                      height={50}
                      className="rounded-full"
                    />
                  )}
                  <div className="text-left">
                    <h3 className="font-semibold text-gray-800">
                      Hoş geldin, {session.user?.name}!
                    </h3>
                    <p className="text-sm text-gray-600">{session.user?.email}</p>
                  </div>
                </div>
                <div className="mt-4 space-x-3">
                  <Link
                    href="/dashboard"
                    className="bg-primary text-white px-6 py-2 rounded-lg font-semibold hover:bg-pink-600 transition-colors inline-block"
                  >
                    Dashboard'a Git
                  </Link>
                  <button
                    onClick={() => signOut()}
                    className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                  >
                    Çıkış Yap
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-x-4">
              <button
                onClick={() => signIn()}
                className="bg-primary text-white px-8 py-3 rounded-lg font-semibold hover:bg-pink-600 transition-colors"
              >
                Hemen Başla
              </button>
              <Link
                href="/about"
                className="border border-gray-300 text-gray-700 px-8 py-3 rounded-lg font-semibold hover:bg-gray-50 transition-colors inline-block"
              >
                Daha Fazla Bilgi
              </Link>
            </div>
          )}
          {!session && (
            <p className="text-sm text-gray-500">
              Ücretsiz hesap oluşturun ve seyahat maceranıza başlayın
            </p>
          )}
        </div>

        {/* Stats */}
        <div className="mt-16 grid grid-cols-3 gap-8 text-center">
          <div>
            <div className="text-3xl font-bold text-primary">1000+</div>
            <div className="text-gray-600">Aktif Kullanıcı</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-primary">5000+</div>
            <div className="text-gray-600">Paylaşılan Fotoğraf</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-primary">200+</div>
            <div className="text-gray-600">Keşfedilen Şehir</div>
          </div>
        </div>
      </div>
    </main>
  )
}
