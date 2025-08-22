# 🌍 Travel Social App

Instagram benzeri seyahat sosyal medya uygulaması. Kullanıcıların seyahat deneyimlerini paylaşabileceği, fotoğraf yükleyebileceği ve sosyal etkileşimde bulunabileceği platform.

## 🚀 Özellikler

### ✅ Tamamlanan Özellikler
- **Kullanıcı Yönetimi:** NextAuth.js ile Google OAuth
- **Gönderi Sistemi:** Fotoğraf yükleme, caption, konum
- **Sosyal Özellikler:** Beğeni, yorum, takip sistemi
- **Hashtag Sistemi:** Otomatik hashtag çıkarma ve arama
- **Feed/Timeline:** Takip edilen kullanıcıların gönderileri
- **Dashboard:** Kullanıcı gönderilerini yönetme
- **Responsive Tasarım:** Mobile-first yaklaşım

### 🔄 Geliştirme Aşamasında
- Harita entegrasyonu (Google Maps)
- Fotoğraf düzenleme özellikleri
- Bildirim sistemi
- Mesajlaşma sistemi

## 🛠️ Teknoloji Stack

- **Frontend:** Next.js 14 App Router, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes, Prisma ORM
- **Database:** PostgreSQL
- **Authentication:** NextAuth.js
- **File Upload:** Cloudinary (hazır)
- **Deployment:** VPS + PM2

## 🏗️ Kurulum

### Gereksinimler
- Node.js 18+
- PostgreSQL
- Git

### Development Kurulumu
```bash
# Repository'yi klonlayın
git clone https://github.com/username/travel-social-app.git
cd travel-social-app

# Dependencies yükleyin
npm install

# Environment variables ayarlayın
cp .env.example .env.local
# .env.local dosyasını düzenleyin

# Database setup
npx prisma generate
npx prisma db push

# Development server başlatın
npm run dev
```

## 🔄 Beta-Development İzolasyon

### Ortam Mimarisi
```
Development: localhost:3000 (main branch)
Beta:        PUBLIC_IP:3001 (beta branch)
```

### Workflow
```bash
# Development
npm run dev

# Beta deployment
./beta-setup.sh
npm run beta:deploy
```

## 📝 Git Workflow

### Branch Stratejisi
- **main:** Development branch (aktif geliştirme)
- **beta:** Stable beta releases
- **feature/*:** Yeni özellikler

### Deployment Süreci
```bash
# 1. Development'da geliştir
git checkout main
# ... kod değişiklikleri ...
git commit -m "Feature: XYZ eklendi"

# 2. Beta'ya merge et
git checkout beta
git merge main

# 3. Beta deploy et
npm run beta:deploy
```

## 🗄️ Database Schema

### Ana Tablolar
- **User:** Kullanıcı bilgileri
- **Post:** Gönderiler
- **Comment:** Yorumlar
- **Like:** Beğeniler
- **Follow:** Takip ilişkileri
- **Tag:** Hashtag'ler

## 🔧 Environment Variables

```bash
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/db"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret"

# OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# File Upload
CLOUDINARY_CLOUD_NAME="your-cloudinary-name"
CLOUDINARY_API_KEY="your-cloudinary-key"
CLOUDINARY_API_SECRET="your-cloudinary-secret"
```

## 📊 API Endpoints

### Authentication
- `GET /api/auth/*` - NextAuth.js routes

### Posts
- `GET /api/posts` - Tüm gönderiler
- `POST /api/posts` - Yeni gönderi
- `PUT /api/posts/[id]` - Gönderi güncelle
- `DELETE /api/posts/[id]` - Gönderi sil

### Users
- `GET /api/user/posts` - Kullanıcının gönderileri
- `POST /api/users/[id]/follow` - Kullanıcıyı takip et
- `GET /api/users/[id]/followers` - Takipçiler
- `GET /api/users/[id]/following` - Takip edilenler

### Comments
- `GET /api/posts/[id]/comments` - Gönderi yorumları
- `POST /api/posts/[id]/comments` - Yorum ekle
- `PUT /api/comments/[id]` - Yorum güncelle
- `DELETE /api/comments/[id]` - Yorum sil

### Feed & Search
- `GET /api/feed` - Timeline
- `GET /api/hashtags` - Popüler hashtag'ler
- `GET /api/hashtags/[tag]/posts` - Hashtag gönderileri

## 🚀 Deployment

### Beta Deployment
```bash
# Git setup
./git-setup.sh "Your Name" "your.email@example.com"

# Beta environment setup
./beta-setup.sh

# Deploy to beta
npm run beta:deploy
```

### Production Deployment
```bash
# Production build
npm run build

# PM2 ile başlat
pm2 start npm --name "travel-social" -- start
```

## 📋 Scripts

```bash
npm run dev          # Development server
npm run build        # Production build
npm run start        # Production server
npm run lint         # Code linting
npm run beta:deploy  # Beta deployment
```

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:coverage
```

## 📚 Dokümantasyon

- [Definition of Done](./DEFINITION_OF_DONE.md)
- [Deployment Workflow](./deployment-workflow.md)
- [API Documentation](./docs/api.md)

## 🤝 Katkıda Bulunma

1. Fork edin
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Commit edin (`git commit -m 'Add amazing feature'`)
4. Push edin (`git push origin feature/amazing-feature`)
5. Pull Request açın

## 📄 Lisans

Bu proje MIT lisansı altında lisanslanmıştır.

## 👥 Ekip

- **Developer:** [Your Name]
- **Project Type:** Personal/Portfolio Project
- **Status:** Beta Development

## 🔗 Linkler

- **Beta URL:** `http://YOUR_PUBLIC_IP:3001`
- **Development:** `http://localhost:3000`
- **Repository:** `https://github.com/username/travel-social-app`
