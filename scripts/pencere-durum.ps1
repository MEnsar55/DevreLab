# Test yardımcısı: verilen sürecin görünür ana penceresini küçültür (6) ya da geri getirir (9)
param([int]$Surec, [int]$Komut)
Add-Type -Namespace W -Name P -MemberDefinition @'
public delegate bool F(IntPtr h, IntPtr l);
[DllImport("user32.dll")] public static extern bool EnumWindows(F f, IntPtr l);
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
[DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
[DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
[DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr h);
[DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, System.Text.StringBuilder t, int n);
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
public static IntPtr Bul(uint s) { IntPtr r = IntPtr.Zero; EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); if (p == s && IsWindowVisible(h) && GetWindowTextLength(h) > 0) { var t = new System.Text.StringBuilder(200); GetWindowText(h, t, 200); if (t.ToString().Contains("DevreLab")) { r = h; return false; } } return true; }, IntPtr.Zero); return r; }
'@
$h = [W.P]::Bul($Surec); [void][W.P]::ShowWindow($h, $Komut); Start-Sleep -Milliseconds 300; "$h kucuk=$([W.P]::IsIconic($h))"
