import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { JLPT_LEVELS } from '../config/features';
import { useProgress } from '../context/ProgressContext';
import JapaneseTopMotif from '../components/JapaneseTopMotif';
import BunpouStudyList from '../features/bunpou/BunpouStudyList';
import BunpouQuiz from '../features/bunpou/BunpouQuiz';
import '../styles/bunpou.css';

export default function BunpouPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramLevel = searchParams.get('level');
  const paramTab = searchParams.get('tab');

  const [level, setLevel] = useState(
    JLPT_LEVELS.includes(paramLevel) ? paramLevel : 'N5'
  );
  const [tab, setTab] = useState(
    paramTab === 'practice' ? 'practice' : 'study'
  );

  const { setLastStudied } = useProgress();

  useEffect(() => {
    const nextLvl = searchParams.get('level');
    const nextTab = searchParams.get('tab');
    if (JLPT_LEVELS.includes(nextLvl)) setLevel(nextLvl);
    if (nextTab === 'study' || nextTab === 'practice') setTab(nextTab);
  }, [searchParams]);

  useEffect(() => {
    setLastStudied({
      path: `/bunpou?level=${level}&tab=${tab}`,
      title: `Bunpou JLPT ${level}`,
      subtitle:
        tab === 'study'
          ? `Pola tata bahasa, rumus pembentukan & contoh kalimat ${level}`
          : `Latihan isi titik-titik & susun kalimat ${level}`,
      level,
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
              Bunpou <span className="page-title-jp" lang="ja">文法</span>
            </h1>
            <p className="page-subtitle">
              Pelajari 280 pola tata bahasa JLPT N5, N4, dan N3 lengkap dengan arti, rumus
              pembentukan, catatan pemakaian, serta latihan kalimat interaktif.
            </p>
          </div>
          <JapaneseTopMotif kanji="文法" />
        </div>

        <div className="page-header-controls">
          <div className="segmented-bar" role="tablist" aria-label="Mode halaman Bunpou">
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
          </div>
        </div>
      </header>

      {tab === 'study' ? (
        <BunpouStudyList
          level={level}
          onChangeLevel={(nextLvl) => updateRouteParams(nextLvl, 'study')}
        />
      ) : (
        <BunpouQuiz
          level={level}
          onChangeLevel={(nextLvl) => updateRouteParams(nextLvl, 'practice')}
        />
      )}
    </div>
  );
}
