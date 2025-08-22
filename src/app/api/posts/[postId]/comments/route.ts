import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../../../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'

// GET - Belirli bir gönderinin yorumlarını getir
export async function GET(
  request: NextRequest,
  { params }: { params: { postId: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`GET /api/posts/${params.postId}/comments`)
  
  try {
    const { postId } = params
    
    if (!postId) {
      Logger.apiValidationError('Post ID eksik')
      return NextResponse.json(
        { error: 'Post ID gerekli' },
        { status: 400 }
      )
    }

    // Post'un var olup olmadığını kontrol et
    Logger.info('VALIDATION', '📋 Post varlığı kontrol ediliyor...')
    const postExists = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true }
    })

    if (!postExists) {
      Logger.apiValidationError('Post bulunamadı')
      return NextResponse.json(
        { error: 'Post bulunamadı' },
        { status: 404 }
      )
    }

    // Yorumları getir
    Logger.info('COMMENTS', '💬 Yorumlar getiriliyor...')
    const commentsStartTime = Date.now()
    
    const comments = await prisma.comment.findMany({
      where: {
        postId: postId,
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
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    const commentsDuration = Date.now() - commentsStartTime
    Logger.info('COMMENTS', `💬 ${comments.length} yorum getirildi (${commentsDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`GET /api/posts/${params.postId}/comments`, totalDuration)

    return NextResponse.json({
      comments,
      meta: {
        count: comments.length,
        postId: postId,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`GET /api/posts/${params.postId}/comments`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Yorumlar yüklenirken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}

// POST - Belirli bir gönderiye yorum ekle
export async function POST(
  request: NextRequest,
  { params }: { params: { postId: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`POST /api/posts/${params.postId}/comments`)
  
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

    const { postId } = params
    
    if (!postId) {
      Logger.apiValidationError('Post ID eksik')
      return NextResponse.json(
        { error: 'Post ID gerekli' },
        { status: 400 }
      )
    }

    // Request body'yi parse et
    Logger.apiValidation('Request body parse ediliyor...')
    const body = await request.json()
    const { content } = body

    // Validation
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      Logger.apiValidationError('Yorum içeriği eksik veya geçersiz')
      return NextResponse.json(
        { error: 'Yorum içeriği gerekli' },
        { status: 400 }
      )
    }

    if (content.trim().length > 500) {
      Logger.apiValidationError('Yorum içeriği çok uzun')
      return NextResponse.json(
        { error: 'Yorum içeriği 500 karakterden uzun olamaz' },
        { status: 400 }
      )
    }

    Logger.apiValidationSuccess('Request body geçerli', { 
      contentLength: content.trim().length 
    })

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

    // Post'un var olup olmadığını kontrol et
    Logger.info('VALIDATION', '📋 Post varlığı kontrol ediliyor...')
    const postExists = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true }
    })

    if (!postExists) {
      Logger.apiValidationError('Post bulunamadı')
      return NextResponse.json(
        { error: 'Post bulunamadı' },
        { status: 404 }
      )
    }

    // Yorum oluştur
    Logger.apiCreate('Yorum oluşturuluyor...')
    const createStartTime = Date.now()
    
    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        userId: user.id,
        postId: postId,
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
        post: {
          select: {
            id: true,
            caption: true,
          },
        },
      },
    })

    const createDuration = Date.now() - createStartTime
    Logger.apiCreateSuccess('Yorum başarıyla oluşturuldu', {
      commentId: comment.id,
      postId: postId,
      userId: user.id,
      duration: createDuration + 'ms'
    })
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`POST /api/posts/${params.postId}/comments`, totalDuration)

    return NextResponse.json({
      comment,
      meta: {
        commentId: comment.id,
        postId: postId,
        userId: user.id,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    }, { status: 201 })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`POST /api/posts/${params.postId}/comments`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Yorum oluşturulurken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
