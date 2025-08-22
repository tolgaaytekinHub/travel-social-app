#!/bin/bash

# Travel Social App - Beta Environment Setup
# Development'tan izole beta ortamı kurar

echo "🔧 Beta Environment Setup Başlatılıyor..."

# Beta database oluştur
echo "🗄️  Beta database oluşturuluyor..."
sudo -u postgres createdb travel_social_app_beta 2>/dev/null || echo "Database zaten mevcut"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE travel_social_app_beta TO travel_user;" 2>/dev/null

# Beta branch oluştur (eğer yoksa)
echo "🌿 Beta branch kontrol ediliyor..."
git checkout -b beta 2>/dev/null || git checkout beta

# Public IP al ve environment güncelle
PUBLIC_IP=$(curl -s ifconfig.me)
echo "📍 Public IP: $PUBLIC_IP"
sed -i "s/YOUR_PUBLIC_IP/$PUBLIC_IP/g" .env.beta

# Beta için ayrı build directory
echo "📁 Beta build directory hazırlanıyor..."
mkdir -p .next-beta

# Beta package.json scripts
echo "📝 Beta scripts ekleniyor..."
npm pkg set scripts.beta:dev="NODE_ENV=development PORT=3001 next dev"
npm pkg set scripts.beta:build="cp .env.beta .env.local && next build && mv .next .next-beta"
npm pkg set scripts.beta:start="NODE_ENV=production PORT=3001 next start"
npm pkg set scripts.beta:deploy="npm run beta:build && pm2 restart travel-social-beta || pm2 start npm --name travel-social-beta -- run beta:start"

# Database migration for beta
echo "🔄 Beta database migration..."
cp .env.beta .env.local
npx prisma generate
npx prisma db push

echo ""
echo "✅ Beta environment hazır!"
echo "🔧 Komutlar:"
echo "   Development: npm run dev (port 3000)"
echo "   Beta Test:   npm run beta:dev (port 3001)" 
echo "   Beta Deploy: npm run beta:deploy"
echo ""
echo "📊 Workflow:"
echo "   1. Development'da geliştir (main branch)"
echo "   2. Stabil olunca beta branch'e merge et"
echo "   3. Beta deploy et: npm run beta:deploy"
echo ""
