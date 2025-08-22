import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'

// GET - Takip edilen kullanıcıların gönderilerini getir (Feed/Timeline)
export async function GET(request: NextRequest) {
  const startTime = Date.now()
  Logger.apiStart('GET /api/feed')
  
  try {
    // Authentication kontrolü
    Logger.apiAuth('Session kontrolü yapılıyor...')
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.email) {
      Logger.apiAuthError('Session bulunamadı')
      return NextResponse.json(
        { error: 'Giriş yapmanız gerekiyor' },
        { status: 401 }
      )
    }
    
    Logger.apiAuthSuccess('Session geçerli', { email: session.user.email })

    // URL parametrelerini al
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    Logger.apiValidation('Pagination parametreleri', { page, limit, skip })

    // Kullanıcıyı bul
    Logger.apiUser('Kullanıcı aranıyor...')
    const userStartTime = Date.now()
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    })
    const userDuration = Date.now() - userStartTime
    Logger.info('USER', `⏱️ Kullanıcı sorgusu tamamlandı (${userDuration}ms)`)

    if (!user) {
      Logger.apiUserError('Kullanıcı bulunamadı')
      return NextResponse.json(
        { error: 'Kullanıcı bulunamadı' },
        { status: 404 }
      )
    }
    
    Logger.apiUserSuccess('Kullanıcı bulundu', { id: user.id, name: user.name })

    // Takip edilen kullanıcıların ID'lerini al
    Logger.info('FOLLOW', '👥 Takip edilen kullanıcılar getiriliyor...')
    const followingStartTime = Date.now()
    
    const following = await prisma.follow.findMany({
      where: {
        followerId: user.id,
      },
      select: {
        followingId: true,
      },
    })

    const followingIds = following.map(f => f.followingId)
    // Kendi gönderilerini de dahil et
    followingIds.push(user.id)

    const followingDuration = Date.now() - followingStartTime
    Logger.info('FOLLOW', `👥 ${following.length} takip edilen kullanıcı bulundu (${followingDuration}ms)`)

    // Feed gönderilerini getir
    Logger.info('FEED', '📰 Feed gönderileri getiriliyor...')
    const feedStartTime = Date.now()
    
    const posts = await prisma.post.findMany({
      where: {
        userId: {
          in: followingIds,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            username: true,
            verified: true,
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
        likes: {
          where: {
            userId: user.id,
          },
          select: {
            id: true,
          },
        },
        tags: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: skip,
      take: limit,
    })

    // Toplam gönderi sayısını al
    const totalPosts = await prisma.post.count({
      where: {
        userId: {
          in: followingIds,
        },
      },
    })

    const feedDuration = Date.now() - feedStartTime
    Logger.info('FEED', `📰 ${posts.length} gönderi getirildi (${feedDuration}ms)`)

    // Response'u hazırla - her gönderi için beğenilip beğenilmediğini ekle
    const postsWithLikeStatus = posts.map(post => ({
      ...post,
      isLiked: post.likes.length > 0,
      likes: undefined, // likes array'ini kaldır, sadece count ve isLiked kalsın
    }))
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete('GET /api/feed', totalDuration)

    return NextResponse.json({
      posts: postsWithLikeStatus,
      pagination: {
        page,
        limit,
        total: totalPosts,
        totalPages: Math.ceil(totalPosts / limit),
        hasNext: skip + limit < totalPosts,
        hasPrev: page > 1,
      },
      meta: {
        followingCount: following.length,
        fetchedCount: posts.length,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError('GET /api/feed', error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Feed yüklenirken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
