@echo off
if "%~1"=="" (
  echo Drag and drop a .docx file onto this file to convert it to PDF.
  pause
  exit /b
)
python "%~dp0docx2pdf_arabic.py" "%~1"
pause
