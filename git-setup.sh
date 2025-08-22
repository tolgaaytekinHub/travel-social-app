#!/bin/bash

# Travel Social App - Git Repository Setup
# Git entegrasyonu ve branch stratejisi kurar

echo "🔧 Git Repository Setup Başlatılıyor..."

# Git repository kontrolü
if [ ! -d ".git" ]; then
    echo "📁 Git repository başlatılıyor..."
    git init
else
    echo "✅ Git repository zaten mevcut"
fi

# Git config kontrol
echo "👤 Git kullanıcı bilgileri kontrol ediliyor..."
if [ -z "$(git config user.name)" ] || [ -z "$(git config user.email)" ]; then
    echo "⚠️  Git kullanıcı bilgileri eksik!"
    echo "Lütfen şu komutları çalıştırın:"
    echo "git config --global user.name 'Your Name'"
    echo "git config --global user.email 'your.email@example.com'"
    echo ""
    echo "Veya bu script'e parametre olarak verin:"
    echo "./git-setup.sh 'Your Name' 'your.email@example.com'"
    
    if [ ! -z "$1" ] && [ ! -z "$2" ]; then
        echo "📝 Git kullanıcı bilgileri ayarlanıyor..."
        git config user.name "$1"
        git config user.email "$2"
        echo "✅ Git config tamamlandı: $1 <$2>"
    else
        exit 1
    fi
else
    echo "✅ Git config mevcut: $(git config user.name) <$(git config user.email)>"
fi

# İlk commit (eğer yoksa)
if [ -z "$(git log --oneline 2>/dev/null)" ]; then
    echo "📝 İlk commit oluşturuluyor..."
    git add .
    git commit -m "🎉 Initial commit: Travel Social App

Features:
- NextAuth.js authentication (Google OAuth)
- Prisma ORM with PostgreSQL
- Post creation and management
- User dashboard
- Comment system
- Follow system
- Hashtag system
- Feed/Timeline
- Beta-Development isolation strategy

Tech Stack:
- Next.js 14 App Router
- TypeScript
- Tailwind CSS
- PostgreSQL
- Prisma ORM
- NextAuth.js"
else
    echo "✅ Git history mevcut"
fi

# Beta branch oluştur
echo "🌿 Beta branch oluşturuluyor..."
git checkout -b beta 2>/dev/null || git checkout beta
git checkout main 2>/dev/null || git checkout master

echo "📋 Branch'ler:"
git branch

echo ""
echo "✅ Git setup tamamlandı!"
echo ""
echo "🔧 Sonraki adımlar:"
echo "1. Remote repository ekleyin:"
echo "   git remote add origin https://github.com/username/travel-social-app.git"
echo ""
echo "2. İlk push:"
echo "   git push -u origin main"
echo "   git push -u origin beta"
echo ""
echo "3. Beta deployment workflow:"
echo "   git checkout main      # Development"
echo "   git checkout beta      # Beta release"
echo "   git merge main         # Stable version'ı beta'ya merge"
echo "   npm run beta:deploy    # Beta deployment"
echo ""
