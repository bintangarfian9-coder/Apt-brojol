(async () => {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return;

  const daftar = document.getElementById('riwayat');
  const { data, error } = await db.from('attempts')
    .select('score, total, created_at, categories(name)')
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false })
    .limit(10);

  const tambah = (teks) => {
    const li = document.createElement('li');
    li.textContent = teks;
    daftar.append(li);
  };
  if (error) return tambah('Riwayat gagal dimuat: ' + error.message);
  if (!data.length) return tambah('Belum ada riwayat. Kerjakan satu kuis dulu.');

  for (const a of data) {
    const waktu = new Date(a.created_at)
      .toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    tambah(a.categories.name + ': ' + a.score + ' dari ' + a.total + ' · ' + waktu);
  }
})();
