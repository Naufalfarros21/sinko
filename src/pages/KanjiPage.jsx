import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { JLPT_LEVELS } from '../config/features';
import { useProgress } from '../context/ProgressContext';
import JapaneseTopMotif from '../components/JapaneseTopMotif';
import KanjiStudyList from '../features/kanji/KanjiStudyList';
import KanjiQuiz from '../features/kanji/KanjiQuiz';
import '../styles/kanji.css';

export default function KanjiPage() {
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
      path: `/kanji?level=${level}&tab=${tab}`,
      title: `Kanji JLPT ${level}`,
      subtitle:
        tab === 'study'
          ? `Daftar kanji ${level} (onyomi, kunyomi, goresan & contoh kata)`
          : `Latihan tebak bacaan & arti kanji ${level}`,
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
              Kanji <span className="page-title-jp" lang="ja">漢字</span>
            </h1>
            <p className="page-subtitle">
              Pelajari 640 aksara Kanji JLPT N5, N4, dan N3 lengkap dengan bacaan Onyomi, Kunyomi,
              arti bahasa Inggris, jumlah goresan, serta contoh kosakata.
            </p>
          </div>
          <JapaneseTopMotif kanji="漢字" />
        </div>

        <div className="page-header-controls">
          <div className="segmented-bar" role="tablist" aria-label="Mode halaman Kanji">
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
        <KanjiStudyList
          level={level}
          onChangeLevel={(nextLvl) => updateRouteParams(nextLvl, 'study')}
        />
      ) : (
        <KanjiQuiz
          level={level}
          onChangeLevel={(nextLvl) => updateRouteParams(nextLvl, 'practice')}
        />
      )}
    </div>
  );
}
