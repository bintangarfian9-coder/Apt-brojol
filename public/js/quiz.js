const $ = (id) => document.getElementById(id);
const abjad = 'ABCDE';

function buat(tag, teks) {
  const el = document.createElement(tag);
  if (teks) el.textContent = teks;
  return el;
}

(async () => {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return location.replace('index.html');

  const id = Number(new URLSearchParams(location.search).get('kategori'));
  const kategori = await db.from('categories').select('name').eq('id', id).single();
  const soal = await db.from('questions').select('id, question, options')
    .eq('category_id', id).order('id');
  if (kategori.error || soal.error) return $('pesan').textContent = 'Kategori tidak bisa dimuat.';

  $('judul').textContent = kategori.data.name;
  if (!soal.data.length) {
    $('kirim').hidden = true;
    return $('pesan').textContent = 'Soal belum tersedia.';
  }

  soal.data.forEach((s, n) => {
    const kotak = buat('fieldset');
    kotak.id = 'soal' + s.id;
    kotak.append(buat('p', (n + 1) + '. ' + s.question));
    s.options.forEach((teks, i) => {
      const label = buat('label');
      const radio = buat('input');
      radio.type = 'radio';
      radio.name = s.id;
      radio.value = i + 1;
      radio.required = true;
      label.append(radio, ' ' + abjad[i] + '. ' + teks);
      kotak.append(label);
    });
    $('daftar').append(kotak);
  });

  $('form').onsubmit = async (e) => {
    e.preventDefault();
    const jawaban = Object.fromEntries(new FormData($('form')));
    $('kirim').disabled = true;
    $('pesan').textContent = 'Menilai...';
    const { data, error } = await db.rpc('submit_quiz', { p_category: id, p_answers: jawaban });
    if (error) {
      $('kirim').disabled = false;
      return $('pesan').textContent = 'Gagal: ' + error.message;
    }

    for (const r of data.review) {
      const kotak = $('soal' + r.question_id);
      if (!kotak) continue;
      const benar = Number(jawaban[r.question_id]) === r.correct_option;
      const teks = soal.data.find((s) => s.id === r.question_id).options[r.correct_option - 1];
      kotak.append(
        buat('strong', benar ? '✔ Benar' : '✘ Salah'),
        buat('p', 'Jawaban benar: ' + abjad[r.correct_option - 1] + '. ' + teks),
        buat('p', r.explanation)
      );
      kotak.disabled = true;
    }
    $('kirim').hidden = true;
    $('pesan').textContent = 'Skor Anda: ' + data.score + ' dari ' + data.total;
    $('pesan').scrollIntoView();
  };
})();
