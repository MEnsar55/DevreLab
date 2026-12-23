// Testler için arduino-cli taklidi: çağrıları kaydeder, gerçek aracın çıktısına benzer satırlar yazar. Hiçbir şey indirmez ya da kart yazmaz.
use std::{env, fs, io::Write, path::PathBuf, process::exit, thread::sleep, time::Duration};
fn main() {
    let a: Vec<String> = env::args().skip(1).collect(); let k = env::current_exe().unwrap().parent().unwrap().to_path_buf(); let var = |s: &str| a.iter().any(|x| x == s);
    writeln!(fs::OpenOptions::new().create(true).append(true).open(k.join("cagri.txt")).unwrap(), "{}", a.join("|")).unwrap();
    if var("lib") && var("update-index") { fs::create_dir_all(k.join("data")).unwrap(); fs::write(k.join("data/library_index.json"), "{}").unwrap(); println!("Downloading index: library_index.tar.bz2 downloaded"); }
    else if var("lib") { let i = a.iter().position(|x| x == "install").unwrap(); for l in &a[i + 1..] { fs::create_dir_all(k.join("kutuphane/libraries").join(l.replace(' ', "_"))).unwrap(); println!("Installed {l}@1.0.0"); } }
    else if var("compile") {
        let t = PathBuf::from(a.last().unwrap()).join("taslak.ino"); let s = fs::read_to_string(&t).unwrap();
        if s.contains("YAVAS") { println!("Compiling sketch..."); sleep(Duration::from_secs(40)); }
        if s.contains("ledcSetup") { eprintln!("{}: In function 'void setup()':\n{0}:2:3: error: 'ledcSetup' was not declared in this scope\n    2 |   ledcSetup(0, 5000, 8);\n\nError during build: exit status 1", t.display()); exit(1); }
        println!("Sketch uses 280012 bytes (21%) of program storage space. Maximum is 1310720 bytes.");
    } else if var("upload") { for y in [10, 55, 100] { println!("Writing at 0x{:08x}... ({y} %)", y * 1000); sleep(Duration::from_millis(150)); } if fs::read_to_string(k.join("taslak/taslak.ino")).unwrap().contains("KOPUK") { eprintln!("Error: open failed"); exit(1); } }
}
