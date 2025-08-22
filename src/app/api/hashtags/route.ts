import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'

// GET - Hashtag'leri ara veya popüler hashtag'leri getir
export async function GET(request: NextRequest) {
  const startTime = Date.now()
  Logger.apiStart('GET /api/hashtags')
  
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    const limit = parseInt(searchParams.get('limit') || '20')

    if (query) {
      // Hashtag arama
      Logger.info('SEARCH', `🔍 Hashtag aranıyor: "${query}"`)
      const searchStartTime = Date.now()
      
      const hashtags = await prisma.tag.findMany({
        where: {
          name: {
            contains: query,
            mode: 'insensitive',
          },
        },
        select: {
          name: true,
          _count: {
            select: {
              post: true,
            },
          },
        },
        orderBy: {
          _count: {
            post: 'desc',
          },
        },
        take: limit,
      })

      // Benzersiz hashtag'leri grupla
      const uniqueHashtags = hashtags.reduce((acc, tag) => {
        const existing = acc.find(t => t.name === tag.name)
        if (existing) {
          existing.postCount += tag._count.post
        } else {
          acc.push({
            name: tag.name,
            postCount: tag._count.post,
          })
        }
        return acc
      }, [] as Array<{ name: string; postCount: number }>)

      const searchDuration = Date.now() - searchStartTime
      Logger.info('SEARCH', `🔍 ${uniqueHashtags.length} hashtag bulundu (${searchDuration}ms)`)

      const totalDuration = Date.now() - startTime
      Logger.apiComplete('GET /api/hashtags', totalDuration)

      return NextResponse.json({
        hashtags: uniqueHashtags,
        meta: {
          query,
          count: uniqueHashtags.length,
          duration: totalDuration + 'ms',
          timestamp: new Date().toISOString()
        }
      })
    } else {
      // Popüler hashtag'leri getir
      Logger.info('POPULAR', '🔥 Popüler hashtag\'ler getiriliyor...')
      const popularStartTime = Date.now()
      
      const popularHashtags = await prisma.tag.groupBy({
        by: ['name'],
        _count: {
          name: true,
        },
        orderBy: {
          _count: {
            name: 'desc',
          },
        },
        take: limit,
      })

      const formattedHashtags = popularHashtags.map(tag => ({
        name: tag.name,
        postCount: tag._count.name,
      }))

      const popularDuration = Date.now() - popularStartTime
      Logger.info('POPULAR', `🔥 ${formattedHashtags.length} popüler hashtag getirildi (${popularDuration}ms)`)

      const totalDuration = Date.now() - startTime
      Logger.apiComplete('GET /api/hashtags', totalDuration)

      return NextResponse.json({
        hashtags: formattedHashtags,
        meta: {
          type: 'popular',
          count: formattedHashtags.length,
          duration: totalDuration + 'ms',
          timestamp: new Date().toISOString()
        }
      })
    }

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError('GET /api/hashtags', error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Hashtag\'ler yüklenirken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
