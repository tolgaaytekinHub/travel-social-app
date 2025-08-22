'use client'

import { useSession } from 'next-auth/react'
import { redirect } from 'next/navigation'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'

interface Post {
  id: string
  caption: string
  imageUrl: string
  location?: string
  createdAt: string
  user: {
    id: string
    name: string
    image: string
  }
  tags: Array<{ name: string }>
  _count: {
    likes: number
    comments: number
  }
}

export default function Dashboard() {
  const { data: session, status } = useSession()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [editingPost, setEditingPost] = useState<Post | null>(null)
  const [editForm, setEditForm] = useState({
    caption: '',
    location: '',
    tags: ''
  })
  const [isUpdating, setIsUpdating] = useState(false)

  // Kullanıcının gönderilerini yükle
  useEffect(() => {
    const fetchUserPosts = async () => {
      try {
        const response = await fetch('/api/user/posts')
        if (response.ok) {
          const data = await response.json()
          setPosts(data.posts || [])
        }
      } catch (error) {
        console.error('Error fetching posts:', error)
      } finally {
        setLoading(false)
      }
    }

    if (session) {
      fetchUserPosts()
    }
  }, [session])

  // Gönderi düzenleme fonksiyonu
  const handleEditPost = (post: Post) => {
    setEditingPost(post)
    setEditForm({
      caption: post.caption,
      location: post.location || '',
      tags: post.tags.map(tag => tag.name).join(', ')
    })
  }

  // Gönderi güncelleme fonksiyonu
  const handleUpdatePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPost) return

    console.log('🔄 [FRONTEND] Gönderi güncelleme başlatılıyor...', {
      postId: editingPost.id,
      updatedData: editForm,
      timestamp: new Date().toLocaleString('tr-TR')
    })

    setIsUpdating(true)

    try {
      console.log('📤 [FRONTEND] API isteği gönderiliyor...', {
        url: `/api/posts/${editingPost.id}`,
        method: 'PUT',
        body: editForm
      })

      const response = await fetch(`/api/posts/${editingPost.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editForm),
      })

      console.log('📥 [FRONTEND] API yanıtı alındı', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        headers: Object.fromEntries(response.headers.entries())
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ [FRONTEND] API hatası:', {
          status: response.status,
          statusText: response.statusText,
          errorText
        })
        throw new Error(`Gönderi güncellenemedi: ${response.status} ${response.statusText}`)
      }

      const result = await response.json()
      console.log('✅ [FRONTEND] API başarılı yanıt:', {
        postId: result.post?.id,
        hasPost: !!result.post,
        postData: result.post ? {
          caption: result.post.caption?.substring(0, 50) + '...',
          location: result.post.location,
          tagsCount: result.post.tags?.length
        } : null
      })
      
      // Posts listesini güncelle
      setPosts(posts.map(post => 
        post.id === editingPost.id ? result.post : post
      ))
      
      setEditingPost(null)
      console.log('🎉 [FRONTEND] Gönderi başarıyla güncellendi ve UI güncellendi')
      alert('Gönderi başarıyla güncellendi!')
    } catch (error) {
      console.error('💥 [FRONTEND] Gönderi güncelleme hatası:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        postId: editingPost.id,
        updatedData: editForm,
        timestamp: new Date().toLocaleString('tr-TR')
      })
      alert(`Gönderi güncellenirken bir hata oluştu: ${error instanceof Error ? error.message : 'Bilinmeyen hata'}`)
    } finally {
      setIsUpdating(false)
    }
  }

  // Gönderi silme fonksiyonu
  const handleDeletePost = async (postId: string) => {
    if (!confirm('Bu gönderiyi silmek istediğinizden emin misiniz?')) {
      return
    }

    try {
      const response = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Gönderi silinemedi')
      }

      // Posts listesinden kaldır
      setPosts(posts.filter(post => post.id !== postId))
      
      alert('Gönderi başarıyla silindi!')
    } catch (error) {
      console.error('Error deleting post:', error)
      alert('Gönderi silinirken hata oluştu: ' + (error as Error).message)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">🌍 Travel Social</h1>
            </div>
            <div className="flex items-center space-x-4">
              {session.user?.image && (
                <Image
                  src={session.user.image}
                  alt={session.user.name || 'User'}
                  width={32}
                  height={32}
                  className="rounded-full"
                />
              )}
              <span className="text-sm font-medium text-gray-700">
                {session.user?.name}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Hoş geldin, {session.user?.name}! 👋
          </h2>
          <p className="text-gray-600 mb-4">
            Seyahat deneyimlerini paylaşmaya hazır mısın?
          </p>
          <div className="flex space-x-4">
            <Link
              href="/create-post"
              className="bg-primary text-white px-6 py-2 rounded-lg font-semibold hover:bg-pink-600 transition-colors"
            >
              📸 İlk Gönderini Oluştur
            </Link>
            <Link
              href="/profile"
              className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              👤 Profili Düzenle
            </Link>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="text-3xl mr-4">📸</div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{loading ? '...' : posts.length}</p>
                <p className="text-sm text-gray-600">Gönderiler</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="text-3xl mr-4">👥</div>
              <div>
                <p className="text-2xl font-bold text-gray-900">0</p>
                <p className="text-sm text-gray-600">Takipçi</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="text-3xl mr-4">🗺️</div>
              <div>
                <p className="text-2xl font-bold text-gray-900">0</p>
                <p className="text-sm text-gray-600">Rotalar</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Son Gönderilerim
          </h3>
          
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-gray-600 mt-4">Gönderiler yükleniyor...</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🌟</div>
              <h4 className="text-xl font-semibold text-gray-900 mb-2">
                Henüz gönderi yok
              </h4>
              <p className="text-gray-600 mb-6">
                İlk gönderini oluşturarak başla!
              </p>
              <Link
                href="/create-post"
                className="bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-pink-600 transition-colors inline-block"
              >
                Gönderi Oluştur
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {posts.slice(0, 6).map((post) => (
                <div key={post.id} className="bg-gray-50 rounded-lg overflow-hidden relative group">
                  <div className="aspect-square relative">
                    <Image
                      src={post.imageUrl}
                      alt={post.caption}
                      fill
                      className="object-cover"
                    />
                    {/* Edit/Delete buttons - görünür olacak şekilde hover efekti kaldırıldı */}
                    <div className="absolute top-2 right-2 flex space-x-1">
                      <button
                        onClick={() => handleEditPost(post)}
                        className="bg-blue-500 hover:bg-blue-600 text-white p-1.5 rounded-full shadow-lg transition-colors"
                        title="Düzenle"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDeletePost(post.id)}
                        className="bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-full shadow-lg transition-colors"
                        title="Sil"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-sm text-gray-800 line-clamp-2 mb-2">
                      {post.caption}
                    </p>
                    {post.location && (
                      <p className="text-xs text-gray-500 flex items-center mb-2">
                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {post.location}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                      <span>{post._count.likes} beğeni</span>
                      <span>{post._count.comments} yorum</span>
                      <span>{new Date(post.createdAt).toLocaleDateString('tr-TR')}</span>
                    </div>
                    {post.tags && post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {post.tags.slice(0, 3).map((tag, index) => (
                          <span key={index} className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">
                            #{tag.name}
                          </span>
                        ))}
                        {post.tags.length > 3 && (
                          <span className="text-xs text-gray-500">+{post.tags.length - 3}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {posts.length > 6 && (
            <div className="text-center mt-6">
              <Link
                href="/profile"
                className="text-primary hover:underline font-medium"
              >
                Tüm gönderileri gör ({posts.length})
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* Edit Post Modal */}
      {editingPost && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Gönderiyi Düzenle</h3>
                <button
                  onClick={() => setEditingPost(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Post Image Preview */}
              <div className="mb-4">
                <div className="aspect-square relative rounded-lg overflow-hidden">
                  <Image
                    src={editingPost.imageUrl}
                    alt="Post preview"
                    fill
                    className="object-cover"
                  />
                </div>
              </div>

              {/* Edit Form */}
              <form onSubmit={handleUpdatePost} className="space-y-4">
                <div>
                  <label htmlFor="caption" className="block text-sm font-medium text-gray-700 mb-1">
                    Açıklama
                  </label>
                  <textarea
                    id="caption"
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                    placeholder="Gönderiniz hakkında bir şeyler yazın... #hashtag kullanabilirsiniz"
                    value={editForm.caption}
                    onChange={(e) => setEditForm({ ...editForm, caption: e.target.value })}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {editForm.caption.length}/2000 karakter
                  </p>
                </div>

                <div>
                  <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
                    Konum (İsteğe bağlı)
                  </label>
                  <input
                    type="text"
                    id="location"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="Neredesiniz?"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                  />
                </div>

                <div>
                  <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-1">
                    Etiketler (İsteğe bağlı)
                  </label>
                  <input
                    type="text"
                    id="tags"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="seyahat, tatil, doğa (virgülle ayırın)"
                    value={editForm.tags}
                    onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Etiketleri virgülle ayırın. Açıklamadaki #hashtag'ler otomatik eklenir.
                  </p>
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setEditingPost(null)}
                    className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdating || !editForm.caption.trim()}
                    className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isUpdating ? 'Güncelleniyor...' : 'Güncelle'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
