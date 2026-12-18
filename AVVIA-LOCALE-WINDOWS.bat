@echo off
cd /d "%~dp0"
echo Avvio sito Nunki su http://localhost:8000
echo Per fermare il server premi CTRL+C in questa finestra.
py -m http.server 8000
if errorlevel 1 (
  echo.
  echo Il comando py non e' disponibile. Prova a installare Python oppure usa: python -m http.server 8000
  pause
)
