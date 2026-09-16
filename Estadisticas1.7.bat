@echo off
title Servidor Estadisticas 1.7 - Red Local
cd /D "%~dp0"

echo ================================================================
echo           SISTEMA ESTADISTICAS 1.7 - RED LOCAL
echo ================================================================
echo.
echo   [1] Acceso desde esta PC:
echo       http://127.0.0.1:8080
echo.
echo   [2] Acceso desde otras PCs de la red (Router):
echo       http://192.168.1.201:8080
echo.
echo   IMPORTANTE: 
echo   * MySQL debe estar iniciado en verde en XAMPP.
echo   * No cierres esta ventana mientras uses el sistema.
echo ================================================================
echo.

set PHP_CLI_SERVER_WORKERS=4
php artisan config:clear
php artisan route:clear
php artisan serve --host=0.0.0.0 --port=8000

pause
