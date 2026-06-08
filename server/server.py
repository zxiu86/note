from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import os
from datetime import datetime

app = Flask(__name__, static_folder='../')
CORS(app)

# إعداد المسارات لمجلد data
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(os.path.dirname(BASE_DIR), 'data')

# ملفات الـ JSON
USERS_FILE = os.path.join(DATA_DIR, 'users.json')
REPORTS_FILE = os.path.join(DATA_DIR, 'reports.json')
ADMIN_FILE = os.path.join(DATA_DIR, 'admin.json')

# ========== دوال مساعدة للتعامل مع الـ JSON ==========

def load_json(filepath, default_data):
    if not os.path.exists(filepath):
        return default_data
    with open(filepath, 'r', encoding='utf-8') as f:
        return json.load(f)

def save_json(filepath, data):
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

# ========== تشغيل ملفات الموقع (Frontend) ==========

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'cine.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory(app.static_folder, path)

# ========== نظام الـ API (اللوفات مالتنا) ==========

# 1. جلب بيانات المستخدم أو إنشاء جديد
@app.route('/api/user', methods=['POST'])
def get_or_create_user():
    data = request.json
    zid = data.get('zid')
    users_data = load_json(USERS_FILE, {"users": [], "totalUsers": 0})
    
    # البحث عن المستخدم
    user = next((u for u in users_data['users'] if u['zid'] == zid), None)
    
    if not user:
        user = {
            "zid": zid,
            "name": data.get('name', 'Guest'),
            "joined": datetime.now().isoformat(),
            "watchTime": 0,
            "status": "active"
        }
        users_data['users'].append(user)
        users_data['totalUsers'] = len(users_data['users'])
        save_json(USERS_FILE, users_data)
        
    return jsonify(user)

# 2. تحديث وقت المشاهدة
@app.route('/api/update_time', methods=['POST'])
def update_time():
    data = request.json
    zid = data.get('zid')
    users_data = load_json(USERS_FILE, {"users": []})
    
    for u in users_data['users']:
        if u['zid'] == zid:
            u['watchTime'] += 1 # إضافة دقيقة مثلاً
            u['lastActive'] = datetime.now().isoformat()
            break
            
    save_json(USERS_FILE, users_data)
    return jsonify({"success": True})

# 3. إرسال بلاغ عن رابط معطل
@app.route('/api/report', methods=['POST'])
def add_report():
    report = request.json
    reports_data = load_json(REPORTS_FILE, {"reports": [], "totalReports": 0})
    
    report['id'] = int(datetime.now().timestamp() * 1000)
    report['status'] = 'new'
    reports_data['reports'].append(report)
    reports_data['totalReports'] = len(reports_data['reports'])
    
    save_json(REPORTS_FILE, reports_data)
    return jsonify({"success": True})

# 4. إحصائيات الأدمن (لزيزو فقط)
@app.route('/api/admin/stats')
def get_stats():
    users_data = load_json(USERS_FILE, {"users": []})
    reports_data = load_json(REPORTS_FILE, {"reports": []})
    
    return jsonify({
        "totalUsers": len(users_data['users']),
        "totalReports": len(reports_data['reports']),
        "activeUsers": users_data['users'][:5] # عرض آخر 5 مستخدمين
    })

if __name__ == '__main__':
    print("🚀 CINE LINK Server is running on http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)

