import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { JLPT_LEVELS } from '../config/features';
import { useProgress } from '../context/ProgressContext';
import JapaneseTopMotif from '../components/JapaneseTopMotif';
import KotobaStudyList from '../features/kotoba/KotobaStudyList';
import KotobaQuiz from '../features/kotoba/KotobaQuiz';
import KotobaSrsSession from '../features/kotoba/KotobaSrsSession';
import '../styles/kotoba.css';

export default function KotobaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramLevel = searchParams.get('level');
  const paramTab = searchParams.get('tab');

  const [level, setLevel] = useState(
    JLPT_LEVELS.includes(paramLevel) ? paramLevel : 'N5'
  );
  const [tab, setTab] = useState(
    ['study', 'practice', 'srs'].includes(paramTab) ? paramTab : 'study'
  );

  const {
    srsQueueCount,
    meaningLocale,
    setMeaningLocale,
    setLastStudied,
  } = useProgress();

  useEffect(() => {
    const nextLvl = searchParams.get('level');
    const nextTab = searchParams.get('tab');
    if (JLPT_LEVELS.includes(nextLvl)) setLevel(nextLvl);
    if (['study', 'practice', 'srs'].includes(nextTab)) setTab(nextTab);
  }, [searchParams]);

  useEffect(() => {
    const subtitleMap = {
      study: `Daftar kosakata JLPT ${level} beserta bacaan & contoh kalimat`,
      practice: `Latihan kosakata JLPT ${level} (10 soal)`,
      srs: 'Mode Ulangi (SRS) kata yang pernah salah',
    };
    setLastStudied({
      path: `/kotoba?level=${level}&tab=${tab}`,
      title: tab === 'srs' ? 'Kotoba — Mode Ulangi (SRS)' : `Kotoba JLPT ${level}`,
      subtitle: subtitleMap[tab],
      level: tab === 'srs' ? null : level,
    });
  }, [level, tab, setLastStudied]);

  const updateRouteParams = (nextLevel, nextTab) => {
    setLevel(nextLevel);
    setTab(nextTab);
    setSearchParams({ level: nextLevel, tab: nextTab });
  };

  return (
    <div>
      <header className="page-header">
        <div className="page-header-top">
          <div>
            <h1 className="page-title">
              Kotoba <span className="page-title-jp" lang="ja">言葉</span>
            </h1>
            <p className="page-subtitle">
              Pelajari 2.963 kosakata JLPT N5 hingga N3 lengkap dengan bacaan, romaji, arti kata
              (Indonesia untuk N5 &amp; Inggris), serta contoh kalimat, lalu uji penguasaanmu.
            </p>
          </div>
          <JapaneseTopMotif kanji="言葉" />
        </div>

        <div className="page-header-controls kotoba-header-controls">
          <div className="segmented-bar" role="tablist" aria-label="Mode halaman Kotoba">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'study'}
              className={`seg-btn ${tab === 'study' ? 'is-active' : ''}`}
              onClick={() => updateRouteParams(level, 'study')}
            >
              Belajar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'practice'}
              className={`seg-btn ${tab === 'practice' ? 'is-active' : ''}`}
              onClick={() => updateRouteParams(level, 'practice')}
            >
              Latihan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'srs'}
              className={`seg-btn ${tab === 'srs' ? 'is-active' : ''}`}
              onClick={() => updateRouteParams(level, 'srs')}
            >
              Mode Ulangi (SRS){srsQueueCount > 0 ? ` (${srsQueueCount})` : ''}
            </button>
          </div>

          <div className="lang-switch-box">
            <span className="lang-switch-label">Bahasa arti:</span>
            <div className="segmented-bar" role="group" aria-label="Pilih bahasa arti kosakata">
              <button
                type="button"
                className={`seg-btn ${meaningLocale === 'id' ? 'is-active' : ''}`}
                aria-pressed={meaningLocale === 'id'}
                onClick={() => setMeaningLocale('id')}
                title="Tampilkan arti Bahasa Indonesia (fallback EN bila belum tersedia)"
              >
                ID
              </button>
              <button
                type="button"
                className={`seg-btn ${meaningLocale === 'en' ? 'is-active' : ''}`}
                aria-pressed={meaningLocale === 'en'}
                onClick={() => setMeaningLocale('en')}
                title="Tampilkan arti Bahasa Inggris"
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {tab === 'study' && (
        <KotobaStudyList
          level={level}
          onChangeLevel={(nextLvl) => updateRouteParams(nextLvl, 'study')}
        />
      )}

      {tab === 'practice' && (
        <KotobaQuiz
          level={level}
          onChangeLevel={(nextLvl) => updateRouteParams(nextLvl, 'practice')}
        />
      )}

      {tab === 'srs' && (
        <KotobaSrsSession
          onSwitchToPractice={() => updateRouteParams(level, 'practice')}
        />
      )}
    </div>
  );
}
