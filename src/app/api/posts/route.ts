import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'
import { extractHashtags, formatHashtagsForDB } from '@/lib/hashtag-utils'

// GET - Tüm gönderileri getir
export async function GET() {
  const startTime = Date.now()
  Logger.apiStart('GET /api/posts')
  
  try {
    // Veritabanı bağlantısını test et
    Logger.apiDb('Veritabanı bağlantısı kontrol ediliyor...')
    const dbStartTime = Date.now()
    
    const postCount = await prisma.post.count()
    const dbDuration = Date.now() - dbStartTime
    
    Logger.apiDbSuccess('Veritabanı bağlantısı başarılı', dbDuration)
    Logger.info('COUNT', '📊 Toplam gönderi sayısı', { count: postCount })
    
    // Gerçek gönderileri getir (ilk 10 tane)
    Logger.info('FETCH', '📋 Gönderiler getiriliyor...')
    const fetchStartTime = Date.now()
    
    const posts = await prisma.post.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
    })
    
    const fetchDuration = Date.now() - fetchStartTime
    Logger.info('FETCH', `📦 ${posts.length} gönderi getirildi (${fetchDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete('GET /api/posts', totalDuration)
    
    return NextResponse.json({ 
      message: 'API çalışıyor!', 
      postCount: postCount,
      posts: posts,
      meta: {
        fetchedCount: posts.length,
        totalCount: postCount,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })
    
  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError('GET /api/posts', error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Gönderiler yüklenirken hata oluştu', 
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}

// POST - Yeni gönderi oluştur
export async function POST(request: NextRequest) {
  const startTime = Date.now()
  Logger.apiStart('POST /api/posts')
  
  try {
    // 1. Session kontrolü
    Logger.apiAuth('Session kontrolü yapılıyor...')
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.email) {
      Logger.apiAuthError('Session bulunamadı veya email eksik')
      return NextResponse.json(
        { error: 'Giriş yapmanız gerekiyor' },
        { status: 401 }
      )
    }
    
    Logger.apiAuthSuccess('Session geçerli', { 
      email: session.user.email, 
      name: session.user.name 
    })

    // 2. Request body parsing
    Logger.info('PARSE', '📝 Request body parse ediliyor...')
    const body = await request.json()
    const { caption, location, tags, imageUrl } = body
    
    Logger.apiData('Gelen veriler', {
      caption: caption?.substring(0, 50) + (caption?.length > 50 ? '...' : ''),
      location,
      tags,
      imageUrl: imageUrl?.substring(0, 50) + (imageUrl?.length > 50 ? '...' : ''),
      bodySize: JSON.stringify(body).length + ' bytes'
    })

    // 3. Validation
    Logger.apiValidation('Veri doğrulaması yapılıyor...')
    if (!caption || !imageUrl) {
      Logger.apiValidationError('Gerekli alanlar eksik', { 
        captionExists: !!caption, 
        imageUrlExists: !!imageUrl 
      })
      return NextResponse.json(
        { error: 'Açıklama ve fotoğraf gerekli' },
        { status: 400 }
      )
    }
    Logger.apiValidation('Veri doğrulaması başarılı')

    // 4. Kullanıcı bulma
    Logger.apiUser('Kullanıcı aranıyor', { email: session.user.email })
    const userStartTime = Date.now()
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    })
    const userDuration = Date.now() - userStartTime
    Logger.info('USER', `⏱️ Kullanıcı sorgusu tamamlandı (${userDuration}ms)`)

    if (!user) {
      Logger.apiUserError(`Kullanıcı bulunamadı: ${session.user.email}`)
      return NextResponse.json(
        { error: 'Kullanıcı bulunamadı' },
        { status: 404 }
      )
    }
    
    Logger.apiUserSuccess('Kullanıcı bulundu', { 
      id: user.id, 
      name: user.name, 
      email: user.email 
    })

    // 5. Hashtag ve Tag işleme
    Logger.info('TAGS', '🏷️ Hashtag ve taglar işleniyor...')
    
    // Caption'dan hashtag'leri çıkar
    const hashtagsFromCaption = caption ? extractHashtags(caption) : []
    
    // Manuel tagları işle
    const manualTags = tags ? tags.split(',').map((tag: string) => tag.trim()).filter((tag: string) => tag.length > 0) : []
    
    // Tüm tagları birleştir (hashtag'ler + manuel taglar)
    const combinedTags = hashtagsFromCaption.concat(manualTags)
    const allTags = Array.from(new Set(combinedTags))
    
    Logger.info('TAGS', '📌 İşlenen taglar', {
      hashtagsFromCaption,
      manualTags,
      allTags
    })
    
    // 6. Gönderi oluşturma
    Logger.apiCreate('Gönderi veritabanına kaydediliyor...')
    const createStartTime = Date.now()
    
    const postData = {
      caption,
      imageUrl,
      location: location || null,
      userId: user.id,
    }
    
    Logger.info('CREATE', '📊 Kaydedilecek veri', {
      ...postData,
      imageUrl: postData.imageUrl.substring(0, 50) + '...'
    })
    
    const post = await prisma.post.create({
      data: {
        ...postData,
        tags: {
          create: allTags.map(tag => ({ name: tag }))
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        tags: true,
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
    })
    
    const createDuration = Date.now() - createStartTime
    Logger.apiCreateSuccess('Gönderi başarıyla oluşturuldu', {
      id: post.id,
      caption: post.caption?.substring(0, 50) + '...',
      location: post.location,
      userId: post.userId,
      createdAt: post.createdAt
    }, createDuration)

    const totalDuration = Date.now() - startTime
    Logger.apiComplete('POST /api/posts', totalDuration)

    return NextResponse.json(post, { status: 201 })
    
  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError('POST /api/posts', error, errorDuration)
    
    // Hata tipine göre daha detaylı loglama
    if (error instanceof Error) {
      if (error.message.includes('Unique constraint')) {
        Logger.error('DB', '🔄 Unique constraint hatası - muhtemelen duplicate entry')
      } else if (error.message.includes('Foreign key constraint')) {
        Logger.error('DB', '🔗 Foreign key hatası - ilişkili veri bulunamadı')
      } else if (error.message.includes('Connection')) {
        Logger.error('DB', '🔌 Veritabanı bağlantı hatası')
      }
    }
    
    return NextResponse.json(
      { 
        error: 'Gönderi oluşturulurken hata oluştu',
        timestamp: new Date().toISOString(),
        duration: errorDuration + 'ms'
      },
      { status: 500 }
    )
  }
}
