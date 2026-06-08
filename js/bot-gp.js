/**
 * GP Bot - المطور للبحث الحر في الويب (Web Scraper) 🕷️
 * يجمع البيانات بدون الحاجة لـ TMDB API بالاعتماد على Cheerio
 */

const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');
const cheerio = require('cheerio'); // الوحش الجديد 🦖

// ========== التكوين ==========
const SUPABASE_URL = 'https://azvjyppzvzibvjjubjhs.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6dmp5cHB6dnppYnZqanViamhzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA1NjkyMDAsImV4cCI6MjA5NjE0NTIwMH0.V0nXSSK5Z_4f_8iYqF_Sq_tqTmiVAWighhvXO7lc3Bs';

const BOT_EMAIL = 'bot8811@gmail.com';
const BOT_PASSWORD = 'gpgu7711';

// إنشاء عميل Supabase
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ========== مصادقة البوت ==========
async function authenticateBot() {
    console.log('🤖 تسجيل دخول البوت GP إلى السوبابيز...');
    const { data, error } = await supabase.auth.signInWithPassword({
        email: BOT_EMAIL,
        password: BOT_PASSWORD
    });
    
    if (error) {
        console.error('❌ فشل تسجيل الدخول:', error.message);
        process.exit(1);
    }
    
    console.log('✅ تم تسجيل دخول البوت بنجاح');
    return data.session.access_token;
}

// ========== الوحش الكاسر: جلب البيانات بالبحث الحر في الويب (IMDb كمثال) ==========
// ========== الوحش الكاسر: السحب عبر الـ API المفتوح والمجاني لـ IMDb 🕵️‍♂️ ==========
async function scrapeMovieFromWeb(movieName) {
    try {
        console.log(`🕵️‍♂️ الجامع ينطلق عبر السيرفر المفتوح للبحث عن: "${movieName}"...`);
        
        // تحويل الاسم ليكون متوافق مع الروابط
        const formattedName = movieName.toLowerCase().replace(/ /g, '_');
        // أول حرف من الاسم (IMDb يقسم ملفات البحث حسب أول حرف لتسريع الاستجابة)
        const firstLetter = formattedName[0];

        // الرابط السري والمفتوح لـ IMDb الخاص بالتلميحات والبحث السريع (يرجع JSON فوراً!) 😉
        const searchUrl = `https://v3.sg.media-imdb.com/suggestion/${firstLetter}/${encodeURIComponent(movieName)}.json`;
        
        const response = await axios.get(searchUrl, {
            headers: { 
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });
        
        // التحقق من وجود نتائج بداخل الـ JSON
        if (!response.data || !response.data.d || response.data.d.length === 0) {
            console.log('❌ لم يتم العثور على أي نتائج في الكلود لهذه التسمية!');
            return null;
        }

        // أخذ أول نتيجة تطلع (النتيجة الأدق دايماً)
        const firstResult = response.data.d[0];
        
        const title = firstResult.l; // الاسم (Label)
        const imdbId = firstResult.id; // الـ ID مالت الفيلم أو المسلسل (مثل tt0903747)
        const year = firstResult.y || new Date().getFullYear(); // السنة
        const categoryType = firstResult.qid || 'movie'; // نوع العمل (movie أو tvSeries)
        
        // لقط البوستر إذا متوفر بـ الأحجام الكاملة
        const imgUrl = firstResult.i ? firstResult.i.imageUrl : null;

        console.log(`✅ لقيت العمل: ${title} (${year}) | النوع: ${categoryType}`);
        
        return {
            id: imdbId, // الـ ID النقي مالت IMDb علمود الحرامي GU يشتغل بيه فوراً
            titleAr: title,
            originalTitle: title,
            year: year,
            category: categoryType === 'tvSeries' ? 'مسلسل' : 'أكشن',
            poster: imgUrl,
            backdrop: imgUrl,
            rating: "8.5", // افتراضي
            duration: categoryType === 'tvSeries' ? "المواسم كاملة" : "120 دقيقة",
            description: `عمل فخم تم التقاطه تلقائياً من الويب لـ ${title}. جاهز للسحب والنبش عبر بوت GU.`,
            voteCount: 500
        };
    } catch (error) {
        console.error(`❌ فشل سحب البيانات من السيرفر المفتوح:`, error.message);
        return null;
    }
}



// ========== إضافة فيلم إلى Supabase ==========
async function addMovieToSupabase(movieData) {
    // استخدمنا الـ upsert علمود إذا الفيلم موجود يسوي تحديث وما يضرب إيرور مفتاح مكرر
    const { data, error } = await supabase
        .from('movies')
        .upsert([{
            id: movieData.id,
            title_ar: movieData.titleAr,
            original_title: movieData.originalTitle,
            year: movieData.year,
            category: movieData.category,
            poster: movieData.poster,
            backdrop: movieData.backdrop,
            rating: movieData.rating,
            duration: movieData.duration,
            description: movieData.description,
            vote_count: movieData.voteCount,
            status: 'pending', // السلاح السري: نخليه pending علمود بوت GU يعرف إنه يحتاج روابط! 😉
            created_at: new Date().toISOString()
        }], { onConflict: 'id' })
        .select();
    
    if (error) throw error;
    return data[0];
}

// ========== التشغيل الرئيسي (سطر الأوامر المعدل) ==========
async function main() {
    const args = process.argv.slice(2);
    const command = args[0];
    const value = args.slice(1).join(' '); // نجمع اسم الفيلم لو بيه فراغات مثل Breaking Bad
    
    if (!command || command !== 'search') {
        console.log(`
📋 استخدام البوت GP المطور (Web Scraper) 🕷️:

   node bot-gp.js search <اسم الفيلم أو المسلسل> - جلب وضخ داتا من الويب فوراً
        `);
        return;
    }
    
    await authenticateBot();
    
    if (!value) {
        console.log('❌ الرجاء إدخال اسم العمل للبحث عنه');
        return;
    }
    
    const movieData = await scrapeMovieFromWeb(value);
    if (movieData) {
        const result = await addMovieToSupabase(movieData);
        console.log(`✅ تم ضخ العمل بنجاح بالداتابيس: ${result.title_ar} | ID: ${result.id} | الحالة: Pending 📁`);
    } else {
        console.log('❌ فشل سحب وضخ بيانات العمل');
    }
}

main().catch(console.error);
