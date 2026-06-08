/**
 * GU Bot - سحب روابط المشاهدة وإضافة المحتوى الكامل
 * يجلب الروابط من سيرفرات حقيقية (يدعم مصادر متعددة)
 */

const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');

// ========== التكوين ==========
const SUPABASE_URL = 'https://azvjyppzvzibvjjubjhs.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6dmp5cHB6dnppYnZqanViamhzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA1NjkyMDAsImV4cCI6MjA5NjE0NTIwMH0.V0nXSSK5Z_4f_8iYqF_Sq_tqTmiVAWighhvXO7lc3Bs';

const BOT_EMAIL = 'bot8811@gmail.com';
const BOT_PASSWORD = 'gpgu7711';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ========== مصادقة البوت ==========
async function authenticateBot() {
    console.log('🤖 تسجيل دخول البوت GU...');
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

// ========== مصادر روابط المشاهدة ==========

// المصدر 1: رابط مباشر من سيرفرك الخاص
async function fetchDirectServerLink(contentId, contentType) {
    // يمكنك تعديل هذا الرابط حسب هيكل سيرفراتك
    return `https://your-server.com/watch/${contentType}/${contentId}`;
}

// المصدر 2: من API خارجي (مثال: VidSrc, 2Embed, إلخ)
async function fetchFromVidSrc(contentId, contentType) {
    try {
        const url = `https://vidsrc.to/embed/${contentType}/${contentId}`;
        // التحقق من صحة الرابط
        const response = await axios.head(url, { timeout: 5000 });
        if (response.status === 200) return url;
    } catch (error) {
        console.log(`⚠️ VidSrc غير متاح للمحتوى ${contentId}`);
    }
    return null;
}

// المصدر 3: من 2Embed
async function fetchFrom2Embed(contentId, contentType) {
    try {
        const url = `https://www.2embed.cc/embed/${contentType}/${contentId}`;
        const response = await axios.head(url, { timeout: 5000 });
        if (response.status === 200) return url;
    } catch (error) {
        console.log(`⚠️ 2Embed غير متاح للمحتوى ${contentId}`);
    }
    return null;
}

// المصدر 4: من SuperEmbed
async function fetchFromSuperEmbed(contentId, contentType) {
    try {
        const url = `https://superembed.stream/${contentType}/${contentId}`;
        const response = await axios.head(url, { timeout: 5000 });
        if (response.status === 200) return url;
    } catch (error) {
        console.log(`⚠️ SuperEmbed غير متاح للمحتوى ${contentId}`);
    }
    return null;
}

// ========== الحصول على روابط المشاهدة (تلقائي من عدة مصادر) ==========
async function fetchWatchLinks(contentId, contentType) {
    console.log(`🔍 جلب روابط للمحتوى ${contentId} (${contentType})...`);
    
    const sources = [
        fetchDirectServerLink,
        fetchFromVidSrc,
        fetchFrom2Embed,
        fetchFromSuperEmbed
    ];
    
    let link1 = null;
    let link2 = null;
    
    for (const source of sources) {
        const link = await source(contentId, contentType);
        if (link && !link1) {
            link1 = link;
            console.log(`   ✅ الرابط 1: ${link1}`);
        } else if (link && !link2) {
            link2 = link;
            console.log(`   ✅ الرابط 2: ${link2}`);
            break;
        }
    }
    
    if (!link1 && !link2) {
        console.log(`   ⚠️ لم يتم العثور على روابط للمحتوى ${contentId}`);
    }
    
    return { watchLink1: link1, watchLink2: link2 };
}

// ========== جلب بيانات فيلم من TMDB (للحصول على التفاصيل الكاملة) ==========
const TMDB_API_KEY = 'your-tmdb-api-key';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

async function fetchMovieDetails(tmdbId) {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/${tmdbId}`, {
        params: { api_key: TMDB_API_KEY, language: 'ar' }
    });
    return response.data;
}

async function fetchSeriesDetails(tmdbId) {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/${tmdbId}`, {
        params: { api_key: TMDB_API_KEY, language: 'ar' }
    });
    return response.data;
}

