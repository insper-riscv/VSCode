// Programa da depuração em Rust: função, console e arquivo do computador.
#![no_std]
#![no_main]

use core::ffi::{CStr, c_char, c_void};
use core::hint::black_box;
use rv32_runtime::{entry, prelude::*};

unsafe extern "C" {
    fn fopen(path: *const c_char, mode: *const c_char) -> *mut c_void;
    fn fgets(buffer: *mut c_char, size: i32, file: *mut c_void) -> *mut c_char;
    fn fclose(file: *mut c_void) -> i32;
}

entry!(main);

fn square(value: i32) -> i32 {
    let squared = value * value;
    let copy = black_box(squared); // PARADA
    copy
}

fn read_host_file() -> String {
    let mut line = [0_u8; 32];
    // SAFETY: os caminhos são constantes e `fgets` não passa do tamanho dado.
    unsafe {
        let file = fopen(c"input.txt".as_ptr(), c"r".as_ptr());
        if !file.is_null() {
            fgets(line.as_mut_ptr().cast(), 32, file);
            fclose(file);
        }
    }
    let text = CStr::from_bytes_until_nul(&line).unwrap_or(c"");
    String::from_utf8_lossy(text.to_bytes()).into_owned()
}

fn main() {
    let result = square(7);
    println!("result {}", result);
    let text = read_host_file();
    print!("read {}", text); // PARADA
}
