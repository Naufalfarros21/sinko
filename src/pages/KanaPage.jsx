import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext';
import JapaneseTopMotif from '../components/JapaneseTopMotif';
import KanaStudyGrid from '../features/kana/KanaStudyGrid';
import KanaQuiz from '../features/kana/KanaQuiz';
import '../styles/kana.css';

export default function KanaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'practice' ? 'practice' : 'study';
  const [tab, setTab] = useState(initialTab);
  const [script, setScript] = useState('hiragana');
  const { setLastStudied } = useProgress();

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab === 'practice' || paramTab === 'study') {
      setTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    setLastStudied({
      path: `/kana?tab=${tab}`,
      title: 'Huruf Dasar Kana',
      subtitle:
        tab === 'study'
          ? `Tabel 46 huruf ${script === 'hiragana' ? 'Hiragana' : 'Katakana'}`
          : 'Latihan baca Kana, ketik romaji & campuran',
      level: null,
    });
  }, [tab, script, setLastStudied]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setSearchParams({ tab: nextTab });
  };

  return (
    <div>
      <header className="page-header">
        <div className="page-header-top">
          <div>
            <h1 className="page-title">
              Kana <span className="page-title-jp" lang="ja">かな</span>
            </h1>
            <p className="page-subtitle">
              Pelajari 46 huruf dasar Hiragana dan 46 huruf dasar Katakana beserta bacaan romajinya,
              lalu uji kecepatan membacamu dalam ronde 10 soal.
            </p>
          </div>
          <JapaneseTopMotif kanji="かな" />
        </div>

        <div className="page-header-controls">
          <div className="segmented-bar" role="tablist" aria-label="Mode halaman Kana">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'study'}
              className={`seg-btn ${tab === 'study' ? 'is-active' : ''}`}
              onClick={() => switchTab('study')}
            >
              Belajar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'practice'}
              className={`seg-btn ${tab === 'practice' ? 'is-active' : ''}`}
              onClick={() => switchTab('practice')}
            >
              Latihan
            </button>
          </div>
        </div>
      </header>

      {tab === 'study' ? (
        <KanaStudyGrid
          script={script}
          onChangeScript={setScript}
          onStartPractice={() => switchTab('practice')}
        />
      ) : (
        <KanaQuiz initialScript={script} />
      )}
    </div>
  );
}
