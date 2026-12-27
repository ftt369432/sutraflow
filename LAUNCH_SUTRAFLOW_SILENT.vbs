' Silent 1-click launcher for SutraFlow Sovereign Desktop (zero CMD windows)
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
appDir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = appDir
shell.Run "node scripts/electron-dev.cjs", 0, False
