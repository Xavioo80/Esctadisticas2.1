@echo off
title Servidor Laravel - Estadisticas (Red Local)
cd /d "%~dp0"

echo ======================================================================
echo           INICIANDO SISTEMA DE ESTADISTICAS (RED LOCAL)
echo ======================================================================
echo  Tu IP Estatica : 192.168.0.74
echo  Puerto         : 8000
echo.
echo  Las demas computadoras deben ingresar a:
echo  --^> http://192.168.0.74:8000
echo ======================================================================
echo.

:: Inicia Laravel escuchando en todas las interfaces de red
php artisan serve --host=0.0.0.0 --port=8000
pause
