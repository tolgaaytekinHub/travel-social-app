import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../../../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { Logger } from '@/lib/logger'

// POST - Kullanıcıyı takip et
export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`POST /api/users/${params.userId}/follow`)
  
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

    const { userId: targetUserId } = params
    
    if (!targetUserId) {
      Logger.apiValidationError('User ID eksik')
      return NextResponse.json(
        { error: 'User ID gerekli' },
        { status: 400 }
      )
    }

    // Mevcut kullanıcıyı bul
    Logger.apiUser('Takip eden kullanıcı aranıyor...')
    const userStartTime = Date.now()
    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email },
    })
    const userDuration = Date.now() - userStartTime
    Logger.info('USER', `⏱️ Kullanıcı sorgusu tamamlandı (${userDuration}ms)`)

    if (!currentUser) {
      Logger.apiUserError('Kullanıcı bulunamadı')
      return NextResponse.json(
        { error: 'Kullanıcı bulunamadı' },
        { status: 404 }
      )
    }
    
    Logger.apiUserSuccess('Takip eden kullanıcı bulundu', { id: currentUser.id, name: currentUser.name })

    // Kendini takip etmeye çalışıyor mu kontrol et
    if (currentUser.id === targetUserId) {
      Logger.apiValidationError('Kullanıcı kendini takip etmeye çalışıyor')
      return NextResponse.json(
        { error: 'Kendinizi takip edemezsiniz' },
        { status: 400 }
      )
    }

    // Hedef kullanıcının var olup olmadığını kontrol et
    Logger.info('VALIDATION', '👤 Hedef kullanıcı kontrol ediliyor...')
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        verified: true,
      },
    })

    if (!targetUser) {
      Logger.apiValidationError('Hedef kullanıcı bulunamadı')
      return NextResponse.json(
        { error: 'Takip edilecek kullanıcı bulunamadı' },
        { status: 404 }
      )
    }

    Logger.info('VALIDATION', `✅ Hedef kullanıcı bulundu: ${targetUser.name}`)

    // Zaten takip ediyor mu kontrol et
    Logger.info('FOLLOW', '🔍 Mevcut takip durumu kontrol ediliyor...')
    const existingFollow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: currentUser.id,
          followingId: targetUserId,
        },
      },
    })

    if (existingFollow) {
      Logger.apiValidationError('Kullanıcı zaten takip ediliyor')
      return NextResponse.json(
        { error: 'Bu kullanıcıyı zaten takip ediyorsunuz' },
        { status: 409 }
      )
    }

    // Takip ilişkisi oluştur
    Logger.apiCreate('Takip ilişkisi oluşturuluyor...')
    const createStartTime = Date.now()
    
    const follow = await prisma.follow.create({
      data: {
        followerId: currentUser.id,
        followingId: targetUserId,
      },
      include: {
        following: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true,
            verified: true,
          },
        },
      },
    })

    const createDuration = Date.now() - createStartTime
    Logger.apiCreateSuccess('Takip ilişkisi başarıyla oluşturuldu', {
      followId: follow.id,
      followerId: currentUser.id,
      followingId: targetUserId,
      duration: createDuration + 'ms'
    })
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`POST /api/users/${params.userId}/follow`, totalDuration)

    return NextResponse.json({
      follow,
      message: `${targetUser.name} kullanıcısını takip etmeye başladınız`,
      meta: {
        followId: follow.id,
        followerId: currentUser.id,
        followingId: targetUserId,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    }, { status: 201 })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`POST /api/users/${params.userId}/follow`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Takip işlemi sırasında hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}

// DELETE - Kullanıcıyı takipten çıkar
export async function DELETE(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  const startTime = Date.now()
  Logger.apiStart(`DELETE /api/users/${params.userId}/follow`)
  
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

    const { userId: targetUserId } = params
    
    if (!targetUserId) {
      Logger.apiValidationError('User ID eksik')
      return NextResponse.json(
        { error: 'User ID gerekli' },
        { status: 400 }
      )
    }

    // Mevcut kullanıcıyı bul
    Logger.apiUser('Takip eden kullanıcı aranıyor...')
    const userStartTime = Date.now()
    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email },
    })
    const userDuration = Date.now() - userStartTime
    Logger.info('USER', `⏱️ Kullanıcı sorgusu tamamlandı (${userDuration}ms)`)

    if (!currentUser) {
      Logger.apiUserError('Kullanıcı bulunamadı')
      return NextResponse.json(
        { error: 'Kullanıcı bulunamadı' },
        { status: 404 }
      )
    }
    
    Logger.apiUserSuccess('Takip eden kullanıcı bulundu', { id: currentUser.id, name: currentUser.name })

    // Hedef kullanıcının var olup olmadığını kontrol et
    Logger.info('VALIDATION', '👤 Hedef kullanıcı kontrol ediliyor...')
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        username: true,
      },
    })

    if (!targetUser) {
      Logger.apiValidationError('Hedef kullanıcı bulunamadı')
      return NextResponse.json(
        { error: 'Kullanıcı bulunamadı' },
        { status: 404 }
      )
    }

    Logger.info('VALIDATION', `✅ Hedef kullanıcı bulundu: ${targetUser.name}`)

    // Takip ilişkisini bul
    Logger.info('FOLLOW', '🔍 Takip ilişkisi aranıyor...')
    const existingFollow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: currentUser.id,
          followingId: targetUserId,
        },
      },
    })

    if (!existingFollow) {
      Logger.apiValidationError('Takip ilişkisi bulunamadı')
      return NextResponse.json(
        { error: 'Bu kullanıcıyı zaten takip etmiyorsunuz' },
        { status: 404 }
      )
    }

    // Takip ilişkisini sil
    Logger.info('DELETE', '🗑️ Takip ilişkisi siliniyor...')
    const deleteStartTime = Date.now()
    
    await prisma.follow.delete({
      where: {
        id: existingFollow.id,
      },
    })

    const deleteDuration = Date.now() - deleteStartTime
    Logger.info('DELETE', `🗑️ Takip ilişkisi başarıyla silindi (${deleteDuration}ms)`)
    
    const totalDuration = Date.now() - startTime
    Logger.apiComplete(`DELETE /api/users/${params.userId}/follow`, totalDuration)

    return NextResponse.json({
      message: `${targetUser.name} kullanıcısını takipten çıkardınız`,
      meta: {
        unfollowedUserId: targetUserId,
        unfollowedBy: currentUser.id,
        duration: totalDuration + 'ms',
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    const errorDuration = Date.now() - startTime
    Logger.apiError(`DELETE /api/users/${params.userId}/follow`, error, errorDuration)
    
    return NextResponse.json(
      { 
        error: 'Takipten çıkarma işlemi sırasında hata oluştu',
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: errorDuration + 'ms',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
