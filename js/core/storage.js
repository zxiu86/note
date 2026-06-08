/**
 * storage.js - Unified Storage Manager
 * الإصدار: 4.0 (Supabase + JWT)
 */

// ========== Storage - بيانات المستخدم ==========
const Storage = {
    generateZID() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let id = '';
        for (let i = 0; i < 16; i++) {
            id += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return 'ZID-' + id;
    },

    saveUser(username) {
        localStorage.setItem('cine_user', username);
        if (!localStorage.getItem('cine_zid')) {
            localStorage.setItem('cine_zid', this.generateZID());
        }
    },

    getUser() {
        return localStorage.getItem('cine_user');
    },

    getZID() {
        return localStorage.getItem('cine_zid');
    },

    saveAvatar(avatarUrl) {
        localStorage.setItem('cine_avatar', avatarUrl);
    },

    getAvatar() {
        return localStorage.getItem('cine_avatar');
    },

    // My List (تبقى محلية)
    saveMyList(list) {
        localStorage.setItem('cine_mylist', JSON.stringify(list));
    },

    getMyList() {
        const data = localStorage.getItem('cine_mylist');
        return data ? JSON.parse(data) : [];
    },

    addToMyList(item) {
        const list = this.getMyList();
        if (!list.some(i => i.id === item.id)) {
            list.push(item);
            this.saveMyList(list);
            return true;
        }
        return false;
    },

    removeFromMyList(id) {
        const list = this.getMyList();
        this.saveMyList(list.filter(i => i.id !== id));
    },

    isInMyList(id) {
        return this.getMyList().some(i => i.id === id);
    },

    // Admin
    setAdminZID(zid) {
        localStorage.setItem('admin_zid', zid);
    },

    getAdminZID() {
        return localStorage.getItem('admin_zid');
    },

    isAdmin() {
        const myZID = this.getZID();
        const adminZID = this.getAdminZID();
        const username = this.getUser();
        return (myZID === adminZID && username && username.toLowerCase() === 'zizo');
    },

    clearUser() {
        localStorage.removeItem('cine_user');
        localStorage.removeItem('cine_zid');
        localStorage.removeItem('cine_avatar');
        localStorage.removeItem('cine_mylist');
        localStorage.removeItem('admin_zid');
    },

    clearAll() {
        localStorage.clear();
    }
};

