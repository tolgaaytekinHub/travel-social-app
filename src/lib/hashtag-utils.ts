/**
 * Hashtag utility fonksiyonları
 */

/**
 * Metin içinden hashtag'leri çıkarır
 * @param text - Hashtag'lerin çıkarılacağı metin
 * @returns Benzersiz hashtag'lerin array'i (# işareti olmadan)
 */
export function extractHashtags(text: string): string[] {
  if (!text || typeof text !== 'string') {
    return []
  }

  // Hashtag regex pattern: # ile başlayan, harf, rakam, alt çizgi içeren kelimeler
  const hashtagRegex = /#([a-zA-ZğüşıöçĞÜŞİÖÇ0-9_]+)/g
  const hashtags: string[] = []
  let match

  while ((match = hashtagRegex.exec(text)) !== null) {
    const hashtag = match[1].toLowerCase() // Küçük harfe çevir
    if (!hashtags.includes(hashtag)) {
      hashtags.push(hashtag)
    }
  }

  return hashtags
}

/**
 * Hashtag'leri veritabanı için formatlar
 * @param hashtags - Hashtag array'i
 * @returns Prisma create formatında hashtag objesi
 */
export function formatHashtagsForDB(hashtags: string[]) {
  return hashtags.map(tag => ({
    name: tag.toLowerCase().trim()
  }))
}

/**
 * Caption'ı hashtag'lerle birlikte formatlar (görüntüleme için)
 * @param caption - Orijinal caption
 * @returns HTML formatında caption (hashtag'ler link olarak)
 */
export function formatCaptionWithHashtags(caption: string): string {
  if (!caption) return ''
  
  return caption.replace(
    /#([a-zA-ZğüşıöçĞÜŞİÖÇ0-9_]+)/g,
    '<a href="/hashtags/$1" class="text-blue-600 hover:text-blue-800 font-medium">#$1</a>'
  )
}

/**
 * Hashtag'in geçerli olup olmadığını kontrol eder
 * @param hashtag - Kontrol edilecek hashtag
 * @returns Boolean
 */
export function isValidHashtag(hashtag: string): boolean {
  if (!hashtag || typeof hashtag !== 'string') {
    return false
  }
  
  // En az 2 karakter, en fazla 30 karakter
  if (hashtag.length < 2 || hashtag.length > 30) {
    return false
  }
  
  // Sadece harf, rakam ve alt çizgi içermeli
  const validPattern = /^[a-zA-ZğüşıöçĞÜŞİÖÇ0-9_]+$/
  return validPattern.test(hashtag)
}

/**
 * Popüler hashtag'leri önerir
 * @param currentHashtags - Mevcut hashtag'ler
 * @returns Önerilen hashtag'ler
 */
export function suggestPopularHashtags(currentHashtags: string[] = []): string[] {
  const popularTravelHashtags = [
    'seyahat',
    'gezi',
    'tatil',
    'keşfet',
    'doğa',
    'deniz',
    'dağ',
    'şehir',
    'kültür',
    'lezzet',
    'macera',
    'fotoğraf',
    'anı',
    'yolculuk',
    'istanbul',
    'ankara',
    'izmir',
    'antalya',
    'kapadokya',
    'pamukkale'
  ]
  
  // Mevcut hashtag'lerde olmayan popüler hashtag'leri öner
  return popularTravelHashtags
    .filter(tag => !currentHashtags.includes(tag))
    .slice(0, 5)
}
