import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'

// GET - Kullanıcının takipçilerini getir
export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`GET /api/users/${params.userId}/followers`)
  
  try {
    const { userId } = params
    
    if (!userId) {
      Logger.apiValidationError('User ID eksik')
      return NextResponse.json(
        { error: 'User ID gerekli' },
        { status: 400 }
      )
    }

    // Kullanıcının var olup olmadığını kontrol et
    Logger.info('VALIDATION', '👤 Kullanıcı varlığı kontrol ediliyor...')
    const userExists = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true }
    })

    if (!userExists) {
      Logger.apiValidationError('Kullanıcı bulunamadı')
      return NextResponse.json(
        { error: 'Kullanıcı bulunamadı' },
        { status: 404 }
      )
    }

    Logger.info('VALIDATION', `✅ Kullanıcı bulundu: ${userExists.name}`)

    // Takipçileri getir
    Logger.info('FOLLOW', '👥 Takipçiler getiriliyor...')
    const followersStartTime = Date.now()
    
    const followers = await prisma.follow.findMany({
      where: {
        followingId: userId,
      },
      include: {
        follower: {
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
            image: true,
            verified: true,
            bio: true,
            _count: {
              select: {
                followers: true,
                following: true,
                posts: true,
              },
            },
          },
        },
      },
      orderBy: {
        id: 'desc',
      },
    })

    const followersDuration = Date.now() - followersStartTime
    Logger.info('FOLLOW', `👥 ${followers.length} takipçi getirildi (${followersDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`GET /api/users/${params.userId}/followers`, totalDuration)

    return NextResponse.json({
      followers: followers.map(f => f.follower),
      meta: {
        count: followers.length,
        userId: userId,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`GET /api/users/${params.userId}/followers`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Takipçiler yüklenirken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
