# Installation Guide / คู่มือการติดตั้ง

## 📋 Overview / ภาพรวม

ระบบ General Ledger สามารถติดตั้งได้หลายรูปแบบ:
- Root directory (http://localhost/)
- Subdirectory (http://localhost/account/)
- Custom port (http://localhost:8000/)
- Custom domain (http://example.com/)

ระบบจะ **auto-detect base path** โดยอัตโนมัติ ไม่ต้องแก้ไข config!

---

## 🚀 Quick Installation / การติดตั้งแบบเร็ว

### 1. **Extract Files**
```bash
# Extract to web root
unzip general-ledger.zip -d /var/www/html/

# Or extract to subdirectory
unzip general-ledger.zip -d /var/www/html/account/
```

### 2. **Setup Database**
```bash
# Create database
mysql -u root -p -e "CREATE DATABASE accounting CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Import schema
mysql -u root -p accounting < database.sql
```

### 3. **Configure Environment**
```bash
# Copy environment file
cp .env.example .env

# Edit configuration
nano .env
```

Update these values:
```env
DB_HOST=localhost
DB_NAME=accounting
DB_USER=root
DB_PASS=your_password

JWT_SECRET=your_generated_secret
APP_ENV=production
APP_DEBUG=false
```

### 4. **Set Permissions**
```bash
# Set file permissions
chmod 755 api/
chmod 755 assets/
chmod 600 .env

# Create required directories
mkdir -p logs cache uploads backups temp
chmod 755 logs cache uploads backups temp
```

### 5. **Test Installation**
```bash
# Test configuration
php test_config.php

# Test database connection
php -r "require 'api/config/database.php'; \$db = new Database(); \$db->connect(); echo 'OK';"
```

### 6. **Access Application**
Open browser and navigate to:
- http://localhost/ (if installed in root)
- http://localhost/account/ (if installed in subdirectory)
- http://localhost:8000/ (if using custom port)

---

## 📁 Installation Scenarios / สถานการณ์การติดตั้ง

### Scenario 1: Root Directory
```
/var/www/html/
├── index.html
├── api/
├── assets/
└── ...

URL: http://localhost/
API: http://localhost/api/v1/
```

**No configuration needed!** ✅

---

### Scenario 2: Subdirectory
```
/var/www/html/
└── account/
    ├── index.html
    ├── api/
    ├── assets/
    └── ...

URL: http://localhost/account/
API: http://localhost/account/api/v1/
```

**No configuration needed!** ✅

---

### Scenario 3: Custom Port
```
Server running on port 8000

URL: http://localhost:8000/
API: http://localhost:8000/api/v1/
```

**No configuration needed!** ✅

---

### Scenario 4: Custom Domain
```
Domain: example.com
Document Root: /var/www/html/

URL: http://example.com/
API: http://example.com/api/v1/
```

**No configuration needed!** ✅

---

### Scenario 5: Subdomain
```
Subdomain: accounting.example.com
Document Root: /var/www/accounting/

URL: http://accounting.example.com/
API: http://accounting.example.com/api/v1/
```

**No configuration needed!** ✅

---

## 🔧 How Auto-Detection Works / การทำงานของ Auto-Detection

### Frontend (JavaScript)
```javascript
// app.js automatically detects base path
var getBasePath = function() {
  var path = window.location.pathname;
  // ... auto-detection logic ...
  return path;
};

// Examples:
// http://localhost/account/     -> basePath: /account/
// http://localhost/             -> basePath: /
// http://localhost:8000/        -> basePath: /
```

### Backend (PHP)
```php
// api/v1/index.php automatically parses REQUEST_URI
$full_path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$api_prefix = '/api/v1/';

// Extract relative path after /api/v1/
if (strpos($full_path, $api_prefix) !== false) {
    $relative = substr($full_path, strpos($full_path, $api_prefix) + strlen($api_prefix));
}
```

### Apache (.htaccess)
```apache
# api/v1/.htaccess
# No RewriteBase needed!
# Apache automatically handles the correct base path

RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.php [QSA,L]
```

---

## 🌐 Web Server Configuration / การตั้งค่า Web Server

### Apache (Recommended)
```apache
<VirtualHost *:80>
    ServerName example.com
    DocumentRoot /var/www/html

    <Directory /var/www/html>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    # Enable mod_rewrite
    <IfModule mod_rewrite.c>
        RewriteEngine On
    </IfModule>

    # PHP settings
    php_value upload_max_filesize 10M
    php_value post_max_size 10M
    php_value max_execution_time 300
</VirtualHost>
```

### Nginx
```nginx
server {
    listen 80;
    server_name example.com;
    root /var/www/html;
    index index.html;

    # Frontend (SPA)
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API
    location /api/v1/ {
        try_files $uri $uri/ /api/v1/index.php?$query_string;

        location ~ \.php$ {
            fastcgi_pass unix:/var/run/php/php8.1-fpm.sock;
            fastcgi_index index.php;
            fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
            include fastcgi_params;
        }
    }

    # Block sensitive files
    location ~ /\.(env|git|htaccess) {
        deny all;
    }

    # Static files cache
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

---

## 🔒 Security Configuration / การตั้งค่าความปลอดภัย

### 1. **File Permissions**
```bash
# Application files
find . -type f -exec chmod 644 {} \;
find . -type d -exec chmod 755 {} \;

# Sensitive files
chmod 600 .env
chmod 600 api/config/config.php

# Executable scripts
chmod 755 test_config.php

# Writable directories
chmod 755 logs cache uploads backups temp
```

### 2. **Apache Security**
```apache
# .htaccess (already included)
# - Blocks .env file
# - Blocks .git directory
# - Blocks config files
# - Disables directory listing
# - Sets security headers
```

### 3. **PHP Security**
```ini
# php.ini recommendations
expose_php = Off
display_errors = Off
log_errors = On
error_log = /var/log/php/error.log

upload_max_filesize = 10M
post_max_size = 10M
max_execution_time = 300
memory_limit = 256M

session.cookie_httponly = 1
session.cookie_secure = 1
session.use_strict_mode = 1
```

---

## 🧪 Testing Installation / การทดสอบการติดตั้ง

### 1. **Test Configuration**
```bash
php test_config.php
```

Expected output:
```
✅ Environment variables loaded
✅ Database connection successful
✅ JWT_SECRET configured
✅ Helper functions working
```

### 2. **Test API Endpoint**
```bash
# Test health check (if implemented)
curl http://localhost/api/v1/health

# Test login
curl -X POST http://localhost/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### 3. **Test Frontend**
Open browser and check:
- [ ] Page loads without errors
- [ ] Login form appears
- [ ] Can login successfully
- [ ] Dashboard displays
- [ ] API calls work

---

## 🐛 Troubleshooting / แก้ปัญหา

### Problem: 404 Not Found on API calls
```
Solution:
1. Check mod_rewrite is enabled
   sudo a2enmod rewrite
   sudo systemctl restart apache2

2. Check .htaccess is allowed
   AllowOverride All in Apache config

3. Check file permissions
   chmod 644 api/v1/.htaccess
```

### Problem: Database connection failed
```
Solution:
1. Check .env file exists and has correct values
2. Verify database exists
   mysql -u root -p -e "SHOW DATABASES;"
3. Test connection manually
   mysql -u root -p accounting
4. Check user permissions
   GRANT ALL ON accounting.* TO 'root'@'localhost';
```

### Problem: Blank page / White screen
```
Solution:
1. Check PHP error log
   tail -f /var/log/apache2/error.log
2. Enable display_errors temporarily
   ini_set('display_errors', 1);
3. Check browser console for JavaScript errors
4. Verify all files uploaded correctly
```

### Problem: API returns wrong base path
```
Solution:
1. Clear browser cache
2. Check .htaccess files are present
3. Verify REQUEST_URI in PHP
   echo $_SERVER['REQUEST_URI'];
4. Check JavaScript console for apiUrl value
   console.log(window.GLApp.apiUrl);
```

---

## 📊 System Requirements / ความต้องการของระบบ

### Minimum Requirements
- **PHP**: 7.4 or higher
- **MySQL/MariaDB**: 5.7 or higher
- **Apache**: 2.4 or higher (with mod_rewrite)
- **Disk Space**: 100 MB
- **RAM**: 512 MB

### Recommended Requirements
- **PHP**: 8.1 or higher
- **MySQL/MariaDB**: 8.0 or higher
- **Apache**: 2.4 or higher
- **Disk Space**: 1 GB
- **RAM**: 2 GB

### PHP Extensions Required
- PDO
- PDO_MySQL
- mbstring
- json
- openssl
- session

---

## 🔄 Upgrade / การอัปเกรด

### From Previous Version
```bash
# 1. Backup database
mysqldump -u root -p accounting > backup_$(date +%Y%m%d).sql

# 2. Backup files
tar -czf backup_files_$(date +%Y%m%d).tar.gz .

# 3. Extract new version
unzip general-ledger-new.zip

# 4. Copy .env file
cp backup/.env .env

# 5. Run database migrations (if any)
mysql -u root -p accounting < migrations/upgrade.sql

# 6. Clear cache
rm -rf cache/*

# 7. Test
php test_config.php
```

---

## 📚 Additional Resources / แหล่งข้อมูลเพิ่มเติม

- **CONFIG_GUIDE.md** - Configuration guide
- **README.md** - Project overview
- **FEATURES_COMPLETE.md** - Feature list
- **CHANGELOG.md** - Version history

---

## ✅ Installation Checklist / รายการตรวจสอบการติดตั้ง

- [ ] Files extracted to web directory
- [ ] Database created and imported
- [ ] .env file configured
- [ ] File permissions set
- [ ] Required directories created
- [ ] Apache mod_rewrite enabled
- [ ] PHP extensions installed
- [ ] Configuration tested
- [ ] Database connection tested
- [ ] Application accessible in browser
- [ ] Login works
- [ ] API calls work
- [ ] No errors in logs

---

**Installation Complete!** 🎉

Your General Ledger System is ready to use at any URL without configuration changes!

---

**Last Updated**: October 17, 2025
**Version**: 2.1.0
**Auto-Detection**: Enabled ✅
