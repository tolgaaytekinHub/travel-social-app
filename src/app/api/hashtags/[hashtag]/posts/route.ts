import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'

// GET - Belirli bir hashtag'e sahip gönderileri getir
export async function GET(
  request: NextRequest,
  { params }: { params: { hashtag: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`GET /api/hashtags/${params.hashtag}/posts`)
  
  try {
    const { hashtag } = params
    
    if (!hashtag) {
      Logger.apiValidationError('Hashtag eksik')
      return NextResponse.json(
        { error: 'Hashtag gerekli' },
        { status: 400 }
      )
    }

    // URL parametrelerini al
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '12')
    const skip = (page - 1) * limit

    Logger.apiValidation('Hashtag arama parametreleri', { 
      hashtag: decodeURIComponent(hashtag), 
      page, 
      limit, 
      skip 
    })

    // Hashtag'e sahip gönderileri getir
    Logger.info('SEARCH', `🏷️ "${decodeURIComponent(hashtag)}" hashtag'ine sahip gönderiler aranıyor...`)
    const searchStartTime = Date.now()
    
    const posts = await prisma.post.findMany({
      where: {
        tags: {
          some: {
            name: {
              equals: decodeURIComponent(hashtag),
              mode: 'insensitive',
            },
          },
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
        tags: {
          some: {
            name: {
              equals: decodeURIComponent(hashtag),
              mode: 'insensitive',
            },
          },
        },
      },
    })

    const searchDuration = Date.now() - searchStartTime
    Logger.info('SEARCH', `🏷️ ${posts.length} gönderi bulundu (${searchDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`GET /api/hashtags/${params.hashtag}/posts`, totalDuration)

    return NextResponse.json({
      posts,
      hashtag: decodeURIComponent(hashtag),
      pagination: {
        page,
        limit,
        total: totalPosts,
        totalPages: Math.ceil(totalPosts / limit),
        hasNext: skip + limit < totalPosts,
        hasPrev: page > 1,
      },
      meta: {
        hashtag: decodeURIComponent(hashtag),
        fetchedCount: posts.length,
        totalCount: totalPosts,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`GET /api/hashtags/${params.hashtag}/posts`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Hashtag gönderileri yüklenirken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
