@echo off
cd /d "%~dp0"
node backup-db.mjs
echo.
echo Backup selesai. File ada di folder backups.
pause
