import React from 'react';

/**
 * Motif visual khas Jepang di area atas halaman:
 * Satu lingkaran merah utuh (Hinomaru) yang berpadu dengan huruf Jepang besar
 * (misalnya 言葉, かな, 文法, 漢字, 予定) bergaya cetak buku Jepang modern.
 */
export default function JapaneseTopMotif({ kanji = '言葉', variant = 'header' }) {
  return (
    <div className={`jp-motif-lockup jp-motif-lockup--${variant}`} aria-hidden="true">
      <span className="jp-hinomaru-circle" />
      <span className="jp-big-kanji" lang="ja">
        {kanji}
      </span>
    </div>
  );
}
