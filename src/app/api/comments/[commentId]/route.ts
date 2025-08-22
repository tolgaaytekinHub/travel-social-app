import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'

// DELETE - Yorum sil (sadece yorum sahibi veya post sahibi)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { commentId: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`DELETE /api/comments/${params.commentId}`)
  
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

    const { commentId } = params
    
    if (!commentId) {
      Logger.apiValidationError('Comment ID eksik')
      return NextResponse.json(
        { error: 'Comment ID gerekli' },
        { status: 400 }
      )
    }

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

    // Yorumu ve ilişkili post bilgisini getir
    Logger.info('COMMENTS', '💬 Yorum ve yetkilendirme kontrol ediliyor...')
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      include: {
        post: {
          select: {
            id: true,
            userId: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    if (!comment) {
      Logger.apiValidationError('Yorum bulunamadı')
      return NextResponse.json(
        { error: 'Yorum bulunamadı' },
        { status: 404 }
      )
    }

    // Yetkilendirme kontrolü - sadece yorum sahibi veya post sahibi silebilir
    const isCommentOwner = comment.userId === user.id
    const isPostOwner = comment.post.userId === user.id

    if (!isCommentOwner && !isPostOwner) {
      Logger.apiAuthError('Yorum silme yetkisi yok', {
        userId: user.id,
        commentOwnerId: comment.userId,
        postOwnerId: comment.post.userId
      })
      return NextResponse.json(
        { error: 'Bu yorumu silme yetkiniz yok' },
        { status: 403 }
      )
    }

    Logger.info('AUTH', `✅ Yorum silme yetkisi onaylandı (${isCommentOwner ? 'yorum sahibi' : 'post sahibi'})`)

    // Yorumu sil
    Logger.info('DELETE', '🗑️ Yorum siliniyor...')
    const deleteStartTime = Date.now()
    
    await prisma.comment.delete({
      where: { id: commentId },
    })

    const deleteDuration = Date.now() - deleteStartTime
    Logger.info('DELETE', `🗑️ Yorum başarıyla silindi (${deleteDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`DELETE /api/comments/${params.commentId}`, totalDuration)

    return NextResponse.json({
      message: 'Yorum başarıyla silindi',
      meta: {
        commentId: commentId,
        deletedBy: user.id,
        reason: isCommentOwner ? 'comment_owner' : 'post_owner',
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`DELETE /api/comments/${params.commentId}`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Yorum silinirken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}

// PUT - Yorum güncelle (sadece yorum sahibi)
export async function PUT(
  request: NextRequest,
  { params }: { params: { commentId: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`PUT /api/comments/${params.commentId}`)
  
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

    const { commentId } = params
    
    if (!commentId) {
      Logger.apiValidationError('Comment ID eksik')
      return NextResponse.json(
        { error: 'Comment ID gerekli' },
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

    // Yorumu getir ve yetkilendirme kontrolü
    Logger.info('COMMENTS', '💬 Yorum ve yetkilendirme kontrol ediliyor...')
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: {
        id: true,
        userId: true,
        content: true,
      },
    })

    if (!comment) {
      Logger.apiValidationError('Yorum bulunamadı')
      return NextResponse.json(
        { error: 'Yorum bulunamadı' },
        { status: 404 }
      )
    }

    // Sadece yorum sahibi güncelleyebilir
    if (comment.userId !== user.id) {
      Logger.apiAuthError('Yorum güncelleme yetkisi yok', {
        userId: user.id,
        commentOwnerId: comment.userId
      })
      return NextResponse.json(
        { error: 'Bu yorumu güncelleme yetkiniz yok' },
        { status: 403 }
      )
    }

    Logger.info('AUTH', '✅ Yorum güncelleme yetkisi onaylandı')

    // Yorumu güncelle
    Logger.info('UPDATE', '✏️ Yorum güncelleniyor...')
    const updateStartTime = Date.now()
    
    const updatedComment = await prisma.comment.update({
      where: { id: commentId },
      data: {
        content: content.trim(),
        updatedAt: new Date(),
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
    })

    const updateDuration = Date.now() - updateStartTime
    Logger.info('UPDATE', `✏️ Yorum başarıyla güncellendi (${updateDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`PUT /api/comments/${params.commentId}`, totalDuration)

    return NextResponse.json({
      comment: updatedComment,
      meta: {
        commentId: commentId,
        updatedBy: user.id,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`PUT /api/comments/${params.commentId}`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Yorum güncellenirken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
