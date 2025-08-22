import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'
import { extractHashtags } from '@/lib/hashtag-utils'

// PUT - Gönderi güncelle (sadece gönderi sahibi)
export async function PUT(
  request: NextRequest,
  { params }: { params: { postId: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`PUT /api/posts/${params.postId}`)
  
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
    const { caption, location, tags } = body

    // Validation
    if (!caption || typeof caption !== 'string' || caption.trim().length === 0) {
      Logger.apiValidationError('Caption eksik veya geçersiz')
      return NextResponse.json(
        { error: 'Caption gerekli' },
        { status: 400 }
      )
    }

    if (caption.trim().length > 2000) {
      Logger.apiValidationError('Caption çok uzun')
      return NextResponse.json(
        { error: 'Caption 2000 karakterden uzun olamaz' },
        { status: 400 }
      )
    }

    Logger.apiValidationSuccess('Request body geçerli', { 
      captionLength: caption.trim().length,
      location: location || 'yok',
      tags: tags || 'yok'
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

    // Gönderiyi getir ve yetkilendirme kontrolü
    Logger.info('POSTS', '📋 Gönderi ve yetkilendirme kontrol ediliyor...')
    const existingPost = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        tags: true,
      },
    })

    if (!existingPost) {
      Logger.apiValidationError('Gönderi bulunamadı')
      return NextResponse.json(
        { error: 'Gönderi bulunamadı' },
        { status: 404 }
      )
    }

    // Sadece gönderi sahibi güncelleyebilir
    if (existingPost.userId !== user.id) {
      Logger.apiAuthError('Gönderi güncelleme yetkisi yok', {
        userId: user.id,
        postOwnerId: existingPost.userId
      })
      return NextResponse.json(
        { error: 'Bu gönderiyi güncelleme yetkiniz yok' },
        { status: 403 }
      )
    }

    Logger.info('AUTH', '✅ Gönderi güncelleme yetkisi onaylandı')

    // Hashtag ve Tag işleme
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

    // Gönderiyi güncelle
    Logger.info('UPDATE', '✏️ Gönderi güncelleniyor...')
    const updateStartTime = Date.now()
    
    // Transaction ile güvenli güncelleme
    Logger.transaction('POST_UPDATE_START', { postId, userId: user.id, tagsCount: allTags.length })
    
    const updatedPost = await prisma.$transaction(async (tx) => {
      try {
        // Önce mevcut tag'leri sil
        Logger.dbOperation('DELETE_TAGS', 'tag', { postId })
        const deletedTags = await tx.tag.deleteMany({
          where: { postId: postId },
        })
        Logger.debug('TAGS', 'Mevcut taglar silindi', { deletedCount: deletedTags.count })
        
        // Gönderiyi güncelle
        Logger.dbOperation('UPDATE_POST', 'post', { 
          postId, 
          caption: caption.substring(0, 50) + '...', 
          location: location?.trim() || null 
        })
        const post = await tx.post.update({
          where: { id: postId },
          data: {
            caption: caption.trim(),
            location: location?.trim() || null,
            updatedAt: new Date(),
          },
        })
        Logger.debug('POST', 'Post güncellendi', { postId: post.id })
        
        // Yeni tag'leri ekle
        if (allTags.length > 0) {
          Logger.dbOperation('CREATE_TAGS', 'tag', { tags: allTags, postId })
          const newTags = await tx.tag.createMany({
            data: allTags.map(tag => ({
              name: tag,
              postId: postId
            }))
          })
          Logger.debug('TAGS', 'Yeni taglar eklendi', { createdCount: newTags.count, tags: allTags })
        }
        
        // Güncellenmiş postu tüm ilişkilerle birlikte getir
        Logger.dbOperation('FETCH_UPDATED_POST', 'post', { postId })
        const finalPost = await tx.post.findUnique({
          where: { id: postId },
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
        
        Logger.debug('FINAL_POST', 'Final post getirildi', { 
          postId: finalPost?.id,
          tagsCount: finalPost?.tags?.length,
          hasUser: !!finalPost?.user
        })
        
        return finalPost
      } catch (txError) {
        Logger.apiError('TRANSACTION_ERROR', txError, 0, { postId, userId: user.id })
        throw txError
      }
    })

    if (!updatedPost) {
      Logger.apiError(`PUT /api/posts/${params.postId}`, new Error('Güncellenen post bulunamadı'), 0)
      return NextResponse.json(
        { error: 'Gönderi güncellenemedi' },
        { status: 500 }
      )
    }

    const updateDuration = Date.now() - updateStartTime
    Logger.info('UPDATE', `✏️ Gönderi başarıyla güncellendi (${updateDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`PUT /api/posts/${params.postId}`, totalDuration)

    return NextResponse.json({
      post: updatedPost,
      meta: {
        postId: postId,
        updatedBy: user.id,
        tagsCount: allTags.length,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`PUT /api/posts/${params.postId}`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Gönderi güncellenirken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}

// DELETE - Gönderi sil (sadece gönderi sahibi)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { postId: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`DELETE /api/posts/${params.postId}`)
  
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

    // Gönderiyi getir ve yetkilendirme kontrolü
    Logger.info('POSTS', '📋 Gönderi ve yetkilendirme kontrol ediliyor...')
    const existingPost = await prisma.post.findUnique({
      where: { id: postId },
      select: {
        id: true,
        userId: true,
        caption: true,
      },
    })

    if (!existingPost) {
      Logger.apiValidationError('Gönderi bulunamadı')
      return NextResponse.json(
        { error: 'Gönderi bulunamadı' },
        { status: 404 }
      )
    }

    // Sadece gönderi sahibi silebilir
    if (existingPost.userId !== user.id) {
      Logger.apiAuthError('Gönderi silme yetkisi yok', {
        userId: user.id,
        postOwnerId: existingPost.userId
      })
      return NextResponse.json(
        { error: 'Bu gönderiyi silme yetkiniz yok' },
        { status: 403 }
      )
    }

    Logger.info('AUTH', '✅ Gönderi silme yetkisi onaylandı')

    // Gönderiyi sil (Cascade delete ile ilişkili veriler otomatik silinir)
    Logger.info('DELETE', '🗑️ Gönderi siliniyor...')
    const deleteStartTime = Date.now()
    
    await prisma.post.delete({
      where: { id: postId },
    })

    const deleteDuration = Date.now() - deleteStartTime
    Logger.info('DELETE', `🗑️ Gönderi başarıyla silindi (${deleteDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`DELETE /api/posts/${params.postId}`, totalDuration)

    return NextResponse.json({
      message: 'Gönderi başarıyla silindi',
      meta: {
        postId: postId,
        deletedBy: user.id,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`DELETE /api/posts/${params.postId}`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Gönderi silinirken hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
