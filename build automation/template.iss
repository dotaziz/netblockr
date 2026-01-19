; Inno Setup Script Template
[Setup]
AppName=NetBlockr
AppPublisher=dotaziz
AppCopyright=© 2026 dotaziz
AppVersion=1.0.0
DefaultDirName={commonpf}\netblockr
DefaultGroupName=NetBlockr
OutputBaseFilename=netblockr-Windows64_Installer
OutputDir=../Output
Compression=lzma
SolidCompression=yes
DisableDirPage=no
SetupIconFile=..\resources\icons\favicon.ico

[Files]
Source: "..\dist\netblockr\netblockr-win_x64.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist\netblockr\resources.neu"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\resources\icons\favicon.ico"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\NetBlockr"; Filename: "{app}\netblockr-win_x64.exe"; IconFilename: "{app}\favicon.ico"
Name: "{commondesktop}\NetBlockr"; Filename: "{app}\netblockr-win_x64.exe"; IconFilename: "{app}\favicon.ico"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Create a &desktop shortcut"; GroupDescription: "Additional icons:" 
