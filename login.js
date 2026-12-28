
"use strict";

// =====================================
// 1. KONFIGURASI SUPABASE
// =====================================

const SUPABASE_URL =
"https://trpvazwuwcvpcxuqivta.supabase.co";

const SUPABASE_ANON_KEY =
"sb_publishable_2vlKBIH5m5CopZlxZIYY4A_Ig5FT0yf";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
        auth:{
            persistSession:true,
            autoRefreshToken:true,
            detectSessionInUrl:false,
            storage:window.sessionStorage
        }
    }
);


// =====================================
// 2. ELEMENT HTML
// =====================================

const form = document.getElementById("loginForm");
const usernameEl = document.getElementById("username");
const passwordEl = document.getElementById("password");
const loginBtn = document.getElementById("loginBtn");
const messageEl = document.getElementById("message");

let sedangLogin = false;


// =====================================
// 3. PESAN
// =====================================

function pesan(teks, jenis=""){

    messageEl.textContent = teks;
    messageEl.className = "message " + jenis;

}


// =====================================
// 4. TAMPILKAN PASSWORD
// =====================================

document.getElementById("togglePassword")
.addEventListener("click",function(){

    const hidden = passwordEl.type === "password";

    passwordEl.type = hidden ? "text" : "password";

    this.textContent = hidden ? "SEMBUNYI" : "LIHAT";

});


// =====================================
// 5. CARI EMAIL DARI USERNAME
// =====================================

async function cariEmail(username){

    username = username.trim();

    if(username.includes("@")){
        return username.toLowerCase();
    }

    const {data,error} = await db.rpc(
        "get_email_by_username",
        {
            p_username:username
        }
    );

    if(error){
        throw new Error(
            "Pencarian username gagal: " + error.message
        );
    }

    if(typeof data !== "string" || !data.trim()){
        throw new Error("Username tidak ditemukan.");
    }

    return data.trim().toLowerCase();

}


// =====================================
// 6. PERIKSA PROFIL
// =====================================

async function periksaProfil(user){

    const {data,error} = await db
        .from("profiles")
        .select("id,username,full_name,role,is_active")
        .eq("id",user.id)
        .maybeSingle();

    if(error){
        throw new Error(
            "Gagal membaca profil: " + error.message
        );
    }

    if(!data){
        throw new Error("Profil tidak ditemukan.");
    }

    if(data.is_active !== true){
        throw new Error("Akun tidak aktif.");
    }

    if(!["super_admin","admin"].includes(data.role)){
        throw new Error("Role akun tidak diizinkan.");
    }

    return data;

}


// =====================================
// 7. SIMPAN INFORMASI LOGIN
// =====================================

function simpanLogin(profil){

    sessionStorage.setItem(
        "login_username",
        profil.username || ""
    );

    sessionStorage.setItem(
        "login_fullname",
        profil.full_name || ""
    );

    sessionStorage.setItem(
        "login_role",
        profil.role
    );

    sessionStorage.setItem(
        "login_status",
        "success"
    );

}


// =====================================
// 8. HAPUS INFORMASI LOGIN
// =====================================

function hapusLogin(){

    sessionStorage.removeItem("login_username");
    sessionStorage.removeItem("login_fullname");
    sessionStorage.removeItem("login_role");
    sessionStorage.removeItem("login_status");

}


// =====================================
// 9. PROSES LOGIN
// =====================================

form.addEventListener("submit",async function(e){

    e.preventDefault();

    if(sedangLogin) return;

    const username = usernameEl.value.trim();
    const password = passwordEl.value;

    if(!username || !password){
        pesan("Username dan password wajib diisi.","error");
        return;
    }

    sedangLogin = true;

    loginBtn.disabled = true;
    loginBtn.textContent = "MEMERIKSA...";

    pesan("Memeriksa username...");

    try{

        // Cari email

        const email = await cariEmail(username);

        // Login Supabase

        pesan("Memverifikasi password...");

        const {data:loginData,error:loginError} =
        await db.auth.signInWithPassword({
            email:email,
            password:password
        });

        if(loginError) throw loginError;

        if(!loginData.user){
            throw new Error("Pengguna tidak ditemukan.");
        }

        // Periksa profil

        pesan("Memeriksa hak akses...");

        const profil = await periksaProfil(loginData.user);

        // Simpan login

        simpanLogin(profil);

        pesan("LOGIN BERHASIL. Membuka halaman utama...","success");

        // Masuk halaman utama

        window.location.replace("homet.html");

    }

    catch(error){

        console.error("LOGIN ERROR:",error);

        await db.auth.signOut();

        hapusLogin();

        let pesanError = error.message || "Terjadi kesalahan.";

        if(pesanError.includes("Invalid login credentials")){
            pesanError = "Username atau password salah.";
        }

        pesan("LOGIN GAGAL: " + pesanError,"error");

    }

    finally{

        sedangLogin = false;

        loginBtn.disabled = false;
        loginBtn.textContent = "MASUK";

    }

});


// =====================================
// 10. TIDAK ADA AUTO LOGIN
// =====================================

pesan("Silakan masukkan username dan password.");
