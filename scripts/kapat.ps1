# Test yardımcısı: verilen sürecin ana penceresinin X düğmesine basar. taskkill gizli iç pencereleri de kapatmaya çalıştığı için kullanıcıyı taklit etmez
param([int]$Surec)
Add-Type @"
using System; using System.Text; using System.Runtime.InteropServices;
public class X { delegate bool P(IntPtr h, IntPtr l); [DllImport("user32.dll")] static extern bool EnumWindows(P p, IntPtr l); [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n); [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
public static int Kapat(uint pid) { int n = 0; EnumWindows((h, l) => { uint q; GetWindowThreadProcessId(h, out q); var b = new StringBuilder(200); GetClassName(h, b, 200); if (q == pid && b.ToString() == "Tauri Window") { PostMessage(h, 0x112, (IntPtr)0xF060, IntPtr.Zero); n++; } return true; }, IntPtr.Zero); return n; } }
"@
[X]::Kapat($Surec)
