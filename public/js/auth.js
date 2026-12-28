(async () => {
  const pesan = document.getElementById('pesan');
  const masuk = document.getElementById('masuk');
  const { data: { session } } = await db.auth.getSession();

  if (masuk) {
    if (session) return location.replace('dashboard.html');
    masuk.onclick = async () => {
      const { error } = await db.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: location.origin + '/dashboard.html' }
      });
      if (error) pesan.textContent = 'Gagal login: ' + error.message;
    };
    return;
  }

  if (!session) {
    const gagal = new URLSearchParams(location.search).get('error_description');
    if (gagal) pesan.textContent = 'Gagal login: ' + gagal;
    else location.replace('index.html');
    return;
  }

  document.getElementById('keluar').onclick = async () => {
    await db.auth.signOut();
    location.replace('index.html');
  };

  const profil = await db.from('profiles').select('full_name, role').single();
  const kategori = await db.from('categories').select('id, name').order('id');
  if (profil.error || kategori.error) {
    pesan.textContent = 'Gagal memuat data: ' + (profil.error || kategori.error).message;
    return;
  }

  document.getElementById('nama').textContent =
    'Halo, ' + (profil.data.full_name || 'Sejawat') + ' (' + profil.data.role + ')';

  const tambah = (teks, alamat) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.textContent = teks;
    a.href = alamat;
    a.style.cssText = 'display:block;color:#f3ecdc;text-decoration:none';
    li.append(a);
    document.getElementById('kategori').append(li);
  };
  for (const k of kategori.data) tambah(k.name + ' ›', 'quiz.html?kategori=' + k.id);
  if (profil.data.role === 'admin') tambah('⚙ Kelola soal', 'admin.html');
})();
