# Beta-Development İzolasyon Workflow

## 🏗️ Ortam Mimarisi

```
Development Environment:
├── Port: 3000
├── Database: travel_social_app_dev (5432)
├── Branch: main
├── Environment: .env.local
└── Purpose: Aktif geliştirme

Beta Environment:
├── Port: 3001  
├── Database: travel_social_app_beta (5433)
├── Branch: beta
├── Environment: .env.beta
└── Purpose: Stabil test ortamı
```

## 🔄 Workflow Süreci

### 1. Development Phase
```bash
# Ana geliştirme
git checkout main
npm run dev  # localhost:3000
```

### 2. Beta Release Phase
```bash
# Stabil versiyonu beta'ya taşı
git checkout main
git add . && git commit -m "Feature: XYZ tamamlandı"
git checkout beta
git merge main
npm run beta:deploy
```

### 3. Beta Test Phase
```bash
# Beta ortamında test
# URL: http://PUBLIC_IP:3001
# Kullanıcı testleri, feedback toplama
```

### 4. Hotfix (Acil Düzeltme)
```bash
# Beta'da sorun varsa
git checkout beta
# Düzeltme yap
git commit -m "Hotfix: XYZ sorunu çözüldü"
npm run beta:deploy
```

## 📊 Monitoring

### Development
- **Logs:** Console output
- **Database:** Local PostgreSQL
- **Users:** Sadece geliştirici

### Beta
- **Logs:** `pm2 logs travel-social-beta`
- **Status:** `pm2 status`
- **Database:** Ayrı beta database
- **Users:** Beta test kullanıcıları

## 🚀 Deployment Commands

```bash
# İlk kurulum
chmod +x beta-setup.sh
./beta-setup.sh

# Günlük kullanım
npm run dev           # Development
npm run beta:deploy   # Beta deployment
pm2 logs travel-social-beta  # Beta logs
```

## 🔒 İzolasyon Garantileri

1. **Port İzolasyonu:** 3000 vs 3001
2. **Database İzolasyonu:** Ayrı veritabanları
3. **Process İzolasyonu:** PM2 ile ayrı processler
4. **Environment İzolasyonu:** Farklı .env dosyaları
5. **Code İzolasyonu:** Git branch stratejisi

Bu sayede development devam ederken beta etkilenmez!