// ========== إضافة فيلم كامل (مع روابط) إلى Supabase ==========
async function addFullMovieToSupabase(tmdbId) {
    console.log(`📥 جلب بيانات الفيلم ID: ${tmdbId}`);
    
    // 1. جلب البيانات من TMDB
    const tmdbData = await fetchMovieDetails(tmdbId);
    if (!tmdbData) {
        console.log('❌ فشل جلب بيانات TMDB');
        return null;
    }
    
    // 2. جلب روابط المشاهدة
    const { watchLink1, watchLink2 } = await fetchWatchLinks(tmdbId, 'movie');
    
    // 3. تحويل التصنيف إلى العربية
    const categoryMap = {
        'Action': 'أكشن', 'Adventure': 'مغامرة', 'Comedy': 'كوميدي',
        'Crime': 'جريمة', 'Drama': 'دراما', 'Fantasy': 'خيال',
        'Horror': 'رعب', 'Romance': 'رومانسي', 'Science Fiction': 'خيال علمي',
        'Thriller': 'تشويق وإثارة'
    };
    const categoryAr = categoryMap[tmdbData.genres[0]?.name] || 'أكشن';
    
    // 4. حفظ في Supabase
    const movieData = {
        id: tmdbData.id,
        title_ar: tmdbData.title,
        original_title: tmdbData.original_title,
        year: new Date(tmdbData.release_date).getFullYear(),
        category: categoryAr,
        poster: tmdbData.poster_path ? `${TMDB_IMAGE_BASE}${tmdbData.poster_path}` : null,
        backdrop: tmdbData.backdrop_path ? `${TMDB_IMAGE_BASE}${tmdbData.backdrop_path}` : null,
        rating: tmdbData.vote_average.toFixed(1),
        duration: `${tmdbData.runtime} دقيقة`,
        watch_link1: watchLink1,
        watch_link2: watchLink2,
        description: tmdbData.overview,
        release_date: tmdbData.release_date,
        vote_count: tmdbData.vote_count,
        created_at: new Date().toISOString()
    };
    
    const { data, error } = await supabase
        .from('movies')
        .upsert([movieData], { onConflict: 'id' })
        .select();
    
    if (error) throw error;
    console.log(`✅ تم إضافة الفيلم: ${tmdbData.title}`);
    return data[0];
}

// ========== إضافة مسلسل كامل (مع روابط) إلى Supabase ==========
async function addFullSeriesToSupabase(tmdbId) {
    console.log(`📥 جلب بيانات المسلسل ID: ${tmdbId}`);
    
    const tmdbData = await fetchSeriesDetails(tmdbId);
    if (!tmdbData) {
        console.log('❌ فشل جلب بيانات TMDB');
        return null;
    }
    
    // جلب روابط المشاهدة (للمسلسل ككل، يمكن أن تكون صفحة الموسم الأول)
    const { watchLink1, watchLink2 } = await fetchWatchLinks(tmdbId, 'tv');
    
    const categoryMap = {
        'Action': 'أكشن', 'Drama': 'دراما', 'Comedy': 'كوميدي',
        'Crime': 'جريمة', 'Mystery': 'غموض', 'Sci-Fi': 'خيال علمي'
    };
    const categoryAr = categoryMap[tmdbData.genres[0]?.name] || 'دراما';
    
    // حساب عدد الحلقات
    let totalEpisodes = 0;
    if (tmdbData.seasons) {
        totalEpisodes = tmdbData.seasons.reduce((sum, s) => sum + (s.episode_count || 0), 0);
    }
    
    const seriesData = {
        id: tmdbData.id,
        title_ar: tmdbData.name,
        original_title: tmdbData.original_name,
        year: new Date(tmdbData.first_air_date).getFullYear(),
        category: categoryAr,
        poster: tmdbData.poster_path ? `${TMDB_IMAGE_BASE}${tmdbData.poster_path}` : null,
        backdrop: tmdbData.backdrop_path ? `${TMDB_IMAGE_BASE}${tmdbData.backdrop_path}` : null,
        rating: tmdbData.vote_average.toFixed(1),
        episodes: `${totalEpisodes} حلقة`,
        seasons: tmdbData.number_of_seasons,
        watch_link1: watchLink1,
        watch_link2: watchLink2,
        description: tmdbData.overview,
        status: tmdbData.status,
        vote_count: tmdbData.vote_count,
        created_at: new Date().toISOString()
    };
    
    const { data, error } = await supabase
        .from('series')
        .upsert([seriesData], { onConflict: 'id' })
        .select();
    
    if (error) throw error;
    console.log(`✅ تم إضافة المسلسل: ${tmdbData.name}`);
    return data[0];
}

