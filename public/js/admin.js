const $ = (id) => document.getElementById(id);
const huruf = ['a', 'b', 'c', 'd', 'e'];
let soal = [], kunci = {}, diedit = null;

function kosongkan() {
  diedit = null;
  const kategori = $('kategori').value;
  $('form').reset();
  $('kategori').value = kategori;
  $('simpan').textContent = 'Simpan soal';
}

function tombol(teks, aksi) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = teks;
  b.onclick = aksi;
  return b;
}

async function muat() {
  const q = await db.from('questions').select('*').order('id');
  const k = await db.from('answer_keys').select('*');
  if (q.error || k.error) return $('pesan').textContent = (q.error || k.error).message;
  soal = q.data;
  kunci = Object.fromEntries(k.data.map((x) => [x.question_id, x]));
  tampilkan();
}

function tampilkan() {
  const daftar = soal.filter((s) => s.category_id == $('kategori').value);
  $('jumlah').textContent = 'Jumlah soal: ' + daftar.length;
  $('daftar').replaceChildren(...daftar.map((s) => {
    const li = document.createElement('li');
    const p = document.createElement('p');
    p.textContent = s.question + (kunci[s.id] ? '' : ' (belum ada kunci)');
    li.append(p, tombol('Ubah', () => ubah(s)), tombol('Hapus', () => hapus(s)));
    return li;
  }));
}

function ubah(s) {
  diedit = s.id;
  $('soal').value = s.question;
  huruf.forEach((h, i) => $(h).value = s.options[i] || '');
  $('benar').value = kunci[s.id]?.correct_option || 1;
  $('bahas').value = kunci[s.id]?.explanation || '';
  $('simpan').textContent = 'Simpan perubahan';
  $('form').scrollIntoView();
}

async function hapus(s) {
  if (!confirm('Hapus soal ini?')) return;
  const { error } = await db.from('questions').delete().eq('id', s.id);
  $('pesan').textContent = error ? error.message : 'Soal dihapus.';
  if (diedit === s.id) kosongkan();
  muat();
}

async function simpan(e) {
  e.preventDefault();
  const options = huruf.map((h) => $(h).value.trim()).filter(Boolean);
  const benar = Number($('benar').value);
  if (benar > options.length) return $('pesan').textContent = 'Pilihan E masih kosong.';

  $('simpan').disabled = true;
  const isi = { category_id: Number($('kategori').value), question: $('soal').value.trim(), options };
  const hasil = diedit
    ? await db.from('questions').update(isi).eq('id', diedit).select().single()
    : await db.from('questions').insert(isi).select().single();
  let error = hasil.error;

  if (!error) {
    ({ error } = await db.from('answer_keys').upsert({
      question_id: hasil.data.id, correct_option: benar, explanation: $('bahas').value.trim()
    }));
    if (error && !diedit) await db.from('questions').delete().eq('id', hasil.data.id);
  }

  $('simpan').disabled = false;
  $('pesan').textContent = error ? 'Gagal: ' + error.message : 'Soal tersimpan.';
  if (!error) { kosongkan(); muat(); }
}

(async () => {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return location.replace('index.html');
  const profil = await db.from('profiles').select('role').single();
  if (profil.data?.role !== 'admin') return location.replace('dashboard.html');

  const kategori = await db.from('categories').select('*').order('id');
  if (kategori.error) return $('pesan').textContent = kategori.error.message;
  $('kategori').replaceChildren(...kategori.data.map((k) => new Option(k.name, k.id)));
  $('kategori').onchange = tampilkan;
  $('form').onsubmit = simpan;
  $('batal').onclick = kosongkan;
  muat();
})();
