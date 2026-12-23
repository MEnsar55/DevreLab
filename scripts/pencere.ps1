# Test yardımcısı: verilen sürecin Aç/Kaydet penceresini doldurur ya da kapatır (odak gerektirmez)
param([int]$Surec, [string]$Yol, [switch]$Vazgec)
$ErrorActionPreference = 'Stop'; [Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$A = [Windows.Automation.AutomationElement]; $T = [Windows.Automation.TreeScope]
function Kosul($p, $v) { New-Object Windows.Automation.PropertyCondition($p, $v) }
$sinif = New-Object Windows.Automation.AndCondition((Kosul $A::ProcessIdProperty $Surec), (Kosul $A::ClassNameProperty '#32770'))
$son = (Get-Date).AddSeconds(12); $d = $null
while (-not $d -and (Get-Date) -lt $son) { $d = $A::RootElement.FindFirst($T::Descendants, $sinif); if (-not $d) { Start-Sleep -Milliseconds 150 } }
if (-not $d) { 'PENCERE YOK'; exit 1 }
Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, string l); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, System.Text.StringBuilder l); [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, int m, IntPtr w, IntPtr l);'
$e = $null; $edit = Kosul $A::ClassNameProperty 'Edit'
# kutular pencereden sonra oluşur: 1001 = Kaydet, 1148 = Aç
while (-not $e -and (Get-Date) -lt $son) {
  Start-Sleep -Milliseconds 250
  foreach ($x in $d.FindAll($T::Descendants, $edit)) { if (-not $e -and $x.Current.AutomationId -in '1001', '1148') { $e = $x } }
}
if (-not $e) { 'KUTU YOK: ' + $d.Current.Name; exit 1 }
$h = [IntPtr]$e.Current.NativeWindowHandle; $m = New-Object Text.StringBuilder 1024; [void][W.U]::SendMessage($h, 0x0D, [IntPtr]1024, $m); "$($d.Current.Name)|$m"
if (-not $Vazgec) { [void][W.U]::SendMessage($h, 0x0C, [IntPtr]::Zero, $Yol); Start-Sleep -Milliseconds 250 }
[void][W.U]::PostMessage([IntPtr]$d.Current.NativeWindowHandle, 0x111, [IntPtr]$(if ($Vazgec) { 2 } else { 1 }), [IntPtr]::Zero)