// ========== إضافة حلقة فردية (للمسلسلات) ==========
async function addEpisodeToSeries(seriesId, seasonNumber, episodeNumber, episodeData) {
    const { watchLink1, watchLink2 } = await fetchWatchLinks(`${seriesId}-S${seasonNumber}E${episodeNumber}`, 'episode');
    
    // يمكن إضافة جدول episodes منفصل في Supabase
    const episode = {
        id: `${seriesId}_${seasonNumber}_${episodeNumber}`,
        series_id: seriesId,
        season: seasonNumber,
        episode: episodeNumber,
        title: episodeData.name,
        description: episodeData.overview,
        still_path: episodeData.still_path,
        watch_link1: watchLink1,
        watch_link2: watchLink2,
        air_date: episodeData.air_date
    };
    
    // هنا نفترض وجود جدول episodes
    const { data, error } = await supabase
        .from('episodes')
        .upsert([episode], { onConflict: 'id' })
        .select();
    
    if (error) throw error;
    console.log(`✅ تم إضافة الحلقة S${seasonNumber}E${episodeNumber}`);
    return data[0];
}

// ========== التشغيل الرئيسي ==========
async function main() {
    const args = process.argv.slice(2);
    const command = args[0];
    const value = args[1];
    
    if (!command) {
        console.log(`
📋 استخدام البوت GU:

   node bot-gu.js movie <tmdb_id>         - إضافة فيلم كامل (بيانات + روابط)
   node bot-gu.js series <tmdb_id>        - إضافة مسلسل كامل (بيانات + روابط)
   node bot-gu.js refresh-movie <id>      - تحديث روابط فيلم موجود
   node bot-gu.js refresh-series <id>     - تحديث روابط مسلسل موجود
        `);
        return;
    }
    
    const token = await authenticateBot();
    
    switch (command) {
        case 'movie':
            if (!value) {
                console.log('❌ الرجاء إدخال TMDB ID');
                return;
            }
            await addFullMovieToSupabase(parseInt(value));
            break;
            
        case 'series':
            if (!value) {
                console.log('❌ الرجاء إدخال TMDB ID');
                return;
            }
            await addFullSeriesToSupabase(parseInt(value));
            break;
            
        case 'refresh-movie':
            if (!value) {
                console.log('❌ الرجاء إدخال ID الفيلم');
                return;
            }
            // تحديث الروابط فقط بدون تغيير البيانات
            const { watchLink1, watchLink2 } = await fetchWatchLinks(value, 'movie');
            const { error } = await supabase
                .from('movies')
                .update({ watch_link1, watch_link2, updated_at: new Date().toISOString() })
                .eq('id', value);
            if (error) throw error;
            console.log(`✅ تم تحديث روابط الفيلم ${value}`);
            break;
            
        default:
            console.log('❌ أمر غير معروف');
    }
}

main().catch(console.error);