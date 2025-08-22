import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'

// GET - Kullanıcının kendi gönderilerini getir
export async function GET() {
  const startTime = Date.now()
  Logger.apiStart('GET /api/user/posts')
  
  try {
    // Session kontrolü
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

    // Kullanıcının gönderilerini getir
    Logger.info('POSTS', '📋 Kullanıcı gönderileri getiriliyor...')
    const postsStartTime = Date.now()
    const posts = await prisma.post.findMany({
      where: {
        userId: user.id,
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
      orderBy: {
        createdAt: 'desc',
      },
    })
    
    const postsDuration = Date.now() - postsStartTime
    Logger.info('POSTS', `📦 ${posts.length} gönderi getirildi (${postsDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete('GET /api/user/posts', totalDuration)

    return NextResponse.json({
      posts,
      meta: {
        count: posts.length,
        userId: user.id,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })
    
  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError('GET /api/user/posts', error, errorDuration)
    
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
