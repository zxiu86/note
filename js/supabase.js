/**
 * Supabase Client - CINE LINK
 * الإصدار: 2.0 (JWT Mode)
 */

// ========== التكوين ==========
const SUPABASE_URL = 'https://azvjyppzvzibvjjubjhs.supabase.co';     // ضع رابط مشروعك
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6dmp5cHB6dnppYnZqanViamhzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA1NjkyMDAsImV4cCI6MjA5NjE0NTIwMH0.V0nXSSK5Z_4f_8iYqF_Sq_tqTmiVAWighhvXO7lc3Bs';                   // ضع مفتاح anon key

// ========== الحالة ==========
let supabaseClient = null;
let currentSession = null;

// ========== تهيئة العميل ==========
async function initSupabase() {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    
    // استعادة الجلسة المحفوظة
    const savedSession = localStorage.getItem('supabase_session');
    if (savedSession) {
        const session = JSON.parse(savedSession);
        await client.auth.setSession(session);
        currentSession = session;
    }
    
    return client;
}

async function getSupabase() {
    if (!supabaseClient) {
        supabaseClient = await initSupabase();
    }
    return supabaseClient;
}

// ========== إدارة JWT ==========
async function signInWithEmail(email, password) {
    const supabase = await getSupabase();
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
    });
    if (error) throw error;
    
    currentSession = data.session;
    localStorage.setItem('supabase_session', JSON.stringify(currentSession));
    return currentSession;
}

async function signUp(email, password, userData) {
    const supabase = await getSupabase();
    const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: { data: userData }
    });
    if (error) throw error;
    return data;
}

async function signOut() {
    const supabase = await getSupabase();
    await supabase.auth.signOut();
    currentSession = null;
    localStorage.removeItem('supabase_session');
}

function getCurrentJWT() {
    if (currentSession) return currentSession.access_token;
    const saved = localStorage.getItem('supabase_session');
    if (saved) {
        currentSession = JSON.parse(saved);
        return currentSession.access_token;
    }
    return null;
}

function getAuthHeaders() {
    const token = getCurrentJWT();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

// ========== دوال قاعدة البيانات ==========
const SupabaseDB = {
    // ----- القراءة (للجميع) -----
    async getMovies() {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('movies')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) return [];
        return data;
    },

    async getSeries() {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('series')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) return [];
        return data;
    },

    async getAnime() {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('anime')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) return [];
        return data;
    },

    // ----- الكتابة (تتطلب JWT) -----
    async addMovie(movie) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('movies')
            .insert([movie])
            .select();
        if (error) throw error;
        return data[0];
    },

    async updateMovie(id, updates) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('movies')
            .update(updates)
            .eq('id', id)
            .select();
        if (error) throw error;
        return data[0];
    },

    async deleteMovie(id) {
        const supabase = await getSupabase();
        const { error } = await supabase
            .from('movies')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    },

    // نفس الشيء للمسلسلات والأنمي
    async addSeries(series) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('series')
            .insert([series])
            .select();
        if (error) throw error;
        return data[0];
    },

    async updateSeries(id, updates) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('series')
            .update(updates)
            .eq('id', id)
            .select();
        if (error) throw error;
        return data[0];
    },

    async deleteSeries(id) {
        const supabase = await getSupabase();
        const { error } = await supabase
            .from('series')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    },

    async addAnime(anime) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('anime')
            .insert([anime])
            .select();
        if (error) throw error;
        return data[0];
    },

    async updateAnime(id, updates) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('anime')
            .update(updates)
            .eq('id', id)
            .select();
        if (error) throw error;
        return data[0];
    },

    async deleteAnime(id) {
        const supabase = await getSupabase();
        const { error } = await supabase
            .from('anime')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    },

    // ----- إحصائيات المشاهدة -----
    async addWatchStat(stat) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('watch_stats')
            .insert([stat])
            .select();
        if (error) throw error;
        return data[0];
    },

    async getWatchStats(contentId) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('watch_stats')
            .select('*')
            .eq('content_id', contentId);
        if (error) return [];
        return data;
    },

    // ----- المستخدمين -----
    async getUser(zid) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('zid', zid)
            .single();
        if (error) return null;
        return data;
    },

    async addUser(user) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('users')
            .insert([user])
            .select();
        if (error) throw error;
        return data[0];
    },

    async updateUser(zid, updates) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('users')
            .update(updates)
            .eq('zid', zid)
            .select();
        if (error) throw error;
        return data[0];
    },

    async isCurrentUserAdmin() {
        const token = getCurrentJWT();
        if (!token) return false;
        
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userEmail = payload.email;
        
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('users')
            .select('is_admin')
            .eq('email', userEmail)
            .single();
        
        if (error) return false;
        return data?.is_admin === true;
    },

    // ----- البلاغات -----
    async addReport(report) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('reports')
            .insert([report])
            .select();
        if (error) throw error;
        return data[0];
    },

    async getReports(status = null) {
        const supabase = await getSupabase();
        let query = supabase.from('reports').select('*');
        if (status) query = query.eq('status', status);
        const { data, error } = await query.order('created_at', { ascending: false });
        if (error) return [];
        return data;
    },

    async updateReportStatus(id, status, reply = '') {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('reports')
            .update({ status, reply, updated_at: new Date().toISOString() })
            .eq('id', id)
            .select();
        if (error) throw error;
        return data[0];
    },

    // ----- الرسائل -----
    async addMessage(message) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('messages')
            .insert([message])
            .select();
        if (error) throw error;
        return data[0];
    },

    async getMessages(userZid) {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('user_zid', userZid)
            .order('created_at', { ascending: false });
        if (error) return [];
        return data;
    },

    async markMessageRead(id) {
        const supabase = await getSupabase();
        const { error } = await supabase
            .from('messages')
            .update({ is_read: true })
            .eq('id', id);
        if (error) throw error;
        return true;
    },

    // ----- الإعلانات -----
    async getAds() {
        const supabase = await getSupabase();
        const { data, error } = await supabase
            .from('ads')
            .select('*');
        if (error) return [];
        return data;
    },

    async saveAds(ads) {
        const supabase = await getSupabase();
        for (const ad of ads) {
            const { error } = await supabase
                .from('ads')
                .upsert([ad], { onConflict: 'slot' });
            if (error) throw error;
        }
        return true;
    }
};

// ========== تصدير ==========
window.SupabaseDB = SupabaseDB;
window.getSupabase = getSupabase;
window.signInWithEmail = signInWithEmail;
window.signUp = signUp;
window.signOut = signOut;
window.getCurrentJWT = getCurrentJWT;

console.log('✅ Supabase module loaded (JWT mode)');