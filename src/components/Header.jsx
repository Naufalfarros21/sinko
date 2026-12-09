import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext';
import { IconFlame } from './Icons';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/kana', label: 'Kana' },
  { to: '/kotoba', label: 'Kotoba', showSrsCount: true },
  { to: '/bunpou', label: 'Bunpou' },
  { to: '/kanji', label: 'Kanji' },
  { to: '/coming-soon', label: 'Coming Soon' },
];

export default function Header() {
  const { streakInfo, srsQueueCount } = useProgress();

  return (
    <div className="site-header-float-anchor">
      <header className="site-header-pill">
        <Link to="/" className="brand-link" aria-label="SinKo — Sinau Kotoba (Ke halaman utama)">
          <span className="brand-hanko-mark" lang="ja" aria-hidden="true">
            言
          </span>
          <span className="brand-wordmark">
            SinKo
            <span className="brand-seal-dot" aria-hidden="true" />
          </span>
          <span className="brand-tagline">Sinau Kotoba</span>
        </Link>

        <div
          className="header-streak-pill"
          title={
            streakInfo.isStudiedToday
              ? 'Target belajar hari ini sudah tercatat di streak'
              : 'Selesaikan 1 ronde latihan hari ini untuk menjaga streak'
          }
        >
          <IconFlame size={15} />
          <span>Streak</span>
          <span className="header-streak-num">{streakInfo.current}</span>
          <span>hari</span>
        </div>

        <nav className="top-nav" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
            >
              <span>{item.label}</span>
              {item.showSrsCount && srsQueueCount > 0 && (
                <span
                  className="nav-srs-badge"
                  title={`${srsQueueCount} kata menunggu diulang di SRS`}
                >
                  {srsQueueCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </header>
    </div>
  );
}
