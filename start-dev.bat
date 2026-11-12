@echo off
start "backend" cmd /k "cd /d C:\laragon\www\HealthSync\backend && php artisan serve --host=0.0.0.0 --port=8000"
timeout /t 2 /nobreak >nul
start "mobile" cmd /k "cd /d C:\laragon\www\HealthSync\mobile && npx expo start -c"
exit
