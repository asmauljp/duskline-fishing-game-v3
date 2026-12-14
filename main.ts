// DUSKLINE — entrypoint kompetisi make.fun best-fishing-game-20261213-1200.
//
// Program ini berjalan dari root repo dengan Node 22 (`node main.ts`) dan
// menyiapkan direktori output yang dinilai scorer: salinan game/ dan
// screenshots/ dari repo, plus dossier.json yang dibangun buildDossier dari
// vendor/makefun-game.ts. Tidak ada network, tidak ada jam, tidak ada acak:
// dua run atas repo yang sama menulis byte yang identik.

import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

/** Direktori repo: tempat main.ts ini berada, apa pun cwd saat dijalankan. */
const repoDir = dirname(fileURLToPath(import.meta.url));

/**
 * Direktori output. MAKEFUN_OUTPUT_DIR dipakai apa adanya — di server nilainya
 * path absolut di luar repo, dan menggabungkannya ke path repo (path.join
 * tidak membuang segmen absolut) akan mengarahkan output ke snapshot repo
 * yang read-only. Tanpa env itu, default-nya /output.
 */
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/** Caps dossier pola starter kompetisi ini, persis yang scorer berikan. */
const caps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

/** Berhenti dengan pesan jelas dan exit non-zero. */
function fail(message: string): never {
  console.error(`duskline entrypoint: ${message}`);
  process.exit(1);
}

/** Pastikan direktori sumber repo ada sebelum menyalin apa pun. */
function requireDir(name: string): string {
  const path = join(repoDir, name);
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    fail(`${name}/ tidak ditemukan di repo (${path})`);
  }
  return path;
}

/**
 * Kontrak output yang dinilai scorer, dan kenapa urutan langkah di bawah
 * tidak boleh ditukar:
 *
 *   <outDir>/game/          salinan utuh game/ repo (index.html di root-nya)
 *   <outDir>/screenshots/   salinan utuh screenshots/ repo (cover = nama pertama)
 *   <outDir>/dossier.json   byte persis dari buildDossier(outDir, caps)
 *
 * Dossier dibangun TERAKHIR dan dari salinan di outDir, bukan dari repo:
 * scorer menghitung ulang dossier dari output yang sama dan menuntut byte
 * yang sama, jadi sumber kebenarannya harus output itu sendiri. Caps di
 * atas adalah caps gate kompetisi ini; hanya text_max_bytes yang membentuk
 * byte dossier, sisanya murni penolakan — melewati salah satunya membuat
 * program ini gagal di tempat yang sama scorer akan gagal, bukan lolos
 * diam-diam lalu ditolak belakangan.
 *
 * Determinisme dijaga dengan tidak menyentuh jam, acak, network, maupun
 * urutan readdir: buildDossier mengurutkan sendiri semua yang ia tulis,
 * dan salinan file adalah byte apa adanya. Run kedua atas repo yang sama
 * menulis output yang identik byte demi byte, termasuk saat outDir sudah
 * berisi sisa run sebelumnya — dua subdir milik kita dibersihkan dulu,
 * dossier.json ditimpa utuh.
 */
function main(): void {
  // Pengaman: outDir tidak boleh repo itu sendiri. Bila MAKEFUN_OUTPUT_DIR
  // salah menunjuk ke root repo, pembersihan subdir di bawah akan menghapus
  // game/ dan screenshots/ sumber sebelum sempat disalin. Tolak lebih awal
  // dengan pesan jelas daripada menghancurkan entry.
  const outAbs = (outDir.startsWith('/') ? outDir : join(process.cwd(), outDir)).replace(/\/+$/, '');
  if (outAbs === repoDir.replace(/\/+$/, '')) {
    fail(`MAKEFUN_OUTPUT_DIR menunjuk ke repo sendiri (${outDir}); output harus di luar repo`);
  }

  const gameSrc = requireDir('game');
  const shotsSrc = requireDir('screenshots');

  // Buat outDir bila belum ada. Yang dibersihkan hanya dua subdir yang kita
  // miliki di dalamnya — game/ dan screenshots/ — tidak pernah root output
  // dan tidak pernah repo, supaya run ulang tidak meninggalkan sisa lama
  // dan tidak menghapus apa pun di luar wilayah kita.
  mkdirSync(outDir, { recursive: true });
  for (const name of ['game', 'screenshots']) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }

  cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
  cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });

  // Dossier dibangun dari salinan di outDir, bukan dari repo, supaya byte
  // yang kita tulis persis byte yang scorer hitung ulang dari output yang
  // sama. buildDossier melempar DossierError bila ada cap yang terlampaui.
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
}

try {
  main();
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
