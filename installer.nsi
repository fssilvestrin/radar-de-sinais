Unicode true
SetCompressor /SOLID lzma
!addplugindir /x86-unicode "nsis-plugins"
!include "MUI2.nsh"
!define APP "Radar de Sinais"
!define EXE "Radar de Sinais.exe"
!define AUMID "com.felipe.radardesinais"
!ifndef VER
  !define VER "0.0.0"
!endif
!define UK "Software\Microsoft\Windows\CurrentVersion\Uninstall\RadarDeSinais"
Name "${APP}"
OutFile "dist\Radar-de-Sinais-Instalador-${VER}.exe"
InstallDir "$LOCALAPPDATA\Programs\Radar de Sinais"
RequestExecutionLevel user
BrandingText "Radar de Sinais ${VER}"
VIProductVersion "${VER}.0"
VIAddVersionKey /LANG=1046 "ProductName" "${APP}"
VIAddVersionKey /LANG=1046 "FileDescription" "Instalador do Radar de Sinais"
VIAddVersionKey /LANG=1046 "FileVersion" "${VER}"
VIAddVersionKey /LANG=1046 "LegalCopyright" "Uso pessoal"
!define MUI_ICON "build\icon.ico"
!define MUI_UNICON "build\icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o Radar de Sinais agora"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"

Section "Instalar"
  nsExec::Exec 'taskkill /IM "${EXE}" /F'
  Sleep 800
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  File /r "dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortCut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  WinShell::SetLnkAUMI "$SMPROGRAMS\${APP}.lnk" "${AUMID}"
  CreateShortCut "$DESKTOP\${APP}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  WinShell::SetLnkAUMI "$DESKTOP\${APP}.lnk" "${AUMID}"
  WriteRegStr HKCU "${UK}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${UK}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${UK}" "Publisher" "Felipe"
  WriteRegStr HKCU "${UK}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UK}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${UK}" "NoModify" 1
  WriteRegDWORD HKCU "${UK}" "NoRepair" 1
SectionEnd

Function .onInstSuccess
  IfSilent 0 +2
  Exec '"$INSTDIR\${EXE}"'
FunctionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM "${EXE}" /F'
  Sleep 800
  Delete "$SMPROGRAMS\${APP}.lnk"
  Delete "$DESKTOP\${APP}.lnk"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.felipe.radardesinais"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Radar de Sinais"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UK}"
SectionEnd