// ========== Content Manager مع Supabase ==========
const ContentManager = {
    // تحويل الصيغ
    _toLocalFormat(items, type) {
        const typeMap = {
            movies: { key: 'duration' },
            series: { key: 'episodes' },
            anime: { key: 'episodes' }
        };
        return items.map(item => ({
            id: item.id,
            titleAr: item.title_ar,
            year: item.year,
            category: item.category,
            poster: item.poster,
            rating: item.rating,
            [typeMap[type]?.key]: item.duration || item.episodes,
            watchLink1: item.watch_link1,
            watchLink2: item.watch_link2,
            description: item.description,
            createdAt: item.created_at
        }));
    },

    _toSupabaseFormat(item, type) {
        const typeMap = {
            movies: { duration: item.duration },
            series: { episodes: item.episodes },
            anime: { episodes: item.episodes }
        };
        return {
            id: item.id,
            title_ar: item.titleAr,
            year: item.year,
            category: item.category,
            poster: item.poster,
            rating: item.rating,
            ...(typeMap[type] || {}),
            watch_link1: item.watchLink1,
            watch_link2: item.watchLink2,
            description: item.description,
            created_at: item.createdAt || new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
    },

    // Movies
    async getMovies() {
        if (typeof SupabaseDB === 'undefined') return [];
        const data = await SupabaseDB.getMovies();
        return this._toLocalFormat(data, 'movies');
    },

    async addMovie(item) {
        if (typeof SupabaseDB === 'undefined') return null;
        const newId = Date.now() + Math.floor(Math.random() * 1000);
        const supabaseItem = this._toSupabaseFormat({ ...item, id: newId }, 'movies');
        const result = await SupabaseDB.addMovie(supabaseItem);
        await this._syncToGlobal();
        return result ? this._toLocalFormat([result], 'movies')[0] : null;
    },

    async updateMovie(id, updates) {
        if (typeof SupabaseDB === 'undefined') return null;
        const supabaseUpdates = this._toSupabaseFormat({ ...updates, id }, 'movies');
        const result = await SupabaseDB.updateMovie(id, supabaseUpdates);
        await this._syncToGlobal();
        return result;
    },

    async deleteMovie(id) {
        if (typeof SupabaseDB === 'undefined') return false;
        await SupabaseDB.deleteMovie(id);
        await this._syncToGlobal();
        return true;
    },

    // Series
    async getSeries() {
        if (typeof SupabaseDB === 'undefined') return [];
        const data = await SupabaseDB.getSeries();
        return this._toLocalFormat(data, 'series');
    },

    async addSeries(item) {
        if (typeof SupabaseDB === 'undefined') return null;
        const newId = Date.now() + Math.floor(Math.random() * 1000);
        const supabaseItem = this._toSupabaseFormat({ ...item, id: newId }, 'series');
        const result = await SupabaseDB.addSeries(supabaseItem);
        await this._syncToGlobal();
        return result ? this._toLocalFormat([result], 'series')[0] : null;
    },

    async updateSeries(id, updates) {
        if (typeof SupabaseDB === 'undefined') return null;
        const supabaseUpdates = this._toSupabaseFormat({ ...updates, id }, 'series');
        const result = await SupabaseDB.updateSeries(id, supabaseUpdates);
        await this._syncToGlobal();
        return result;
    },

    async deleteSeries(id) {
        if (typeof SupabaseDB === 'undefined') return false;
        await SupabaseDB.deleteSeries(id);
        await this._syncToGlobal();
        return true;
    },

    // Anime
    async getAnime() {
        if (typeof SupabaseDB === 'undefined') return [];
        const data = await SupabaseDB.getAnime();
        return this._toLocalFormat(data, 'anime');
    },

    async addAnime(item) {
        if (typeof SupabaseDB === 'undefined') return null;
        const newId = Date.now() + Math.floor(Math.random() * 1000);
        const supabaseItem = this._toSupabaseFormat({ ...item, id: newId }, 'anime');
        const result = await SupabaseDB.addAnime(supabaseItem);
        await this._syncToGlobal();
        return result ? this._toLocalFormat([result], 'anime')[0] : null;
    },

    async updateAnime(id, updates) {
        if (typeof SupabaseDB === 'undefined') return null;
        const supabaseUpdates = this._toSupabaseFormat({ ...updates, id }, 'anime');
        const result = await SupabaseDB.updateAnime(id, supabaseUpdates);
        await this._syncToGlobal();
        return result;
    },

    async deleteAnime(id) {
        if (typeof SupabaseDB === 'undefined') return false;
        await SupabaseDB.deleteAnime(id);
        await this._syncToGlobal();
        return true;
    },

    // Generic
    async getAllByType(type) {
        if (type === 'movies') return this.getMovies();
        if (type === 'series') return this.getSeries();
        if (type === 'anime') return this.getAnime();
        return [];
    },

    async addContent(type, item) {
        if (type === 'movies') return this.addMovie(item);
        if (type === 'series') return this.addSeries(item);
        if (type === 'anime') return this.addAnime(item);
        return null;
    },

    async updateContent(type, id, updates) {
        if (type === 'movies') return this.updateMovie(id, updates);
        if (type === 'series') return this.updateSeries(id, updates);
        if (type === 'anime') return this.updateAnime(id, updates);
        return null;
    },

    async deleteContent(type, id) {
        if (type === 'movies') return this.deleteMovie(id);
        if (type === 'series') return this.deleteSeries(id);
        if (type === 'anime') return this.deleteAnime(id);
        return false;
    },

    async getItem(type, id) {
        const items = await this.getAllByType(type);
        return items.find(i => i.id == id);
    },

    async _syncToGlobal() {
        if (typeof CINE_DB !== 'undefined' && CINE_DB._refresh) {
            await CINE_DB._refresh();
        }
    },

    async initDefaultData() {
        const movies = await this.getMovies();
        if (movies.length === 0) {
            console.log('📦 قاعدة البيانات فارغة، جاهزة لاستقبال المحتوى');
        }
        await this._syncToGlobal();
        console.log('✅ تم تهيئة التخزين مع Supabase');
    }
};

window.Storage = Storage;
window.ContentManager = ContentManager;

console.log('✅ Storage module loaded (Supabase mode)');